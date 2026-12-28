// Challenge runs: self-imposed rules for one lord, built from the units, items and heroes his roster
// has in the game data (which comes from SFO when it's enabled; see scripts/refresh-game-data.ps1).
// A challenge is an achievement with challenge: true and target: lordId.

const plain = (unit) => unit.replace(/\s*\([^)]*\)$/, "");
const unique = (names) => [...new Set(names)];
const list = (names, word = "or") => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} ${word} ${names.at(-1)}`);

// What to go without, by how much a race usually leans on it.
const WITHOUT = {
    "Artillery & war machines": { title: "No big guns", what: "artillery or war machines" },
    Cavalry: { title: "On foot", what: "cavalry" },
    "Missile infantry": { title: "Up close and personal", what: "missile infantry" },
    Monsters: { title: "No monsters", what: "monsters" },
};

export function suggestChallenges(camp, details) {
    const units = details?.bestUnits ?? [];
    const own = unique(units.filter((u) => u.own.length).map((u) => plain(u.unit)));
    const shared = unique(units.filter((u) => !u.own.length).map((u) => plain(u.unit))).filter((u) => !own.includes(u));
    const base = { rule: "manual", challenge: true, target: camp.lordId };
    const out = [];

    if (own.length >= 2) {
        const core = own.slice(0, 3);
        out.push({ ...base, icon: "⚔️", title: `${core[0]} first`, note: `Win a campaign with at least half of your lord's army made up of ${list(core)}` });
    }
    // The kind of unit his roster has most of, among those he can do without.
    const roles = Object.keys(WITHOUT).map((role) => [role, units.filter((u) => u.role === role).length]).filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]);
    const most = roles[0];
    if (most) out.push({ ...base, icon: "🛡️", title: WITHOUT[most[0]].title, note: `Win a campaign without ever recruiting ${WITHOUT[most[0]].what} (${most[1]} on the roster to resist)` });
    if (own.length && shared.length >= 4) {
        const underdogs = shared.slice(-3);
        out.push({ ...base, icon: "🐉", title: "The underdogs", note: `Win a campaign with ${list(underdogs, "and")} always in your lord's army: none of the lord's own skills help them` });
    }
    const quests = (details?.items ?? []).map((i) => i.name);
    if (quests.length) out.push({ ...base, icon: "👑", title: "Full regalia", note: `Win a campaign with ${list(quests, "and")} equipped` });
    const heroes = (details?.heroes ?? []).filter((h) => !h.unverified).map((h) => h.name);
    if (heroes.length) out.push({ ...base, icon: "🌟", title: "Legends assemble", note: `Have ${list(heroes, "and")} in your service${heroes.length > 1 ? " at the same time" : " when you win"}` });
    out.push({ ...base, icon: "💀", title: "Never beaten", note: `Win a campaign without your lord ever losing a battle, reloads not allowed` });
    out.push({ ...base, icon: "🔥", title: "Blitz", rule: "run", victory: "Short", count: 70, note: "" });
    out.push({ ...base, icon: "🎯", title: "The long war, short", rule: "run", victory: "Long", count: 120, note: "" });
    return out;
}

// Challenges taken on for this lord and not beaten yet.
export const openChallenges = (achievements, lordId) => achievements.filter((a) => a.challenge && a.target === lordId && !a.earnedAt);
