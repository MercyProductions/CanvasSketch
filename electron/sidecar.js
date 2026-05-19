const { spawn } = require("node:child_process");
const path = require("node:path");
const readline = require("node:readline");
const sharp = require("sharp");

const MAX_IMAGE_BYTES = 25 * 1024 * 1024;
const SUPPORTED_FORMATS = new Set(["png", "jpeg", "jpg", "webp", "bmp"]);
let activeRunner = null;

function sleep(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function toDataUrl(buffer, mimeType) {
  return `data:${mimeType};base64,${buffer.toString("base64")}`;
}

function mimeFromFormat(format) {
  if (format === "jpg" || format === "jpeg") {
    return "image/jpeg";
  }

  if (format === "png") {
    return "image/png";
  }

  if (format === "webp") {
    return "image/webp";
  }

  if (format === "bmp") {
    return "image/bmp";
  }

  return "application/octet-stream";
}

function decodeHtml(value) {
  return String(value || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

function imageHintFromHtml(html) {
  const imageMatch =
    html.match(/<meta[^>]+property=["']og:image(?::url)?["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]+name=["']twitter:image(?::src)?["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<link[^>]+rel=["']image_src["'][^>]+href=["']([^"']+)["']/i) ||
    html.match(/<img[^>]+src=["']([^"']+)["'][^>]*(?:alt=["']([^"']*)["'])?/i);

  return {
    imageUrl: imageMatch?.[1] ? decodeHtml(imageMatch[1]) : "",
    altText: imageMatch?.[2] ? decodeHtml(imageMatch[2]) : "",
    title: decodeHtml(html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)?.[1]) ||
      decodeHtml(html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1])
  };
}

async function loadImageUrl(url) {
  const parsed = new URL(url);
  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Image URL must use HTTP or HTTPS.");
  }

  const response = await fetch(parsed.toString(), {
    headers: {
      Accept: "image/png,image/jpeg,image/webp,image/bmp;q=0.9,*/*;q=0.1",
      "User-Agent": "Aegis Canvas/1.0"
    }
  });

  if (!response.ok) {
    throw new Error(`Image request failed with ${response.status}.`);
  }

  const contentType = response.headers.get("content-type") || "";
  if (/text\/html/i.test(contentType)) {
    const html = await response.text();
    const hint = imageHintFromHtml(html);
    if (!hint.imageUrl) {
      throw new Error("HTML page did not expose an image.");
    }

    const resolvedImageUrl = new URL(hint.imageUrl, parsed).toString();
    const loaded = await loadImageUrl(resolvedImageUrl);
    return {
      ...loaded,
      sourceUrl: parsed.toString(),
      title: hint.title || loaded.title,
      altText: hint.altText || loaded.altText
    };
  }

  const bytes = Buffer.from(await response.arrayBuffer());
  if (!bytes.byteLength || bytes.byteLength > MAX_IMAGE_BYTES) {
    throw new Error("Image is empty or too large.");
  }

  const metadata = await sharp(bytes).metadata();
  const format = metadata.format === "jpeg" ? "jpeg" : metadata.format;
  if (!format || !SUPPORTED_FORMATS.has(format)) {
    throw new Error("URL did not return a supported image type.");
  }

  return {
    dataUrl: toDataUrl(bytes, mimeFromFormat(format)),
    mimeType: mimeFromFormat(format),
    byteLength: bytes.byteLength,
    width: metadata.width || 0,
    height: metadata.height || 0,
    hasAlpha: Boolean(metadata.hasAlpha),
    name: parsed.pathname.split("/").filter(Boolean).pop() || "Remote image",
    sourceUrl: parsed.toString(),
    title: parsed.pathname.split("/").filter(Boolean).pop() || undefined,
    altText: parsed.searchParams.get("alt") || parsed.searchParams.get("title") || undefined
  };
}

class InputBridge {
  constructor() {
    this.process = null;
    this.readline = null;
    this.pending = [];
  }

  ensure() {
    if (this.process && !this.process.killed) {
      return;
    }

    this.process = spawn(
      "powershell.exe",
      ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", path.join(__dirname, "drawBridge.ps1")],
      { stdio: ["pipe", "pipe", "pipe"] }
    );

    this.readline = readline.createInterface({ input: this.process.stdout });
    this.readline.on("line", (line) => {
      const pending = this.pending.shift();
      if (!pending) {
        return;
      }

      try {
        const message = JSON.parse(line);
        if (message.ok) {
          pending.resolve(message.payload || {});
        } else {
          pending.reject(new Error(message.error || "Input bridge command failed."));
        }
      } catch (error) {
        pending.reject(new Error("Input bridge returned an invalid response."));
      }
    });

    this.process.once("exit", () => {
      const error = new Error("Input bridge exited.");
      for (const pending of this.pending.splice(0)) {
        pending.reject(error);
      }
    });
  }

  request(command) {
    this.ensure();

    return new Promise((resolve, reject) => {
      this.pending.push({ resolve, reject });
      this.process.stdin.write(`${JSON.stringify(command)}\n`, (error) => {
        if (error) {
          const pending = this.pending.pop();
          pending?.reject(error);
        }
      });
    });
  }

  close() {
    if (!this.process || this.process.killed) {
      return;
    }

    try {
      this.process.stdin.write(`${JSON.stringify({ type: "exit" })}\n`);
      this.process.stdin.end();
    } catch {
      this.process.kill();
    }
  }
}

function isFiniteRegion(region) {
  return (
    region &&
    Number.isFinite(region.x) &&
    Number.isFinite(region.y) &&
    Number.isFinite(region.width) &&
    Number.isFinite(region.height) &&
    region.width > 2 &&
    region.height > 2
  );
}

function regionInsideScreen(region, screenBounds) {
  if (!screenBounds) {
    return true;
  }

  return (
    region.x >= screenBounds.x &&
    region.y >= screenBounds.y &&
    region.x + region.width <= screenBounds.x + screenBounds.width &&
    region.y + region.height <= screenBounds.y + screenBounds.height
  );
}

function pointDistance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function validateDrawingPayload(payload) {
  if (!payload?.plan || !Array.isArray(payload.plan.strokes)) {
    throw new Error("No drawing plan is available.");
  }

  if (!isFiniteRegion(payload.plan.targetRegion)) {
    throw new Error("Drawing region is invalid.");
  }

  const strokes = payload.plan.strokes;
  if (!strokes.length) {
    throw new Error("Drawing plan does not contain strokes.");
  }

  for (const stroke of strokes) {
    if (!Array.isArray(stroke.points) || stroke.points.length < 2) {
      throw new Error("Drawing plan contains an invalid stroke.");
    }

    for (const point of stroke.points) {
      if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
        throw new Error("Drawing plan contains an invalid point.");
      }
    }
  }
}

class DrawingRunner {
  constructor(payload) {
    validateDrawingPayload(payload);
    this.plan = payload.plan;
    this.settings = payload.settings || {};
    this.safety = payload.safety || {};
    this.bridge = new InputBridge();
    this.status = "running";
    this.stopRequested = false;
    this.pointsDrawn = 0;
    this.strokesCompleted = 0;
    this.startedAt = Date.now();
    this.lastProgressAt = 0;
    this.lastCommandedPoint = null;
    this.initialForeground = null;
    this.screenBounds = null;
  }

  progress(payload = {}) {
    const elapsed = Date.now() - this.startedAt;
    const totalPoints = Math.max(1, this.plan.points?.length || 1);
    const pointsForEstimate = Math.max(1, this.pointsDrawn);
    const projected = (elapsed / pointsForEstimate) * totalPoints * Math.max(1, this.settings.repeatCount || 1);
    const remainingMs = Math.max(0, Math.round(projected - elapsed));

    process.send?.({
      event: "drawing:progress",
      payload: {
        status: this.status,
        pointsDrawn: this.pointsDrawn,
        strokesCompleted: this.strokesCompleted,
        totalPoints: totalPoints * Math.max(1, this.settings.repeatCount || 1),
        totalStrokes: this.plan.strokes.length * Math.max(1, this.settings.repeatCount || 1),
        runtimeMs: elapsed,
        remainingMs,
        currentAction: "Drawing",
        ...payload
      }
    });
  }

  async start() {
    try {
      this.screenBounds = await this.bridge.request({ type: "screen" });
      if (this.safety.stopIfRegionInvalid !== false && !regionInsideScreen(this.plan.targetRegion, this.screenBounds)) {
        throw new Error("Stopped: region is outside the active desktop.");
      }

      this.initialForeground = await this.bridge.request({ type: "foreground" });
      this.progress({ currentAction: "Starting stroke runner" });

      const repeatCount = Math.max(1, Math.round(this.settings.repeatCount || 1));
      for (let repeat = 0; repeat < repeatCount; repeat += 1) {
        for (const stroke of this.plan.strokes) {
          if (this.stopRequested) {
            await this.finish("stopped", "Stopped");
            return;
          }

          await this.drawStroke(stroke);
          this.strokesCompleted += 1;
          this.progress({ currentAction: `Stroke ${this.strokesCompleted}` });
        }
      }

      await this.finish("completed", "Complete");
    } catch (error) {
      await this.fail(error instanceof Error ? error.message : "Drawing failed.");
    }
  }

  async drawStroke(stroke) {
    const points = stroke.points;
    const firstPoint = points[0];
    await this.safetyCheck(firstPoint, true);
    await this.bridge.request({ type: "move", x: Math.round(firstPoint.x), y: Math.round(firstPoint.y) });
    this.lastCommandedPoint = firstPoint;
    await this.bridge.request({ type: "down" });

    try {
      for (let index = 1; index < points.length; index += 1) {
        const point = points[index];
        await this.waitIfPaused(point);

        if (this.stopRequested) {
          return;
        }

        if (index % 8 === 0) {
          await this.safetyCheck(point, false);
        }

        if (this.lastCommandedPoint && pointDistance(point, this.lastCommandedPoint) < 0.9) {
          continue;
        }

        await this.bridge.request({ type: "move", x: Math.round(point.x), y: Math.round(point.y) });
        this.lastCommandedPoint = point;
        this.pointsDrawn += 1;

        const now = Date.now();
        if (now - this.lastProgressAt > 120) {
          this.lastProgressAt = now;
          this.progress({ currentAction: "Plotting points" });
        }

        await sleep(this.pointDelay());
      }
    } finally {
      await this.bridge.request({ type: "up" }).catch(() => undefined);
    }
  }

  pointDelay() {
    const speed = Math.max(1, Math.min(100, Number(this.settings.speed || 50)));
    const userDelay = Math.max(0, Number(this.settings.delayBetweenPoints || 0));
    return Math.max(1, Math.round(14 - speed * 0.13 + userDelay));
  }

  async waitIfPaused(point) {
    if (this.status !== "paused") {
      return;
    }

    await this.bridge.request({ type: "up" }).catch(() => undefined);
    this.progress({ currentAction: "Paused" });

    while (this.status === "paused" && !this.stopRequested) {
      await sleep(40);
    }

    if (!this.stopRequested) {
      await this.bridge.request({ type: "move", x: Math.round(point.x), y: Math.round(point.y) });
      this.lastCommandedPoint = point;
      await this.bridge.request({ type: "down" });
      this.progress({ currentAction: "Resumed" });
    }
  }

  async safetyCheck(point, force) {
    if (this.safety.stopIfRegionInvalid !== false && !isFiniteRegion(this.plan.targetRegion)) {
      throw new Error("Stopped: region became invalid.");
    }

    if ((this.safety.stopIfTargetWindowChanges || this.safety.stopOnFocusLoss) && (force || this.strokesCompleted % 5 === 0)) {
      const foreground = await this.bridge.request({ type: "foreground" });
      if (this.safety.stopOnFocusLoss && !foreground?.hwnd) {
        throw new Error("Stopped: focus was lost.");
      }

      if (this.initialForeground?.hwnd && foreground.hwnd !== this.initialForeground.hwnd) {
        throw new Error(this.safety.stopOnFocusLoss ? "Stopped: focus changed." : "Stopped: target window changed.");
      }
    }

    if (this.safety.stopOnMouseMovement && this.lastCommandedPoint && (force || this.pointsDrawn % 8 === 0)) {
      const cursor = await this.bridge.request({ type: "pos" });
      const tolerance = Math.max(8, Number(this.safety.mouseMovementTolerance || 18));
      if (pointDistance(cursor, this.lastCommandedPoint) > tolerance) {
        throw new Error("Stopped: mouse movement detected.");
      }
    }

    if (this.safety.stopIfClickOutsideRegion && (force || this.pointsDrawn % 8 === 0)) {
      const [cursor, buttons] = await Promise.all([
        this.bridge.request({ type: "pos" }),
        this.bridge.request({ type: "buttons" })
      ]);
      const outside =
        cursor.x < this.plan.targetRegion.x ||
        cursor.y < this.plan.targetRegion.y ||
        cursor.x > this.plan.targetRegion.x + this.plan.targetRegion.width ||
        cursor.y > this.plan.targetRegion.y + this.plan.targetRegion.height;

      if (outside && (buttons.left || buttons.right || buttons.middle)) {
        throw new Error("Stopped: click outside drawing region.");
      }
    }

    if (
      point.x < this.plan.targetRegion.x - 2 ||
      point.y < this.plan.targetRegion.y - 2 ||
      point.x > this.plan.targetRegion.x + this.plan.targetRegion.width + 2 ||
      point.y > this.plan.targetRegion.y + this.plan.targetRegion.height + 2
    ) {
      throw new Error("Stopped: generated point left the drawing region.");
    }
  }

  pause() {
    if (this.status === "running") {
      this.status = "paused";
      this.progress({ currentAction: "Paused" });
    }
  }

  resume() {
    if (this.status === "paused") {
      this.status = "running";
      this.progress({ currentAction: "Resuming" });
    }
  }

  async stop() {
    this.stopRequested = true;
    this.status = "stopped";
    await this.bridge.request({ type: "up" }).catch(() => undefined);
    this.progress({ currentAction: "Stopping" });
  }

  async finish(status, action) {
    this.status = status;
    await this.bridge.request({ type: "up" }).catch(() => undefined);
    this.bridge.close();
    this.progress({ currentAction: action, remainingMs: 0 });
    activeRunner = null;
  }

  async fail(message) {
    this.status = "error";
    await this.bridge.request({ type: "up" }).catch(() => undefined);
    this.bridge.close();
    this.progress({ currentAction: message, error: message, remainingMs: 0 });
    activeRunner = null;
  }
}

async function handleDrawingStart(payload) {
  if (activeRunner && ["running", "paused"].includes(activeRunner.status)) {
    throw new Error("Drawing is already running.");
  }

  activeRunner = new DrawingRunner(payload);
  activeRunner.start();
  return { accepted: true };
}

process.on("message", async (message) => {
  if (!message || typeof message.id !== "number") {
    return;
  }

  try {
    if (message.type === "image:load-url") {
      const payload = await loadImageUrl(message.payload.url);
      process.send?.({ id: message.id, ok: true, payload });
      return;
    }

    if (message.type === "drawing:start") {
      const payload = await handleDrawingStart(message.payload);
      process.send?.({ id: message.id, ok: true, payload });
      return;
    }

    if (message.type === "drawing:pause") {
      activeRunner?.pause();
      process.send?.({ id: message.id, ok: true, payload: { accepted: Boolean(activeRunner) } });
      return;
    }

    if (message.type === "drawing:resume") {
      activeRunner?.resume();
      process.send?.({ id: message.id, ok: true, payload: { accepted: Boolean(activeRunner) } });
      return;
    }

    if (message.type === "drawing:stop") {
      await activeRunner?.stop();
      process.send?.({ id: message.id, ok: true, payload: { accepted: Boolean(activeRunner) } });
      return;
    }

    throw new Error(`Unknown side process request: ${message.type}`);
  } catch (error) {
    process.send?.({
      id: message.id,
      ok: false,
      error: error instanceof Error ? error.message : "Unknown side process error."
    });
  }
});
