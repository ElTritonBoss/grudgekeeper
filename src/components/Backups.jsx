import { useEffect, useRef, useState } from "react";
import { useTheme } from "../context/ThemeContext";
import { exportBackup, hasData, listBackups, parseBackup, readBackup, restore, saveBackup, snapshot } from "../utils/backup";
import { Btn, Label, Modal } from "./ui";

const when = (at) => new Date(at).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const KINDS = { daily: "Automatic", manual: "Saved by you", "before-restore": "Before a restore", earlier: "Before a big change" };

function Row({ backup, campaigns, newest, onRestore }) {
    const t = useTheme();
    const s = backup.summary;
    const active = s?.active && campaigns.find((c) => c.lordId === s.active)?.lord;
    return (
        <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "10px 0", borderTop: `1px solid ${t.border}` }}>
            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, color: t.text1 }}>{when(backup.savedAt)}{newest && <span style={{ fontSize: 10, color: "#4ade80", marginLeft: 8, letterSpacing: 1 }}>NEWEST</span>}</div>
                <div style={{ fontSize: 11.5, color: t.text4 }}>
                    {KINDS[backup.kind]}
                    {backup.broken ? " · can't be read" : s && ` · ${s.won} won · ${s.runs} campaign${s.runs === 1 ? "" : "s"} · ${s.log} log ${s.log === 1 ? "entry" : "entries"}${active ? ` · playing ${active}` : ""}`}
                </div>
            </div>
            <Btn color={t.accent} disabled={backup.broken} onClick={() => onRestore(backup)}>Restore</Btn>
        </div>
    );
}

export default function Backups({ error: autoError, campaigns, onClose }) {
    const t = useTheme();
    const [state, setState] = useState(null); // { folder, backups }
    const [error, setError] = useState(null);
    const [said, setSaid] = useState(null);
    const file = useRef(null);
    const empty = !hasData(snapshot());

    const refresh = () => listBackups().then(setState, (e) => setError(e.message));
    useEffect(() => { refresh(); }, []);

    const attempt = (fn) => async () => {
        setError(null);
        setSaid(null);
        try { await fn(); } catch (e) { setError(e.message); }
    };
    const putBack = async (backup, label) => {
        if (!window.confirm(`Go back to ${label}? Everything you have now is backed up first, so you can undo this.`)) return;
        await restore(backup);
    };

    return (
        <Modal onClose={onClose} width={620}>
            <div className="gk-title" style={{ fontSize: 21, color: t.text1, marginBottom: 6 }}>Backups</div>
            <div style={{ fontSize: 12.5, color: t.text3, lineHeight: 1.6, marginBottom: 14 }}>
                {empty && state?.backups.length > 0
                    ? "Nothing is saved in the app right now, but there are backups on this PC. Pick one to get your campaigns back."
                    : "The app saves a backup every day by itself and keeps it up to date while you play. It keeps the last two weeks, plus one a month for a year."}
            </div>
            {(error || autoError) && <div style={{ fontSize: 12.5, color: "#ef4444", border: "1px solid #ef444460", borderRadius: 8, padding: "9px 12px", marginBottom: 12 }}>{error ?? `The last automatic backup didn't save: ${autoError.message}`}</div>}
            {said && <div style={{ fontSize: 12.5, color: "#4ade80", marginBottom: 12 }}>{said}</div>}

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
                <Btn color={t.accent} filled disabled={empty} onClick={attempt(async () => { await saveBackup("manual"); setSaid("Backup saved."); refresh(); })}>💾 Back up now</Btn>
                <Btn disabled={empty} onClick={exportBackup} title="Save a copy wherever you like, such as another drive">Save a copy elsewhere</Btn>
                <Btn onClick={() => file.current.click()}>Restore from a file</Btn>
                <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => {
                    const picked = e.target.files[0];
                    e.target.value = "";
                    if (picked) attempt(async () => putBack(parseBackup(await picked.text()), picked.name))();
                }} />
            </div>

            <Label>On this PC</Label>
            {!state && !error && <div style={{ fontSize: 12.5, color: t.text4 }}>Looking…</div>}
            {state?.backups.length === 0 && <div style={{ fontSize: 12.5, color: t.text4 }}>None yet. The first one is saved a few seconds after you change something.</div>}
            <div style={{ maxHeight: 330, overflowY: "auto" }}>
                {state?.backups.map((b, i) => <Row key={b.name} backup={b} campaigns={campaigns} newest={i === 0} onRestore={(x) => attempt(async () => putBack(await readBackup(x.name), when(x.savedAt)))()} />)}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 14, borderTop: `1px solid ${t.border}`, paddingTop: 14, marginTop: 6 }}>
                <div style={{ flex: 1, fontSize: 11, color: t.text4, overflowWrap: "anywhere" }}>{state?.folder}</div>
                <Btn onClick={onClose}>Close</Btn>
            </div>
        </Modal>
    );
}
