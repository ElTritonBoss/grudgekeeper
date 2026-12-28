// Keeps dated copies of everything the app saves, so a cleared or corrupted
// browser store never takes your campaigns with it. Used by electron-main.js
// and by the Vite dev server.
//
//   GET  /local/backups          [{ name, kind, savedAt, size, summary }] newest first, plus the folder
//   GET  /local/backups/<name>   one backup
//   POST /local/backups          { kind, summary, data }  (kind: daily, manual or before-restore)
//
// There is one "daily" file per day, rewritten as you play; the others get a time in the name.

const fs = require("fs");
const path = require("path");

const NAME = /^grudgekeeper-(\d{4}-\d{2}-\d{2})(?:-(\d{6})-(manual|before-restore|earlier))?\.json$/;
const KEEP_DAILY = 14; // plus the newest one of each earlier month, for a year
const KEEP_MONTHLY = 12;
const KEEP_OTHER = 20;
const MAX_BYTES = 50 * 1024 * 1024;

const two = (n) => String(n).padStart(2, "0");
const dayOf = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const timeOf = (d) => `${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}`;

function listFiles(dir) {
    let names = [];
    try { names = fs.readdirSync(dir); } catch (_) { return []; }
    return names.map((name) => ({ name, match: NAME.exec(name) })).filter((f) => f.match)
        .map(({ name, match }) => ({ name, day: match[1], kind: match[3] ?? "daily" }));
}

function read(dir, name) {
    const backup = JSON.parse(fs.readFileSync(path.join(dir, name), "utf8"));
    if (backup?.format !== "grudgekeeper-backup" || typeof backup.data !== "object") throw new Error("not a Grudgekeeper backup");
    return backup;
}

function listBackups(dir) {
    return listFiles(dir).map(({ name, kind }) => {
        const size = fs.statSync(path.join(dir, name)).size;
        try {
            const { savedAt, summary } = read(dir, name);
            return { name, kind, size, savedAt, summary };
        } catch (_) {
            return { name, kind, size, savedAt: fs.statSync(path.join(dir, name)).mtimeMs, broken: true };
        }
    }).sort((a, b) => b.savedAt - a.savedAt);
}

function prune(dir) {
    const files = listFiles(dir).sort((a, b) => (a.name < b.name ? 1 : -1));
    const daily = files.filter((f) => f.kind === "daily");
    const months = new Set();
    const monthly = daily.slice(KEEP_DAILY).filter((f) => {
        const month = f.day.slice(0, 7);
        if (months.has(month) || months.size >= KEEP_MONTHLY) return false;
        months.add(month);
        return true;
    });
    const keep = new Set([...daily.slice(0, KEEP_DAILY), ...monthly, ...files.filter((f) => f.kind !== "daily").slice(0, KEEP_OTHER)].map((f) => f.name));
    for (const f of files) if (!keep.has(f.name)) fs.rmSync(path.join(dir, f.name), { force: true });
}

function saveBackup(dir, { kind = "daily", summary = null, data }, now = new Date()) {
    if (!data || typeof data !== "object" || !Object.keys(data).length) throw new Error("nothing to back up");
    if (!["daily", "manual", "before-restore"].includes(kind)) throw new Error("unknown kind of backup");
    fs.mkdirSync(dir, { recursive: true });
    const name = kind === "daily" ? `grudgekeeper-${dayOf(now)}.json` : `grudgekeeper-${dayOf(now)}-${timeOf(now)}-${kind}.json`;
    const file = path.join(dir, name);
    const text = JSON.stringify({ format: "grudgekeeper-backup", version: 1, savedAt: now.getTime(), summary, data }, null, 1);
    // If a lot has vanished since the last save today, keep the fuller file as well.
    if (kind === "daily" && fs.existsSync(file) && fs.statSync(file).size > 2 * Buffer.byteLength(text)) {
        fs.renameSync(file, path.join(dir, `grudgekeeper-${dayOf(now)}-${timeOf(now)}-earlier.json`));
    }
    // Write next to it first, so a crash halfway never leaves a broken backup.
    fs.writeFileSync(`${file}.tmp`, text);
    fs.renameSync(`${file}.tmp`, file);
    prune(dir);
    return name;
}

// Only pages the app itself served may read or write backups: a website open in the browser
// can reach localhost too, but can't fake these headers.
function fromApp(req) {
    if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host ?? "")) return false;
    return !req.headers.origin || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.origin);
}

// Express/Connect handler for /local/backups.
function backupsHandler(dir) {
    return (req, res) => {
        const send = (code, body) => {
            res.statusCode = code;
            res.setHeader("Content-Type", "application/json");
            res.setHeader("Cache-Control", "no-store");
            res.end(JSON.stringify(body));
        };
        const run = (fn) => { try { send(200, fn()); } catch (e) { send(400, { error: e.message }); } };
        if (!fromApp(req)) return send(403, { error: "not allowed" });
        const name = decodeURIComponent((req.url ?? "").split("?")[0].replace(/^\/+/, ""));

        if (req.method === "GET") {
            if (!name) return run(() => ({ folder: dir, backups: listBackups(dir) }));
            if (!NAME.test(name)) return send(404, { error: "no such backup" });
            return run(() => read(dir, name));
        }
        if (req.method !== "POST" || !/^application\/json/.test(req.headers["content-type"] ?? "")) return send(405, { error: "not supported" });
        const chunks = [];
        let size = 0;
        req.on("data", (c) => { size += c.length; if (size <= MAX_BYTES) chunks.push(c); });
        req.on("end", () => run(() => {
            if (size > MAX_BYTES) throw new Error("too large");
            return { name: saveBackup(dir, JSON.parse(Buffer.concat(chunks).toString("utf8"))) };
        }));
    };
}

module.exports = { backupsHandler, saveBackup, listBackups };
