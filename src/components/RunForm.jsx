import { useState } from "react";
import { useTheme } from "../context/ThemeContext";
import { VICTORIES, VICTORY_COLORS } from "../utils/constants";
import { Btn, Label, Modal, fieldStyle } from "./ui";

// Dates are typed as yyyy-mm-dd in local time; noon keeps them on the same day everywhere.
const toInput = (at) => {
    if (!at) return "";
    const d = new Date(at);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
// An unchanged date keeps its exact time.
const fromInput = (text, old) => (!text ? null : text === toInput(old) ? old : new Date(`${text}T12:00:00`).getTime());

// Add a campaign to the history by hand, or correct one. `run` is null for a new one.
export default function RunForm({ run, campaigns, onSave, onClose }) {
    const t = useTheme();
    const [f, setF] = useState({
        lordId: run?.lordId ?? "", result: run ? run.result : "won", victory: run?.victory ?? "Short",
        turn: run?.turn ?? "", kills: run?.kills ?? "", note: run?.note ?? "", partners: run?.partners ?? "",
        startedAt: toInput(run?.startedAt), endedAt: toInput(run?.endedAt),
    });
    const set = (key) => (e) => setF((p) => ({ ...p, [key]: e.target.value }));
    const field = fieldStyle(t);
    const running = run && !run.result;
    const backwards = f.startedAt && f.endedAt && f.endedAt < f.startedAt;

    const save = () => {
        const changes = {
            result: f.result, victory: f.result === "won" ? f.victory : null,
            turn: Number(f.turn) || null, kills: f.kills === "" ? null : Number(f.kills), note: f.note.trim(),
            startedAt: fromInput(f.startedAt, run?.startedAt), endedAt: running ? null : fromInput(f.endedAt, run?.endedAt),
        };
        // A coop campaign without an end date counts as still running.
        if (run?.coop) { changes.partners = f.partners.trim(); if (!running) changes.endedAt ??= run.endedAt; changes.startedAt ??= run.startedAt; }
        onSave(run ? changes : { ...changes, lordId: f.lordId });
        onClose();
    };

    return (
        <Modal onClose={onClose} width={520}>
            <div className="gk-title" style={{ fontSize: 20, color: t.text1, marginBottom: 18 }}>{run ? "Edit this campaign" : "Add a past campaign"}</div>
            {!run && (
                <div style={{ marginBottom: 14 }}>
                    <Label>Lord</Label>
                    <select autoFocus value={f.lordId} onChange={set("lordId")} style={{ ...field, width: "100%" }}>
                        <option value="">Choose a lord…</option>
                        {campaigns.map((c) => <option key={c.lordId} value={c.lordId}>{c.faction} · {c.lord}</option>)}
                    </select>
                </div>
            )}
            {!running && (
                <div style={{ marginBottom: 14 }}>
                    <Label>How it ended</Label>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        {VICTORIES.map((v) => <Btn key={v} color={VICTORY_COLORS[v]} filled={f.result === "won" && f.victory === v} style={{ opacity: f.result === "won" && f.victory === v ? 1 : 0.55 }} onClick={() => setF((p) => ({ ...p, result: "won", victory: v }))}>🏆 {v}</Btn>)}
                        <Btn color={t.text2} filled={f.result === "ended"} style={{ opacity: f.result === "ended" ? 1 : 0.55 }} onClick={() => setF((p) => ({ ...p, result: "ended" }))}>Ended early</Btn>
                    </div>
                </div>
            )}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
                <label><Label>Turn reached</Label><input type="number" min="1" value={f.turn} onChange={set("turn")} style={{ ...field, width: "100%" }} /></label>
                <label><Label>Lords slain</Label><input type="number" min="0" value={f.kills} onChange={set("kills")} style={{ ...field, width: "100%" }} /></label>
                <label><Label>Started</Label><input type="date" value={f.startedAt} onChange={set("startedAt")} style={{ ...field, width: "100%", colorScheme: t.name }} /></label>
                {!running && <label><Label>Finished</Label><input type="date" value={f.endedAt} onChange={set("endedAt")} style={{ ...field, width: "100%", colorScheme: t.name }} /></label>}
            </div>
            {run?.coop && <label style={{ display: "block", marginBottom: 14 }}><Label>Played with</Label><input value={f.partners} onChange={set("partners")} style={{ ...field, width: "100%" }} /></label>}
            <label style={{ display: "block", marginBottom: 18 }}><Label>Note</Label><textarea rows={3} value={f.note} onChange={set("note")} placeholder="What do you want to remember about it?" style={{ ...field, width: "100%", resize: "vertical", lineHeight: 1.5 }} /></label>
            {backwards && <div style={{ fontSize: 12, color: "#ef4444", marginBottom: 12 }}>It can't finish before it started.</div>}
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                <Btn onClick={onClose}>Cancel</Btn>
                <Btn color={t.accent} filled disabled={!f.lordId || !!backwards} onClick={save}>{run ? "Save" : "Add it"}</Btn>
            </div>
        </Modal>
    );
}
