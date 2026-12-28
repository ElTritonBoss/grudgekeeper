import { useState } from "react";
import { useTheme } from "../context/ThemeContext";
import { GOAL_TYPES, goalProgress, goalState } from "../utils/goals";
import { Label } from "./ui";

const GREEN = "#4ade80";
const COUNTER_MAX = 60; // bigger totals (gold, kills) are ticked in one go

function Goal({ goal, ticks, log, color, onTick }) {
    const t = useTheme();
    const s = goalState(goal, ticks, log);
    const counts = s.need > 1 && s.need <= COUNTER_MAX;
    const step = (n) => onTick(goal.id, Math.max(0, Math.min(s.need, s.have + n)));
    const small = { width: 18, height: 18, borderRadius: 4, border: `1px solid ${t.border}`, background: "transparent", color: t.text3, cursor: "pointer", fontSize: 12, lineHeight: 1, padding: 0 };

    return (
        <div style={{ display: "flex", gap: 9, padding: "4px 0", alignItems: "flex-start" }}>
            {onTick ? (
                <button onClick={() => onTick(goal.id, !s.done)} role="checkbox" aria-checked={s.done} aria-label={goal.text} style={{ width: 17, height: 17, flexShrink: 0, marginTop: 1, padding: 0, borderRadius: 4, cursor: "pointer", border: `1px solid ${s.done ? GREEN : t.inputBorder}`, background: s.done ? "rgba(74,222,128,0.18)" : "transparent", color: GREEN, fontSize: 11, lineHeight: 1 }}>{s.done && "✓"}</button>
            ) : <span style={{ color, lineHeight: 1.5 }}>•</span>}
            <div style={{ flex: 1, minWidth: 0, fontSize: 12.5, lineHeight: 1.5, color: s.done ? t.text4 : t.text2, textDecoration: s.done ? `line-through ${GREEN}80` : "none" }}>{goal.text}</div>
            {onTick && s.tracked && <span title="Counted from the campaign chronicle" style={{ fontSize: 10, color, whiteSpace: "nowrap", lineHeight: 1.9 }}>{counts ? "" : "tracked"}</span>}
            {onTick && counts && (
                <span title={s.tracked ? "Counted from the campaign chronicle. Use the buttons to correct it." : undefined} style={{ display: "flex", alignItems: "center", gap: 4, whiteSpace: "nowrap" }}>
                    <button onClick={() => step(-1)} aria-label="One fewer" style={small}>−</button>
                    <span style={{ fontSize: 11, minWidth: 34, textAlign: "center", color: s.done ? GREEN : color }}>{s.have} / {s.need}</span>
                    <button onClick={() => step(1)} aria-label="One more" style={small}>+</button>
                </span>
            )}
        </div>
    );
}

// A lord's victory goals with a progress bar each. Without onTick (a lord added next to the campaign's
// own) they are only listed.
//   ticks, log   what's ticked in this campaign, and its chronicle if there is one
//   source       where the goals were read from (lord-details.json goalsSource), null for the CSV
export default function VictoryGoals({ goals, ticks, log, onTick, source, coop, color, style }) {
    const t = useTheme();
    const [open, setOpen] = useState({});
    const types = GOAL_TYPES.filter((g) => goals[g.id]?.length && (coop || !g.coop));
    // Start with the first victory that isn't finished; the rest are one click away.
    const current = types.find((g) => goalProgress(goals[g.id], ticks, log).done < goals[g.id].length)?.id ?? types[0]?.id;

    return (
        <div style={style}>
            <Label color={color}>Victory goals · Immortal Empires</Label>
            {types.map((g) => {
                const list = goals[g.id];
                const p = goalProgress(list, ticks, log);
                const shown = open[g.id] ?? (!onTick || g.id === current);
                const all = p.done === p.of;
                return (
                    <div key={g.id} style={{ marginBottom: 10 }}>
                        <div onClick={() => setOpen((o) => ({ ...o, [g.id]: !shown }))} style={{ cursor: "pointer" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: all && onTick ? GREEN : color, marginBottom: 5 }}>
                                <span>{shown ? "▾" : "▸"} {g.title}{g.after && <span style={{ fontSize: 11, color: t.text4 }}> · {g.after}</span>}</span>
                                {onTick && <span>{p.done} / {p.of}</span>}
                            </div>
                            {onTick && (
                                <div style={{ height: 5, borderRadius: 3, background: t.name === "dark" ? "rgba(0,0,0,0.45)" : "rgba(60,40,10,0.18)", overflow: "hidden", marginBottom: 6 }}>
                                    <div style={{ width: `${(p.done / p.of) * 100}%`, height: "100%", borderRadius: 3, background: all ? GREEN : color, transition: "width 0.4s" }} />
                                </div>
                            )}
                        </div>
                        {shown && list.map((goal) => <Goal key={goal.id} goal={goal} ticks={ticks} log={log} color={color} onTick={onTick} />)}
                    </div>
                );
            })}
            <div style={{ fontSize: 11, color: t.text4, fontStyle: "italic", lineHeight: 1.5, paddingTop: 8, borderTop: `1px solid ${t.border}` }}>{sourceNote(source)}</div>
        </div>
    );
}

function sourceNote(source) {
    if (!source) return "Paraphrased from the game's campaign scripts. SFO Grimhammer 3 doesn't change them (checked December 2026).";
    const checked = /^vanilla, checked against (.+)$/.exec(source)?.[1];
    if (checked) return `Read from your game's campaign scripts. Your mods (${checked}) don't change them.`;
    if (source === "vanilla") return "Read from the base game's campaign scripts. Your mods' scripts weren't in the last refresh, so run scripts\\refresh-game-data.ps1 to check them too.";
    return `Read from ${source}, which replaces the base game's goals.`;
}
