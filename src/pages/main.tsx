import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { PagesApp } from "@/pages/PagesApp";
import "../styles.css";

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <PagesApp />
    </StrictMode>,
  );
}
