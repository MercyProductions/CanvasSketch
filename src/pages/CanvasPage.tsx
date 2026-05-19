import { DrawingSourcePanel } from "../components/DrawingSourcePanel";
import { QuickImportBar } from "../components/QuickImportBar";
import { RegionPreview } from "../components/RegionPreview";

export function CanvasPage() {
  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <QuickImportBar />
      <div className="min-h-0 flex-1">
        <RegionPreview />
      </div>
      <DrawingSourcePanel />
    </div>
  );
}
