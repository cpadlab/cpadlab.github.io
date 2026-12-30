"use client";

import { useEffect, useRef } from "react";

const TAU = Math.PI * 2;
const MONO = "10px ui-monospace, SFMono-Regular, Menlo, monospace";
const ORBITS = [
    { rx: 0.42, ry: 0.16, rot: -0.42, speed: 0.32, color: "#e8590c", sats: [{ phase: 0.4, name: "ISS (ZARYA)", size: 3.4 }, { phase: 3.6, name: "CSS (TIANHE)", size: 2.6 }] },
    { rx: 0.47, ry: 0.2, rot: 0.28, speed: 0.22, color: "#1971c2", sats: [{ phase: 1.2, name: "STARLINK-1007", size: 2.4 }, { phase: 1.55, name: "STARLINK-1012", size: 2.4 }, { phase: 1.9, name: "STARLINK-1020", size: 2.4 }, { phase: 4.8, name: "STARLINK-1044", size: 2.4 }] },
    { rx: 0.38, ry: 0.3, rot: 0.95, speed: 0.16, color: "#fab005", sats: [{ phase: 2.4, name: "HST", size: 2.8 }, { phase: 5.4, name: "NOAA 19", size: 2.4 }] },
];

export const SatellitesPattern = () => {

    const boxRef = useRef<HTMLDivElement>(null);
    const wrapRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const fgRef = useRef<HTMLSpanElement>(null);
    const mutedRef = useRef<HTMLSpanElement>(null);
    const accentRef = useRef<HTMLSpanElement>(null);

    useEffect(() => {

        const box = boxRef.current!, wrap = wrapRef.current!, cv = canvasRef.current!;
        const ctx = cv.getContext("2d")!;
        const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
        const touch = matchMedia("(hover: none), (pointer: coarse)").matches;
        const ptr = { x: 0, y: 0, in: false };
        const T = { bg: "#f4f4f4", ink: "#111", mute: "#888", acc: "#c30", line: "#ddd" };
        let W = 0, H = 0, raf = 0, running = true, frozen = 0, last = performance.now();
        const t0 = performance.now();

        const readTheme = () => {
            T.ink = getComputedStyle(fgRef.current!).color;
            T.mute = getComputedStyle(mutedRef.current!).color;
            T.acc = getComputedStyle(accentRef.current!).color;
            T.bg = getComputedStyle(box).backgroundColor;
            T.line = getComputedStyle(box).borderTopColor;
        };

        readTheme();
        const mo = new MutationObserver(readTheme);
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "style"] });

        const resize = () => {
            const r = wrap.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
            W = r.width; H = r.height;
            cv.width = W * dpr; cv.height = H * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };

        const ro = new ResizeObserver(resize);
        ro.observe(wrap);
        resize();

        const point = (o: typeof ORBITS[number], a: number) => {
            const x = Math.cos(a) * o.rx * W, y = Math.sin(a) * o.ry * H;
            return { x: W / 2 + x * Math.cos(o.rot) - y * Math.sin(o.rot), y: H / 2 + x * Math.sin(o.rot) + y * Math.cos(o.rot) };
        };

        const draw = (t: number) => {
            ctx.clearRect(0, 0, W, H);
            const cx = W / 2, cy = H / 2, earth = Math.min(W, H) * 0.17;
            ctx.fillStyle = T.mute; ctx.globalAlpha = 0.18;
            for (let y = 18; y < H; y += 36) for (let x = 18; x < W; x += 36) ctx.fillRect(x, y, 1, 1);
            ctx.globalAlpha = 1;
            for (let lat = -3; lat <= 3; lat++) for (let lon = -6; lon <= 6; lon++) {
                const a = lon / 6 * Math.PI / 2, b = lat / 3 * Math.PI / 2;
                const x = cx + Math.sin(a) * Math.cos(b) * earth, y = cy + Math.sin(b) * earth;
                if (Math.hypot(x - cx, y - cy) > earth) continue;
                ctx.globalAlpha = 0.25 + 0.55 * Math.cos(a) * Math.cos(b);
                ctx.fillStyle = T.ink;
                ctx.beginPath(); ctx.arc(x, y, 1.4, 0, TAU); ctx.fill();
            }
            ctx.globalAlpha = 0.5; ctx.strokeStyle = T.mute; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.arc(cx, cy, earth, 0, TAU); ctx.stroke();
            const placed: { x: number; y: number; name: string; color: string }[] = [];
            for (const o of ORBITS) {
                ctx.globalAlpha = 0.45; ctx.strokeStyle = o.color; ctx.setLineDash([3, 4]);
                ctx.beginPath(); ctx.ellipse(cx, cy, o.rx * W, o.ry * H, o.rot, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
                for (const s of o.sats) {
                    const a = s.phase + t * o.speed;
                    for (let i = 1; i <= 14; i++) {
                        const p = point(o, a - i * 0.035);
                        ctx.globalAlpha = 0.5 * (1 - i / 15); ctx.fillStyle = o.color;
                        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.6, s.size * (1 - i / 18)), 0, TAU); ctx.fill();
                    }
                    const p = point(o, a);
                    placed.push({ x: p.x, y: p.y, name: s.name, color: o.color });
                    ctx.globalAlpha = 1; ctx.fillStyle = o.color;
                    ctx.beginPath(); ctx.arc(p.x, p.y, s.size, 0, TAU); ctx.fill();
                    ctx.strokeStyle = T.bg; ctx.lineWidth = 1; ctx.stroke();
                }
            }
            ctx.font = MONO;
            const near = ptr.in ? placed.reduce((best, p) => Math.hypot(p.x - ptr.x, p.y - ptr.y) < Math.hypot(best.x - ptr.x, best.y - ptr.y) ? p : best) : placed[0];
            if (near && (ptr.in || !touch)) {
                const label = near.name, w = ctx.measureText(label).width + 16;
                let bx = near.x + 14, by = near.y - 30;
                if (bx + w > W - 6) bx = near.x - 14 - w;
                if (by < 6) by = near.y + 14;
                ctx.globalAlpha = 0.94; ctx.fillStyle = T.bg; ctx.fillRect(bx, by, w, 24);
                ctx.strokeStyle = T.line; ctx.strokeRect(bx + 0.5, by + 0.5, w - 1, 23);
                ctx.globalAlpha = 1; ctx.fillStyle = near.color; ctx.fillRect(bx + 7, by + 9, 6, 6);
                ctx.fillStyle = T.ink; ctx.fillText(label, bx + 18, by + 16);
                ctx.strokeStyle = near.color; ctx.globalAlpha = 0.7;
                ctx.beginPath(); ctx.arc(near.x, near.y, 8 + Math.sin(t * 3) * 1.5, 0, TAU); ctx.stroke();
            }
            ctx.globalAlpha = 1;
        };

        const frame = () => {
            if (!running) return;
            const now = performance.now();
            if (ptr.in && !reduce) frozen += now - last;
            last = now;
            draw(reduce ? 6 : (now - t0 - frozen) / 1000);
            raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);

        const io = new IntersectionObserver(([e]) => {
            if (e.isIntersecting && !running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
            else if (!e.isIntersecting) { running = false; cancelAnimationFrame(raf); }
        });
        io.observe(box);

        const onMove = (e: PointerEvent) => {
            const r = cv.getBoundingClientRect();
            ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ptr.in = true;
        };
        const onLeave = () => (ptr.in = false);
        if (!touch) {
            cv.addEventListener("pointermove", onMove);
            cv.addEventListener("pointerleave", onLeave);
        }

        return () => {
            running = false;
            cancelAnimationFrame(raf);
            ro.disconnect(); io.disconnect(); mo.disconnect();
            cv.removeEventListener("pointermove", onMove);
            cv.removeEventListener("pointerleave", onLeave);
        };

    }, []);

    return (
        <div ref={boxRef} className="relative w-full overflow-hidden bg-muted rounded-2xl p-4 md:p-8">
            
            <div ref={wrapRef} className="relative aspect-[1.2/1] md:aspect-[1.55/1]">
                <canvas ref={canvasRef} className="absolute inset-0 h-full w-full md:cursor-crosshair" role="img" aria-label="Interactive visualization of satellites orbiting the Earth" />
            </div>
            
            <span ref={fgRef} className="hidden text-foreground" />
            <span ref={mutedRef} className="hidden text-muted-foreground" />
            <span ref={accentRef} className="hidden text-primary" />

        </div>
    );
};
