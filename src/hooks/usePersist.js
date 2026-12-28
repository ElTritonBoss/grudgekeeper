import { useCallback, useRef, useState } from "react";

// Fired after every save, so the automatic backup knows something changed.
export const SAVED_EVENT = "grudgekeeper-saved";

export const load = (key, fallback) => {
    try {
        const value = localStorage.getItem(key);
        return value !== null ? JSON.parse(value) : fallback;
    } catch {
        return fallback;
    }
};

export const save = (key, value) => {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        window.dispatchEvent(new Event(SAVED_EVENT));
    } catch { /* storage full or blocked: keep running on what's in memory */ }
};

export default function usePersist(key, initialValue) {

    const [value, setValue] = useState(() => load(key, initialValue));
    // The newest value, so two updates in one click both count.
    const latest = useRef(value);

    const set = useCallback((updater) => {
        const next = typeof updater === "function" ? updater(latest.current) : updater;
        latest.current = next;
        save(key, next);
        setValue(next);
    }, [key]);

    return [value, set];
}
