import { createRoot } from "react-dom/client";
import { App } from "./App";
import { FixturePage } from "./fixture/FixturePage";
import { parseRoute } from "./routing/route";
import "./style.css";

const isFixture = parseRoute(new URL(window.location.href)).page === "fixture";
createRoot(document.getElementById("root")!).render(isFixture ? <FixturePage /> : <App />);
