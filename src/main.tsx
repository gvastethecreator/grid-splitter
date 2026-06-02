import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "@/App";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import "@/styles/index.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("No se encontró el nodo raíz para montar la aplicación.");
}

createRoot(rootElement).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
