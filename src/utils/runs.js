import { load, save } from "../hooks/usePersist";
import { PROGRESS_KEY } from "./progress";
import { COOP_COLOR } from "./coop";
import { VICTORIES, VICTORY_COLORS } from "./constants";

// Every solo campaign you start is a run, and stays on record however it ends:
//   { id, lordId, startedAt, endedAt, result, victory, kills, turn, note, goals, next }
//   result  null while running, then "won" or "ended" (stopped early)
//   goals   ticked victory goals: { goal id: true or how far along }
//   next    "your next move": { text, turn, at }
// Coop campaigns keep the same fields on their own records (utils/coop.js).

export const RUNS_KEY = "tww3_runs";
const MISCLICK = 10 * 60 * 1000;

export const isRunningRun = (r) => !r.result;

let lastId = 0;
export function newRun(lordId, fields = {}) {
    lastId = Math.max(Date.now(), lastId + 1);
    return {
        id: `run_${lastId}`, lordId, startedAt: Date.now(), endedAt: null, result: null, victory: null,
        kills: null, turn: null, note: "", goals: {}, next: null, ...fields,
    };
}

// Started and dropped again straight away with nothing written down: not worth a place in the history.
export const isMisclick = (run, log) => Date.now() - run.startedAt < MISCLICK && !log?.length && !run.next && !run.turn && !run.note && !Object.keys(run.goals ?? {}).length;

// The progress entry after finishing a lord (again): a replay never lowers the best victory.
export function bestProgress(old, { victory, kills }) {
    const better = !old?.done || VICTORIES.indexOf(victory) >= VICTORIES.indexOf(old.victory);
    const next = better ? { done: true, victory } : { ...old };
    if (better && (kills ?? old?.kills) != null) next.kills = kills ?? old.kills;
    return next;
}

// A coop campaign in the same shape as a solo run, for the history.
export const coopAsRun = (c) => ({ ...c, coop: true, result: c.endedAt ? (c.done ? "won" : "ended") : null });

export const day = (at) => new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export function outcome(run, t) {
    if (!run.result) return { icon: "▶", text: "In progress", color: run.coop ? COOP_COLOR : t.accent };
    if (run.result === "won") return { icon: "🏆", text: run.victory ? `${run.victory} victory` : "Won", color: VICTORY_COLORS[run.victory] ?? "#4ade80" };
    return { icon: "⚑", text: "Ended early", color: t.text3 };
}

export const lastTurn = (run, sessionLog, chronicle) =>
    run?.turn ?? chronicle?.turn ?? (sessionLog ?? []).find((e) => e.turn != null)?.turn ?? null;

// One-time start of the history from what was already saved: finished lords, the active campaign,
// and lords with session log entries but no result. The session log and added lords, which used to
// be kept per lord, are copied to the run they belong to.
export function migrateRuns() {
    if (load(RUNS_KEY, null) !== null) return;
    const progress = load(PROGRESS_KEY, {});
    const active = load("tww3_activeCampaign", null);
    const since = load("tww3_activeSince", null);
    const logs = load("tww3_sessionLog", {});
    const extras = load("tww3_extraLords", {});
    const logged = Object.keys(logs).filter((k) => !/^(coop|run)_/.test(k) && logs[k]?.length);
    const done = Object.keys(progress).filter((k) => progress[k]?.done);
    const lords = [...new Set([...done, ...logged, ...(active ? [active] : [])])];

    const runs = lords.map((lordId) => {
        const log = logs[lordId] ?? [];
        const times = log.map((e) => e.at);
        const first = times.length ? Math.min(...times) : null;
        const running = lordId === active;
        const p = progress[lordId];
        const run = newRun(lordId, {
            startedAt: running ? Math.min(since?.id === active ? since.at : Date.now(), first ?? Infinity) : times.length > 1 ? first : null, // one entry only says when it was over
            endedAt: running || !times.length ? null : Math.max(...times),
            result: running ? null : p?.done ? "won" : "ended",
            victory: running ? null : p?.victory ?? null,
            kills: running ? null : p?.kills ?? null,
            turn: running ? null : lastTurn(null, log),
        });
        if (log.length) logs[run.id] = log;
        if (extras[lordId]) extras[run.id] = extras[lordId];
        return run;
    });
    save("tww3_sessionLog", logs);
    save("tww3_extraLords", extras);
    save(RUNS_KEY, runs);
}
