// Victory goals of a lord, ticked per campaign (run.goals / coop.goals: { goal id: true, false or a count }).

export const GOAL_TYPES = [
    { id: "multiplayer", title: "Multiplayer victory", coop: true },
    { id: "short", title: "Short victory" },
    { id: "long", title: "Long victory", after: "needs the short one too" },
    { id: "story", title: "Campaign story", after: "in order" },
    { id: "domination", title: "Ultimate victory" },
];

// The goals read from the game (lord-details.json) win over the few in victory.csv, which are
// there for when the game data hasn't been built. The campaign stories only exist in the CSV.
export function goalsFor(details, csvGoals) {
    const fromCsv = (type) => csvGoals?.[type]?.map((text, i) => ({ id: `csv:${type}:${i}`, text }));
    const game = details?.goals;
    const all = game ? { ...game, story: fromCsv("story") } : { short: fromCsv("short"), long: fromCsv("long"), story: fromCsv("story") };
    const goals = Object.fromEntries(Object.entries(all).filter(([, l]) => l?.length));
    return Object.keys(goals).length ? goals : null;
}

const needed = (goal) => goal.need ?? (goal.regions?.length || 1);

// What the campaign chronicle can tell by itself: settlements taken and still held, and confederations.
function tracked(goal, log) {
    if (!log) return null;
    if (goal.regions) {
        const held = new Set();
        log.events.forEach((e) => {
            if (e.t === "region_gained") held.add(e.region);
            if (e.t === "region_lost") held.delete(e.region);
        });
        return goal.regions.filter((r) => held.has(r)).length;
    }
    if (/^Confederate (another|\d+|at least)/.test(goal.text) && !/legendary lord/i.test(goal.text) && !/bloodline/.test(goal.id)) return log.events.filter((e) => e.t === "confederation").length;
    return null;
}

// { done, have, need, tracked } for one goal.
export function goalState(goal, ticks, log) {
    const need = needed(goal);
    const mine = ticks?.[goal.id];
    const seen = tracked(goal, log);
    if (mine === true) return { done: true, have: need, need, tracked: false };
    const have = mine === false ? 0 : Math.min(need, Math.max(Number(mine) || 0, seen ?? 0));
    return { done: have >= need, have, need, tracked: seen != null && mine == null };
}

export function goalProgress(list, ticks, log) {
    return { done: list.filter((g) => goalState(g, ticks, log).done).length, of: list.length };
}
