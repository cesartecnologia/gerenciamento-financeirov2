import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "@fontsource-variable/inter/index.css";
import "./styles.css";
const root = createRoot(document.getElementById("root"));
const demo = import.meta.env.DEV || import.meta.env.MODE !== "production";
(demo ? import("./demo") : import("./live"))
  .then((api) => root.render(<App api={api} demo={demo} />))
  .catch(() => root.render("Falha ao iniciar. Recarregue a página."));
