import { BrainCircuit, Check, ChevronDown, CircleDot, Crosshair, EyeOff, Gauge, ShieldAlert, SlidersHorizontal } from "lucide-react";
import type { ReactNode } from "react";
import { quickDrawPresets, regionPresets } from "../services/drawingPresets";
import { useCanvasStore } from "../store/canvasStore";
import type { DrawMode, QuickDrawPresetKey, TimeBudgetKey } from "../types/canvas";

function percent(value: number) {
  return `${Math.round(value * 100)}%`;
}

function RangeControl({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  suffix = ""
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  suffix?: string;
}) {
  return (
    <label className="block">
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="font-medium text-[#A9B4C3]">{label}</span>
        <span className="font-semibold text-white">
          {value}
          {suffix}
        </span>
      </div>
      <input
        type="range"
        className="range-input w-full"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

function Section({ title, icon: Icon, children }: { title: string; icon: typeof SlidersHorizontal; children: ReactNode }) {
  return (
    <section className="border-b border-white/10 px-5 py-5 last:border-b-0">
      <div className="mb-4 flex items-center gap-2.5">
        <Icon size={17} className="text-cyan-200" />
        <h2 className="text-sm font-semibold uppercase tracking-wide text-[#A9B4C3]">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function RegionInput({
  label,
  value,
  onChange
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="rounded-lg border border-white/10 bg-[#05080D]/50 p-3">
      <div className="text-xs text-[#687487]">{label}</div>
      <input
        type="number"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-1 w-full bg-transparent text-sm font-semibold text-white outline-none"
      />
    </label>
  );
}

function ToggleRow({
  label,
  checked,
  onChange
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <button
      className={`flex h-10 w-full items-center justify-between rounded-lg border px-3 text-sm font-semibold transition ${
        checked ? "border-cyan-300/25 bg-cyan-400/10 text-cyan-100" : "border-white/10 bg-[#05080D]/50 text-[#A9B4C3]"
      }`}
      onClick={onChange}
    >
      {label}
      {checked ? <Check size={16} /> : null}
    </button>
  );
}

export function DetectionPanel() {
  const screenSources = useCanvasStore((state) => state.screenSources);
  const activeSourceId = useCanvasStore((state) => state.activeSourceId);
  const setActiveSourceId = useCanvasStore((state) => state.setActiveSourceId);
  const region = useCanvasStore((state) => state.region);
  const analysis = useCanvasStore((state) => state.analysis);
  const recognition = useCanvasStore((state) => state.recognition);
  const drawingPlan = useCanvasStore((state) => state.drawingPlan);
  const detectionSettings = useCanvasStore((state) => state.detectionSettings);
  const drawingSettings = useCanvasStore((state) => state.drawingSettings);
  const safetySettings = useCanvasStore((state) => state.safetySettings);
  const setRegion = useCanvasStore((state) => state.setRegion);
  const nudgeRegion = useCanvasStore((state) => state.nudgeRegion);
  const applyRegionPreset = useCanvasStore((state) => state.applyRegionPreset);
  const saveCurrentRegionPreset = useCanvasStore((state) => state.saveCurrentRegionPreset);
  const updateDetectionSetting = useCanvasStore((state) => state.updateDetectionSetting);
  const updateDrawingSetting = useCanvasStore((state) => state.updateDrawingSetting);
  const applyQuickPreset = useCanvasStore((state) => state.applyQuickPreset);
  const setTimeBudget = useCanvasStore((state) => state.setTimeBudget);
  const updateSafetySetting = useCanvasStore((state) => state.updateSafetySetting);

  const modes: DrawMode[] = ["outline", "full", "sketch", "simplified"];
  const presetKeys = Object.keys(quickDrawPresets) as QuickDrawPresetKey[];
  const timeBudgets: Array<[TimeBudgetKey, string]> = [
    ["15s", "15s"],
    ["30s", "30s"],
    ["60s", "60s"],
    ["custom", "Custom"]
  ];
  const nudgeControls: Array<[string, Partial<typeof region>]> = [
    ["-X", { x: -10 }],
    ["+X", { x: 10 }],
    ["-Y", { y: -10 }],
    ["+Y", { y: 10 }]
  ];
  const activeSource = screenSources.find((source) => source.id === activeSourceId);

  return (
    <aside className="glass-panel min-h-0 overflow-y-auto rounded-lg">
      <Section title="Target" icon={Crosshair}>
        <div className="relative">
          <select
            value={activeSourceId}
            onChange={(event) => setActiveSourceId(event.target.value)}
            className="h-11 w-full appearance-none rounded-lg border border-white/10 bg-[#05080D]/80 px-3 pr-9 text-sm font-medium text-white outline-none transition focus:border-cyan-300/40"
          >
            {screenSources.length ? (
              screenSources.map((source) => (
                <option key={source.id} value={source.id}>
                  {source.name}
                </option>
              ))
            ) : (
              <option value="">No desktop source</option>
            )}
          </select>
          <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#687487]" />
        </div>

        <div className="mt-3 rounded-lg border border-white/10 bg-[#05080D]/50 p-3">
          <div className="text-xs text-[#687487]">Current target window</div>
          <div className="mt-1 truncate text-sm font-semibold text-white">{activeSource?.name || "Manual region"}</div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <RegionInput label="X" value={region.x} onChange={(value) => void setRegion({ ...region, x: value })} />
          <RegionInput label="Y" value={region.y} onChange={(value) => void setRegion({ ...region, y: value })} />
          <RegionInput label="W" value={region.width} onChange={(value) => void setRegion({ ...region, width: value })} />
          <RegionInput label="H" value={region.height} onChange={(value) => void setRegion({ ...region, height: value })} />
        </div>

        <div className="mt-3 grid grid-cols-4 gap-2">
          {nudgeControls.map(([label, delta]) => (
            <button
              key={label}
              className="h-9 rounded-lg border border-white/10 bg-[#05080D]/50 text-xs font-semibold text-[#A9B4C3] transition hover:border-cyan-300/25 hover:text-white"
              onClick={() => void nudgeRegion(delta)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {regionPresets.map((preset) => (
            <button
              key={preset.key}
              className="h-9 rounded-lg border border-white/10 bg-[#05080D]/50 px-2 text-xs font-semibold text-[#A9B4C3] transition hover:border-cyan-300/25 hover:text-white"
              onClick={() => void applyRegionPreset(preset.key)}
            >
              {preset.label.replace(" canvas", "")}
            </button>
          ))}
          <button
            className="h-9 rounded-lg border border-cyan-300/20 bg-cyan-400/10 px-2 text-xs font-semibold text-cyan-100 transition hover:border-cyan-200/40"
            onClick={saveCurrentRegionPreset}
          >
            Save custom
          </button>
        </div>
      </Section>

      <Section title="Recognition" icon={BrainCircuit}>
        <div className="rounded-lg border border-cyan-300/18 bg-cyan-400/8 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs text-[#687487]">Estimated result</div>
              <div className="mt-1 text-lg font-semibold text-white">{recognition?.primary.label || "Waiting for image"}</div>
            </div>
            <div className="rounded-full border border-white/10 bg-[#05080D]/70 px-2.5 py-1 text-sm font-semibold text-cyan-100">
              {recognition ? `${Math.round(recognition.primary.confidence * 100)}%` : "0%"}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {(recognition?.alternatives.length ? recognition.alternatives : [{ label: "No alternatives", confidence: 0 }]).map(
              (guess) => (
                <span key={guess.label} className="rounded-full border border-white/10 bg-[#05080D]/65 px-2.5 py-1 text-xs text-[#A9B4C3]">
                  {guess.label}
                </span>
              )
            )}
          </div>
        </div>
      </Section>

      <Section title="PNG Detection" icon={EyeOff}>
        <div className="mb-4 grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-white/10 bg-[#05080D]/50 p-3">
            <div className="text-xs text-[#687487]">Ignored</div>
            <div className="mt-1 font-semibold text-red-100">{analysis ? percent(analysis.transparentRatio) : "0%"}</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#05080D]/50 p-3">
            <div className="text-xs text-[#687487]">Edges</div>
            <div className="mt-1 font-semibold text-cyan-100">{analysis?.edgePixels.toLocaleString() || "0"}</div>
          </div>
        </div>

        <div className="space-y-4">
          <RangeControl
            label="Sensitivity"
            value={detectionSettings.sensitivity}
            min={1}
            max={100}
            onChange={(value) => void updateDetectionSetting("sensitivity", value)}
          />
          <RangeControl
            label="Minimum Size"
            value={detectionSettings.minimumDrawableSize}
            min={1}
            max={80}
            onChange={(value) => void updateDetectionSetting("minimumDrawableSize", value)}
          />
          <RangeControl
            label="Alpha Threshold"
            value={detectionSettings.alphaThreshold}
            min={0}
            max={254}
            onChange={(value) => void updateDetectionSetting("alphaThreshold", value)}
          />
          <button
            className={`flex h-11 w-full items-center justify-between rounded-lg border px-3 text-sm font-semibold transition ${
              detectionSettings.outlineOnly
                ? "border-cyan-300/25 bg-cyan-400/10 text-cyan-100"
                : "border-white/10 bg-[#05080D]/50 text-[#A9B4C3]"
            }`}
            onClick={() => void updateDetectionSetting("outlineOnly", !detectionSettings.outlineOnly)}
          >
            <span className="inline-flex items-center gap-2">
              <CircleDot size={16} />
              Outline only
            </span>
            {detectionSettings.outlineOnly ? <Check size={17} /> : null}
          </button>
        </div>
      </Section>

      <Section title="Drawing Engine" icon={Gauge}>
        <div className="mb-4 grid grid-cols-2 gap-2">
          {presetKeys.map((presetKey) => {
            const preset = quickDrawPresets[presetKey];
            return (
              <button
                key={preset.key}
                className={`h-9 rounded-lg border px-2 text-xs font-semibold transition ${
                  drawingSettings.quickPreset === preset.key
                    ? "border-cyan-300/28 bg-cyan-400/10 text-cyan-100"
                    : "border-white/10 bg-[#05080D]/50 text-[#A9B4C3] hover:text-white"
                }`}
                onClick={() => void applyQuickPreset(preset.key)}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="mb-4 rounded-lg border border-white/10 bg-[#05080D]/38 p-3">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#687487]">Time Budget</div>
          <div className="grid grid-cols-4 gap-2">
            {timeBudgets.map(([key, label]) => (
              <button
                key={key}
                className={`h-8 rounded-md border text-xs font-semibold transition ${
                  drawingSettings.timeBudgetKey === key
                    ? "border-blue-300/30 bg-blue-600 text-white"
                    : "border-white/10 bg-[#05080D]/50 text-[#A9B4C3] hover:text-white"
                }`}
                onClick={() => void setTimeBudget(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-2">
            <input
              type="number"
              min={5}
              value={Math.round(drawingSettings.customTimeBudgetMs / 1000)}
              onChange={(event) => void setTimeBudget("custom", Number(event.target.value) * 1000)}
              className="h-8 w-20 rounded-md border border-white/10 bg-[#05080D]/70 px-2 text-xs font-semibold text-white outline-none focus:border-cyan-300/40"
            />
            <div className="text-xs text-[#687487]">
              {drawingPlan?.omittedStrokes ? `${drawingPlan.omittedStrokes} low-priority strokes skipped` : "Auto-simplifies to fit"}
            </div>
          </div>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-white/10 bg-[#05080D]/50 p-3">
            <div className="text-xs text-[#687487]">Points</div>
            <div className="mt-1 font-semibold text-white">{drawingPlan?.points.length.toLocaleString() || "0"}</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#05080D]/50 p-3">
            <div className="text-xs text-[#687487]">Strokes</div>
            <div className="mt-1 font-semibold text-white">{drawingPlan?.strokes.length.toLocaleString() || "0"}</div>
          </div>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-2">
          {modes.map((mode) => (
            <button
              key={mode}
              className={`h-10 rounded-lg border text-sm font-semibold capitalize transition ${
                drawingSettings.mode === mode
                  ? "border-blue-300/30 bg-blue-600 text-white"
                  : "border-white/10 bg-[#05080D]/50 text-[#A9B4C3] hover:text-white"
              }`}
              onClick={() => void updateDrawingSetting("mode", mode)}
            >
              {mode}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          <RangeControl
            label="Point Spacing"
            value={drawingSettings.pointSpacing}
            min={2}
            max={16}
            onChange={(value) => void updateDrawingSetting("pointSpacing", value)}
          />
          <RangeControl
            label="Speed"
            value={drawingSettings.speed}
            min={1}
            max={100}
            onChange={(value) => void updateDrawingSetting("speed", value)}
          />
          <RangeControl
            label="Delay"
            value={drawingSettings.delayBetweenPoints}
            min={0}
            max={20}
            suffix=" ms"
            onChange={(value) => void updateDrawingSetting("delayBetweenPoints", value)}
          />
          <RangeControl
            label="Smoothing"
            value={drawingSettings.smoothing}
            min={0}
            max={100}
            onChange={(value) => void updateDrawingSetting("smoothing", value)}
          />
          <RangeControl
            label="Repeat"
            value={drawingSettings.repeatCount}
            min={1}
            max={5}
            onChange={(value) => void updateDrawingSetting("repeatCount", value)}
          />
          <RangeControl
            label="Contour Detail"
            value={drawingSettings.contourDetail}
            min={10}
            max={100}
            onChange={(value) => void updateDrawingSetting("contourDetail", value)}
          />
          <RangeControl
            label="Skip Details"
            value={drawingSettings.skippedSmallDetails}
            min={0}
            max={80}
            onChange={(value) => void updateDrawingSetting("skippedSmallDetails", value)}
          />
        </div>

        <div className="mt-5 rounded-lg border border-white/10 bg-[#05080D]/38 p-3">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#A9B4C3]">
            <ShieldAlert size={16} className="text-cyan-200" />
            Safety
          </div>
          <div className="space-y-2">
            <ToggleRow
              label="Stop on mouse movement"
              checked={safetySettings.stopOnMouseMovement}
              onChange={() => updateSafetySetting("stopOnMouseMovement", !safetySettings.stopOnMouseMovement)}
            />
            <ToggleRow
              label="Stop on focus loss"
              checked={safetySettings.stopOnFocusLoss}
              onChange={() => updateSafetySetting("stopOnFocusLoss", !safetySettings.stopOnFocusLoss)}
            />
            <ToggleRow
              label="Stop on window change"
              checked={safetySettings.stopIfTargetWindowChanges}
              onChange={() => updateSafetySetting("stopIfTargetWindowChanges", !safetySettings.stopIfTargetWindowChanges)}
            />
            <ToggleRow
              label="Stop on invalid region"
              checked={safetySettings.stopIfRegionInvalid}
              onChange={() => updateSafetySetting("stopIfRegionInvalid", !safetySettings.stopIfRegionInvalid)}
            />
            <ToggleRow
              label="Stop on outside click"
              checked={safetySettings.stopIfClickOutsideRegion}
              onChange={() => updateSafetySetting("stopIfClickOutsideRegion", !safetySettings.stopIfClickOutsideRegion)}
            />
            <div className="pt-2">
              <RangeControl
                label="Mouse Tolerance"
                value={safetySettings.mouseMovementTolerance}
                min={8}
                max={60}
                suffix=" px"
                onChange={(value) => updateSafetySetting("mouseMovementTolerance", value)}
              />
            </div>
          </div>
        </div>
      </Section>
    </aside>
  );
}
