import { useState } from "react";
import { useTheme } from "../context/ThemeContext";
import { useLordDetails } from "../hooks/useLordDetails";
import { coopAsRun, day, outcome } from "../utils/runs";
import { COOP_COLOR } from "../utils/coop";
import RunForm from "../components/RunForm";
import RunRecap from "../components/RunRecap";
import { Btn, Crest, PageHeader, StatStrip } from "../components/ui";

const FILTERS = [
    ["all", "All", () => true],
    ["won", "Won", (r) => r.result === "won"],
    ["ended", "Ended early", (r) => r.result === "ended"],
    ["coop", "Coop", (r) => r.coop],
];

// Running campaigns first, then the latest; ones without dates at the bottom.
const when = (r) => (r.result ? r.endedAt ?? r.startedAt ?? 0 : Infinity);

export default function PastCampaigns({ runs, coop, campaigns, sessionLog, onOpen, onAdd, onUpdate, onResume, onRemove }) {
    const t = useTheme();
    const details = useLordDetails();
    const [filter, setFilter] = useState("all");
    const [selectedId, setSelectedId] = useState(null);
    const [form, setForm] = useState(null); // null | "new" | the run being edited

    const everything = [...runs, ...coop.map(coopAsRun)].sort((a, b) => (when(b) === when(a) ? 0 : when(b) - when(a)));
    const shown = everything.filter(FILTERS.find(([id]) => id === filter)[2]);
    // Opens on the latest one that's over, since a running campaign has the Dashboard.
    const run = shown.find((r) => r.id === selectedId) ?? shown.find((r) => r.result) ?? shown[0];
    const campOf = (r) => campaigns.find((c) => c.lordId === r.lordId);
    const turnOf = (r) => r.turn ?? (sessionLog[r.id] ?? []).find((e) => e.turn != null)?.turn ?? null;
    const turns = everything.reduce((sum, r) => sum + (turnOf(r) ?? 0), 0);
    const attempts = (r) => everything.filter((x) => x.lordId === r.lordId && !x.coop === !r.coop).length;

    return (
        <div style={{ padding: "30px 42px", overflowY: "auto", height: "100%", boxSizing: "border-box" }}>
            <PageHeader over="Every run, won or not" title="Past Campaigns" right={
                <StatStrip items={[
                    { label: "Campaigns", value: everything.length, color: t.accent },
                    { label: "Won", value: everything.filter((r) => r.result === "won").length, color: "#4ade80" },
                    { label: "Ended early", value: everything.filter((r) => r.result === "ended").length, color: t.text3 },
                    ...(turns ? [{ label: "Turns played", value: turns.toLocaleString(), color: t.text1 }] : []),
                ]} />
            } />
            <div style={{ display: "flex", gap: 8, marginBottom: 18, alignItems: "center" }}>
                {FILTERS.map(([id, label, test]) => (
                    <button key={id} onClick={() => setFilter(id)} style={{ fontSize: 12, padding: "5px 13px", borderRadius: 14, cursor: "pointer", fontFamily: "inherit", background: filter === id ? `${t.accent}22` : "transparent", border: `1px solid ${filter === id ? t.accent + "80" : t.border}`, color: filter === id ? t.accent : t.text3 }}>{label} {everything.filter(test).length}</button>
                ))}
                <Btn color={t.accent} style={{ marginLeft: "auto" }} onClick={() => setForm("new")}>＋ Add one by hand</Btn>
            </div>

            {!run ? (
                <div style={{ fontSize: 14, color: t.text3, lineHeight: 1.7, padding: "30px 0", textAlign: "center" }}>
                    {everything.length ? "No campaigns like that yet." : "Nothing here yet. Every campaign you start is kept here, whether you win it or stop early. Older ones can be added by hand."}
                </div>
            ) : (
                <div style={{ display: "grid", gridTemplateColumns: "320px minmax(0, 1fr)", gap: 20, alignItems: "start" }}>
                    <div>
                        {shown.map((r) => {
                            const camp = campOf(r), on = r.id === run.id, end = outcome(r, t), turn = turnOf(r);
                            return (
                                <button key={r.id} onClick={() => setSelectedId(r.id)} aria-pressed={on} style={{ display: "flex", width: "100%", textAlign: "left", fontFamily: "inherit", cursor: "pointer", gap: 12, alignItems: "center", padding: "12px 14px", borderRadius: 10, marginBottom: 10, border: `1px solid ${on ? t.accent + "80" : t.border}`, background: on ? `${t.accent}16` : t.bg3 }}>
                                    <Crest camp={camp} size={38} />
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ fontSize: 14.5, color: t.text1 }}>{camp?.lord ?? r.lordId}</div>
                                        <div style={{ fontSize: 11.5, color: t.text4 }}>{camp?.faction}{r.coop && <span style={{ color: COOP_COLOR }}> · coop</span>}{attempts(r) > 1 && ` · ${attempts(r)} runs`}</div>
                                        <div style={{ fontSize: 11.5, marginTop: 3, color: end.color }}>{end.icon} {end.text}{turn && <span style={{ color: t.text3 }}> · turn {turn}</span>}</div>
                                        {(r.startedAt || r.endedAt) && <div style={{ fontSize: 11, color: t.text4, marginTop: 2 }}>{r.result ? day(r.endedAt ?? r.startedAt) : `since ${day(r.startedAt)}`}</div>}
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                    <RunRecap
                        key={run.id} run={run} camp={campOf(run)} log={sessionLog[run.id] ?? []}
                        details={details?.lords?.[run.lordId]} goalsSource={details?.goalsSource ?? "vanilla"}
                        onOpen={() => onOpen(run.coop ? run.id : null)} onEdit={() => setForm(run)} onUpdate={(changes) => onUpdate(run, changes)}
                        onResume={() => onResume(run)} onRemove={() => onRemove(run)}
                    />
                </div>
            )}
            {form && <RunForm run={form === "new" ? null : form} campaigns={campaigns} onClose={() => setForm(null)} onSave={(changes) => (form === "new" ? onAdd(changes) : onUpdate(form, changes))} />}
        </div>
    );
}
