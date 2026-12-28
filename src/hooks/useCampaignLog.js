import { useEffect, useRef, useState } from "react";
import { parseCampaignLog } from "../utils/campaignLog";

const POLL_MS = 4000;

// Watches the campaign logs written by the logger mod. `choose` gets the list of logs (newest
// first) and returns the id to read, or null for none; left out, the most recently played campaign
// is read. It is re-read while it changes (i.e. while the game is running).
//   choiceKey  changes whenever `choose` would answer differently
export function useCampaignLog(choose, choiceKey = "") {
    const [campaigns, setCampaigns] = useState([]);
    const [log, setLog] = useState(null);
    const [status, setStatus] = useState("loading"); // loading | none | ready | unavailable
    const lastRead = useRef(null);
    const chooser = useRef(choose);
    chooser.current = choose;

    useEffect(() => {
        let cancelled = false;

        async function poll() {
            try {
                const res = await fetch("/local/campaign-logs", { cache: "no-store" });
                if (!res.ok) throw new Error(String(res.status));
                const list = await res.json();
                if (cancelled) return;
                setCampaigns(list);
                const id = chooser.current ? chooser.current(list) : list[0]?.id;
                const pick = list.find((c) => c.id === id);
                if (!pick) { setLog(null); setStatus("none"); lastRead.current = null; return; }
                const stamp = `${pick.id}:${pick.modified}:${pick.size}`;
                if (lastRead.current === stamp) return;
                const text = await fetch(`/local/campaign-logs/${encodeURIComponent(pick.id)}`, { cache: "no-store" }).then((r) => r.text());
                if (cancelled) return;
                lastRead.current = stamp;
                setLog({ ...parseCampaignLog(text), id: pick.id, modified: pick.modified });
                setStatus("ready");
            } catch (_) {
                if (!cancelled) setStatus("unavailable");
            }
        }

        poll();
        const timer = setInterval(poll, POLL_MS);
        return () => { cancelled = true; clearInterval(timer); };
    }, [choiceKey]);

    return { log, campaigns, status };
}
