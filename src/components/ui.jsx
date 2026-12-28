import { useState } from "react";
import { useTheme, DISPLAY_FONT } from "../context/ThemeContext";

// Small pieces shared by the newer pages.

export function Label({ children, color, style }) {
    const t = useTheme();
    return <div style={{ fontSize: 9, letterSpacing: 3, color: color ?? t.text4, textTransform: "uppercase", marginBottom: 7, ...style }}>{children}</div>;
}

export function Btn({ color, filled, style, ...props }) {
    const t = useTheme();
    const c = color ?? t.text3;
    return <button {...props} style={{ fontSize: 12, padding: "7px 14px", borderRadius: 7, cursor: props.disabled ? "default" : "pointer", opacity: props.disabled ? 0.45 : 1, fontFamily: "inherit", background: filled ? `${c}22` : "transparent", border: `1px solid ${c}${filled ? "80" : "50"}`, color: c, whiteSpace: "nowrap", ...style }} />;
}

export function fieldStyle(t) {
    return { fontSize: 13, padding: "8px 10px", borderRadius: 7, background: t.input, border: `1px solid ${t.inputBorder}`, color: t.text1, fontFamily: "inherit", outline: "none", boxSizing: "border-box" };
}

// A lord's faction crest, or the first letter when the picture can't load.
export function Crest({ camp, color, size = 40 }) {
    const [failed, setFailed] = useState(false);
    const c = color ?? camp?.raceColor ?? "#b08c55";
    if (camp?.icon?.startsWith("http") && !failed) {
        return <img src={camp.icon} alt={camp.faction} onError={() => setFailed(true)} style={{ width: size, height: size, flexShrink: 0, objectFit: "contain", filter: `drop-shadow(0 0 8px ${c}55)` }} />;
    }
    return <div style={{ width: size, height: size, flexShrink: 0, borderRadius: "50%", border: `1.5px solid ${c}a0`, background: `${c}22`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.42, color: c, fontFamily: DISPLAY_FONT }}>{camp?.lord?.[0] ?? "?"}</div>;
}

export function PageHeader({ over, title, right }) {
    const t = useTheme();
    return (
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 20, gap: 20 }}>
            <div>
                <div style={{ fontSize: 10, letterSpacing: 5, color: t.text4, textTransform: "uppercase", marginBottom: 6 }}>{over}</div>
                <h2 style={{ fontSize: 26, color: t.text1, fontWeight: "normal", margin: 0 }}>{title}</h2>
            </div>
            {right}
        </div>
    );
}

export function StatStrip({ items }) {
    const t = useTheme();
    return (
        <div style={{ display: "flex", border: `1px solid ${t.border}`, borderRadius: 10, background: t.bg3, overflow: "hidden" }}>
            {items.map((s, i) => (
                <div key={s.label} style={{ padding: "9px 18px", borderLeft: i ? `1px solid ${t.border}` : "none", minWidth: 80 }}>
                    <div style={{ fontSize: 9, color: t.text4, letterSpacing: 1, textTransform: "uppercase", marginBottom: 3 }}>{s.label}</div>
                    <span style={{ fontSize: 20, color: s.color, lineHeight: 1 }}>{s.value}</span>
                </div>
            ))}
        </div>
    );
}

export function Modal({ onClose, width = 600, children }) {
    const t = useTheme();
    return (
        <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div onClick={(e) => e.stopPropagation()} style={{ background: t.bg2, border: `1px solid ${t.border}`, borderRadius: 14, padding: "26px 30px", width, maxHeight: "86vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.5)" }}>{children}</div>
        </div>
    );
}
