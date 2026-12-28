// Draws a campaign's recap as a PNG to keep or share.
//   card  { title, over, sub, color, icon, letter, tiles: [{ label, value, sub }],
//           chart: [{ turn, settlements }], highlights: [{ label, value, sub }], note }

const W = 1200, SCALE = 2, PAD = 56;
const TEXT = "'Palatino Linotype', 'Book Antiqua', Palatino, serif";
const DISPLAY = "Cinzel, 'Palatino Linotype', serif";

// The crests come from the web; one that can't be read back would block saving, so it's left out.
function loadCrest(src) {
    if (!src?.startsWith("http")) return Promise.resolve(null);
    return new Promise((resolve) => {
        const img = new Image();
        const timer = setTimeout(() => resolve(null), 4000);
        img.crossOrigin = "anonymous";
        img.onload = () => { clearTimeout(timer); resolve(img); };
        img.onerror = () => { clearTimeout(timer); resolve(null); };
        img.src = src;
    });
}

function fit(ctx, text, width) {
    if (ctx.measureText(text).width <= width) return text;
    let s = text;
    while (s && ctx.measureText(`${s}…`).width > width) s = s.slice(0, -1);
    return `${s.trimEnd()}…`;
}

function wrap(ctx, text, width, maxLines) {
    const lines = [];
    let line = "";
    for (const word of text.split(/\s+/)) {
        const next = line ? `${line} ${word}` : word;
        if (line && ctx.measureText(next).width > width) { lines.push(line); line = word; } else line = next;
    }
    if (line) lines.push(line);
    if (lines.length > maxLines) return [...lines.slice(0, maxLines - 1), fit(ctx, lines.slice(maxLines - 1).join(" "), width)];
    return lines.map((l) => fit(ctx, l, width));
}

export async function drawRecap(card) {
    const crest = await loadCrest(card.icon);
    await document.fonts?.ready;
    const chart = card.chart?.length > 1 ? card.chart : null;
    const middle = chart || card.highlights.length ? 300 : 0;
    const H = PAD + 130 + (card.tiles.length ? 130 : 0) + middle + (card.note ? 110 : 0) + 64;

    const canvas = document.createElement("canvas");
    canvas.width = W * SCALE;
    canvas.height = H * SCALE;
    const ctx = canvas.getContext("2d");
    ctx.scale(SCALE, SCALE);
    const write = (text, x, y, { size = 16, color = "#e8dcc4", font = TEXT, align = "left", width = W, spacing = 0 } = {}) => {
        ctx.font = `${size}px ${font}`;
        ctx.letterSpacing = `${spacing}px`;
        ctx.fillStyle = color;
        ctx.textAlign = align;
        ctx.fillText(fit(ctx, text, width), x, y);
        ctx.letterSpacing = "0px";
    };
    const label = (text, x, y, color = "#9c8a6c") => write(text.toUpperCase(), x, y, { size: 12, color, spacing: 2.5 });

    ctx.fillStyle = "#120b07";
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createLinearGradient(0, 0, W, H);
    glow.addColorStop(0, `${card.color}55`);
    glow.addColorStop(0.6, `${card.color}00`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = `${card.color}90`;
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 16, W - 32, H - 32);

    let y = PAD;
    if (crest) {
        const k = Math.min(100 / crest.width, 100 / crest.height);
        ctx.drawImage(crest, PAD + (100 - crest.width * k) / 2, y + (100 - crest.height * k) / 2, crest.width * k, crest.height * k);
    } else {
        ctx.beginPath();
        ctx.arc(PAD + 50, y + 50, 48, 0, Math.PI * 2);
        ctx.fillStyle = `${card.color}33`;
        ctx.fill();
        ctx.stroke();
        write(card.letter, PAD + 50, y + 66, { size: 46, color: card.color, font: DISPLAY, align: "center" });
    }
    label(card.over, PAD + 126, y + 22, card.color);
    write(card.title, PAD + 126, y + 63, { size: 38, color: "#fff4dc", font: DISPLAY, width: W - 2 * PAD - 126 });
    write(card.sub, PAD + 126, y + 92, { size: 17, color: "#b8a888", width: W - 2 * PAD - 126 });
    y += 130;

    if (card.tiles.length) {
        const gap = 14, w = (W - 2 * PAD - gap * (card.tiles.length - 1)) / card.tiles.length;
        card.tiles.forEach((s, i) => {
            const x = PAD + i * (w + gap);
            ctx.fillStyle = "rgba(0,0,0,0.35)";
            ctx.fillRect(x, y, w, 104);
            ctx.strokeStyle = "#4a3824";
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y, w, 104);
            label(s.label, x + 16, y + 27);
            write(String(s.value), x + 16, y + 62, { size: 30, color: card.color, font: DISPLAY, width: w - 32 });
            write(s.sub ?? "", x + 16, y + 87, { size: 14, color: "#b8a888", width: w - 32 });
        });
        y += 130;
    }

    if (chart) {
        const x0 = PAD + 34, x1 = PAD + 600, y0 = y + 238, y1 = y + 34;
        const [first, last] = [chart[0].turn, chart.at(-1).turn];
        const top = Math.max(4, Math.ceil(Math.max(...chart.map((d) => d.settlements)) / 4) * 4);
        const px = (turn) => x0 + ((turn - first) / Math.max(1, last - first)) * (x1 - x0);
        const py = (n) => y0 - (n / top) * (y0 - y1);
        label("Settlements held, by turn", PAD, y + 12);
        for (let i = 0; i <= 4; i++) {
            const n = (top / 4) * i;
            ctx.strokeStyle = "#3a2c1c";
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(x0, py(n)); ctx.lineTo(x1, py(n)); ctx.stroke();
            write(String(n), x0 - 10, py(n) + 5, { size: 13, color: "#9c8a6c", align: "right" });
        }
        [first, last].forEach((turn, i) => write(`Turn ${turn}`, px(turn), y0 + 22, { size: 13, color: "#9c8a6c", align: i ? "right" : "left" }));
        ctx.strokeStyle = card.color;
        ctx.lineWidth = 3;
        ctx.lineJoin = "round";
        ctx.beginPath();
        chart.forEach((d, i) => (i ? ctx.lineTo(px(d.turn), py(d.settlements)) : ctx.moveTo(px(d.turn), py(d.settlements))));
        ctx.stroke();
    }
    card.highlights.slice(0, 4).forEach((h, i) => {
        // Beside the chart, or two by two when there is none.
        const x = chart ? PAD + 650 : PAD + (i % 2) * ((W - 2 * PAD) / 2);
        const top = y + 12 + (chart ? i : Math.floor(i / 2)) * 68;
        const width = chart ? W - PAD - x : (W - 2 * PAD) / 2 - 20;
        label(h.label, x, top);
        write(h.value, x, top + 23, { size: 19, width });
        write(h.sub ?? "", x, top + 42, { size: 14, color: "#b8a888", width });
    });
    y += middle;

    if (card.note) {
        ctx.font = `italic 18px ${TEXT}`;
        const lines = wrap(ctx, `“${card.note}”`, W - 2 * PAD, 3);
        lines.forEach((l, i) => {
            ctx.font = `italic 18px ${TEXT}`;
            ctx.textAlign = "left";
            ctx.fillStyle = "#d8c8a4";
            ctx.fillText(l, PAD, y + 18 + i * 27);
        });
    }
    write("Grudgekeeper", W - PAD, H - 36, { size: 14, color: "#9c8a6c", font: DISPLAY, align: "right" });
    return canvas;
}

export async function savePicture(card, name) {
    const canvas = await drawRecap(card);
    const blob = await new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("The picture couldn't be drawn."))), "image/png"));
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name.replace(/[^\w-]+/g, "-").replace(/^-|-$/g, "").toLowerCase()}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
}
