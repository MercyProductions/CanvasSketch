import { motion } from "framer-motion";
import { useEffect } from "react";
import { CanvasPage } from "../pages/CanvasPage";
import { HistoryPage } from "../pages/HistoryPage";
import { ProfilesPage } from "../pages/ProfilesPage";
import { RecorderPage } from "../pages/RecorderPage";
import { SettingsPage } from "../pages/SettingsPage";
import { subscribeDrawingProgress } from "../services/drawingExecutor";
import { useCanvasStore } from "../store/canvasStore";
import { BottomStatusBar } from "./BottomStatusBar";
import { DetectionPanel } from "./DetectionPanel";
import { Sidebar } from "./Sidebar";
import { TopControls } from "./TopControls";

export function AppShell() {
  const activeNav = useCanvasStore((state) => state.activeNav);
  const refreshScreenSources = useCanvasStore((state) => state.refreshScreenSources);
  const refreshCursor = useCanvasStore((state) => state.refreshCursor);
  const tickRuntime = useCanvasStore((state) => state.tickRuntime);
  const handleDrawingProgress = useCanvasStore((state) => state.handleDrawingProgress);

  useEffect(() => {
    void refreshScreenSources();
    void refreshCursor();
    const unsubscribeProgress = subscribeDrawingProgress(handleDrawingProgress);

    const sourcesTimer = window.setInterval(() => void refreshScreenSources(), 1800);
    const cursorTimer = window.setInterval(() => void refreshCursor(), 180);
    const runtimeTimer = window.setInterval(() => tickRuntime(), 1000);

    return () => {
      window.clearInterval(sourcesTimer);
      window.clearInterval(cursorTimer);
      window.clearInterval(runtimeTimer);
      unsubscribeProgress();
    };
  }, [handleDrawingProgress, refreshCursor, refreshScreenSources, tickRuntime]);

  return (
    <div className="min-h-screen bg-[#05080D] p-px text-[#F4F7FB]">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: "easeOut" }}
        className="app-frame mx-auto flex h-screen max-w-[1600px] overflow-hidden rounded-[18px] border border-white/10 bg-[#05080D] shadow-[0_30px_120px_rgba(0,0,0,0.55)]"
      >
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopControls />
          <main className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_380px] gap-4 px-6 py-5">
            <div className="min-w-0">
              {activeNav === "canvas" ? <CanvasPage /> : null}
              {activeNav === "profiles" ? <ProfilesPage /> : null}
              {activeNav === "recorder" ? <RecorderPage /> : null}
              {activeNav === "history" ? <HistoryPage /> : null}
              {activeNav === "settings" ? <SettingsPage /> : null}
            </div>
            <DetectionPanel />
          </main>
          <BottomStatusBar />
        </div>
      </motion.div>
    </div>
  );
}
