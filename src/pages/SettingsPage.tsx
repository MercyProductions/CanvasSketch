import { Cpu, KeyRound, Monitor, Puzzle } from "lucide-react";
import { useRef, useState } from "react";
import { AegisButton } from "../components/aegis/AegisPrimitives";
import { downloadSettingsBackup, restoreSettingsBackup } from "../services/settingsBackup";

const settings = [
  { icon: Monitor, label: "Desktop capture", value: "Electron desktopCapturer" },
  { icon: Cpu, label: "Node side process", value: "Online" },
  { icon: KeyRound, label: "Emergency stop", value: "F8" },
  { icon: Puzzle, label: "Native bridge", value: "Prepared" }
];

export function SettingsPage() {
  const restoreRef = useRef<HTMLInputElement | null>(null);
  const [backupStatus, setBackupStatus] = useState("Settings backup ready");

  return (
    <div className="glass-panel h-full rounded-lg p-6">
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-white">Settings</h2>
        <div className="mt-1 text-sm text-[#687487]">Runtime configuration</div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        {settings.map((item) => {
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
      <div className="mt-4 rounded-lg border border-white/10 bg-[#05080D]/50 p-5">
        <div className="font-semibold text-white">Settings Backup</div>
        <div className="mt-2 text-sm text-[#A9B4C3]">{backupStatus}</div>
        <div className="mt-4 flex gap-2">
          <AegisButton
            tone="cyan"
            onClick={() => {
              downloadSettingsBackup();
              setBackupStatus("Backup exported");
            }}
          >
            Backup
          </AegisButton>
          <AegisButton onClick={() => restoreRef.current?.click()}>
            Restore
          </AegisButton>
          <input
            ref={restoreRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) {
                return;
              }

              void restoreSettingsBackup(file)
                .then(() => setBackupStatus("Backup restored. Restart Aegis Canvas to reload saved state."))
                .catch((error: unknown) =>
                  setBackupStatus(error instanceof Error ? error.message : "Unable to restore settings backup.")
                );
            }}
          />
        </div>
      </div>
    </div>
  );
}
