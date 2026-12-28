import { useState } from "react";
import { useTheme } from "../context/ThemeContext";
import { COOP_COLOR } from "../utils/coop";

// Start button for one lord. Shows what is already running for that lord, or the DLC it needs.
export function StartButton({ camp, activeCampaign, runningCoop, onStart }) {
    const t = useTheme();
    if (!camp) return null;
    const solo = activeCampaign === camp.id;
    const coop = runningCoop.some((c) => c.lordId === camp.lordId);
    if (!camp.owned && !solo && !coop) {
        return <span title={`Needs ${camp.pack}`} style={{ fontSize: 10, color: "#ef4444", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>🔒 {camp.pack}</span>;
    }
    const color = solo ? t.accent : coop ? COOP_COLOR : t.text2;
    return (
        <button onClick={(e) => { e.stopPropagation(); onStart(camp); }} title={`Start ${camp.lord}, solo or coop`} style={{ fontSize: 11, padding: "4px 11px", borderRadius: 5, cursor: "pointer", whiteSpace: "nowrap", fontFamily: "inherit", background: solo || coop ? `${color}20` : "transparent", border: `1px solid ${solo || coop ? color + "70" : t.inputBorder}`, color }}>
            {solo && coop ? "▶ Solo + coop" : solo ? "▶ Active" : coop ? "👥 Coop" : "▷ Start"}
        </button>
    );
}

// Asks how a lord's campaign is being played. Solo replaces the active solo campaign;
// coop runs next to it and never counts towards progress.
export default function StartCampaign({ camp, activeSolo, runningCoop, onSolo, onCoop, onOpen, onClose }) {
    const t = useTheme();
    const [partners, setPartners] = useState("");
    const isSolo = activeSolo?.id === camp.id;
    const coop = runningCoop.find((c) => c.lordId === camp.lordId);

    const card = (color) => ({ flex: 1, display: "flex", flexDirection: "column", textAlign: "left", background: `${color}0c`, border: `1px solid ${color}45`, borderRadius: 11, padding: "16px 18px" });
    const btn = (color) => ({ marginTop: "auto", fontSize: 13, padding: "9px 14px", borderRadius: 8, cursor: "pointer", fontFamily: "inherit", background: `${color}22`, border: `1px solid ${color}80`, color });
    const text = { fontSize: 12, color: t.text3, lineHeight: 1.6, marginBottom: 14 };

    return (
        <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div onClick={(e) => e.stopPropagation()} style={{ background: t.bg2, border: `1px solid ${t.border}`, borderRadius: 14, padding: "28px 32px", width: 600, boxShadow: "0 20px 60px rgba(0,0,0,0.5)", textAlign: "center" }}>
                <div style={{ fontSize: 10, letterSpacing: 4, color: t.text4, textTransform: "uppercase", marginBottom: 6 }}>Start a campaign</div>
                <div className="gk-title" style={{ fontSize: 22, color: t.text1 }}>{camp.lord}</div>
                <div style={{ fontSize: 12, color: t.text3, marginBottom: 20 }}>{camp.faction}</div>
                <div style={{ display: "flex", gap: 14 }}>
                    <div style={card(t.accent)}>
                        <div style={{ fontSize: 15, color: t.text1, marginBottom: 6 }}>⚔ Solo</div>
                        <div style={text}>
                            Counts towards your Roadmap, achievements and statistics.
                            {activeSolo && !isSolo && <span style={{ display: "block", marginTop: 6, color: t.text2 }}>Replaces {activeSolo.lord} as your active solo campaign. The session log is kept.</span>}
                        </div>
                        <button onClick={() => (isSolo ? onOpen(null) : onSolo(camp))} style={btn(t.accent)}>{isSolo ? "▶ Open solo campaign" : "▷ Start solo"}</button>
                    </div>
                    <div style={card(COOP_COLOR)}>
                        <div style={{ fontSize: 15, color: t.text1, marginBottom: 6 }}>👥 Coop</div>
                        <div style={text}>Kept separate. Never counts towards your solo progress{activeSolo ? `, and ${activeSolo.lord} stays active` : ""}.</div>
                        {!coop && <input value={partners} onChange={(e) => setPartners(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") onCoop(camp, partners); }} placeholder="Playing with... (optional)" style={{ fontSize: 13, padding: "8px 10px", borderRadius: 7, background: t.input, border: `1px solid ${t.inputBorder}`, color: t.text1, fontFamily: "inherit", outline: "none", marginBottom: 12 }} />}
                        <button onClick={() => (coop ? onOpen(coop.id) : onCoop(camp, partners))} style={btn(COOP_COLOR)}>{coop ? "👥 Open coop campaign" : "▷ Start coop"}</button>
                    </div>
                </div>
                <button onClick={onClose} style={{ marginTop: 16, fontSize: 12, color: t.text4, background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit" }}>Cancel</button>
            </div>
        </div>
    );
}
