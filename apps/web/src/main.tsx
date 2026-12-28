import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { storeOrigin } from "../../../local-servers";
import { readStoreMessage } from "./bridge";
import "./style.css";

function Shell() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [runId] = useState(() => crypto.randomUUID());
  const [clicks, setClicks] = useState(0);
  const [updates, setUpdates] = useState(0);

  useEffect(() => {
    function receive(event: MessageEvent<unknown>) {
      const message = readStoreMessage(event, frame.current?.contentWindow ?? null, runId);
      if (message?.stream === "browser") setClicks(n => n + 1);
      if (message?.stream === "store") setUpdates(n => n + 1);
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [runId]);

  return (
    <>
      <header>
        <strong>AgentWatch</strong>
        <span>Human mode</span>
        <div className="counts">
          <div>Store clicks <b>{clicks}</b></div>
          <div>Cart updates <b>{updates}</b></div>
        </div>
        <a href={storeOrigin} target="_blank" rel="noopener noreferrer">
          Open store ↗
        </a>
      </header>
      <iframe ref={frame} title="Shopping environment" src={`${storeOrigin}/#run=${runId}`} />
    </>
  );
}

createRoot(document.getElementById("root")!).render(<Shell />);
