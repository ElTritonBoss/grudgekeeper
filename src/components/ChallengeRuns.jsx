import { useState } from "react";
import { useTheme } from "../context/ThemeContext";
import { useLordDetails } from "../hooks/useLordDetails";
import { suggestChallenges } from "../utils/challenges";
import { describe } from "../utils/achievements";
import { Btn, Label, fieldStyle } from "./ui";

// Suggested challenges for one lord; taking one on adds it to the achievements below.
export default function ChallengeRuns({ campaigns, achievements, activeCampaign, onAdd }) {
    const t = useTheme();
    const details = useLordDetails();
    const [picked, setPicked] = useState(null);
    // Lords still locked on the Roadmap aren't a secret here: All Factions lists every lord too.
    const lords = campaigns.filter((c) => c.owned);
    const camp = lords.find((c) => c.lordId === (picked ?? activeCampaign)) ?? lords[0];
    if (!camp) return null;
    const taken = achievements.filter((a) => a.challenge && a.target === camp.lordId).map((a) => a.title);
    const lord = details?.lords?.[camp.lordId];

    return (
        <div style={{ background: t.bg3, border: `1px solid ${t.border}`, borderRadius: 12, padding: "16px 18px", marginBottom: 22 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 12, flexWrap: "wrap" }}>
                <Label color={t.accent} style={{ margin: 0 }}>Challenge runs</Label>
                <select value={camp.lordId} onChange={(e) => setPicked(e.target.value)} style={{ ...fieldStyle(t), padding: "6px 9px" }}>
                    {lords.map((c) => <option key={c.lordId} value={c.lordId}>{c.faction} · {c.lord}{c.lordId === activeCampaign ? " (playing)" : ""}</option>)}
                </select>
                <span style={{ fontSize: 11.5, color: t.text4 }}>
                    {lord ? "Rules to play by, built from this lord's roster in your game files." : "Run scripts\\refresh-game-data.ps1 to get challenges built from this lord's own units."}
                </span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: 10 }}>
                {suggestChallenges(camp, lord).map((c) => {
                    const on = taken.includes(c.title);
                    return (
                        <div key={c.title} style={{ display: "flex", gap: 11, border: `1px ${on ? "solid" : "dashed"} ${on ? t.accent + "70" : t.border}`, borderRadius: 10, padding: "11px 13px", alignItems: "flex-start" }}>
                            <span style={{ fontSize: 19 }}>{c.icon}</span>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontSize: 13.5, color: t.text1 }}>{c.title}</div>
                                <div style={{ fontSize: 12, color: t.text3, lineHeight: 1.5 }}>{describe(c, campaigns)}</div>
                            </div>
                            <Btn color={on ? t.text4 : t.accent} disabled={on} onClick={() => onAdd(c)} style={{ fontSize: 11, padding: "4px 11px" }}>{on ? "Taken on" : "Take it on"}</Btn>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
