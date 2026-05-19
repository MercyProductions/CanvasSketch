import { Check, Cloud, Copy, ShieldCheck } from "lucide-react";

const profiles = [
  { name: "Canvas Assist", target: "Manual browser region", status: "Active" },
  { name: "Scribble Outline", target: "Browser game area", status: "Ready" },
  { name: "Transparent PNG", target: "Alpha-safe tracing", status: "Ready" }
];

export function ProfilesPage() {
  return (
    <div className="glass-panel h-full overflow-hidden rounded-lg p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Profiles</h2>
          <div className="mt-1 text-sm text-[#687487]">Local drawing presets</div>
        </div>
        <button className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-slate-950/45 px-4 text-sm font-semibold text-slate-100 transition hover:border-blue-300/25">
          <Copy size={16} />
          Duplicate
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {profiles.map((profile) => (
          <div key={profile.name} className="rounded-lg border border-white/10 bg-[#05080D]/50 p-5">
            <div className="mb-5 flex items-center justify-between">
              <div className="grid h-10 w-10 place-items-center rounded-lg border border-blue-300/20 bg-blue-500/10 text-blue-200">
                <ShieldCheck size={20} />
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-[#A9B4C3]">
                {profile.status === "Active" ? <Check size={13} className="text-emerald-300" /> : <Cloud size={13} />}
                {profile.status}
              </span>
            </div>
            <div className="font-semibold text-white">{profile.name}</div>
            <div className="mt-2 text-sm text-[#A9B4C3]">{profile.target}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
