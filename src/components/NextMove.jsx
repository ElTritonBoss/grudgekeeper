import { useState } from "react";
import { useTheme } from "../context/ThemeContext";
import { lastSession } from "../utils/campaignLog";
import { Label, Btn, fieldStyle } from "./ui";

const RED = "#d8604a", GREEN = "#7ac050";

function ago(at) {
    const midnight = (d) => new Date(d).setHours(0, 0, 0, 0);
    const days = Math.round((midnight(Date.now()) - midnight(at)) / 86400000);
    return days <= 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`;
}

function some(names, max = 3) {
    return names.length > max ? `${names.slice(0, max).join(", ")} and ${names.length - max} more` : names.join(", ");
}

// Where you left off: a note to yourself on the left, what happened last time on the right.
//   next      { text, turn, at } or null
//   log       the campaign's chronicle, if it has one; otherwise the session log is used
export default function NextMove({ next, onSave, log, entries, turn, challenges = [], color }) {
    const t = useTheme();
    const [draft, setDraft] = useState(null); // text while editing, else null
    const save = () => {
        const text = draft.trim();
        onSave(text ? { text, turn: turn ?? null, at: Date.now() } : null);
        setDraft(null);
    };
    const session = lastSession(log);
    const lines = session && [
        (session.won > 0 || session.lost > 0) && ["⚔", `${session.won} ${session.won === 1 ? "battle" : "battles"} won${session.lost ? `, ${session.lost} lost` : ""}`, session.lost > session.won ? RED : GREEN],
        session.taken.length > 0 && ["🏰", `Took ${some(session.taken)}`],
        session.lostRegions.length > 0 && ["🔥", `Lost ${some(session.lostRegions)}`, RED],
        session.joined.length > 0 && ["🤝", `Confederated ${some(session.joined)}`],
        session.fallen.length > 0 && ["✚", `${some(session.fallen)} went down`, RED],
    ].filter(Boolean);
    const last = entries[0];

    return (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.25fr) minmax(0, 1fr)", borderRadius: 11, border: `1px solid ${color}60`, background: `linear-gradient(90deg, ${color}20, transparent), ${t.bg2}`, marginBottom: 18 }}>
            <div style={{ padding: "14px 18px" }}>
                <Label color={color}>📌 Your next move</Label>
                {draft == null ? (
                    <div onClick={() => setDraft(next?.text ?? "")} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); setDraft(next?.text ?? ""); } }} title="Click to change" style={{ cursor: "pointer" }}>
                        <div style={{ fontSize: next ? 15.5 : 13, color: next ? t.text1 : t.text4, fontStyle: next ? "normal" : "italic", lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{next?.text ?? "Before you stop playing, write down what you were about to do. Click here."}</div>
                        {next && <div style={{ fontSize: 11, color: t.text4, marginTop: 5 }}>Written {next.turn ? `on turn ${next.turn}, ` : ""}{ago(next.at)} · click to change</div>}
                    </div>
                ) : (
                    <div>
                        <textarea autoFocus rows={2} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="e.g. Siege Zharr-Naggrund once the second army arrives"
                            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); save(); } if (e.key === "Escape") setDraft(null); }}
                            style={{ ...fieldStyle(t), width: "100%", resize: "vertical", lineHeight: 1.5, marginBottom: 8 }} />
                        <div style={{ display: "flex", gap: 8 }}>
                            <Btn color={color} filled onClick={save}>Save</Btn>
                            {next && <Btn onClick={() => { onSave(null); setDraft(null); }}>Done, clear it</Btn>}
                            <Btn onClick={() => setDraft(null)}>Cancel</Btn>
                        </div>
                    </div>
                )}
                {challenges.length > 0 && (
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
                        {challenges.map((c) => <span key={c.id} title={c.note} style={{ fontSize: 11, padding: "2px 10px", borderRadius: 12, border: `1px solid ${color}50`, color: t.text2 }}>{c.icon} {c.title}</span>)}
                    </div>
                )}
            </div>
            <div style={{ padding: "14px 18px", borderLeft: `1px solid ${t.border}` }}>
                <Label>Last session{session ? ` · ${session.fromTurn === session.toTurn ? `turn ${session.toTurn}` : `turns ${session.fromTurn} to ${session.toTurn}`} · ${ago(session.at)}` : last ? ` · ${last.turn != null ? `turn ${last.turn} · ` : ""}${ago(last.at)}` : ""}</Label>
                {session ? (
                    lines.length ? lines.map(([icon, text, c]) => <div key={text} style={{ fontSize: 13, color: c ?? t.text2, lineHeight: 1.65 }}>{icon} {text}</div>)
                        : <div style={{ fontSize: 13, color: t.text3 }}>A quiet one: no battles or settlements changed hands.</div>
                ) : last ? (
                    <div style={{ fontSize: 13, color: t.text2, lineHeight: 1.55, whiteSpace: "pre-wrap", maxHeight: 82, overflowY: "auto" }}>{last.text}</div>
                ) : (
                    <div style={{ fontSize: 13, color: t.text4, fontStyle: "italic", lineHeight: 1.55 }}>Shows up here once there's a chronicle or a session log entry.</div>
                )}
            </div>
        </div>
    );
}
