import { useState } from "react";
import { useTheme } from "../context/ThemeContext";
import { isDone, getVictory, getKills, VICTORIES, VICTORY_COLORS } from "../utils/constants";
import DiffDots from "../components/DiffDots";
import Tag from "../components/Tag";
import PressureBadge from "../components/PressureBadge";
import WarCompass from "../components/WarCompass";

const MODES = [["tiers", "▤ Tiers"], ["compass", "✦ Compass"]];

// mode: "tiers" lists the factions by difficulty, "compass" says where to go next.
export default function RoadmapView({ mode, setMode, roadmap, campaigns, runs, linedUp, setLinedUp, onStart, checked, completeLord, uncompleteLord, setLordKills, activeCampaign, setActiveCampaign, activeTier, setActiveTier }) {
    const t = useTheme();
    const [openEntry, setOpenEntry] = useState(null);
    const [victoryModal, setVictoryModal] = useState(null);
    const [killsModal, setKillsModal] = useState(null);
    const [killInput, setKillInput] = useState(0);

    const tier = roadmap.find((r) => r.tier === activeTier) || roadmap[0];
    if (!tier) return null;

    // The finished lord's campaign is over; the faction card moves on to the next lord.
    const completeWithVictory = (key, victory) => {
        completeLord(key, { victory });
        setVictoryModal(null);
        setKillsModal({ key, lord: victoryModal.lord });
    };

    return (
        <div style={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>

            {victoryModal && (
                <div onClick={() => setVictoryModal(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <div onClick={(e) => e.stopPropagation()} style={{ background: t.bg2, border: `1px solid ${t.border}`, borderRadius: 14, padding: "30px 36px", minWidth: 340, boxShadow: "0 20px 60px rgba(0,0,0,0.5)", textAlign: "center" }}>
                        <div style={{ fontSize: 28, marginBottom: 10 }}>🏆</div>
                        <div style={{ fontSize: 10, letterSpacing: 4, color: t.text4, textTransform: "uppercase", marginBottom: 6 }}>Campaign Complete</div>
                        <div style={{ fontSize: 18, color: t.text1, marginBottom: 4 }}>{victoryModal.faction}</div>
                        <div style={{ fontSize: 13, color: t.text4, marginBottom: 22 }}>Which victory did you achieve?</div>
                        <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
                            {VICTORIES.map(v => (
                                <button key={v} onClick={() => completeWithVictory(victoryModal.key, v)} style={{ fontSize: 13, padding: "10px 20px", borderRadius: 8, cursor: "pointer", background: `${VICTORY_COLORS[v]}18`, border: `1px solid ${VICTORY_COLORS[v]}60`, color: VICTORY_COLORS[v], fontFamily: "inherit", transition: "all 0.15s" }}>{v}</button>
                            ))}
                        </div>
                        <button onClick={() => setVictoryModal(null)} style={{ marginTop: 16, fontSize: 12, color: t.text4, background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit" }}>Cancel</button>
                    </div>
                </div>
            )}

            {killsModal && (
                <div onClick={() => setKillsModal(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <div onClick={(e) => e.stopPropagation()} style={{ background: t.bg2, border: `1px solid ${t.border}`, borderRadius: 14, padding: "30px 36px", minWidth: 340, boxShadow: "0 20px 60px rgba(0,0,0,0.5)", textAlign: "center" }}>
                        <div style={{ fontSize: 28, marginBottom: 10 }}>⚔️</div>
                        <div style={{ fontSize: 10, letterSpacing: 4, color: t.text4, textTransform: "uppercase", marginBottom: 6 }}>Kill Count</div>
                        <div style={{ fontSize: 18, color: t.text1, marginBottom: 4 }}>{killsModal.lord}</div>
                        <div style={{ fontSize: 13, color: t.text4, marginBottom: 18 }}>How many lords did you slay?</div>
                        <input
                            autoFocus
                            type="number"
                            value={killInput || ""}
                            placeholder="0"
                            onChange={(e) => setKillInput(Number(e.target.value))}
                            style={{ fontSize: 22, padding: "10px 16px", borderRadius: 8, border: `1px solid ${t.border}`, background: t.input, color: "#f97316", fontFamily: "inherit", width: "100%", boxSizing: "border-box", textAlign: "center", marginBottom: 18, outline: "none" }}
                        />
                        <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
                            <button onClick={() => { setLordKills(killsModal.key, killInput); setKillInput(0); setKillsModal(null); }} style={{ fontSize: 13, padding: "10px 24px", borderRadius: 8, cursor: "pointer", background: "rgba(249,115,22,0.15)", border: "1px solid rgba(249,115,22,0.5)", color: "#f97316", fontFamily: "inherit" }}>Confirm</button>
                            <button onClick={() => { setKillInput(0); setKillsModal(null); }} style={{ fontSize: 13, padding: "10px 24px", borderRadius: 8, cursor: "pointer", background: "transparent", border: `1px solid ${t.border}`, color: t.text4, fontFamily: "inherit" }}>Skip</button>
                        </div>
                    </div>
                </div>
            )}

            <div style={{ padding: "15px 34px", borderBottom: `1px solid ${t.border}`, display: "flex", alignItems: "center", gap: 14, background: t.topbar, flexShrink: 0 }}>
                {mode === "compass" ? (
                    <div>
                        <div style={{ fontSize: 10, letterSpacing: 4, color: t.text4, textTransform: "uppercase" }}>Where the war goes next</div>
                        <div className="gk-title" style={{ fontSize: 21, color: t.text1, fontWeight: "normal", lineHeight: 1 }}>War Compass</div>
                    </div>
                ) : <>
                <div style={{ width: 36, height: 36, borderRadius: "50%", background: tier.tierBg, border: `1px solid ${tier.tierColor}50`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: "bold", color: tier.tierColor }}>{tier.tier}</div>
                <div>
                    <div style={{ fontSize: 10, letterSpacing: 4, color: tier.tierColor, textTransform: "uppercase" }}>Tier {tier.tier}</div>
                    <div className="gk-title" style={{ fontSize: 21, color: t.text1, fontWeight: "normal", lineHeight: 1 }}>{tier.tierLabel}</div>
                </div>
                <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
                    {roadmap.map((r) => (
                        <div key={r.tier} onClick={() => { setActiveTier(r.tier); setOpenEntry(null); }} style={{ width: activeTier === r.tier ? 26 : 8, height: 8, borderRadius: 4, background: activeTier === r.tier ? r.tierColor : t.dots, cursor: "pointer", transition: "all 0.25s" }} />
                    ))}
                </div>
                </>}
                <div style={{ display: "flex", border: `1px solid ${t.border}`, borderRadius: 20, overflow: "hidden", marginLeft: mode === "compass" ? "auto" : 10 }}>
                    {MODES.map(([id, label]) => (
                        <button key={id} onClick={() => setMode(id)} aria-pressed={mode === id} style={{ fontSize: 12.5, padding: "7px 16px", cursor: "pointer", fontFamily: "inherit", border: "none", background: mode === id ? `${t.accent}22` : "transparent", color: mode === id ? t.accent : t.text3 }}>{label}</button>
                    ))}
                </div>
            </div>

            {mode === "compass" ? <WarCompass {...{ roadmap, campaigns, checked, runs, activeCampaign, linedUp, setLinedUp, onStart }} /> : <>
            <div style={{ flex: 1, overflowY: "auto", padding: "22px 34px", display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16, alignContent: "start" }}>
                {tier.entries.length === 0 && (
                    <div style={{ gridColumn: "1 / -1", fontSize: 13, color: t.text4, fontStyle: "italic", padding: "20px 4px" }}>
                        No factions at this difficulty right now. Factions move here when their next lord is this hard.
                    </div>
                )}
                {tier.entries.map((entry) => {
                    const key = entry.lordId;
                    const cardKey = entry.factionId;
                    const isOpen = openEntry === cardKey;
                    const done = entry.complete;
                    const victory = getVictory(checked[key]);
                    const isPlaying = activeCampaign === entry.id;
                    const cl = tier.tierColor;
                    const kills = getKills(checked[key]);

                    return (
                        <div key={cardKey} onClick={() => setOpenEntry(isOpen ? null : cardKey)} style={{
                            background: isPlaying ? `${cl}0d` : done ? (t.name === "dark" ? "rgba(74,222,128,0.04)" : "rgba(74,222,128,0.09)") : isOpen ? tier.tierBg : t.bg3,
                            border: `1px solid ${done ? "rgba(74,222,128,0.22)" : isOpen ? cl + "55" : t.border}`,
                            borderRadius: 10, cursor: "pointer", transition: "all 0.2s",
                            opacity: done ? 0.65 : entry.needsDlc ? 0.5 : 1, display: "flex", flexDirection: "column", overflow: "hidden",
                            ...(isOpen ? { gridColumn: "1 / -1" } : {}),
                        }}>
                            <div style={{ height: 2, background: isOpen || isPlaying ? `${cl}70` : `${cl}30`, flexShrink: 0 }} />
                            <div style={{ padding: isOpen ? "20px 22px" : "15px 16px", flex: 1 }}>

                                <div style={{ display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 9 }}>
                                    <div onClick={(e) => { e.stopPropagation(); if (done) { uncompleteLord(key); } else { setVictoryModal({ key, faction: entry.faction, lord: entry.lord }); } }} title={done ? `Undo ${entry.lord}` : `Complete ${entry.lord}`} style={{ width: 21, height: 21, borderRadius: 4, flexShrink: 0, border: `1px solid ${done ? "#4ade80" : t.inputBorder}`, background: done ? "rgba(74,222,128,0.18)" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: "#4ade80", transition: "all 0.2s", marginTop: 2, cursor: "pointer" }}>{done && "✓"}</div>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 2, flexWrap: "wrap" }}>
                                            <span style={{ fontSize: isOpen ? 19 : 15, color: done ? t.text5 : t.text1, textDecoration: done ? "line-through" : "none" }}>{entry.faction}</span>
                                            {isPlaying && <span style={{ fontSize: 9, padding: "1px 6px", borderRadius: 10, background: `${cl}25`, color: cl, letterSpacing: 1 }}>ACTIVE</span>}
                                            {done && <span style={{ fontSize: 9, padding: "1px 6px", borderRadius: 10, background: "rgba(74,222,128,0.15)", color: "#4ade80", border: "1px solid rgba(74,222,128,0.4)", letterSpacing: 1 }}>FACTION COMPLETE</span>}
                                            {entry.needsDlc && <span title={`You've marked ${entry.pack} as not owned`} style={{ fontSize: 9, padding: "1px 6px", borderRadius: 10, background: "rgba(239,68,68,0.12)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.4)", letterSpacing: 1 }}>🔒 NEEDS DLC</span>}
                                            {!done && entry.isNew && <span style={{ fontSize: 9, padding: "1px 6px", borderRadius: 10, background: "rgba(232,121,249,0.15)", color: "#e879f9", border: "1px solid rgba(232,121,249,0.4)", letterSpacing: 1 }}>NEW</span>}
                                        </div>
                                        <div style={{ fontSize: 12, color: cl }}>
                                            {done ? `All ${entry.factionLords.length} lords done` : entry.lord}
                                            <span style={{ fontSize: 10, color: t.text4, marginLeft: 6 }}>Lord {Math.min(entry.doneCount + 1, entry.factionLords.length)} of {entry.factionLords.length}</span>
                                        </div>
                                    </div>
                                    <span style={{ fontSize: 11, color: isOpen ? cl : t.text4, transition: "transform 0.2s", transform: isOpen ? "rotate(180deg)" : "none", paddingTop: 3 }}>▼</span>
                                </div>

                                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 7 }}>
                                    <DiffDots value={entry.difficulty} color={cl} />
                                    <span style={{ fontSize: 11, color: t.text3 }}>
                                        {entry.styles?.[0]?.icon} {entry.styles?.[0]?.label}
                                    </span>
                                </div>
                                <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                                    {entry.tags.map((tag) => <Tag key={tag} label={tag} color={cl} />)}
                                    <span style={{ fontSize: 10, color: entry.needsDlc ? "#ef4444" : t.text4, padding: "2px 4px" }}>{entry.needsDlc ? `🔒 ${entry.pack}` : entry.dlcLabel}</span>
                                </div>

                                {isOpen && (
                                    <div style={{ borderTop: `1px solid ${t.border}`, paddingTop: 16, marginTop: 14 }}>
                                        {!done && entry.note && (
                                            <div style={{ fontSize: 13, color: t.body, marginBottom: 14, lineHeight: 1.6 }}>
                                                <span style={{ fontSize: 9, letterSpacing: 3, color: cl, textTransform: "uppercase", marginRight: 8 }}>{entry.lord}</span>{entry.note}
                                            </div>
                                        )}
                                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16, marginBottom: 14 }}>
                                            <div>
                                                <div style={{ fontSize: 9, letterSpacing: 3, color: t.text4, textTransform: "uppercase", marginBottom: 7 }}>Why play this</div>
                                                <p style={{ fontSize: 14, color: t.body, margin: "0 0 10px", lineHeight: 1.7 }}>{entry.why}</p>
                                                <div style={{ display: "flex", gap: 7, alignItems: "center" }}>
                                                    <span style={{ fontSize: 11, color: t.text3 }}>Start pressure:</span>
                                                    <PressureBadge level={entry.pressure} />
                                                </div>
                                            </div>
                                            <div style={{ background: `${cl}08`, border: `1px solid ${cl}25`, borderRadius: 8, padding: "12px 14px" }}>
                                                <div style={{ fontSize: 9, letterSpacing: 3, color: cl, opacity: 0.75, textTransform: "uppercase", marginBottom: 7 }}>Key Mechanic</div>
                                                <p style={{ fontSize: 13, color: t.body, margin: 0, lineHeight: 1.7 }}>{entry.keyMechanic}</p>
                                            </div>
                                            <div>
                                                <div style={{ background: t.bg2, borderLeft: `3px solid ${cl}80`, borderRadius: "0 8px 8px 0", padding: "12px 14px", marginBottom: 10 }}>
                                                    <div style={{ fontSize: 9, letterSpacing: 3, color: cl, textTransform: "uppercase", marginBottom: 5 }}>Campaign Tip</div>
                                                    <p style={{ fontSize: 13, color: t.body, margin: 0, lineHeight: 1.6 }}>{entry.tip}</p>
                                                </div>
                                                <div style={{ display: "flex", gap: 7 }}>
                                                    <button disabled={entry.needsDlc} title={entry.needsDlc ? `Needs ${entry.pack}` : undefined} onClick={(e) => { e.stopPropagation(); if (entry.needsDlc) return; const stop = activeCampaign === entry.id; if (!stop || window.confirm(`End ${entry.lord}'s campaign early? It stays in Past Campaigns, where you can resume it.`)) setActiveCampaign(stop ? null : entry.id); }} style={{ opacity: entry.needsDlc ? 0.4 : 1, flex: 1, fontSize: 11, padding: "6px 0", borderRadius: 6, cursor: "pointer", background: activeCampaign === entry.id ? `${cl}25` : "transparent", border: `1px solid ${cl}50`, color: cl, fontFamily: "inherit" }}>{entry.needsDlc ? "🔒 Needs DLC" : activeCampaign === entry.id ? "▶ Active" : "▷ Start"}</button>
                                                    <button onClick={(e) => { e.stopPropagation(); if (done) { uncompleteLord(key); } else { setVictoryModal({ key, faction: entry.faction, lord: entry.lord }); } }} style={{ flex: 1, fontSize: 11, padding: "6px 0", borderRadius: 6, cursor: "pointer", background: done ? "rgba(74,222,128,0.15)" : "transparent", border: `1px solid ${done ? "#4ade80" : t.border}`, color: done ? "#4ade80" : t.text3, fontFamily: "inherit" }}>{done ? `✓ ${victory ?? "Done"}` : "Complete"}</button>
                                                    <div>
                                                        {done && (
                                                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                                                <span style={{ fontSize: 12, color: cl }}>Kills:</span>
                                                                <input onClick={(e) => { e.stopPropagation(); }} type="number" value={kills || ""} placeholder="Kills" onChange={e => { e.stopPropagation(); setLordKills(key, Number(e.target.value)); }} style={{ flex: 1, fontSize: 12, fontWeight: "bold", padding: "6px 0", paddingLeft: 8, borderRadius: 6, width: "100%", minWidth: 0, background: t.input, border: `1px solid ${cl}50`, color: cl, fontFamily: "inherit" }} />
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        <div style={{ borderTop: `1px solid ${t.border}`, paddingTop: 12 }}>
                                            <div style={{ fontSize: 9, letterSpacing: 3, color: t.text4, textTransform: "uppercase", marginBottom: 8 }}>Lord succession</div>
                                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 6 }}>
                                                {entry.factionLords.map((l) => {
                                                    const p = checked[l.lordId];
                                                    const lDone = isDone(p);
                                                    const lVictory = getVictory(p);
                                                    const isCurrent = !done && l.lordId === entry.lordId;
                                                    // Lords after the current one stay hidden until they're unlocked.
                                                    if (!lDone && !isCurrent) {
                                                        return (
                                                            <div key={l.lordId} onClick={(e) => e.stopPropagation()} title="Complete the current lord to unlock" style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 8px", borderRadius: 6, border: `1px dashed ${t.border}`, opacity: 0.6 }}>
                                                                <span style={{ fontSize: 10, color: t.text4, width: 14 }}>{l.queue}</span>
                                                                <span style={{ flex: 1, fontSize: 12, color: t.text4, fontStyle: "italic" }}>🔒 Locked{!l.owned && <span style={{ color: "#ef4444", fontStyle: "normal" }}> · needs DLC</span>}</span>
                                                            </div>
                                                        );
                                                    }
                                                    return (
                                                        <div key={l.lordId} onClick={(e) => e.stopPropagation()} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 8px", borderRadius: 6, border: `1px solid ${isCurrent ? cl + "60" : t.border}`, background: isCurrent ? `${cl}10` : "transparent", opacity: lDone ? 0.7 : 1 }}>
                                                            <span style={{ fontSize: 10, color: t.text4, width: 14 }}>{l.queue}</span>
                                                            <span
                                                                onClick={() => { if (lDone) uncompleteLord(l.lordId); }}
                                                                title={lDone ? "Click to undo" : undefined}
                                                                style={{ flex: 1, fontSize: 12, color: lDone ? t.text4 : isCurrent ? cl : t.text2, textDecoration: lDone ? "line-through" : "none", cursor: lDone ? "pointer" : "default" }}
                                                            >{l.lord}</span>
                                                            {lDone && lVictory && <span style={{ fontSize: 9, color: VICTORY_COLORS[lVictory] }}>🏆 {lVictory}</span>}
                                                            {lDone && getKills(p) ? <span style={{ fontSize: 9, color: "#f97316" }}>⚔ {getKills(p)}</span> : null}
                                                            <DiffDots value={l.difficulty} color={l.tierColor} />
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            <div style={{ flexShrink: 0, borderTop: `1px solid ${t.border}`, background: t.topbar, padding: "11px 34px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <button onClick={() => { setActiveTier((v) => Math.max(1, v - 1)); setOpenEntry(null); }} disabled={activeTier === 1} style={{ background: "transparent", border: `1px solid ${t.border}`, borderRadius: 6, padding: "6px 16px", color: activeTier === 1 ? t.text4 : t.text3, cursor: activeTier === 1 ? "default" : "pointer", fontSize: 12, fontFamily: "inherit" }}>← Previous</button>
                <span style={{ fontSize: 11, color: t.text4 }}>{tier.entries.length} {tier.entries.length === 1 ? "faction" : "factions"} in this tier</span>
                <button onClick={() => { setActiveTier((v) => Math.min(roadmap.length, v + 1)); setOpenEntry(null); }} disabled={activeTier === roadmap.length} style={{ background: "transparent", border: `1px solid ${t.border}`, borderRadius: 6, padding: "6px 16px", color: activeTier === roadmap.length ? t.text4 : t.text3, cursor: activeTier === roadmap.length ? "default" : "pointer", fontSize: 12, fontFamily: "inherit" }}>Next →</button>
            </div>
            </>}
        </div>
    );
}
