import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/dm-sans";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { boot } from "./api/auth";
import App from "./App";
import "./index.css";

// A saved sign-in to the real backend needs its data fetched again after a page reload.
void boot();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
