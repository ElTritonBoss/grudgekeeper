import { useMemo, useState } from "react";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, CartesianGrid, Tooltip } from "recharts";
import { useTheme, DARK, LIGHT } from "../context/ThemeContext";
import factionTheme from "../utils/factionTheme";
import { useCampaignLog } from "../hooks/useCampaignLog";
import { matchLog, recap } from "../utils/campaignLog";
import { goalsFor, goalProgress } from "../utils/goals";
import { savePicture } from "../utils/recapPicture";
import { day, outcome } from "../utils/runs";
import VictoryGoals from "./VictoryGoals";
import { Btn, Crest, Label } from "./ui";

const num = (n) => n.toLocaleString();
const plural = (n, word) => `${num(n)} ${word}${n === 1 ? "" : "s"}`;

function length(run) {
    if (!run.startedAt) return null;
    const days = Math.max(1, Math.round(((run.endedAt ?? Date.now()) - run.startedAt) / 86400000));
    return plural(days, "day");
}

// One campaign from the history. The numbers come from its chronicle when the logger mod kept one,
// otherwise from what was filled in by hand.
export default function RunRecap({ run, camp, details, goalsSource, log: entries, onOpen, onEdit, onUpdate, onResume, onRemove }) {
    const t = useTheme();
    const [saving, setSaving] = useState(null); // null | "busy" | an error message
    const faction = details?.faction;
    // Coop games aren't logged, and without the game data a chronicle can't be tied to a lord.
    const { log: chronicle } = useCampaignLog((logs) => (run.coop || !faction ? null : matchLog(logs, run, faction)), `${run.id}:${faction}`);
    const story = useMemo(() => (chronicle ? recap(chronicle) : null), [chronicle]);

    // Crest colours can be very dark; the theme's version of them is always readable.
    const accent = (base) => factionTheme(base, camp?.crest?.[0] ?? camp?.raceColor).accent;
    const color = accent(t.name === "dark" ? DARK : LIGHT);
    const lord = camp?.lord ?? run.lordId;
    const end = outcome(run, t);
    const turn = run.turn ?? chronicle?.turn ?? entries.find((e) => e.turn != null)?.turn ?? null;
    const goals = goalsFor(details, camp?.goals);
    const s = chronicle?.stats;
    const chart = story?.settlements ?? [];
    const held = chart.at(-1)?.settlements;

    const goalCount = goals && Object.entries(goals).filter(([type]) => type === "short" || type === "long").map(([, l]) => goalProgress(l, run.goals, chronicle)).reduce((a, b) => ({ done: a.done + b.done, of: a.of + b.of }), { done: 0, of: 0 });
    const tiles = [
        s?.battles > 0 && { label: "Battles", value: `${s.won}–${s.lost}`, sub: `${s.heroic} heroic` },
        s?.battles > 0 && { label: "Kills", value: num(s.kills), sub: `${num(s.losses)} of yours lost` },
        s && { label: "Settlements", value: held ?? `+${s.regionsGained}`, sub: `${s.regionsGained} taken, ${s.regionsLost} lost` },
        !s && turn && { label: "Turn reached", value: turn },
        run.kills != null && { label: "Lords slain", value: run.kills },
        goalCount?.done > 0 && { label: "Victory goals", value: `${goalCount.done}/${goalCount.of}`, sub: "short and long" },
    ].filter(Boolean);
    const highlights = story ? [
        story.champion && { label: "Champion", value: story.champion.name, sub: `${plural(story.champion.kills, "personal kill")} in ${plural(story.champion.battles, "battle")}` },
        story.nemesis && { label: "Nemesis", value: story.nemesis.name, sub: `${plural(story.nemesis.battles, "battle")}, ${story.nemesis.lost} lost to them` },
        story.finest && { label: "Finest hour", value: `${story.finest.place ? `${story.finest.place}, ` : ""}turn ${story.finest.turn}`, sub: `${story.finest.label}${story.finest.kills ? `, ${plural(story.finest.kills, "kill")}` : ""}` },
        story.fallen.length > 0 && { label: "The fallen", value: plural(story.fallen.length, "character"), sub: story.fallen.slice(0, 3).join(", ") + (story.fallen.length > 3 ? "…" : "") },
        story.joined.length > 0 && { label: "Confederated", value: plural(story.joined.length, "faction"), sub: story.joined.slice(0, 3).join(", ") + (story.joined.length > 3 ? "…" : "") },
    ].filter(Boolean) : [];
    const sub = [camp?.faction, run.coop && (run.partners ? `coop with ${run.partners}` : "coop"), length(run)].filter(Boolean).join(" · ");
    const over = `${end.icon} ${end.text}${turn ? ` · Turn ${turn}` : ""}`;

    const picture = async () => {
        setSaving("busy");
        try {
            await savePicture({ title: lord, over: over.replace(/^\S+ /, ""), sub, color: accent(DARK), icon: camp?.icon, letter: lord[0], tiles, chart, highlights, note: run.note }, `${lord} ${end.text}${turn ? ` turn ${turn}` : ""}`);
            setSaving(null);
        } catch (e) { setSaving(e.message); }
    };

    return (
        <div style={{ borderRadius: 14, border: `1px solid ${color}55`, background: `linear-gradient(135deg, ${color}22 0%, transparent 60%), ${t.bg3}`, padding: "22px 26px" }}>
            <div style={{ display: "flex", gap: 18, alignItems: "center", marginBottom: 18 }}>
                <Crest camp={camp} color={color} size={72} />
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 10, letterSpacing: 3, color: end.color, textTransform: "uppercase", marginBottom: 3 }}>{over}</div>
                    <div className="gk-title" style={{ fontSize: 26, color: t.text1 }}>{lord}</div>
                    <div style={{ fontSize: 12.5, color: t.text3, marginTop: 2 }}>{sub}</div>
                    <div style={{ fontSize: 12, color: t.text4, marginTop: 2 }}>{run.startedAt || run.endedAt ? `${run.startedAt ? day(run.startedAt) : "?"} – ${run.endedAt ? day(run.endedAt) : run.result ? "?" : "now"}` : "No dates on record"}</div>
                </div>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 18 }}>
                {run.result ? <Btn color={color} filled onClick={onResume}>▶ Resume</Btn> : <Btn color={color} filled onClick={onOpen}>▶ Open on the Dashboard</Btn>}
                <Btn color={color} disabled={saving === "busy"} onClick={picture}>{saving === "busy" ? "Drawing…" : "Save as picture"}</Btn>
                <Btn onClick={onEdit}>Edit</Btn>
                {run.result && <Btn color="#ef4444" style={{ marginLeft: "auto" }} onClick={() => { if (window.confirm(`Delete this ${lord} campaign and its session log? ${run.result === "won" && !run.coop ? `${lord} stays ticked off on the Roadmap.` : ""}`)) onRemove(); }}>Delete</Btn>}
            </div>
            {saving && saving !== "busy" && <div style={{ fontSize: 12, color: "#ef4444", marginBottom: 12 }}>{saving}</div>}

            {run.note && <div style={{ fontSize: 14.5, color: t.text2, fontStyle: "italic", lineHeight: 1.6, marginBottom: 18, whiteSpace: "pre-wrap" }}>“{run.note}”</div>}

            {tiles.length > 0 && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 10, marginBottom: 18 }}>
                    {tiles.map((x) => (
                        <div key={x.label} style={{ background: t.bg2, border: `1px solid ${t.border}`, borderRadius: 9, padding: "10px 13px" }}>
                            <div style={{ fontSize: 9, letterSpacing: 1.6, color: t.text4, textTransform: "uppercase", marginBottom: 3 }}>{x.label}</div>
                            <div className="gk-display" style={{ fontSize: 21, color }}>{x.value}</div>
                            <div style={{ fontSize: 11, color: t.text3 }}>{x.sub}</div>
                        </div>
                    ))}
                </div>
            )}

            {(chart.length > 1 || highlights.length > 0) && (
                <div style={{ display: "grid", gridTemplateColumns: chart.length > 1 ? "minmax(0, 1.35fr) minmax(0, 1fr)" : "1fr", gap: 20, marginBottom: 18 }}>
                    {chart.length > 1 && (
                        <div>
                            <Label>Settlements held, by turn</Label>
                            <ResponsiveContainer width="100%" height={200}>
                                <LineChart data={chart} margin={{ left: -22, right: 8, top: 6 }}>
                                    <CartesianGrid stroke={t.border} vertical={false} strokeOpacity={0.5} />
                                    <XAxis dataKey="turn" type="number" domain={["dataMin", "dataMax"]} allowDecimals={false} stroke={t.border} tick={{ fontSize: 11, fill: t.text3 }} />
                                    <YAxis allowDecimals={false} stroke={t.border} tick={{ fontSize: 11, fill: t.text3 }} />
                                    <Tooltip labelFormatter={(n) => `Turn ${n}`} contentStyle={{ background: t.bg2, border: `1px solid ${t.border}`, borderRadius: 8, fontSize: 12 }} labelStyle={{ color: t.text3 }} itemStyle={{ color: t.text1 }} />
                                    <Line dataKey="settlements" name="Settlements" stroke={color} strokeWidth={2.5} dot={false} isAnimationActive={false} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                    <div style={chart.length > 1 ? {} : { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0 18px" }}>
                        {highlights.map((h) => (
                            <div key={h.label} style={{ marginBottom: 11 }}>
                                <Label style={{ marginBottom: 2 }}>{h.label}</Label>
                                <div style={{ fontSize: 14.5, color: t.text1 }}>{h.value}</div>
                                <div style={{ fontSize: 12, color: t.text3 }}>{h.sub}</div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
            {!chronicle && (
                <div style={{ fontSize: 12, color: t.text4, fontStyle: "italic", marginBottom: 18, lineHeight: 1.55 }}>
                    {run.coop ? "The logger mod turns itself off in multiplayer, so coop campaigns have no battle numbers." : "No chronicle for this one, so there are no battle numbers. Campaigns played with the Grudgekeeper Logger mod get kills, a champion, a nemesis and a settlements chart here."}
                </div>
            )}

            {goals && <VictoryGoals key={run.id} goals={goals} coop={run.coop} color={color} ticks={run.goals} log={chronicle} source={details?.goals ? goalsSource : null} onTick={(id, value) => onUpdate({ goals: { ...run.goals, [id]: value } })} style={{ marginBottom: 18 }} />}

            {entries.length > 0 && (
                <div>
                    <Label>Session log · {plural(entries.length, "entry").replace("entrys", "entries")}</Label>
                    <div style={{ maxHeight: 260, overflowY: "auto" }}>
                        {entries.map((e) => (
                            <div key={e.id} style={{ display: "flex", gap: 14, padding: "7px 0", borderTop: `1px solid ${t.border}` }}>
                                <div style={{ width: 92, flexShrink: 0, fontSize: 11, color: t.text4, lineHeight: 1.7 }}>{e.turn != null && <span style={{ color }}>Turn {e.turn}<br /></span>}{day(e.at)}</div>
                                <div style={{ fontSize: 13, color: t.text2, lineHeight: 1.55, whiteSpace: "pre-wrap" }}>{e.text}</div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
