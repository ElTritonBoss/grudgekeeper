import { useTheme } from "../context/ThemeContext";
import { VICTORY_COLORS } from "../utils/constants";
import { COOP_COLOR, isRunning } from "../utils/coop";

const day = (at) => new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

// Every coop campaign, running or over. Shown on the Statistics page, apart from the solo numbers.
export default function CoopHistory({ coop, campaigns, onOpen, onResume, onRemove }) {
    const t = useTheme();
    if (!coop.length) return null;
    const btn = (color) => ({ fontSize: 11, padding: "4px 11px", borderRadius: 5, cursor: "pointer", fontFamily: "inherit", background: "transparent", border: `1px solid ${color}60`, color });

    return (
        <div style={{ background: t.bg3, border: `1px solid ${COOP_COLOR}40`, borderRadius: 10, padding: "18px 20px", marginBottom: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                <span style={{ fontSize: 10, color: COOP_COLOR, letterSpacing: 2, textTransform: "uppercase" }}>👥 Coop campaigns</span>
                <span style={{ fontSize: 11, color: t.text4 }}>Not counted in any of the solo numbers on this page</span>
            </div>
            {[...coop].sort((a, b) => b.startedAt - a.startedAt).map((c) => {
                const camp = campaigns.find((x) => x.lordId === c.lordId);
                const running = isRunning(c);
                return (
                    <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "9px 0", borderTop: `1px solid ${t.border}` }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <span style={{ fontSize: 14, color: t.text1 }}>{camp?.lord ?? c.lordId}</span>
                            <span style={{ fontSize: 11, color: t.text4, marginLeft: 8 }}>{camp?.faction}{c.partners && ` · with ${c.partners}`}</span>
                        </div>
                        {c.kills != null && <span style={{ fontSize: 11, color: "#f97316" }}>⚔ {c.kills}</span>}
                        <span style={{ fontSize: 11, color: running ? COOP_COLOR : c.done ? VICTORY_COLORS[c.victory] : t.text4 }}>{running ? "▶ In progress" : c.done ? `🏆 ${c.victory}` : "Ended early"}</span>
                        <span style={{ fontSize: 11, color: t.text4, width: 190, textAlign: "right" }}>{day(c.startedAt)}{c.endedAt ? ` – ${day(c.endedAt)}` : ""}</span>
                        <button onClick={() => (running ? onOpen(c.id) : onResume(c.id))} style={btn(COOP_COLOR)}>{running ? "Open" : "Resume"}</button>
                        <button onClick={() => { if (window.confirm(`Delete this ${camp?.lord ?? ""} coop campaign and its session log?`)) onRemove(c.id); }} title="Delete this coop campaign" style={btn("#ef4444")}>✕</button>
                    </div>
                );
            })}
        </div>
    );
}
