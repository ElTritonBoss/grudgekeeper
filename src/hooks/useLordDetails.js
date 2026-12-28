import { useEffect, useState } from "react";

const URL = "/local/lord-details.json";
let cached = null;

// Skills, units, heroes and victory goals built from your own game install
// (scripts/refresh-game-data.ps1), picked up from the app's data folder. The file is a few MB, so
// it is read from disk when a page needs it instead of being kept in localStorage.
export function useLordDetails() {
    const [details, setDetails] = useState(cached);
    useEffect(() => {
        let cancelled = false;
        fetch(URL, { cache: "no-store" })
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (data?.format !== "grudgekeeper-lord-details" || typeof data.lords !== "object") return;
                cached = data;
                if (!cancelled) setDetails(data);
            })
            .catch(() => {});
        return () => { cancelled = true; };
    }, []);
    return details;
}
