import { useState } from "react";
import usePersist from "../hooks/usePersist";
import { useTheme } from "../context/ThemeContext";
import { isDone, VICTORIES, VICTORY_COLORS } from "../utils/constants";
import DiffDots from "../components/DiffDots";
import PressureBadge from "../components/PressureBadge";
import CampaignLogTimeline from "../components/CampaignLogTimeline";
import LordDetails from "../components/LordDetails";
import VictoryGoals from "../components/VictoryGoals";
import NextMove from "../components/NextMove";
import { useCampaignLog } from "../hooks/useCampaignLog";
import { useLordDetails } from "../hooks/useLordDetails";
import { matchLog } from "../utils/campaignLog";
import { goalsFor } from "../utils/goals";
import { lastTurn } from "../utils/runs";
import { openChallenges } from "../utils/challenges";
import { COOP_COLOR } from "../utils/coop";

const DAY = 24 * 60 * 60 * 1000;

function sinceText(at) {
    if (!at) return null;
    const days = Math.floor((Date.now() - at) / DAY);
    const date = new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "short" });
    if (days <= 0) return `Started today`;
    if (days === 1) return `Started yesterday · ${date}`;
    return `Started ${days} days ago · ${date}`;
}

function FactionIcon({ src, name, color, size }) {
    const [failed, setFailed] = useState(false);
    if (src && src.startsWith("http") && !failed) {
        return <img src={src} alt={name} onError={() => setFailed(true)} style={{ width: size, height: size, objectFit: "contain", filter: `drop-shadow(0 0 18px ${color}55) drop-shadow(0 2px 4px rgba(0,0,0,0.6))` }} />;
    }
    return (
        <div style={{ width: size, height: size, borderRadius: "50%", border: `2px solid ${color}80`, background: `${color}18`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.42, color }}>
            {name?.[0] ?? "?"}
        </div>
    );
}

function SessionLog({ entries, onAdd, onDelete, color }) {
    const t = useTheme();
    const [text, setText] = useState("");
    const [turn, setTurn] = useState("");

    const add = () => {
        if (!text.trim()) return;
        onAdd(text.trim(), turn ? Number(turn) : null);
        setText("");
    };

    const field = { fontSize: 13, padding: "8px 10px", borderRadius: 7, background: t.input, border: `1px solid ${t.inputBorder}`, color: t.text1, fontFamily: "inherit", outline: "none" };

    return (
        <div style={{ marginBottom: 18 }}>
            <Label>📜 Session log{entries.length ? ` · ${entries.length} ${entries.length === 1 ? "entry" : "entries"}` : ""}</Label>
            <div style={{ display: "flex", gap: 8, marginBottom: entries.length ? 10 : 0, alignItems: "flex-start" }}>
                <input type="number" min="1" value={turn} placeholder="Turn" title="Turn number (optional)" onChange={(e) => setTurn(e.target.value)} style={{ ...field, width: 64, color }} />
                <textarea
                    value={text}
                    rows={1}
                    placeholder="What happened? Enter to add, Shift+Enter for a new line"
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); add(); } }}
                    style={{ ...field, flex: 1, resize: "vertical", minHeight: 20, lineHeight: 1.5 }}
                />
                <button onClick={add} style={{ fontSize: 12, padding: "8px 16px", borderRadius: 7, cursor: "pointer", fontFamily: "inherit", background: `${color}22`, border: `1px solid ${color}70`, color }}>Add</button>
            </div>
            {entries.length > 0 && (
                <div style={{ maxHeight: 210, overflowY: "auto", borderLeft: `2px solid ${color}40`, paddingLeft: 14 }}>
                    {entries.map((e) => (
                        <div key={e.id} style={{ display: "flex", gap: 12, padding: "6px 0", alignItems: "baseline" }}>
                            <div style={{ width: 84, flexShrink: 0, fontSize: 10, color: t.text4, lineHeight: 1.5 }}>
                                {e.turn != null && <div style={{ color, fontSize: 11 }}>Turn {e.turn}</div>}
                                {new Date(e.at).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                            </div>
                            <div style={{ flex: 1, fontSize: 13, color: t.text2, lineHeight: 1.55, whiteSpace: "pre-wrap" }}>{e.text}</div>
                            <button onClick={() => { if (window.confirm("Delete this log entry?")) onDelete(e.id); }} title="Delete entry" style={{ background: "transparent", border: "none", color: t.text4, cursor: "pointer", fontSize: 12, opacity: 0.6 }}>✕</button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

function LordsPanel({ main, extras, allLords, detailsFor, goalsOf, onAdd, onAddMany, onRemove, view, onView, color }) {
    const t = useTheme();
    const [selected, setSelected] = useState(main.lordId);
    const [picking, setPicking] = useState(false);
    const [query, setQuery] = useState("");

    const tabs = [main, ...extras];
    const asTabs = view === "tabs";
    const heroesInRow = !asTabs && extras.length > 0;
    const current = (asTabs && tabs.find((l) => l.lordId === selected)) || main;

    // Lords you can still add: same faction first, then everyone else grouped by faction.
    const q = query.trim().toLowerCase();
    const taken = new Set(tabs.map((l) => l.lordId));
    const choices = allLords.filter((l) => !taken.has(l.lordId) && (!q || l.lord.toLowerCase().includes(q) || l.faction.toLowerCase().includes(q)));
    const groups = [];
    choices.forEach((l) => {
        let g = groups.find((x) => x.faction === l.faction);
        if (!g) groups.push(g = { faction: l.faction, lords: [] });
        g.lords.push(l);
    });
    groups.sort((a, b) => (b.faction === main.faction) - (a.faction === main.faction) || a.faction.localeCompare(b.faction));

    const tab = (active) => ({ display: "flex", alignItems: "center", gap: 6, fontSize: 12, padding: "5px 12px", borderRadius: 20, cursor: "pointer", fontFamily: "inherit", background: active ? `${color}22` : "transparent", border: `1px solid ${active ? color + "80" : t.border}`, color: active ? color : t.text3 });

    return (
        <div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
                {tabs.map((l) => (
                    <div key={l.lordId} style={{ ...tab(!picking && l.lordId === current.lordId), cursor: asTabs ? "pointer" : "default" }} onClick={() => { if (asTabs) setSelected(l.lordId); setPicking(false); }}>
                        <span>{l.lord}</span>
                        {l.lordId !== main.lordId && (
                            <span title="Remove from the Dashboard" onClick={(e) => { e.stopPropagation(); onRemove(l.lordId); }} style={{ fontSize: 10, opacity: 0.6, cursor: "pointer" }}>✕</span>
                        )}
                    </div>
                ))}
                <button onClick={() => { setPicking(!picking); setQuery(""); }} style={{ ...tab(picking), borderStyle: "dashed" }}>＋ Add lord</button>
                {extras.length > 0 && (
                    <div style={{ marginLeft: "auto", display: "flex", border: `1px solid ${t.border}`, borderRadius: 20, overflow: "hidden" }} title="Show added lords as a row under the campaign, or switch between them like tabs">
                        {[["rows", "▤ Row"], ["tabs", "⇆ Tabs"]].map(([id, label]) => (
                            <button key={id} onClick={() => onView(id)} style={{ fontSize: 11, padding: "5px 11px", border: "none", cursor: "pointer", fontFamily: "inherit", background: view === id ? `${color}22` : "transparent", color: view === id ? color : t.text4 }}>{label}</button>
                        ))}
                    </div>
                )}
            </div>

            {picking ? (
                <div style={{ background: t.bg2, border: `1px solid ${t.border}`, borderRadius: 9, padding: "14px 16px" }}>
                    <Label color={color}>Add a lord to this campaign</Label>
                    <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search lords or factions..." style={{ width: "100%", boxSizing: "border-box", fontSize: 13, padding: "8px 10px", borderRadius: 7, background: t.input, border: `1px solid ${t.inputBorder}`, color: t.text1, fontFamily: "inherit", outline: "none", marginBottom: 8 }} />
                    <div style={{ maxHeight: 330, overflowY: "auto" }}>
                        {groups.length === 0 && <div style={{ fontSize: 12, color: t.text4, fontStyle: "italic" }}>No lords found.</div>}
                        {groups.map((g) => (
                            <div key={g.faction} style={{ marginBottom: 8 }}>
                                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "6px 0 3px" }}>
                                    <span style={{ fontSize: 10, letterSpacing: 2, color: g.faction === main.faction ? color : t.text4, textTransform: "uppercase" }}>{g.faction}{g.faction === main.faction ? " · same faction" : ""}</span>
                                    {g.lords.length > 1 && <span onClick={() => { onAddMany(g.lords.map((l) => l.lordId)); setPicking(false); }} style={{ fontSize: 11, color, cursor: "pointer" }}>＋ Add all {g.lords.length}</span>}
                                </div>
                                {g.lords.map((l) => (
                                    <div key={l.lordId} onClick={() => { onAdd(l.lordId); setSelected(l.lordId); setPicking(false); }} style={{ fontSize: 13, color: t.text2, padding: "6px 8px", borderRadius: 6, cursor: "pointer", display: "flex", justifyContent: "space-between" }}>
                                        <span>{l.lord}</span>
                                        {!detailsFor(l.lordId)?.units && <span style={{ fontSize: 10, color: t.text4 }}>no skill data</span>}
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                </div>
            ) : (
                <LordDetails key={current.lordId} lord={current.lord} details={detailsFor(current.lordId)} goals={goalsOf(current)} color={color} showHeroes={!(heroesInRow && current.lordId === main.lordId)} />
            )}
        </div>
    );
}

function ExtraLordsRow({ main, extras, detailsFor, goalsOf, color }) {
    const t = useTheme();
    return (
        <div style={{ marginTop: 18 }}>
            <Label>Lords in this campaign</Label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 16 }}>
                {extras.map((l) => (
                    <div key={l.lordId} style={{ background: t.bg3, border: `1px solid ${color}30`, borderLeft: `3px solid ${color}90`, borderRadius: 10, padding: "14px 16px" }}>
                        <div style={{ fontSize: 17, color: t.text1, marginBottom: 2 }}>{l.lord}</div>
                        <div style={{ fontSize: 11, color: t.text4, marginBottom: 10 }}>{l.faction} · {l.dlcLabel}</div>
                        <LordDetails lord={l.lord} details={detailsFor(l.lordId)} goals={goalsOf(l)} color={color} showHeroes={l.faction !== main.faction} />
                    </div>
                ))}
            </div>
        </div>
    );
}

function HeroesRow({ details, color }) {
    const t = useTheme();
    const heroes = (details?.heroes ?? []).filter((h) => !h.unverified);
    const possible = (details?.heroes ?? []).filter((h) => h.unverified);
    if (!heroes.length && !possible.length) return null;
    return (
        <div style={{ marginTop: 18 }}>
            <Label>★ Legendary heroes</Label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 16 }}>
                {heroes.map((h) => (
                    <div key={h.name} style={{ background: t.bg3, border: `1px solid ${color}30`, borderLeft: `3px solid ${color}90`, borderRadius: 10, padding: "14px 16px" }}>
                        <div style={{ fontSize: 16, color: t.text1 }}>{h.name}</div>
                        <div style={{ fontSize: 11, color: t.text4, marginBottom: 8 }}>{h.type}</div>
                        {h.unlock && <div style={{ fontSize: 12, color: t.text3, lineHeight: 1.6 }}>{h.unlock}</div>}
                    </div>
                ))}
                {possible.map((h) => (
                    <div key={h.name} style={{ background: t.bg3, border: `1px dashed ${t.border}`, borderRadius: 10, padding: "14px 16px", opacity: 0.75 }}>
                        <div style={{ fontSize: 16, color: t.text2 }}>{h.name}</div>
                        <div style={{ fontSize: 11, color: t.text4, marginBottom: 8 }}>{h.type}</div>
                        <div style={{ fontSize: 11, color: t.text4, fontStyle: "italic" }}>Allowed for this faction. Unlock not confirmed.</div>
                    </div>
                ))}
            </div>
        </div>
    );
}

function Label({ children, color }) {
    const t = useTheme();
    return <div style={{ fontSize: 9, letterSpacing: 3, color: color ?? t.text4, textTransform: "uppercase", marginBottom: 7 }}>{children}</div>;
}

function Hero({ camp, coop, onPartners, lords, mode, since, log, onLogAdd, onLogDelete, extras, allLords, detailsFor, goalsOf, nextMove, turn, onAddLord, onAddLords, onRemoveLord, lordsView, onLordsView, onComplete, onEnd, onStart, onRandom, onOpenRoadmap }) {
    const t = useTheme();
    const [completing, setCompleting] = useState(false);
    const [kills, setKills] = useState("");
    const [ending, setEnding] = useState(false);
    const [reached, setReached] = useState("");
    const [why, setWhy] = useState("");
    const turnReached = Number(reached) || turn || null;

    const active = mode === "active";
    // With faction colours on, the theme already carries a readable accent from the active lord's crest.
    const rc = (active && t.faction ? t.accent : null) || camp.raceColor || camp.tierColor;
    const cl = camp.tierColor;
    const lordNo = lords.findIndex((l) => l.lordId === camp.lordId) + 1;
    const style = camp.styles?.[0];

    const btn = (color, filled) => ({ fontSize: 12, padding: "9px 18px", borderRadius: 7, cursor: "pointer", fontFamily: "inherit", background: filled ? `${color}22` : "transparent", border: `1px solid ${color}${filled ? "70" : "40"}`, color });

    return (
        <div style={{ position: "relative", overflow: "hidden", borderRadius: 14, border: `1px solid ${rc}55`, background: `linear-gradient(135deg, ${rc}1f 0%, ${rc}08 38%, transparent 70%), ${t.bg3}`, boxShadow: `0 0 50px ${rc}12, inset 0 1px 0 ${rc}25`, marginBottom: 18 }}>
            <div style={{ height: 3, background: `linear-gradient(90deg, ${rc}, ${rc}60 60%, transparent)` }} />

            {/* Faint faction crest behind the content */}
            <div style={{ position: "absolute", right: -40, top: -20, opacity: 0.06, pointerEvents: "none" }}>
                <FactionIcon src={camp.icon} name={camp.faction} color={rc} size={320} />
            </div>

            <div style={{ position: "relative", padding: "24px 28px 22px" }}>
                <div style={{ display: "flex", gap: 24, alignItems: "center", marginBottom: 18 }}>
                    <div style={{ flexShrink: 0, width: 112, height: 112, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: `radial-gradient(circle, ${rc}26 0%, transparent 70%)` }}>
                        <FactionIcon src={camp.icon} name={camp.faction} color={rc} size={92} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, marginBottom: 6 }}>
                            <div style={{ fontSize: 10, letterSpacing: 4, color: coop ? COOP_COLOR : active ? "#7ac050" : "#c060d8", textTransform: "uppercase" }}>
                                {coop ? "👥 Coop campaign" : active ? "▶ Now campaigning" : "✦ Your next campaign"}
                            </div>
                            {active && since && <div style={{ fontSize: 11, color: t.text4 }}>{since}</div>}
                        </div>
                        <div style={{ fontSize: 34, color: t.text1, lineHeight: 1.05, marginBottom: 6 }}>{camp.faction}</div>
                        <div style={{ fontSize: 16, color: rc, marginBottom: 12 }}>
                            {camp.lord}
                            <span style={{ fontSize: 11, color: t.text4, marginLeft: 10 }}>Lord {lordNo} of {lords.length} · {camp.game} · {camp.dlcLabel}</span>
                        </div>
                        {coop && (
                            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", fontSize: 12, color: t.text3, marginBottom: 12 }}>
                                <span>Playing with</span>
                                <input value={coop.partners} onChange={(e) => onPartners(e.target.value)} placeholder="add your friends' names" style={{ fontSize: 12, padding: "4px 9px", width: 220, borderRadius: 6, background: t.input, border: `1px solid ${t.inputBorder}`, color: t.text1, fontFamily: "inherit", outline: "none" }} />
                                <span style={{ color: COOP_COLOR }}>Doesn't count towards solo progress</span>
                            </div>
                        )}
                        <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap", fontSize: 11, color: t.text3 }}>
                            <span style={{ display: "flex", alignItems: "center", gap: 7 }}>
                                <DiffDots value={camp.difficulty} color={cl} />
                                <span style={{ color: cl, letterSpacing: 1 }}>{camp.tierLabel}</span>
                            </span>
                            {style && <span>{style.icon} {camp.styleLabel}</span>}
                            {camp.length && <span>⏳ {camp.length} campaign</span>}
                            {camp.pressure && <span style={{ display: "flex", alignItems: "center", gap: 6 }}>Start pressure <PressureBadge level={camp.pressure} /></span>}
                        </div>
                    </div>
                </div>

                {active && nextMove}

                {camp.note && (
                    <div style={{ fontSize: 14, color: t.text2, fontStyle: "italic", lineHeight: 1.6, borderLeft: `2px solid ${rc}70`, padding: "2px 0 2px 14px", marginBottom: 16 }}>
                        {camp.note}
                    </div>
                )}

                <div style={{ display: "grid", gridTemplateColumns: active ? "minmax(0, 1fr) minmax(0, 1fr)" : "1fr", gap: 22, marginBottom: 6 }}>
                    <div>
                        <div style={{ display: "grid", gridTemplateColumns: active ? "1fr" : "1fr 1fr 1fr", gap: 12, marginBottom: 18 }}>
                            {!active && camp.why && (
                                <div style={{ background: t.bg2, border: `1px solid ${t.border}`, borderRadius: 9, padding: "12px 14px" }}>
                                    <Label>Why play this</Label>
                                    <p style={{ fontSize: 13, color: t.text2, margin: 0, lineHeight: 1.65 }}>{camp.why}</p>
                                </div>
                            )}
                            <div style={{ background: `${rc}0c`, border: `1px solid ${rc}30`, borderRadius: 9, padding: "12px 14px" }}>
                                <Label color={rc}>Key mechanic</Label>
                                <p style={{ fontSize: 13, color: t.text2, margin: 0, lineHeight: 1.65 }}>{camp.keyMechanic}</p>
                            </div>
                            <div style={{ background: t.bg2, borderLeft: `3px solid ${rc}90`, borderRadius: "0 9px 9px 0", padding: "12px 14px" }}>
                                <Label color={rc}>Campaign tip</Label>
                                <p style={{ fontSize: 13, color: t.text2, margin: 0, lineHeight: 1.65 }}>{camp.tip}</p>
                            </div>
                        </div>
                        {active && <SessionLog entries={log} onAdd={onLogAdd} onDelete={onLogDelete} color={rc} />}
                    </div>
                    {active && <LordsPanel main={camp} extras={extras} allLords={allLords} detailsFor={detailsFor} goalsOf={goalsOf} onAdd={onAddLord} onAddMany={onAddLords} onRemove={onRemoveLord} view={lordsView} onView={onLordsView} color={rc} />}
                </div>

                {active && lordsView === "rows" && extras.length > 0 && <ExtraLordsRow main={camp} extras={extras} detailsFor={detailsFor} goalsOf={goalsOf} color={rc} />}
                {active && lordsView === "rows" && extras.length > 0 && <HeroesRow details={detailsFor(camp.lordId)} color={rc} />}

                <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", borderTop: `1px solid ${t.border}`, paddingTop: 16, marginTop: 18 }}>
                    {active && !completing && !ending && (
                        <>
                            <button onClick={() => setCompleting(true)} style={btn("#4ade80", true)}>🏆 Complete campaign</button>
                            {!coop && <button onClick={onOpenRoadmap} style={btn(t.text3)}>Open in Roadmap</button>}
                            <button onClick={() => setEnding(true)} style={{ ...btn(t.text4), marginLeft: "auto" }}>End without completing</button>
                        </>
                    )}
                    {active && completing && (
                        <>
                            <span style={{ fontSize: 12, color: t.text3 }}>Victory:</span>
                            {VICTORIES.map((v) => (
                                <button key={v} onClick={() => onComplete(v, Number(kills) || null, turnReached)} style={btn(VICTORY_COLORS[v], true)}>{v}</button>
                            ))}
                            <span style={{ fontSize: 12, color: t.text3, marginLeft: 8 }}>⚔ Lords slain</span>
                            <input type="number" min="0" value={kills} placeholder="0" onChange={(e) => setKills(e.target.value)} style={{ width: 70, fontSize: 13, padding: "8px 10px", borderRadius: 7, background: t.input, border: `1px solid ${t.inputBorder}`, color: "#f97316", fontFamily: "inherit", outline: "none" }} />
                            <TurnField value={reached} turn={turn} onChange={setReached} />
                            <button onClick={() => { setCompleting(false); setKills(""); setReached(""); }} style={{ ...btn(t.text4), marginLeft: "auto" }}>Cancel</button>
                        </>
                    )}
                    {active && ending && (
                        <>
                            <TurnField value={reached} turn={turn} onChange={setReached} />
                            <input autoFocus value={why} onChange={(e) => setWhy(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") onEnd(turnReached, why.trim()); }} placeholder="Why stop here? (optional)" style={{ flex: 1, minWidth: 200, fontSize: 13, padding: "8px 10px", borderRadius: 7, background: t.input, border: `1px solid ${t.inputBorder}`, color: t.text1, fontFamily: "inherit", outline: "none" }} />
                            <button onClick={() => onEnd(turnReached, why.trim())} style={btn(rc, true)}>End campaign</button>
                            <button onClick={() => setEnding(false)} style={btn(t.text4)}>Keep playing</button>
                        </>
                    )}
                    {!active && (
                        <>
                            <button onClick={onStart} style={btn(rc, true)}>▷ Start this campaign</button>
                            <button onClick={onRandom} style={btn(t.accent)}>🎲 Roll a random one</button>
                            <button onClick={onOpenRoadmap} style={{ ...btn(t.text4), marginLeft: "auto" }}>Browse the Roadmap</button>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

function TurnField({ value, turn, onChange }) {
    const t = useTheme();
    return (
        <label style={{ fontSize: 12, color: t.text3, display: "flex", alignItems: "center", gap: 8 }}>
            Turn reached
            <input type="number" min="1" value={value} placeholder={turn ?? "–"} onChange={(e) => onChange(e.target.value)} style={{ width: 70, fontSize: 13, padding: "8px 10px", borderRadius: 7, background: t.input, border: `1px solid ${t.inputBorder}`, color: t.text1, fontFamily: "inherit", outline: "none" }} />
        </label>
    );
}

//   run        the active solo campaign's record (utils/runs.js); a coop campaign keeps the same fields
//   linedUp    the lord picked on the War Compass to play next
export default function Dashboard({ roadmap, campaigns, checked, completeLord, activeCampaign, setActiveCampaign, run, updateRun, linedUp, achievements, coop, runningCoop, updateCoop, onFocus, sessionLog, setSessionLog, onRandom, onOpenRoadmap }) {
    const t = useTheme();

    // Lords from DLC you don't own only count once they're done.
    const allEntries = campaigns.filter((e) => e.owned || isDone(checked[e.lordId]));
    const getKey = (entry) => entry.lordId;

    const done = allEntries.filter((e) => isDone(checked[getKey(e)])).length;
    const total = allEntries.length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;

    // The campaign on show: the coop one in focus, otherwise the active solo campaign.
    const soloCamp = campaigns.find((e) => e.id === activeCampaign);
    const currentCamp = coop ? campaigns.find((e) => e.lordId === coop.lordId) : soloCamp;
    // Logs, added lords, goals and the next move are kept per campaign.
    const record = coop ?? run;
    const campKey = record?.id;
    const updateRecord = (changes) => (coop ? updateCoop(coop.id, changes) : updateRun(run.id, changes));

    // The easiest faction cards still open on the roadmap, other than the faction being played.
    const openCards = roadmap.flatMap((r) => r.entries).filter((e) => !e.complete && !e.needsDlc && e.factionId !== currentCamp?.factionId);
    const currentTier = roadmap.find((r) => r.entries.some((e) => !e.complete && !e.needsDlc));
    const heroCamp = currentCamp ?? openCards.find((e) => e.lordId === linedUp) ?? openCards[0];
    const heroLords = heroCamp ? campaigns.filter((e) => e.factionId === heroCamp.factionId) : [];

    const start = (id) => setActiveCampaign(id);

    // Skills, heroes and goals from your own game files; see useLordDetails.
    const lordDetails = useLordDetails();

    // The campaign's own chronicle, once the logger mod has written one. Coop games aren't logged.
    const faction = lordDetails?.lords?.[currentCamp?.lordId]?.faction;
    const ownLog = (logs) => matchLog(logs, coop ? null : run, faction);
    const { log: chronicle } = useCampaignLog(ownLog, `${campKey}:${faction}`);

    const goalsOf = (lord) => {
        const goals = goalsFor(lordDetails?.lords?.[lord.lordId], lord.goals);
        if (!goals) return null;
        const own = lord.lordId === currentCamp?.lordId;
        return (
            <VictoryGoals
                goals={goals} coop={!!coop} color={heroColor}
                source={lordDetails?.lords?.[lord.lordId]?.goals ? lordDetails.goalsSource ?? "vanilla" : null}
                ticks={own ? record?.goals : null} log={own ? chronicle : null}
                onTick={own && record ? (id, value) => updateRecord({ goals: { ...record.goals, [id]: value } }) : null}
            />
        );
    };

    // Session log entries are kept per campaign, newest first.
    const addLog = (text, turn) => {
        const key = campKey;
        const entry = { id: `log_${Date.now()}`, at: Date.now(), turn, text };
        setSessionLog((p) => ({ ...p, [key]: [entry, ...(p[key] ?? [])] }));
    };
    const deleteLog = (id) => {
        const key = campKey;
        setSessionLog((p) => ({ ...p, [key]: (p[key] ?? []).filter((e) => e.id !== id) }));
    };

    // Extra lords shown next to the campaign lord (e.g. one you confederated), kept per campaign.
    const [extraLords, setExtraLords] = usePersist("tww3_extraLords", {});
    const extras = (extraLords[campKey] ?? []).map((id) => campaigns.find((c) => c.lordId === id)).filter(Boolean);
    const addLords = (ids) => setExtraLords((p) => ({ ...p, [campKey]: [...new Set([...(p[campKey] ?? []), ...ids])] }));
    const addLord = (id) => addLords([id]);
    const removeLord = (id) => setExtraLords((p) => ({ ...p, [campKey]: (p[campKey] ?? []).filter((x) => x !== id) }));
    const [lordsView, setLordsView] = usePersist("tww3_lordsView", "rows");
    const detailsFor = (id) => lordDetails?.lords?.[id] ?? (lordDetails ? {} : null);

    const complete = (victory, kills, turn) => {
        if (coop) updateCoop(coop.id, { endedAt: Date.now(), done: true, victory, kills, turn });
        else completeLord(currentCamp.lordId, { victory, kills, turn });
    };
    const end = (turn, note) => {
        if (coop) updateCoop(coop.id, { endedAt: Date.now(), turn, note });
        else setActiveCampaign(null, { turn, note });
    };
    const log = sessionLog[campKey] ?? [];
    const turn = lastTurn(record, log, chronicle);
    const heroColor = (currentCamp && t.faction ? t.accent : null) || heroCamp?.raceColor;

    const stats = [
        { label: "Completed", value: done, sub: `of ${total}`, color: "#4ade80" },
        { label: "Progress", value: `${pct}%`, sub: "of the Roadmap", color: "#facc15" },
        { label: "Current Tier", value: currentTier?.tier ?? "✓", sub: currentTier?.tierLabel?.toLowerCase() ?? "all done", color: currentTier?.tierColor ?? "#f97316" },
        { label: "Remaining", value: total - done, sub: "campaigns", color: "#c084fc" },
    ];

    return (
        <div style={{ padding: "30px 42px", overflowY: "auto", height: "100%", boxSizing: "border-box" }}>
            <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 20, gap: 20 }}>
                <div>
                    <div style={{ fontSize: 10, letterSpacing: 5, color: t.text4, textTransform: "uppercase", marginBottom: 6 }}>Overview</div>
                    <h2 style={{ fontSize: 26, color: t.text1, fontWeight: "normal", margin: 0 }}>Dashboard</h2>
                </div>
                <div style={{ display: "flex", border: `1px solid ${t.border}`, borderRadius: 10, background: t.bg3, overflow: "hidden" }}>
                    {stats.map((s, i) => (
                        <div key={s.label} style={{ padding: "9px 18px", borderLeft: i ? `1px solid ${t.border}` : "none", minWidth: 92 }}>
                            <div style={{ fontSize: 9, color: t.text4, letterSpacing: 1, textTransform: "uppercase", marginBottom: 3 }}>{s.label}</div>
                            <div style={{ display: "flex", alignItems: "baseline", gap: 5 }}>
                                <span style={{ fontSize: 20, color: s.color, lineHeight: 1 }}>{s.value}</span>
                                <span style={{ fontSize: 10, color: t.text3 }}>{s.sub}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {runningCoop.length > 0 && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
                    {[{ id: null, label: soloCamp ? `⚔ Solo · ${soloCamp.lord}` : "⚔ Solo · nothing active" },
                        ...runningCoop.map((c) => ({ id: c.id, label: `👥 Coop · ${campaigns.find((e) => e.lordId === c.lordId)?.lord ?? c.lordId}` }))].map((tab) => {
                        const on = tab.id === (coop?.id ?? null);
                        const color = tab.id ? COOP_COLOR : t.accent;
                        return <button key={tab.id ?? "solo"} onClick={() => onFocus(tab.id)} style={{ fontSize: 12, padding: "7px 16px", borderRadius: 20, cursor: "pointer", fontFamily: "inherit", background: on ? `${color}22` : "transparent", border: `1px solid ${on ? color + "80" : t.border}`, color: on ? color : t.text3 }}>{tab.label}</button>;
                    })}
                </div>
            )}

            {heroCamp ? (
                <Hero
                    key={coop?.id ?? heroCamp.id}
                    camp={heroCamp}
                    coop={coop}
                    onPartners={(partners) => updateCoop(coop.id, { partners })}
                    lords={heroLords}
                    mode={currentCamp ? "active" : "suggest"}
                    since={sinceText(record?.startedAt)}
                    log={log}
                    onLogAdd={addLog}
                    onLogDelete={deleteLog}
                    extras={extras}
                    allLords={campaigns}
                    detailsFor={detailsFor}
                    goalsOf={goalsOf}
                    turn={turn}
                    nextMove={record && <NextMove key={campKey} next={record.next} onSave={(next) => updateRecord({ next })} log={chronicle} entries={log} turn={turn} challenges={coop ? [] : openChallenges(achievements, currentCamp?.lordId)} color={heroColor} />}
                    onAddLord={addLord}
                    onAddLords={addLords}
                    onRemoveLord={removeLord}
                    lordsView={lordsView}
                    onLordsView={setLordsView}
                    onComplete={complete}
                    onEnd={end}
                    onStart={() => start(heroCamp.id)}
                    onRandom={onRandom}
                    onOpenRoadmap={() => onOpenRoadmap(heroCamp.tier)}
                />
            ) : (
                <div style={{ borderRadius: 14, border: `1px solid #4ade8055`, background: t.bg3, padding: "30px 28px", marginBottom: 18, textAlign: "center" }}>
                    <div style={{ fontSize: 30, marginBottom: 8 }}>🏆</div>
                    <div style={{ fontSize: 20, color: t.text1 }}>Every campaign is done.</div>
                    <div style={{ fontSize: 12, color: t.text3, marginTop: 4 }}>The book of grudges is closed. For now.</div>
                </div>
            )}

            {coop && <div style={{ fontSize: 12, color: t.text4, lineHeight: 1.6 }}>The live campaign chronicle is off for coop, because the logger mod doesn't record multiplayer games. Use the session log above instead.</div>}
            {heroCamp && !coop && <CampaignLogTimeline key={campKey} choose={run ? ownLog : undefined} choiceKey={`${campKey}:${faction}`} lord={currentCamp?.lord} color={heroColor} />}

        </div>
    );
}
