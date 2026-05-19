const SETTINGS_KEYS = [
  "aegis-canvas-history",
  "aegis-canvas-regions",
  "aegis-canvas-region-customApp",
  "aegis-canvas-detection-settings",
  "aegis-canvas-drawing-settings",
  "aegis-canvas-safety-settings",
  "aegis-canvas-active-profile"
];

interface SettingsBackup {
  app: "Aegis Canvas";
  version: 1;
  createdAt: string;
  values: Record<string, string>;
}

export function downloadSettingsBackup() {
  const values = SETTINGS_KEYS.reduce<Record<string, string>>((output, key) => {
    const value = window.localStorage.getItem(key);
    if (value !== null) {
      output[key] = value;
    }

    return output;
  }, {});

  const backup: SettingsBackup = {
    app: "Aegis Canvas",
    version: 1,
    createdAt: new Date().toISOString(),
    values
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "aegis-canvas-settings.json";
  anchor.click();
  URL.revokeObjectURL(url);
}

export function restoreSettingsBackup(file: File) {
  return new Promise<void>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Unable to read settings backup."));
    reader.onload = () => {
      try {
        const backup = JSON.parse(String(reader.result)) as SettingsBackup;
        if (backup.app !== "Aegis Canvas" || backup.version !== 1 || !backup.values) {
          throw new Error("Invalid Aegis Canvas backup.");
        }

        for (const key of SETTINGS_KEYS) {
          const value = backup.values[key];
          if (typeof value === "string") {
            window.localStorage.setItem(key, value);
          }
        }

        resolve();
      } catch (error) {
        reject(error instanceof Error ? error : new Error("Unable to restore settings backup."));
      }
    };
    reader.readAsText(file);
  });
}
