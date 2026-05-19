const { app, BrowserWindow, crashReporter, desktopCapturer, ipcMain, screen } = require("electron");
const { fork } = require("node:child_process");
const path = require("node:path");

const isDev = process.argv.includes("--dev");
let mainWindow;
let regionWindow;
let sidecar;
let sidecarMessageId = 0;
const pendingSidecarMessages = new Map();

function rendererUrl(hash = "") {
  if (isDev) {
    return `http://127.0.0.1:5175${hash}`;
  }

  return `file://${path.join(__dirname, "..", "dist", "index.html")}${hash}`;
}

function createSidecar() {
  if (sidecar) {
    return sidecar;
  }

  sidecar = fork(path.join(__dirname, "sidecar.js"), [], {
    stdio: ["ignore", "ignore", "ignore", "ipc"]
  });

  sidecar.on("message", (message) => {
    if (message?.event === "drawing:progress") {
      mainWindow?.webContents.send("canvas:drawing-progress", message.payload);
      return;
    }

    if (!message || typeof message.id !== "number") {
      return;
    }

    const pending = pendingSidecarMessages.get(message.id);
    if (!pending) {
      return;
    }

    pendingSidecarMessages.delete(message.id);

    if (message.ok) {
      pending.resolve(message.payload);
    } else {
      pending.reject(new Error(message.error || "Side process request failed."));
    }
  });

  sidecar.once("exit", () => {
    for (const pending of pendingSidecarMessages.values()) {
      pending.reject(new Error("Aegis Canvas side process exited."));
    }

    pendingSidecarMessages.clear();
    sidecar = undefined;
  });

  return sidecar;
}

function requestSidecar(type, payload) {
  const child = createSidecar();
  const id = ++sidecarMessageId;

  return new Promise((resolve, reject) => {
    pendingSidecarMessages.set(id, { resolve, reject });
    child.send({ id, type, payload });

    setTimeout(() => {
      if (!pendingSidecarMessages.has(id)) {
        return;
      }

      pendingSidecarMessages.delete(id);
      reject(new Error("Aegis Canvas side process timed out."));
    }, 30000);
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1600,
    height: 1000,
    minWidth: 1280,
    minHeight: 720,
    frame: false,
    transparent: false,
    backgroundColor: "#05080D",
    title: "Aegis Canvas",
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
  });

  mainWindow.webContents.on("render-process-gone", () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.reload();
    }
  });

  if (isDev) {
    mainWindow.loadURL(rendererUrl());
  } else {
    mainWindow.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  }
}

function registerCrashRecovery() {
  app.setPath("crashDumps", path.join(app.getPath("userData"), "crashes"));
  crashReporter.start({
    productName: "Aegis Canvas",
    companyName: "Aegis",
    uploadToServer: false,
    compress: false
  });
}

function registerWindowControls() {
  ipcMain.handle("window:minimize", (event) => {
    BrowserWindow.fromWebContents(event.sender)?.minimize();
  });

  ipcMain.handle("window:maximize", (event) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    if (!window) {
      return;
    }

    if (window.isMaximized()) {
      window.unmaximize();
    } else {
      window.maximize();
    }
  });

  ipcMain.handle("window:close", (event) => {
    BrowserWindow.fromWebContents(event.sender)?.close();
  });
}

function registerCanvasIpc() {
  ipcMain.handle("canvas:screen-sources", async (_event, options = {}) => {
    const displays = screen.getAllDisplays();
    const sources = await desktopCapturer.getSources({
      types: ["screen", "window"],
      thumbnailSize: options.thumbnailSize || { width: 960, height: 540 },
      fetchWindowIcons: true
    });

    return sources.map((source) => ({
      appIcon: source.appIcon?.toDataURL() || "",
      displayBounds: displays.find((display) => String(display.id) === String(source.display_id))?.bounds || null,
      id: source.id,
      name: source.name,
      displayId: source.display_id || "",
      thumbnail: source.thumbnail?.toDataURL() || ""
    }));
  });

  ipcMain.handle("canvas:cursor-position", () => screen.getCursorScreenPoint());

  ipcMain.handle("canvas:load-image-url", async (_event, url) => {
    return requestSidecar("image:load-url", { url });
  });

  ipcMain.handle("canvas:drawing-start", async (_event, payload) => {
    return requestSidecar("drawing:start", payload);
  });

  ipcMain.handle("canvas:drawing-pause", async () => {
    return requestSidecar("drawing:pause", {});
  });

  ipcMain.handle("canvas:drawing-resume", async () => {
    return requestSidecar("drawing:resume", {});
  });

  ipcMain.handle("canvas:drawing-stop", async () => {
    return requestSidecar("drawing:stop", {});
  });

  ipcMain.handle("canvas:select-region", async () => {
    if (regionWindow) {
      regionWindow.focus();
      return null;
    }

    return new Promise((resolve) => {
      const display = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
      const { x, y, width, height } = display.bounds;

      regionWindow = new BrowserWindow({
        x,
        y,
        width,
        height,
        frame: false,
        fullscreenable: false,
        resizable: false,
        transparent: true,
        backgroundColor: "#00000000",
        alwaysOnTop: true,
        skipTaskbar: true,
        title: "Aegis Canvas Region Selector",
        webPreferences: {
          preload: path.join(__dirname, "preload.js"),
          contextIsolation: true,
          nodeIntegration: false,
          sandbox: false
        }
      });

      regionWindow.setIgnoreMouseEvents(false);
      regionWindow.setAlwaysOnTop(true, "screen-saver");

      const cleanup = () => {
        ipcMain.removeHandler("region-selector:complete");
        ipcMain.removeHandler("region-selector:cancel");

        if (regionWindow && !regionWindow.isDestroyed()) {
          regionWindow.close();
        }

        regionWindow = undefined;
      };

      ipcMain.handle("region-selector:complete", (_event, region) => {
        cleanup();
        resolve(region);
      });

      ipcMain.handle("region-selector:cancel", () => {
        cleanup();
        resolve(null);
      });

      regionWindow.on("closed", () => {
        regionWindow = undefined;
        resolve(null);
      });

      regionWindow.loadURL(rendererUrl("#/region-selector"));
    });
  });
}

app.whenReady().then(() => {
  registerCrashRecovery();
  registerWindowControls();
  registerCanvasIpc();
  createSidecar();
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("before-quit", () => {
  if (sidecar) {
    sidecar.kill();
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
