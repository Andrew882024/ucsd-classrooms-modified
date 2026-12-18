import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MapPage } from "./pages/MapPage/MapPage";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MapPage title={document.title} />
  </StrictMode>
);
