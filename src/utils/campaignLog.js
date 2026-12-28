// Parses a campaign log written by the logger mod (mod/grudgekeeper_logger):
// one JSON object per line. See docs/campaign-logger.md for the format.

const RESULT_LABELS = {
    heroic_victory: "Heroic victory",
    decisive_victory: "Decisive victory",
    close_victory: "Close victory",
    pyrrhic_victory: "Pyrrhic victory",
    valiant_defeat: "Valiant defeat",
    close_defeat: "Close defeat",
    decisive_defeat: "Decisive defeat",
    crushing_defeat: "Crushing defeat",
};

export function resultLabel(result) {
    return RESULT_LABELS[result] ?? (result ? result.replace(/_/g, " ") : "Unknown result");
}

export function isVictory(result) {
    return typeof result === "string" && result.endsWith("_victory");
}

// Turns the raw log text into a campaign summary. Events logged after a save
// point are dropped when that save is loaded again, so a reload doesn't leave
// battles that "never happened" in the timeline.
export function parseCampaignLog(text) {
    let events = [];
    const unitNames = {};
    let start = null;
    let lastLoad = null;

    for (const line of text.split(/\r?\n/)) {
        if (!line.trim()) continue;
        let e;
        try { e = JSON.parse(line); } catch (_) { continue; } // a line still being written
        if (e.t === "unit_names") { Object.assign(unitNames, e.names); continue; }
        if (e.t === "load") {
            events = events.filter((x) => x.n <= e.n);
            lastLoad = e;
            continue;
        }
        if (e.t === "start") start = e;
        events.push(e);
    }

    // A lord can show up as both created and recruited; keep the first.
    const seen = new Set();
    events = events.filter((e) => {
        if (e.t !== "recruit" && e.t !== "character_created") return true;
        const cqi = e.character?.cqi;
        if (cqi == null) return true;
        if (seen.has(cqi)) return false;
        seen.add(cqi);
        return true;
    });

    const battles = events.filter((e) => e.t === "battle");
    const playerSide = (b) => b[b.player_side] ?? {};
    const enemySide = (b) => b[b.player_side === "attacker" ? "defender" : "attacker"] ?? {};
    const won = battles.filter((b) => isVictory(playerSide(b).result));
    const lastTurn = [...events].reverse().find((e) => e.t === "turn");
    const latest = events[events.length - 1];

    return {
        id: start?.campaign ?? latest?.campaign ?? null,
        faction: start?.faction ?? null,
        factionName: start?.faction_name ?? start?.faction ?? null,
        leader: start?.leader ?? null,
        startedAt: start?.at ?? null,
        turn: Math.max(latest?.turn ?? 0, lastLoad?.turn ?? 0) || null,
        lastActivity: latest?.at ?? null,
        events,
        unitNames,
        armies: lastTurn?.armies ?? [],
        stats: {
            battles: battles.length,
            won: won.length,
            lost: battles.length - won.length,
            heroic: battles.filter((b) => playerSide(b).result === "heroic_victory").length,
            kills: battles.reduce((sum, b) => sum + (playerSide(b).kills ?? 0), 0),
            losses: battles.reduce((sum, b) => sum + (playerSide(b).casualties ?? 0), 0),
            enemyLords: new Set(battles.flatMap((b) => (enemySide(b).armies ?? []).map((a) => a.lord?.cqi)).filter((c) => c != null)).size,
            regionsGained: events.filter((e) => e.t === "region_gained").length,
            regionsLost: events.filter((e) => e.t === "region_lost").length,
            recruited: events.filter((e) => e.t === "recruit" || e.t === "character_created").length,
        },
        playerSide,
        enemySide,
    };
}

export function unitName(unitNames, key) {
    const name = unitNames[key];
    return name && name !== key ? name : key.replace(/^wh\d?_(main|dlc\d+|pro\d+|twa\d+)_/, "").replace(/_/g, " ");
}

// The chronicle that belongs to a run: the latest log of that faction played while the run was
// going. Without the game data there is no telling the factions apart, so any log will do.
export function matchLog(logs, run, faction) {
    if (!run) return null;
    return logs.find((l) => (!faction || (l.faction ?? l.id.replace(/_\d{8}_\d{6}$/, "")) === faction)
        && (!run.startedAt || l.modified >= run.startedAt)
        && (!run.endedAt || (l.startedAt && new Date(l.startedAt).getTime() <= run.endedAt)))?.id ?? null;
}

const SESSION_GAP = 3 * 60 * 60 * 1000;

// What happened the last time this campaign was played (events up to a gap of three hours).
export function lastSession(log) {
    const events = log?.events ?? [];
    let from = events.length - 1;
    while (from > 0 && new Date(events[from].at) - new Date(events[from - 1].at) < SESSION_GAP) from--;
    const session = events.slice(Math.max(0, from));
    if (!session.length) return null;
    const battles = session.filter((e) => e.t === "battle");
    const won = battles.filter((b) => isVictory(log.playerSide(b).result)).length;
    const names = (type, name) => [...new Set(session.filter((e) => e.t === type).map(name).filter(Boolean))];
    const lost = names("region_lost", (e) => e.region_name);
    return {
        fromTurn: session[0].turn, toTurn: session.at(-1).turn, at: session.at(-1).at,
        won, lost: battles.length - won,
        taken: names("region_gained", (e) => e.region_name).filter((r) => !lost.includes(r)),
        lostRegions: lost,
        joined: names("confederation", (e) => e.faction_name),
        fallen: names("lord_down", (e) => e.character?.name),
    };
}

// The highlights of a whole campaign, for its page in Past Campaigns.
export function recap(log) {
    const { events, playerSide, enemySide, faction } = log;
    const battles = events.filter((e) => e.t === "battle");
    const champions = new Map(), enemies = new Map();
    for (const b of battles) {
        const mine = playerSide(b), theirs = enemySide(b);
        for (const a of mine.armies ?? []) {
            if (a.faction !== faction || !a.lord?.name) continue;
            const c = champions.get(a.lord.name) ?? { name: a.lord.name, kills: 0, battles: 0 };
            c.kills += a.lord_kills ?? 0;
            c.battles++;
            champions.set(a.lord.name, c);
        }
        for (const a of theirs.armies ?? []) {
            if (!a.lord?.name) continue;
            const e = enemies.get(a.lord.name) ?? { name: a.lord.name, faction: a.faction_name, battles: 0, lost: 0 };
            e.battles++;
            if (!isVictory(mine.result)) e.lost++;
            enemies.set(a.lord.name, e);
        }
    }
    const ranks = ["heroic_victory", "decisive_victory", "close_victory"];
    const best = [...battles].filter((b) => ranks.includes(playerSide(b).result))
        .sort((a, b) => ranks.indexOf(playerSide(a).result) - ranks.indexOf(playerSide(b).result) || (playerSide(b).kills ?? 0) - (playerSide(a).kills ?? 0))[0];
    return {
        champion: [...champions.values()].sort((a, b) => b.kills - a.kills || b.battles - a.battles)[0] ?? null,
        // One lord met twice is an acquaintance; from three battles, or a defeat, he's a nemesis.
        nemesis: [...enemies.values()].filter((e) => e.battles > 2 || e.lost > 0).sort((a, b) => b.lost - a.lost || b.battles - a.battles)[0] ?? null,
        finest: best ? { label: resultLabel(playerSide(best).result), place: best.region_name, turn: best.turn, kills: playerSide(best).kills } : null,
        fallen: [...new Set(events.filter((e) => e.t === "lord_down" && !e.wounded).map((e) => e.character?.name).filter(Boolean))],
        joined: [...new Set(events.filter((e) => e.t === "confederation").map((e) => e.faction_name).filter(Boolean))],
        settlements: events.filter((e) => e.t === "turn" && e.regions != null).map((e) => ({ turn: e.turn, settlements: Array.isArray(e.regions) ? e.regions.length : e.regions })),
    };
}

// "Longbeards ×2, Cannon" style summary of a list of unit keys.
export function summariseUnits(unitNames, keys) {
    const counts = new Map();
    for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
    return [...counts].map(([key, n]) => (n > 1 ? `${unitName(unitNames, key)} ×${n}` : unitName(unitNames, key)));
}
