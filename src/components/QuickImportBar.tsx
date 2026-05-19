import { CircleDot, FileImage, Link2, ListPlus, Maximize2, Minimize2, Sparkles, Wand2 } from "lucide-react";
import { useRef } from "react";
import { templatePacks } from "../services/drawingLibrary";
import { drawingProfiles } from "../services/drawingPresets";
import { useCanvasStore } from "../store/canvasStore";

export function QuickImportBar() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const sourceUrl = useCanvasStore((state) => state.sourceUrl);
  const promptText = useCanvasStore((state) => state.promptText);
  const drawingQueue = useCanvasStore((state) => state.drawingQueue);
  const selectedQueueId = useCanvasStore((state) => state.selectedQueueId);
  const activeDrawingProfileKey = useCanvasStore((state) => state.activeDrawingProfileKey);
  const drawingSettings = useCanvasStore((state) => state.drawingSettings);
  const setSourceUrl = useCanvasStore((state) => state.setSourceUrl);
  const setPromptText = useCanvasStore((state) => state.setPromptText);
  const loadUrlImage = useCanvasStore((state) => state.loadUrlImage);
  const loadLocalImage = useCanvasStore((state) => state.loadLocalImage);
  const loadPromptDrawing = useCanvasStore((state) => state.loadPromptDrawing);
  const selectQueueItem = useCanvasStore((state) => state.selectQueueItem);
  const applyDrawingProfile = useCanvasStore((state) => state.applyDrawingProfile);
  const updateDrawingSetting = useCanvasStore((state) => state.updateDrawingSetting);
  const makeItFaster = useCanvasStore((state) => state.makeItFaster);
  const makeItCleaner = useCanvasStore((state) => state.makeItCleaner);
  const makeRegionLarger = useCanvasStore((state) => state.makeRegionLarger);
  const makeRegionSmaller = useCanvasStore((state) => state.makeRegionSmaller);
  const reduceDetails = useCanvasStore((state) => state.reduceDetails);
  const toggleOutlineOnly = useCanvasStore((state) => state.toggleOutlineOnly);

  return (
    <section className="glass-panel rounded-lg p-3">
      <div className="mb-3 flex flex-wrap gap-2">
        {drawingProfiles.map((profile) => (
          <button
            key={profile.key}
            className={`h-8 rounded-md border px-3 text-xs font-semibold transition ${
              activeDrawingProfileKey === profile.key
                ? "border-blue-300/30 bg-blue-600 text-white"
                : "border-white/10 bg-[#05080D]/55 text-[#A9B4C3] hover:border-cyan-300/25 hover:text-white"
            }`}
            onClick={() => void applyDrawingProfile(profile.key)}
          >
            {profile.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Link2 size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#687487]" />
          <input
            value={sourceUrl}
            onChange={(event) => setSourceUrl(event.target.value)}
            placeholder="Paste URL"
            className="h-10 w-full rounded-lg border border-white/10 bg-[#05080D]/80 pl-9 pr-3 text-sm text-white outline-none transition placeholder:text-[#687487] focus:border-cyan-300/40"
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                void loadUrlImage();
              }
            }}
          />
        </div>
        <button
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-blue-300/25 bg-blue-600 px-3 text-sm font-semibold text-white transition hover:bg-blue-500"
          onClick={() => void loadUrlImage()}
        >
          Load
        </button>
        <button
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-slate-950/45 px-3 text-sm font-semibold text-slate-100 transition hover:border-blue-300/25"
          onClick={() => inputRef.current?.click()}
        >
          <FileImage size={16} />
          Upload
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/bmp"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) {
              void loadLocalImage(file);
            }
          }}
        />

        <div className="relative min-w-[190px] flex-1">
          <Sparkles size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#687487]" />
          <input
            value={promptText}
            onChange={(event) => setPromptText(event.target.value)}
            placeholder="Type prompt"
            className="h-10 w-full rounded-lg border border-white/10 bg-[#05080D]/80 pl-9 pr-3 text-sm text-white outline-none transition placeholder:text-[#687487] focus:border-cyan-300/40"
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                void loadPromptDrawing();
              }
            }}
          />
        </div>
        <select
          className="h-10 max-w-40 rounded-lg border border-white/10 bg-[#05080D]/80 px-3 text-sm font-semibold text-[#A9B4C3] outline-none transition focus:border-cyan-300/40"
          value=""
          onChange={(event) => {
            if (event.target.value) {
              void loadPromptDrawing(event.target.value);
            }
          }}
        >
          <option value="">Library</option>
          {templatePacks.map((pack) => (
            <optgroup key={pack.key} label={pack.label}>
              {pack.items.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <select
          className="h-10 max-w-44 rounded-lg border border-white/10 bg-[#05080D]/80 px-3 text-sm font-semibold text-[#A9B4C3] outline-none transition focus:border-cyan-300/40"
          value={selectedQueueId}
          onChange={(event) => void selectQueueItem(event.target.value)}
        >
          <option value="">Queue</option>
          {drawingQueue.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
        <button
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-cyan-300/24 bg-cyan-400/10 px-3 text-sm font-semibold text-cyan-100 transition hover:border-cyan-200/40"
          onClick={() => void makeItFaster()}
          title="Increase speed and reduce detail"
        >
          <Wand2 size={15} />
          Faster
        </button>
        <button
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-slate-950/45 px-3 text-sm font-semibold text-slate-100 transition hover:border-cyan-300/25"
          onClick={() => void makeItCleaner()}
          title="Smooth the plan and keep more detail"
        >
          <ListPlus size={15} />
          Cleaner
        </button>
        <button
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-slate-950/45 px-3 text-sm font-semibold text-slate-100 transition hover:border-cyan-300/25"
          onClick={() => void makeRegionLarger()}
          title="Increase target region size"
        >
          <Maximize2 size={15} />
          Larger
        </button>
        <button
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-slate-950/45 px-3 text-sm font-semibold text-slate-100 transition hover:border-cyan-300/25"
          onClick={() => void makeRegionSmaller()}
          title="Decrease target region size"
        >
          <Minimize2 size={15} />
          Smaller
        </button>
        <button
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-slate-950/45 px-3 text-sm font-semibold text-slate-100 transition hover:border-cyan-300/25"
          onClick={() => void toggleOutlineOnly()}
          title="Toggle outline-only drawing"
        >
          <CircleDot size={15} />
          Outline
        </button>
        <button
          className="inline-flex h-10 items-center rounded-lg border border-white/10 bg-slate-950/45 px-3 text-sm font-semibold text-slate-100 transition hover:border-cyan-300/25"
          onClick={() => void reduceDetails()}
          title="Remove small details from the current plan"
        >
          Less detail
        </button>
        <button
          className={`inline-flex h-10 items-center rounded-lg border px-3 text-sm font-semibold transition ${
            drawingSettings.practiceMode
              ? "border-emerald-300/25 bg-emerald-400/10 text-emerald-100"
              : "border-white/10 bg-slate-950/45 text-slate-100 hover:border-cyan-300/25"
          }`}
          onClick={() => void updateDrawingSetting("practiceMode", !drawingSettings.practiceMode)}
          title="Run Start in preview mode without real mouse movement"
        >
          Practice
        </button>
      </div>
    </section>
  );
}
