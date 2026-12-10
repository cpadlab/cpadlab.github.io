"use client";

import { useEffect, useRef } from "react";

type Pt = {
    k: number;
    gx: number; gy: number; ph: number; sp: number;
    rx: number; ry: number; d: number;
    ax: number; ay: number; fx: number; fy: number; px: number; py: number;
    x: number; y: number;
};
type Stat = { n: number; mx: number; my: number; sxx: number; sxy: number; syy: number; det: number; l1: number; l2: number; ang: number };

const K = 2.146;
const K2 = K * K;
const TAU = Math.PI * 2;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const MONO = "10px ui-monospace, SFMono-Regular, Menlo, monospace";

const CLUSTERS = [
    { x: 0.25, y: 0.45, s: 0.055, n: 30, sx: 1.35, sy: 0.75, r: 0.5 },
    { x: 0.64, y: 0.33, s: 0.048, n: 26, sx: 1.1, sy: 0.9, r: -0.4 },
    { x: 0.57, y: 0.74, s: 0.056, n: 22, sx: 1.25, sy: 0.7, r: 0.15 },
];
const ANOMALIES = [
    { ax: 0.36, ay: 0.32, fx: 0.13, fy: 0.19, px: 1, py: 2 },
    { ax: 0.3, ay: 0.36, fx: 0.09, fy: 0.15, px: 3.5, py: 0.5 },
];

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (x: number) => 1 - Math.pow(1 - x, 3);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function buildPoints(): Pt[] {

    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(TAU * rnd());
    const base = { gx: 0, gy: 0, ph: 0, sp: 0, ax: 0, ay: 0, fx: 0, fy: 0, px: 0, py: 0, x: 0, y: 0 };
    const pts: Pt[] = [];

    CLUSTERS.forEach((c, k) => {
        for (let i = 0; i < c.n; i++) {
            const a = gauss() * c.sx, b = gauss() * c.sy;
            pts.push({
                ...base, k,
                gx: a * Math.cos(c.r) - b * Math.sin(c.r),
                gy: a * Math.sin(c.r) + b * Math.cos(c.r),
                ph: rnd() * TAU, sp: 0.3 + rnd() * 0.5,
                rx: rnd(), ry: rnd(), d: rnd() * 0.9,
            });
        }
    });
    
    ANOMALIES.forEach((a) => pts.push({ ...base, ...a, k: -1, rx: rnd(), ry: rnd(), d: 1.4 + rnd() * 0.5 }));
    
    return pts;

}

export const PatternDiscoveryEnginePattern = () => {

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

        const P = buildPoints();
        const stats: Stat[] = CLUSTERS.map(() => ({ n: 0, mx: 0, my: 0, sxx: 0, sxy: 0, syy: 0, det: 1, l1: 1, l2: 1, ang: 0 }));
        const ptr = { x: 0, y: 0, in: false };
        const T = { bg: "#f4f4f4", ink: "#111", mute: "#888", acc: "#c30", line: "#ddd" };

        let W = 0, H = 0, cols = 0, D = new Float32Array(0);
        let cell = 6, sigma = 22, probeR = 100;
        const t0 = performance.now();
        let raf = 0, running = true;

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
            cell = W < 480 ? 7 : 6;
            sigma = clamp(W * 0.03, 13, 22);
            probeR = clamp(W * 0.14, 56, 100);
            cols = Math.ceil(W / cell) + 1;
            D = new Float32Array(cols * (Math.ceil(H / cell) + 1));
        };

        const ro = new ResizeObserver(resize);
        ro.observe(wrap);
        resize();

        const score = (x: number, y: number) => {
            let best = 1e9, bk = -1;
            stats.forEach((s, k) => {
                const dx = x - s.mx, dy = y - s.my;
                const d2 = (s.syy * dx * dx - 2 * s.sxy * dx * dy + s.sxx * dy * dy) / s.det;
                if (d2 < best) { best = d2; bk = k; }
            });
            return { d2: best, k: bk };
        };

        const draw = (t: number) => {
            
            ctx.clearRect(0, 0, W, H);
            const small = W < 480;

            const centers = CLUSTERS.map((c, k) => ({
                cx: (c.x + 0.012 * Math.sin(t * 0.23 + k * 2)) * W,
                cy: (c.y + 0.016 * Math.cos(t * 0.19 + k)) * H,
            }));

            for (const p of P) {
                let tx: number, ty: number;
                if (p.k >= 0) {
                    const c = CLUSTERS[p.k], m = centers[p.k];
                    tx = m.cx + p.gx * c.s * W + 4 * Math.sin(t * p.sp + p.ph);
                    ty = m.cy + p.gy * c.s * W + 4 * Math.cos(t * p.sp * 1.1 + p.ph);
                } else {
                    tx = (0.5 + p.ax * Math.sin(t * p.fx + p.px)) * W;
                    ty = (0.5 + p.ay * Math.sin(t * p.fy + p.py)) * H;
                }
                const e = ease(clamp((t - p.d) / 1.6));
                p.x = lerp(p.rx * W, tx, e);
                p.y = lerp(p.ry * H, ty, e);
            }

            stats.forEach((s) => { s.n = 0; s.mx = s.my = s.sxx = s.sxy = s.syy = 0; });
            for (const p of P) if (p.k >= 0) { const s = stats[p.k]; s.n++; s.mx += p.x; s.my += p.y; }
            stats.forEach((s) => { s.mx /= s.n; s.my /= s.n; });
            for (const p of P) if (p.k >= 0) {
                const s = stats[p.k], dx = p.x - s.mx, dy = p.y - s.my;
                s.sxx += dx * dx; s.sxy += dx * dy; s.syy += dy * dy;
            }
            
            stats.forEach((s) => {
                s.sxx = s.sxx / s.n + 1; s.sxy /= s.n; s.syy = s.syy / s.n + 1;
                s.det = s.sxx * s.syy - s.sxy * s.sxy;
                const tr = s.sxx + s.syy, q = Math.sqrt(Math.max((tr * tr) / 4 - s.det, 0));
                s.l1 = tr / 2 + q; s.l2 = Math.max(tr / 2 - q, 1);
                s.ang = 0.5 * Math.atan2(2 * s.sxy, s.sxx - s.syy);
            });

            ctx.fillStyle = T.mute; ctx.globalAlpha = 0.18;
            for (let y = 18; y < H; y += 36) for (let x = 18; x < W; x += 36) ctx.fillRect(x, y, 1, 1);

            D.fill(0);
            const R = Math.ceil((3 * sigma) / cell), inv = 1 / (2 * sigma * sigma);
            for (const p of P) {
                const ci = Math.floor(p.x / cell), cj = Math.floor(p.y / cell), w = p.k >= 0 ? 1 : 0.5;
                for (let j = cj - R; j <= cj + R; j++) {
                    if (j < 0) continue;
                    for (let i = ci - R; i <= ci + R; i++) {
                        if (i < 0 || i >= cols) continue;
                        const dx = i * cell + cell / 2 - p.x, dy = j * cell + cell / 2 - p.y;
                        D[j * cols + i] += w * Math.exp(-(dx * dx + dy * dy) * inv);
                    }
                }
            }

            ctx.globalAlpha = 0.8; ctx.fillStyle = T.acc; ctx.beginPath();
            const rows = Math.ceil(H / cell);
            for (let j = 0; j < rows; j++) for (let i = 0; i < cols - 1; i++) {
                const d = D[j * cols + i];
                if (d < 0.06) continue;
                const v = 1 - Math.exp(-d * 0.34);
                if (v > (BAYER[(i & 3) + ((j & 3) << 2)] + 0.5) / 16) {
                    const s = 1.2 + v * 1.4;
                    ctx.rect(i * cell + cell / 2 - s / 2, j * cell + cell / 2 - s / 2, s, s);
                }
            }

            ctx.fill();

            const ea = clamp((t - 1.9) / 0.8);
            ctx.lineWidth = 1; ctx.font = MONO;
            if (ea > 0) stats.forEach((s, k) => {
                ctx.strokeStyle = T.ink; ctx.fillStyle = T.mute;
                ctx.globalAlpha = 0.5 * ea; ctx.setLineDash([3, 4]); ctx.beginPath();
                ctx.ellipse(s.mx, s.my, K * Math.sqrt(s.l1), K * Math.sqrt(s.l2), s.ang, 0, TAU); ctx.stroke();
                ctx.globalAlpha = 0.2 * ea; ctx.setLineDash([1, 4]); ctx.beginPath();
                ctx.ellipse(s.mx, s.my, K * 0.55 * Math.sqrt(s.l1), K * 0.55 * Math.sqrt(s.l2), s.ang, 0, TAU); ctx.stroke();
                ctx.setLineDash([]); ctx.globalAlpha = ea;
                if (!small) ctx.fillText(`C${k + 1} · 90%`, s.mx - 18, s.my - K * Math.sqrt(Math.max(s.syy, 1)) - 6);
            });

            ctx.setLineDash([]);

            const live = t > 2.4;
            const pr = ptr.in ? ptr : { x: (0.5 + 0.3 * Math.sin(t * 0.35)) * W, y: (0.5 + 0.25 * Math.sin(t * 0.5 + 1)) * H };
            const S = P.filter((p) => Math.hypot(p.x - pr.x, p.y - pr.y) < probeR);
            const inS = new Set(S);
            const link = probeR * 0.46;
            if (live) {
                ctx.strokeStyle = T.acc; ctx.lineWidth = 0.8;
                for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) {
                    const d = Math.hypot(S[i].x - S[j].x, S[i].y - S[j].y);
                    if (d < link) {
                        ctx.globalAlpha = (1 - d / link) * 0.75;
                        ctx.beginPath(); ctx.moveTo(S[i].x, S[i].y); ctx.lineTo(S[j].x, S[j].y); ctx.stroke();
                    }
                }
            }

            for (const p of P) {
                
                if (p.k < 0) {
                    const sc = score(p.x, p.y), aa = clamp((t - 2.6) / 0.6);
                    if (sc.d2 > K2 && aa > 0) {
                        const pv = Math.exp(-sc.d2 / 2), ph = (t * 0.9) % 1;
                        ctx.globalAlpha = aa; ctx.fillStyle = T.acc; ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, TAU); ctx.fill();
                        ctx.strokeStyle = T.acc; ctx.lineWidth = 1;
                        ctx.globalAlpha = (1 - ph) * 0.8 * aa; ctx.beginPath(); ctx.arc(p.x, p.y, 6 + ph * 14, 0, TAU); ctx.stroke();
                        ctx.globalAlpha = 0.5 * aa; ctx.beginPath();
                        ctx.moveTo(p.x - 12, p.y); ctx.lineTo(p.x - 6, p.y); ctx.moveTo(p.x + 6, p.y); ctx.lineTo(p.x + 12, p.y);
                        ctx.moveTo(p.x, p.y - 12); ctx.lineTo(p.x, p.y - 6); ctx.moveTo(p.x, p.y + 6); ctx.lineTo(p.x, p.y + 12); ctx.stroke();
                        ctx.globalAlpha = aa; ctx.fillStyle = T.acc;
                        const label = small ? "anomaly" : `anomaly · p=${pv.toFixed(2)}`;
                        const lw = ctx.measureText(label).width;
                        if (p.x + 14 + lw > W - 4) ctx.fillText(label, p.x - 14 - lw, p.y - 10);
                        else ctx.fillText(label, p.x + 14, p.y - 10);
                        continue;
                    }
                }

                const hot = live && inS.has(p);
                ctx.globalAlpha = 0.92; ctx.fillStyle = hot ? T.acc : T.ink;
                ctx.beginPath(); ctx.arc(p.x, p.y, hot ? 2.6 : small ? 1.8 : 2, 0, TAU); ctx.fill();

            }

            if (live) {

                ctx.strokeStyle = T.acc; ctx.lineWidth = 1; ctx.globalAlpha = 0.5; ctx.setLineDash([2, 4]);
                ctx.beginPath(); ctx.arc(pr.x, pr.y, probeR, 0, TAU); ctx.stroke(); ctx.setLineDash([]);

                if (!touch) {
                    ctx.globalAlpha = 0.9; ctx.beginPath();
                    ctx.moveTo(pr.x - 5, pr.y); ctx.lineTo(pr.x + 5, pr.y); ctx.moveTo(pr.x, pr.y - 5); ctx.lineTo(pr.x, pr.y + 5); ctx.stroke();
                    const sc = score(pr.x, pr.y), pv = Math.exp(-sc.d2 / 2);
                    const l1 = sc.d2 <= K2 ? `C${sc.k + 1} · p=${pv.toFixed(2)}` : `outside · p=${pv.toFixed(2)}`;
                    const l2 = `${S.length} neighbours`;
                    const w = Math.max(ctx.measureText(l1).width, ctx.measureText(l2).width) + 16;
                    let bx = pr.x + 16, by = pr.y + 16;
                    if (bx + w > W - 6) bx = pr.x - 16 - w;
                    if (by + 38 > H - 6) by = pr.y - 16 - 38;
                    ctx.globalAlpha = 0.94; ctx.fillStyle = T.bg; ctx.fillRect(bx, by, w, 38);
                    ctx.strokeStyle = T.line; ctx.strokeRect(bx + 0.5, by + 0.5, w - 1, 37);
                    ctx.globalAlpha = 1; ctx.fillStyle = T.ink; ctx.fillText(l1, bx + 8, by + 15);
                    ctx.fillStyle = T.mute; ctx.fillText(l2, bx + 8, by + 29);

                }
            }

            ctx.globalAlpha = 1;
            
        };

        const frame = () => {
            if (!running) return;
            draw(reduce ? 6 : (performance.now() - t0) / 1000);
            raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);

        const io = new IntersectionObserver(([e]) => {
            if (e.isIntersecting && !running) { running = true; raf = requestAnimationFrame(frame); }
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
                <canvas ref={canvasRef} className="absolute inset-0 h-full w-full md:cursor-crosshair" role="img" aria-label="Interactive visualization of clustering, conformal prediction regions and anomaly detection" />
            </div>

            <span ref={fgRef} className="hidden text-foreground" />
            <span ref={mutedRef} className="hidden text-muted-foreground" />
            <span ref={accentRef} className="hidden text-primary" />

        </div>
    );
};