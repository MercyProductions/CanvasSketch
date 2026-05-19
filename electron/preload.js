const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("aegisWindow", {
  minimize: () => ipcRenderer.invoke("window:minimize"),
  maximize: () => ipcRenderer.invoke("window:maximize"),
  close: () => ipcRenderer.invoke("window:close")
});

contextBridge.exposeInMainWorld("aegisApi", {
  getScreenSources: (options) => ipcRenderer.invoke("canvas:screen-sources", options),
  getCursorPosition: () => ipcRenderer.invoke("canvas:cursor-position"),
  loadImageUrl: (url) => ipcRenderer.invoke("canvas:load-image-url", url),
  startDrawing: (payload) => ipcRenderer.invoke("canvas:drawing-start", payload),
  pauseDrawing: () => ipcRenderer.invoke("canvas:drawing-pause"),
  resumeDrawing: () => ipcRenderer.invoke("canvas:drawing-resume"),
  stopDrawing: () => ipcRenderer.invoke("canvas:drawing-stop"),
  onDrawingProgress: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on("canvas:drawing-progress", listener);
    return () => ipcRenderer.removeListener("canvas:drawing-progress", listener);
  },
  selectRegion: () => ipcRenderer.invoke("canvas:select-region"),
  finishRegionSelection: (region) => ipcRenderer.invoke("region-selector:complete", region),
  cancelRegionSelection: () => ipcRenderer.invoke("region-selector:cancel")
});
