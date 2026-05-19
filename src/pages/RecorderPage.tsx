import { Mic, MousePointerClick, Radio, ScrollText } from "lucide-react";

const items = [
  { icon: MousePointerClick, label: "Freehand capture", value: "Ready later" },
  { icon: Radio, label: "Workflow playback", value: "Prepared" },
  { icon: Mic, label: "Handwriting motion", value: "Prepared" },
  { icon: ScrollText, label: "OCR tracing", value: "Prepared" }
];

export function RecorderPage() {
  return (
    <div className="glass-panel h-full rounded-lg p-6">
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-white">Recorder</h2>
        <div className="mt-1 text-sm text-[#687487]">Capture modules</div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="rounded-lg border border-white/10 bg-[#05080D]/50 p-5">
              <div className="mb-5 grid h-10 w-10 place-items-center rounded-lg border border-cyan-300/20 bg-cyan-400/10 text-cyan-200">
                <Icon size={20} />
              </div>
              <div className="font-semibold text-white">{item.label}</div>
              <div className="mt-2 text-sm text-[#A9B4C3]">{item.value}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
