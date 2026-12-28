import { isDone } from "./constants";
import { isRunningRun } from "./runs";

// The War Compass: one alignment per point, and after each campaign the needle turns clockwise.
// Each lord's alignment comes from races.csv.
export const POINTS = [
    { id: "Order", at: "N", deg: -90, color: "#5aa0e0" },
    { id: "Destruction", at: "E", deg: 0, color: "#7ab648" },
    { id: "Chaos", at: "S", deg: 90, color: "#d8604a" },
    { id: "Death", at: "W", deg: 180, color: "#a884d8" },
];

export const pointOf = (alignment) => POINTS.find((p) => p.id === alignment);

const clockwise = (alignment) => POINTS[(POINTS.findIndex((p) => p.id === alignment) + 1) % POINTS.length];

const begun = (r) => r.startedAt ?? r.endedAt ?? 0;

// Where the needle is and where it goes next.
//   road     the campaigns that got you here, oldest first
//   now      the active campaign's point, or null between campaigns
//   next     the point to pick from
export function readCompass(runs, campaigns, activeCampaign) {
    const road = [...runs].filter((r) => !isRunningRun(r) || r.lordId === activeCampaign)
        .sort((a, b) => isRunningRun(a) - isRunningRun(b) || begun(a) - begun(b))
        .map((run) => ({ run, camp: campaigns.find((c) => c.lordId === run.lordId) }))
        .filter((s) => pointOf(s.camp?.alignment))
        // A lord played again straight away is still the same stop.
        .filter((s, i, all) => all[i + 1]?.camp !== s.camp);
    const last = road.at(-1);
    const now = last && isRunningRun(last.run) ? pointOf(last.camp.alignment) : null;
    return { road, now, next: last ? clockwise(last.camp.alignment) : POINTS[0] };
}

// The lords you could play at a point: the open cards of the Roadmap, so locked lords stay hidden
// and DLC you don't own is skipped. Easiest first.
export function picksFor(point, roadmap, activeCampaign) {
    return roadmap.flatMap((tier) => tier.entries)
        .filter((e) => e.alignment === point.id && !e.complete && !e.needsDlc && e.id !== activeCampaign)
        .sort((a, b) => a.difficulty - b.difficulty || a.faction.localeCompare(b.faction));
}

export function tally(point, campaigns, checked) {
    const lords = campaigns.filter((c) => c.alignment === point.id && (c.owned || isDone(checked[c.lordId])));
    return { won: lords.filter((c) => isDone(checked[c.lordId])).length, of: lords.length };
}
