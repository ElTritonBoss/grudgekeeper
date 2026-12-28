// Reads every faction's Immortal Empires victory goals from the campaign script
// victory_objectives_config.lua and turns them into plain text. Used by build-lord-details.mjs.
//
// The script holds one Lua table per faction:
//   factions = { <faction key> = { short = { objectives = { generate_X_objective(...), ... } }, long = ... } }
// Most objectives name their own text; the rest get a sentence built from their arguments.

// --- a small reader for the Lua the config uses: tables, strings, numbers and calls ---
function readLua(src, start) {
    let i = start;
    const ws = () => {
        for (;;) {
            while (i < src.length && /\s/.test(src[i])) i++;
            if (!src.startsWith("--", i)) return;
            const block = /^--\[\[/.test(src.slice(i, i + 4));
            const end = block ? src.indexOf("]]", i) + 2 : src.indexOf("\n", i);
            i = end <= 1 ? src.length : end;
        }
    };
    const list = (close) => { // items up to `close`, after the opening bracket
        const items = [], named = {};
        for (;;) {
            ws();
            if (i >= src.length) throw new Error("unexpected end of script");
            if (src[i] === close) { i++; break; }
            const key = /^(?:([A-Za-z_]\w*)|\[\s*"([^"]+)"\s*\])\s*=(?!=)/.exec(src.slice(i, i + 200));
            if (key) { i += key[0].length; named[key[1] ?? key[2]] = value(); } else items.push(value());
            ws();
            if (src[i] === "," || src[i] === ";") i++;
        }
        return { items, named };
    };
    const value = () => {
        ws();
        if (src[i] === "{") {
            i++;
            const { items, named } = list("}");
            return Object.keys(named).length ? named : items;
        }
        if (src[i] === '"') {
            const end = src.indexOf('"', i + 1);
            const s = src.slice(i + 1, end);
            i = end + 1;
            return s;
        }
        const word = /^[^\s,;(){}]+/.exec(src.slice(i, i + 200))?.[0];
        if (!word) throw new Error(`unexpected "${src.slice(i, i + 20)}"`);
        i += word.length;
        ws();
        if (src[i] === "(") { i++; return { call: word, args: list(")").items }; }
        if (word === "true") return true;
        if (word === "false") return false;
        if (word === "nil") return null;
        return Number.isNaN(Number(word)) ? { name: word } : Number(word);
    };
    return value();
}

const join = (names, word = "and") => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} ${word} ${names.at(-1)}`);
const nameList = (keys, name) => [...new Set((Array.isArray(keys) ? keys : []).map(name).filter(Boolean))];

// Argument positions of the generators the config calls (from victory_objectives_config_utils.lua).
//   total: how many are needed.  text: the goal's own words, when it has none in the script.
const GENERATORS = {
    SCRIPTED_MISSION: { total: 2 },
    SCRIPTED_COMPLETE_SHORT_VICTORY: { skip: true },
    OCCUPY_LOOT_RAZE_OR_SACK_X_SETTLEMENTS: { total: 0, text: (a) => `Occupy, loot, raze or sack ${a[0]} settlements` },
    ALL_PLAYERS_RAZE_SACK_OR_OWN_X_SETTLEMENTS: { total: 0, text: (a) => `Between all players, raze, sack or own ${a[0]} settlements` },
    DESTROY_FACTION: {
        factions: 0,
        text: (a, n) => `Destroy ${join(nameList(a[0], n.faction))}${a[1] || a[2] ? ` (${join([a[1] && "confederating", a[2] && "making them a vassal"].filter(Boolean), "or")} also counts)` : ""}`,
    },
    CONTROL_N_PROVINCES_INCLUDING: { provinces: 0, total: 1, text: (a, n) => controlText(a, nameList(a[0], n.province), "provinces") },
    CONTROL_N_REGIONS_FROM: { regions: 0, total: 1, text: (a, n) => controlText(a, nameList(a[0], n.region), "settlements") },
    CONTROL_N_REGIONS_INCLUDING: { regions: 0, total: 1, text: (a, n) => controlText(a, nameList(a[0], n.region), "settlements") },
    OWN_N_REGIONS_INCLUDING: { regions: 0, total: 1, text: (a, n) => controlText(a, nameList(a[0], n.region), "settlements", "Own") },
    CAPTURE_REGIONS: { regions: 0, total: 1, text: (a, n) => controlText(a, nameList(a[0], n.region), "settlements", "Capture") },
    OWN_N_PORTS_INCLUDING: { total: 1, text: (a, n) => controlText(a, nameList(a[0], n.region), "ports", "Own") },
    RAZE_OR_SACK_N_DIFFERENT_SETTLEMENTS_INCLUDING: { total: 1, text: (a, n) => `Raze or sack ${a[1]} different settlements${a[0]?.length ? `, including ${join(nameList(a[0], n.region))}` : ""}` },
    SPEND_AT_LEAST_X_OF_A_POOLED_RESOURCE: { total: 0, text: (a, n) => `Spend ${a[0].toLocaleString("en")} ${n.resource(a[1])}` },
    HAVE_AT_LEAST_X_OF_A_POOLED_RESOURCE: { total: 1, text: (a, n) => `Have ${a[1].toLocaleString("en")} ${n.resource(a[0])}` },
    HAVE_AT_LEAST_X_MONEY: { total: 0, text: (a) => `Have ${a[0].toLocaleString("en")} gold in the treasury` },
    FIGHT_SET_PIECE_BATTLE: { text: (a, n) => `Win the quest battle: ${n.battle(a[0])}` },
    PERFORM_RITUAL_BY_CATEGORY: { total: 1, text: (a, n) => `Perform ${a[1] ?? 1} ${n.ritualCategory(a[0])} rituals` },
    PERFORM_RITUAL_BY_KEY_LIST: { total: 1, text: (a, n) => `Perform ${a[1] > 1 ? `${a[1]} of these rituals` : "the ritual"}: ${join(nameList(a[0], n.ritual), "or")}` },
    KILL_X_ENTITIES_BY: { total: 0, text: (a) => `Kill ${a[0].toLocaleString("en")} enemies` },
    CONSTRUCT_BUILDINGS_FROM: { total: 0, text: (a, n) => `Build ${a[2].length > 1 ? `${a[0]} of: ` : ""}${join(nameList(a[2], n.building), "or")}` },
    CONSTRUCT_BUILDINGS_INCLUDING: { total: 0, text: (a, n) => `Build ${join(nameList(a[2], n.building))}` },
    CONSTRUCT_N_OF_A_BUILDING: { total: 0, text: (a, n) => `Build ${n.building(a[2])}${a[0] > 1 ? ` in ${a[0]} settlements` : ""}` },
    RESEARCH_N_TECHS_INCLUDING: { total: 0, text: (a, n) => `Research ${a[0]} technologies: ${join(nameList(a[1], n.tech))}` },
    RESEARCH_TECHNOLOGY: { text: (a, n) => `Research ${n.tech(a[0])}` },
    OWN_N_UNITS: { total: 0, text: (a, n) => (a[1]?.length ? `Have ${a[0]} units of: ${join(nameList(a[1], n.unit), "or")}` : `Have ${a[0]} units in your armies`) },
    RECRUIT_N_UNITS_FROM: { total: 1, text: (a, n) => `Recruit ${a[1]} units of: ${join(nameList(a[0], n.unit), "or")}` },
    ACHIEVE_CHARACTER_RANK: { total: 0, text: (a) => `Get ${a[0] > 1 ? `${a[0]} characters` : "a character"} to rank ${a[1]}` },
    COMPLETE_N_MISSIONS_OF_CATEGORY: { total: 0, text: (a) => `Complete ${a[0]} missions` },
};

function controlText(a, names, what, verb = "Control") {
    const n = a[1] ?? names.length;
    if (!names.length) return `${verb} ${n} ${what}`;
    if (n > names.length) return `${verb} ${join([...names, `${n - names.length} more ${what}`])}`;
    if (n === names.length) return `${verb} ${join(names)}`;
    return `${verb} ${n} of these ${what}: ${join(names, "or")}`;
}

// "Recruit %2% Hags\nCurrent total: %n / %n" -> "Recruit 3 Hags". The first %n is progress so far.
function fillText(raw, total) {
    const n = Number.isFinite(total) ? total.toLocaleString("en") : "";
    return raw
        .replace(/(?:\\+n)?[^\\\n.:]*:?\s*\(?%n\s*\/\s*%n\)?/g, " ")
        .replace(/%[12]%|%n/g, n);
}

// Settlements (or factions) named in the listener that completes a scripted goal:
//   add_listener_SCRIPTED_CONSTRUCT_BUILDINGS_IN_REGION(..., "<script key>", faction_key, "<region>", ...)
function watchedPlaces(src, faction, scriptKey) {
    const block = src.indexOf(`["${faction}"] = function`);
    const quoted = `"${scriptKey}",`;
    const uses = [];
    for (let i = src.indexOf(quoted); i >= 0; i = src.indexOf(quoted, i + 1)) {
        const open = src.lastIndexOf("(", i);
        const call = src.slice(open, src.indexOf(")", i));
        if (/add_listener_\w+$/.test(src.slice(open - 90, open))) uses.push([i, call]);
    }
    // Factions of one race can share a goal's key, so prefer the listener set up for this faction.
    const next = src.indexOf("\n\t[", block + 1);
    const mine = uses.filter(([i]) => block >= 0 && i > block && i < next);
    const picked = mine.length ? mine : uses.length === 1 ? uses : [];
    return picked.flatMap(([, call]) => call.match(/"\w+"/g)?.map((k) => k.slice(1, -1)).filter((k) => k !== faction) ?? []);
}

// src: the config script. text(key): localised text with {{tr:}} filled in. clean(s): strips markup.
// findGlobal(name): source of the script that assigns a global list, for the odd goal kept elsewhere.
// Returns Map(faction key or lord key -> { short, long, domination, multiplayer }), each a list of
// { id, text, need?, factions?, regions? }.
// buildingName(key): the building's name (its text key ends in the race that builds it).
export function readVictoryGoals(src, { text, clean, unitName, buildingName, findGlobal = () => null }) {
    const at = /\bfactions\s*=\s*\{/.exec(src);
    if (!at) throw new Error("no factions table in the script");
    const table = readLua(src, src.indexOf("{", at.index));

    const first = (...keys) => keys.map((k) => clean(text(k))).find(Boolean) ?? "";
    const pretty = (key) => String(key).replace(/^wh\d?_(main|dlc\d+|twa\d+|pro\d+)_(combi_(region|province)_)?/, "").replace(/_/g, " ");
    const names = {
        faction: (k) => first(`factions_screen_name_${k}`) || pretty(k),
        region: (k) => first(`regions_onscreen_${k}`) || pretty(k),
        province: (k) => first(`provinces_onscreen_${k}`) || pretty(k),
        battle: (k) => first(`battle_set_pieces_localised_name_${k}`, `battles_localised_name_${k}`) || pretty(k),
        resource: (k) => first(`pooled_resources_display_name_${k}`) || pretty(k),
        ritual: (k) => first(`rituals_display_name_${k}`) || pretty(k),
        ritualCategory: (k) => first(`ritual_categories_display_name_${k}`) || pretty(k),
        building: (k) => buildingName(k) || pretty(k),
        tech: (k) => first(`technologies_onscreen_name_${k}`) || pretty(k),
        unit: (k) => unitName(k) || pretty(k),
    };

    const unknown = new Set();
    const resolve = (v) => {
        if (!v?.name) return v;
        const other = findGlobal(v.name);
        const def = other && new RegExp(`^${v.name}\\s*=\\s*\\{`, "m").exec(other);
        if (!def) { unknown.add(v.name); return []; }
        return readLua(other, other.indexOf("{", def.index));
    };
    const goal = (key, call, type, n) => {
        const name = /^generate_(\w+)_objective$/.exec(call?.call ?? "")?.[1];
        const g = GENERATORS[name];
        if (!g) { unknown.add(call?.call ?? JSON.stringify(call)); return null; }
        if (g.skip) return null;
        const a = call.args.map(resolve);
        const total = typeof a[g.total] === "number" ? a[g.total] : null;
        const own = a.find((x, i) => i > 0 && typeof x === "string" && text(x) && !/^(factions|pooled)/.test(x));
        const line = (own ? clean(fillText(text(own), total)) : "") || (g.text ? clean(g.text(a, names)) : "");
        if (!line) { unknown.add(`${name}: ${a[1] ?? a[0]}`); return null; }
        const out = { id: `${type}:${name === "SCRIPTED_MISSION" ? a[0] : `${name}:${n}`}`, text: line };
        if (total > 1) out.need = total;
        if (Array.isArray(a[g.factions])) out.factions = a[g.factions];
        if (Array.isArray(a[g.regions])) out.regions = a[g.regions];
        // "Construct landmark: Big Fort in the following settlement:" - the game shows the list below the
        // goal. Take it from the arguments, or from the script that watches the goal; otherwise say so.
        if (own && (/:$/.test(line) || out.regions)) {
            const kinds = [["region", /_region_/], ["province", /_province_/], ["unit", /_(inf|mon|cav|art|veh)_/]];
            const nameOf = (k) => (g.factions === undefined && buildingName(k)) || names[kinds.find(([, re]) => re.test(k))?.[0]]?.(k);
            const named = a.filter(Array.isArray).flatMap((l) => nameList(l, nameOf));
            const items = named.length || !/:$/.test(line) ? named
                : name === "CONSTRUCT_N_OF_A_BUILDING" ? nameList([a[2]], names.building)
                    : nameList(watchedPlaces(src, key, a[0]), (k) => first(`regions_onscreen_${k}`, `factions_screen_name_${k}`));
            if (!items.length && /the following|of these/.test(line)) out.text = line.replace(/:+$/, " (the game lists them)");
            else if (!items.length) out.text = line.replace(/:+$/, "");
            else if (!items.some((p) => line.includes(p))) out.text = `${line.replace(/[.:\s]+$/, "")}: ${join(items)}`.replace(/ in the following settlements?: /, " in ");
        }
        out.text = out.text.replace(/ in the following settlements?:+$/, "").replace(/:+$/, "").replace(/([^.])\.$/, "$1");
        return out;
    };

    const result = new Map();
    const add = (key, types) => {
        const goals = {};
        for (const [type, def] of Object.entries(types)) {
            const list = (resolve(def?.objectives) ?? []).map((c, n) => goal(key, c, type, n)).filter(Boolean);
            if (list.length) goals[type] = list;
        }
        if (Object.keys(goals).length) result.set(key, goals);
    };
    // Vlad and Isabella share a faction, so their goals are listed under the lord's own key.
    for (const [key, types] of Object.entries(table)) add(key, types);
    return { goals: result, unknown: [...unknown] };
}
