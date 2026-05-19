import React from "react";
import ReactDOM from "react-dom/client";
import { AppShell } from "./components/AppShell";
import { RegionSelector } from "./components/RegionSelector";
import "./styles/globals.css";

const isRegionSelector = window.location.hash === "#/region-selector";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    {isRegionSelector ? <RegionSelector /> : <AppShell />}
  </React.StrictMode>
);
