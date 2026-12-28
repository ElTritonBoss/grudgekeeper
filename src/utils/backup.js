import { load, SAVED_EVENT } from "../hooks/usePersist";
import { PROGRESS_KEY } from "./progress";
import { RUNS_KEY } from "./runs";
import { COOP_KEY } from "./coop";

const BACKUPS_URL = "/local/backups";
const PREFIX = "tww3_";
// Game text rebuilt from your own install; big, and no loss if it's gone.
const SKIP = ["tww3_unitLore", "tww3_lordDetails"];
const AFTER_CHANGE = 3000;

// Everything the app has saved: { key: value }.
export function snapshot() {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key.startsWith(PREFIX) && !SKIP.includes(key)) data[key] = load(key, null);
    }
    return data;
}

const size = (v) => (v && typeof v === "object" ? Object.keys(v).length : 0);

function summarise(data) {
    return {
        won: Object.values(data[PROGRESS_KEY] ?? {}).filter((p) => p?.done).length,
        runs: size(data[RUNS_KEY]) + size(data[COOP_KEY]),
        log: Object.entries(data.tww3_sessionLog ?? {}).filter(([k]) => /^(run|coop)_/.test(k)).reduce((n, [, l]) => n + size(l), 0),
        active: data.tww3_activeCampaign ?? null,
    };
}

// Whether there is anything worth keeping. An empty app never overwrites a backup.
export const hasData = (data) => ["tww3_checked", PROGRESS_KEY, RUNS_KEY, COOP_KEY, "tww3_sessionLog", "tww3_customList", "tww3_notes", "tww3_ownedDlc", "tww3_achievements"].some((k) => size(data[k]) > 0);

async function call(path = "", options) {
    const res = await fetch(`${BACKUPS_URL}${path}`, { cache: "no-store", ...options });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error ?? res.status);
    return body;
}

export const listBackups = () => call();
export const readBackup = (name) => call(`/${encodeURIComponent(name)}`);

export async function saveBackup(kind = "daily") {
    const data = snapshot();
    if (!hasData(data)) return null;
    return call("", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, summary: summarise(data), data }) });
}

// Saves today's backup now and again shortly after each change. Returns a function that stops it.
export function startAutoBackup(onResult) {
    let timer = null;
    const run = () => { timer = null; saveBackup().then(() => onResult(null), (e) => onResult(e)); };
    const later = () => { clearTimeout(timer); timer = setTimeout(run, AFTER_CHANGE); };
    later();
    window.addEventListener(SAVED_EVENT, later);
    return () => { clearTimeout(timer); window.removeEventListener(SAVED_EVENT, later); };
}

export function parseBackup(text) {
    let backup;
    try { backup = JSON.parse(text); } catch { throw new Error("That file isn't a Grudgekeeper backup."); }
    if (backup?.format !== "grudgekeeper-backup" || !backup.data || typeof backup.data !== "object") throw new Error("That file isn't a Grudgekeeper backup.");
    return backup;
}

// Puts a backup back, after keeping a copy of what is there now, and restarts the app on it.
export async function restore(backup) {
    const now = snapshot();
    if (hasData(now)) await saveBackup("before-restore");
    Object.keys(now).forEach((k) => localStorage.removeItem(k));
    Object.entries(backup.data).forEach(([k, v]) => { if (k.startsWith(PREFIX) && !SKIP.includes(k)) localStorage.setItem(k, JSON.stringify(v)); });
    window.location.reload();
}

export function exportBackup() {
    const data = snapshot();
    const text = JSON.stringify({ format: "grudgekeeper-backup", version: 1, savedAt: Date.now(), summary: summarise(data), data }, null, 1);
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    link.download = `grudgekeeper-export-${new Date().toLocaleDateString("en-CA")}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}
