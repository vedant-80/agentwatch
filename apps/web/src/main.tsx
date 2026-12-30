import { createRoot } from "react-dom/client";
import { storeOrigin } from "../../../local-servers";
import "./style.css";

function Shell() {
  return (
    <>
      <header>
        <strong>AgentWatch</strong>
        <span>Human mode</span>
        <a href={storeOrigin} target="_blank" rel="noopener noreferrer">
          Open store ↗
        </a>
      </header>
      <iframe title="Shopping environment" src={storeOrigin} />
    </>
  );
}

createRoot(document.getElementById("root")!).render(<Shell />);
