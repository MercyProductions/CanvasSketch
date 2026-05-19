import { AnimatePresence, motion } from "framer-motion";
import { Brush, Clock3, History, Radio, Settings, UserRound } from "lucide-react";
import { useCanvasStore } from "../store/canvasStore";
import type { NavigationKey } from "../types/canvas";

const navItems: Array<{ key: NavigationKey; label: string; icon: typeof Brush }> = [
  { key: "canvas", label: "Canvas", icon: Brush },
  { key: "profiles", label: "Profiles", icon: UserRound },
  { key: "recorder", label: "Recorder", icon: Radio },
  { key: "history", label: "History", icon: History },
  { key: "settings", label: "Settings", icon: Settings }
];

export function Sidebar() {
  const activeNav = useCanvasStore((state) => state.activeNav);
  const setActiveNav = useCanvasStore((state) => state.setActiveNav);
  const activeProfile = useCanvasStore((state) => state.activeProfile);
  const engineStatus = useCanvasStore((state) => state.engineStatus);

  const statusLabel = engineStatus === "running" ? "Active" : engineStatus === "paused" ? "Paused" : "Ready";

  return (
    <aside className="flex w-[224px] shrink-0 flex-col border-r border-white/10 bg-[#060B12] px-4 py-6">
      <div className="mb-9 flex flex-col items-center">
        <div className="aegis-logo mb-3">
          <div className="aegis-logo-core" />
        </div>
        <div className="text-lg font-bold tracking-tight text-white">AEGIS</div>
        <div className="mt-1 text-sm font-semibold text-slate-100">Aegis Canvas</div>
        <div className="mt-2 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-[#687487]">
          v1.0.0
        </div>
      </div>

      <nav className="space-y-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = item.key === activeNav;

          return (
            <button
              key={item.key}
              className={`relative flex h-[52px] w-full items-center gap-4 overflow-hidden rounded-lg px-4 text-left text-sm font-semibold transition ${
                active ? "text-white" : "text-[#A9B4C3] hover:bg-white/[0.04] hover:text-slate-100"
              }`}
              onClick={() => setActiveNav(item.key)}
            >
              <AnimatePresence>
                {active ? (
                  <motion.span
                    layoutId="sidebar-active"
                    className="absolute inset-0 rounded-lg bg-gradient-to-r from-blue-700 to-blue-500/80 shadow-[0_0_26px_rgba(59,130,246,0.24)]"
                    transition={{ type: "spring", stiffness: 420, damping: 36 }}
                  />
                ) : null}
              </AnimatePresence>
              <Icon size={20} className="relative z-10" />
              <span className="relative z-10">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="mt-auto">
        <div className="mb-4 h-px bg-white/10" />
        <div className="mb-3 text-xs uppercase tracking-wide text-[#687487]">Active Profile</div>
        <div className="rounded-lg border border-white/10 bg-[#0B1420] p-4 shadow-[0_18px_50px_rgba(0,0,0,0.18)]">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-lg border border-blue-400/20 bg-blue-500/10 text-blue-300">
              <Clock3 size={20} />
            </div>
            <div className="min-w-0">
              <div className="truncate font-semibold text-white">{activeProfile.name}</div>
              <div className="mt-1 flex items-center gap-3 text-xs text-[#A9B4C3]">
                <span>{activeProfile.version}</span>
                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                  {statusLabel}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
