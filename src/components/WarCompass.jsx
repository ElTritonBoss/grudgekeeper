import { useState } from "react";
import { useTheme, DISPLAY_FONT } from "../context/ThemeContext";
import { POINTS, picksFor, pointOf, readCompass, tally } from "../utils/compass";
import { Btn, Crest, Label } from "./ui";

const R = 235, C = 270;
const at = (deg, r) => [C + r * Math.cos((deg * Math.PI) / 180), C + r * Math.sin((deg * Math.PI) / 180)];
const arc = (from, to, r) => {
    const [x, y] = at(from, r), [u, v] = at(to, r);
    return `${x} ${y}A${r} ${r} 0 0 1 ${u} ${v}`;
};
const PICKS = 3;

function Dial({ now, next, shown, onPick, nowLord, campaigns, checked }) {
    const t = useTheme();
    const dark = t.name === "dark";
    // Between campaigns the needle already points at the next stop.
    const deg = (now ?? next).deg;
    return (
        <svg viewBox="-14 -14 568 568" style={{ width: "100%", maxWidth: 540, display: "block" }} role="group" aria-label="War Compass">
            <circle cx={C} cy={C} r={R + 22} fill="none" stroke={t.border} />
            {POINTS.map((p) => {
                const isNow = p === now, isNext = p === next, isShown = p === shown;
                const [lx, ly] = at(p.deg, 158), [cx, cy] = at(p.deg, R + 36);
                const n = tally(p, campaigns, checked);
                return (
                    <g key={p.id} role="button" tabIndex={0} aria-pressed={isShown} aria-label={`${p.id}: ${n.won} of ${n.of} lords won`} onClick={() => onPick(p)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(p); } }} style={{ cursor: "pointer", outline: "none" }}>
                        <path d={`M${C} ${C}L${arc(p.deg - 43, p.deg + 43, R)}Z`} fill={p.color} fillOpacity={isShown ? 0.3 : isNow || isNext ? 0.18 : 0.08} stroke={p.color} strokeOpacity={isNow || isNext || isShown ? 0.9 : 0.35} strokeWidth={isShown ? 2.5 : 1.2} strokeDasharray={isNext ? "7 5" : undefined} style={{ transition: "fill-opacity 0.3s" }} />
                        <path d={`M${arc(p.deg - 42, p.deg + 42, R + 11)}`} stroke={p.color} strokeOpacity={0.2} strokeWidth="8" fill="none" strokeLinecap="round" />
                        {n.won > 0 && <path d={`M${arc(p.deg - 42, p.deg - 42 + (84 * n.won) / n.of, R + 11)}`} stroke={p.color} strokeWidth="8" fill="none" strokeLinecap="round" />}
                        <text x={lx} y={ly - 8} textAnchor="middle" fill={t.text1} fontFamily={DISPLAY_FONT} fontSize="18">{p.id}</text>
                        <text x={lx} y={ly + 13} textAnchor="middle" fill={t.text2} fontSize="13">{n.won} of {n.of} won</text>
                        {(isNow || isNext) && <text x={lx} y={ly + 33} textAnchor="middle" fill={dark ? p.color : t.text1} fontSize="12" letterSpacing="1">{isNow ? `▶ ${nowLord.split(" ")[0].toUpperCase()}, NOW` : "NEXT STOP"}</text>}
                        <text x={cx} y={cy + 5} textAnchor="middle" fill={t.text3} fontFamily={DISPLAY_FONT} fontSize="15">{p.at}</text>
                    </g>
                );
            })}
            <circle cx={C} cy={C} r="58" fill={t.bg} stroke={t.accent} strokeOpacity=".6" />
            <g style={{ transform: `rotate(${deg}deg)`, transformOrigin: `${C}px ${C}px`, transition: "transform 0.9s cubic-bezier(.3,1.5,.5,1)", pointerEvents: "none" }}>
                <path d={`M${C + 96} ${C}L${C} ${C - 13}L${C - 40} ${C}L${C} ${C + 13}Z`} fill={t.accent} />
            </g>
            <circle cx={C} cy={C} r="6" fill={t.bg} />
        </svg>
    );
}

export default function WarCompass({ roadmap, campaigns, checked, runs, activeCampaign, linedUp, setLinedUp, onStart }) {
    const t = useTheme();
    const { road, now, next } = readCompass(runs, campaigns, activeCampaign);
    const [picked, setPicked] = useState(null);
    const [skip, setSkip] = useState(0);
    const shown = picked ?? next;
    const all = picksFor(shown, roadmap, activeCampaign);
    const picks = all.length <= PICKS ? all : Array.from({ length: PICKS }, (_, i) => all[(skip + i) % all.length]);
    const lined = campaigns.find((c) => c.lordId === linedUp);
    const steps = road.slice(-5);

    return (
        <div style={{ flex: 1, overflowY: "auto", padding: "24px 34px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "minmax(320px, 540px) minmax(300px, 1fr)", gap: 32, alignItems: "start" }}>
                <Dial now={now} next={next} shown={shown} nowLord={road.at(-1)?.camp.lord} campaigns={campaigns} checked={checked} onPick={(p) => { setPicked(p === next ? null : p); setSkip(0); }} />
                <div>
                    <Label>The road so far</Label>
                    <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 24, flexWrap: "wrap", fontSize: 13 }}>
                        {road.length > steps.length && <span style={{ color: t.text4 }}>…</span>}
                        {steps.map(({ run, camp }, i) => <Step key={run.id} name={camp.lord} point={pointOf(camp.alignment)} arrow={i > 0} />)}
                        <Step name={lined ? lined.lord : "Pick one"} point={lined ? pointOf(lined.alignment) ?? next : next} arrow={steps.length > 0} open />
                    </div>

                    {lined && (
                        <div style={{ marginBottom: 22 }}>
                            <Label color={t.accent}>Lined up next</Label>
                            <Pick camp={lined} color={t.accent}>
                                <Btn onClick={() => setLinedUp(null)}>Never mind</Btn>
                                <Btn color={t.accent} filled onClick={() => onStart(lined)}>▷ Start</Btn>
                            </Pick>
                        </div>
                    )}

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, minHeight: 32 }}>
                        <Label color={t.name === "dark" ? shown.color : t.text2} style={{ margin: 0 }}>{all.length ? `Picks for ${shown.id}` : shown.id}{shown !== next && " · off the road"}</Label>
                        {all.length > PICKS && <Btn onClick={() => setSkip((s) => (s + PICKS) % all.length)}>🎲 Show me others</Btn>}
                    </div>
                    {picks.map((e) => (
                        <Pick key={e.lordId} camp={e} color={shown.color}>
                            {e.lordId === linedUp ? <span style={{ fontSize: 12, color: t.text4 }}>Lined up</span> : <Btn color={t.accent} filled onClick={() => setLinedUp(e.lordId)}>Line it up</Btn>}
                        </Pick>
                    ))}
                    {!all.length && <div style={{ fontSize: 13, color: t.text3 }}>Nothing left to play for {shown.id}. Click another point of the compass.</div>}
                    <div style={{ fontSize: 12, color: t.text4, lineHeight: 1.6, marginTop: 14 }}>
                        Win or end a campaign and the needle turns clockwise. Picks are your Roadmap's current lords, easiest first, so locked lords stay hidden and DLC you don't own is skipped. Coop campaigns don't move the needle.
                    </div>
                </div>
            </div>
        </div>
    );
}

function Step({ name, point, arrow, open }) {
    const t = useTheme();
    return (
        <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {arrow && <span style={{ color: t.text4 }}>→</span>}
            <span style={{ border: `1px ${open ? "dashed" : "solid"} ${point.color}90`, background: `${point.color}18`, borderRadius: 8, padding: "7px 13px", color: t.text1 }}>
                {name}<span style={{ color: t.name === "dark" ? point.color : t.text3, marginLeft: 7, fontSize: 11.5 }}>{point.id}</span>
            </span>
        </span>
    );
}

function Pick({ camp, color, children }) {
    const t = useTheme();
    return (
        <div style={{ display: "flex", gap: 14, alignItems: "center", background: t.bg3, border: `1px solid ${t.border}`, borderLeft: `3px solid ${color}`, borderRadius: 10, padding: "13px 16px", marginBottom: 10 }}>
            <Crest camp={camp} size={44} />
            <div style={{ flex: 1, minWidth: 0 }}>
                <div className="gk-title" style={{ fontSize: 15, color: t.text1 }}>{camp.lord}</div>
                <div style={{ fontSize: 12, color: t.text3 }}>{camp.faction} · <span style={{ color: t.name === "dark" ? camp.tierColor : t.text2 }}>{camp.tierLabel.toLowerCase()}</span>{camp.styleLabel && ` · ${camp.styleLabel}`}</div>
                {camp.note && <div style={{ fontSize: 12.5, color: t.text2, marginTop: 4, lineHeight: 1.5 }}>{camp.note}</div>}
            </div>
            <div style={{ display: "flex", gap: 8 }}>{children}</div>
        </div>
    );
}
