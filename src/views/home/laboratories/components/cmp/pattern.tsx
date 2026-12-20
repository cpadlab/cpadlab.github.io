"use client";

import { useEffect, useRef, useState } from "react";

type ExecutorId = "inprocess" | "monty" | "subprocess";

type ExecutorMeta = {
	id: ExecutorId;
	label: string;
	shortStatus: string;
	boundaryTitle: string;
	sandboxTag: string;
	tooltipBoundary: [string, string];
	tooltipSandbox: [string, string];
	tooltipHost: [string, string];
};

const EXECUTORS: ExecutorMeta[] = [
	{
		id: "inprocess",
		label: "InProcess",
		shortStatus: "CONTAINMENT · NO SECURITY BOUNDARY",
		boundaryTitle: "AST FILTER",
		sandboxTag: "RESTRICTED EVAL",
		tooltipBoundary: [
			"AST + restricted builtins",
			"not a security boundary",
		],
		tooltipSandbox: [
			"cooperative Python only",
			"no imports · trace timeout",
		],
		tooltipHost: ["shared host process", "MCP client + credentials"],
	},
	{
		id: "monty",
		label: "Monty",
		shortStatus: "RUST ISOLATE · NO FS / NET / ENV",
		boundaryTitle: "RUST ISOLATE",
		sandboxTag: "PYDANTIC-MONTY",
		tooltipBoundary: [
			"isolated Rust interpreter",
			"mandatory time & mem limits",
		],
		tooltipSandbox: [
			"Python subset · worker pool",
			"FS / net / env blocked",
		],
		tooltipHost: ["host RPC broker", "credentials stay isolated"],
	},
	{
		id: "subprocess",
		label: "Subprocess",
		shortStatus: "CONFINED CPYTHON · BROKER + APPROVAL",
		boundaryTitle: "OS CONFINEMENT",
		sandboxTag: "DISPOSABLE CPYTHON",
		tooltipBoundary: [
			"bwrap / Seatbelt / Job Obj",
			"approval_hook + redaction",
		],
		tooltipSandbox: ["full Python + stdlib", "temp cwd · minimal env"],
		tooltipHost: ["broker enforces budgets", "read-only / least privilege"],
	},
];

const TAU = Math.PI * 2;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const MONO = "10px ui-monospace, SFMono-Regular, Menlo, monospace";
const MONO_SM = "9px ui-monospace, SFMono-Regular, Menlo, monospace";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export const CodeModePyPattern = () => {
	const [executor, setExecutor] = useState<ExecutorId>("monty");
	const executorRef = useRef<ExecutorId>("monty");

	const boxRef = useRef<HTMLDivElement>(null);
	const wrapRef = useRef<HTMLDivElement>(null);
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const fgRef = useRef<HTMLSpanElement>(null);
	const mutedRef = useRef<HTMLSpanElement>(null);
	const accentRef = useRef<HTMLSpanElement>(null);

	useEffect(() => {
		executorRef.current = executor;
	}, [executor]);

	useEffect(() => {
		const box = boxRef.current;
		const wrap = wrapRef.current;
		const cv = canvasRef.current;
		if (!box || !wrap || !cv) return;
		const ctx = cv.getContext("2d");
		if (!ctx) return;

		const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
		const touch = matchMedia("(hover: none), (pointer: coarse)").matches;

		const ptr = { x: 0, y: 0, in: false };
		const T = {
			bg: "#f4f4f4",
			ink: "#111",
			mute: "#888",
			acc: "#c30",
			line: "#ddd",
		};

		let W = 0;
		let H = 0;
		const t0 = performance.now();
		let raf = 0;
		let running = true;

		const w = { inprocess: 0, monty: 1, subprocess: 0 };

		const readTheme = () => {
			if (fgRef.current) T.ink = getComputedStyle(fgRef.current).color;
			if (mutedRef.current)
				T.mute = getComputedStyle(mutedRef.current).color;
			if (accentRef.current)
				T.acc = getComputedStyle(accentRef.current).color;
			T.bg = getComputedStyle(box).backgroundColor;
			T.line = getComputedStyle(box).borderTopColor;
		};

		readTheme();
		const mo = new MutationObserver(readTheme);
		mo.observe(document.documentElement, {
			attributes: true,
			attributeFilter: ["class", "data-theme", "style"],
		});

		const resize = () => {
			const r = wrap.getBoundingClientRect();
			const dpr = Math.min(devicePixelRatio || 1, 2);
			W = r.width;
			H = r.height;
			cv.width = W * dpr;
			cv.height = H * dpr;
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		};

		const ro = new ResizeObserver(resize);
		ro.observe(wrap);
		resize();

		const drawRoundedRect = (
			x: number,
			y: number,
			rw: number,
			rh: number,
			radius: number,
		) => {
			const r = Math.min(radius, rw / 2, rh / 2);
			ctx.beginPath();
			ctx.moveTo(x + r, y);
			ctx.lineTo(x + rw - r, y);
			ctx.quadraticCurveTo(x + rw, y, x + rw, y + r);
			ctx.lineTo(x + rw, y + rh - r);
			ctx.quadraticCurveTo(x + rw, y + rh, x + rw - r, y + rh);
			ctx.lineTo(x + r, y + rh);
			ctx.quadraticCurveTo(x, y + rh, x, y + rh - r);
			ctx.lineTo(x, y + r);
			ctx.quadraticCurveTo(x, y, x + r, y);
			ctx.closePath();
		};

		const draw = (t: number) => {
			if (W <= 0 || H <= 0) return;

			const activeId = executorRef.current;
			const meta =
				EXECUTORS.find((e) => e.id === activeId) ?? EXECUTORS[1];
			const lerpSpeed = reduce ? 1 : 0.14;
			w.inprocess +=
				((activeId === "inprocess" ? 1 : 0) - w.inprocess) * lerpSpeed;
			w.monty += ((activeId === "monty" ? 1 : 0) - w.monty) * lerpSpeed;
			w.subprocess +=
				((activeId === "subprocess" ? 1 : 0) - w.subprocess) *
				lerpSpeed;

			ctx.clearRect(0, 0, W, H);
			const small = W < 440;

			ctx.fillStyle = T.mute;
			ctx.globalAlpha = 0.16;
			const step = small ? 24 : 28;
			for (let y = step / 2; y < H; y += step) {
				for (let x = step / 2; x < W; x += step) {
					ctx.fillRect(x, y, 1, 1);
				}
			}

			const padX = small ? 8 : 14;
			const padY = small ? 18 : 22;
			const boxH = H - padY * 2;
			const wallX = W * 0.5;
			const gap = small ? 16 : 26;

			const sbX = padX;
			const sbW = wallX - gap - padX;
			const sbY = padY;

			const hostX = wallX + gap;
			const hostW = W - padX - hostX;
			const hostY = padY;

			const gateY = sbY + boxH * 0.5;

			ctx.save();
			ctx.fillStyle = T.bg;
			ctx.globalAlpha = 0.7;
			drawRoundedRect(sbX, sbY, sbW, boxH, 10);
			ctx.fill();

			if (w.inprocess > 0.05) {
				ctx.globalAlpha = 0.45 * w.inprocess;
				ctx.strokeStyle = T.mute;
				ctx.lineWidth = 1;
				ctx.setLineDash([4, 4]);
				drawRoundedRect(sbX, sbY, sbW, boxH, 10);
				ctx.stroke();
				ctx.setLineDash([]);
			}

			if (w.monty > 0.05) {
				ctx.globalAlpha = 0.55 * w.monty;
				ctx.strokeStyle = T.ink;
				ctx.lineWidth = 1.25;
				drawRoundedRect(sbX, sbY, sbW, boxH, 10);
				ctx.stroke();
				ctx.globalAlpha = 0.25 * w.monty;
				ctx.strokeStyle = T.acc;
				ctx.lineWidth = 1;
				drawRoundedRect(sbX + 4, sbY + 4, sbW - 8, boxH - 8, 7);
				ctx.stroke();
			}

			if (w.subprocess > 0.05) {
				ctx.globalAlpha = 0.7 * w.subprocess;
				ctx.strokeStyle = T.ink;
				ctx.lineWidth = 1.5;
				drawRoundedRect(sbX, sbY, sbW, boxH, 10);
				ctx.stroke();
				ctx.globalAlpha = 0.35 * w.subprocess;
				ctx.strokeStyle = T.ink;
				ctx.lineWidth = 1;
				ctx.setLineDash([2, 3]);
				drawRoundedRect(sbX - 4, sbY - 4, sbW + 8, boxH + 8, 12);
				ctx.stroke();
				ctx.setLineDash([]);
			}

			ctx.globalAlpha = 0.7;
			ctx.fillStyle = T.mute;
			ctx.font = small ? MONO_SM : MONO;
			ctx.fillText(
				small ? "SANDBOX" : `SANDBOX · ${meta.sandboxTag}`,
				sbX + 10,
				sbY - 6,
			);

			const codeX = sbX + (small ? 10 : 14);
			const codeStartY = sbY + (small ? 24 : 30);
			const lineH = small ? 13 : 16;
			const snippetLines = small
				? [
						"xs = list_dir('.')",
						"for f in xs:",
						"  out.append(f)",
						"result = len(out)",
					]
				: [
						"xs = list_directory('.')",
						"hits = [f for f in xs",
						"  if '.md' in f]",
						"result = {'n': len(hits)}",
					];
			const activeLine = Math.floor(t * 1.1) % snippetLines.length;

			ctx.font = small ? MONO_SM : MONO;
			snippetLines.forEach((line, i) => {
				const ly = codeStartY + i * lineH;
				const isCurrent = i === activeLine;
				if (isCurrent) {
					ctx.fillStyle = T.acc;
					ctx.globalAlpha = 0.1;
					ctx.fillRect(
						codeX - 4,
						ly - 9,
						sbW - (small ? 16 : 24),
						lineH - 2,
					);
					ctx.globalAlpha = 0.9;
					ctx.fillStyle = T.acc;
					ctx.fillRect(codeX - 4, ly - 9, 2, lineH - 2);
				}
				ctx.globalAlpha = isCurrent ? 0.95 : 0.58;
				ctx.fillStyle = T.ink;
				ctx.fillText(line, codeX, ly);
			});

			const meterY = sbY + boxH - 18;
			const meterW = sbW - 20;
			ctx.globalAlpha = 0.2;
			ctx.fillStyle = T.mute;
			ctx.fillRect(codeX - 4, meterY, meterW, 2);

			const pulse = 0.45 + 0.35 * Math.sin(t * 1.6);
			ctx.globalAlpha = 0.85;
			ctx.fillStyle = T.acc;
			ctx.fillRect(
				codeX - 4,
				meterY,
				meterW *
					(activeId === "inprocess"
						? 0.25 + 0.1 * Math.sin(t * 3)
						: pulse),
				2,
			);

			ctx.globalAlpha = 0.65;
			ctx.fillStyle = T.mute;
			ctx.font = MONO_SM;
			const meterLabel =
				activeId === "inprocess"
					? "trace timeout"
					: activeId === "monty"
						? "cpu / mem limit"
						: "call / byte budget";
			ctx.fillText(meterLabel, codeX - 4, meterY + 11);
			ctx.restore();

			ctx.save();
			ctx.fillStyle = T.bg;
			ctx.globalAlpha = 0.7;
			drawRoundedRect(hostX, hostY, hostW, boxH, 10);
			ctx.fill();
			ctx.globalAlpha = 0.5;
			ctx.strokeStyle = T.line;
			ctx.lineWidth = 1;
			drawRoundedRect(hostX, hostY, hostW, boxH, 10);
			ctx.stroke();

			ctx.globalAlpha = 0.7;
			ctx.fillStyle = T.mute;
			ctx.font = small ? MONO_SM : MONO;
			ctx.fillText(
				small ? "HOST" : "HOST · MCP CLIENT",
				hostX + 10,
				hostY - 6,
			);

			const apiItems = small
				? ["list_dir", "read_file", "write_file"]
				: ["list_directory()", "read_file()", "write_file()"];
			const apiStartY = hostY + (small ? 22 : 28);
			const apiH = small ? 24 : 28;
			const apiGap = small ? 8 : 10;

			apiItems.forEach((label, i) => {
				const ay = apiStartY + i * (apiH + apiGap);
				const aw = hostW - (small ? 16 : 24);
				const ax = hostX + (small ? 8 : 12);
				const isWrite = i === 2;
				const pulseIdx = Math.floor(((t * 0.24) % 1) * 3);
				const hot = pulseIdx === i;

				ctx.fillStyle = T.bg;
				ctx.globalAlpha = 0.95;
				drawRoundedRect(ax, ay, aw, apiH, 6);
				ctx.fill();

				ctx.strokeStyle = hot ? T.acc : T.line;
				ctx.globalAlpha = hot ? 0.85 : 0.7;
				ctx.lineWidth = hot ? 1.2 : 1;
				drawRoundedRect(ax, ay, aw, apiH, 6);
				ctx.stroke();

				ctx.fillStyle =
					isWrite && activeId === "subprocess" ? T.acc : T.ink;
				ctx.globalAlpha = hot ? 0.95 : 0.7;
				ctx.font = MONO_SM;
				ctx.fillText(label, ax + 8, ay + apiH / 2 + 3);
			});

			const lockY = hostY + boxH - 18;
			ctx.globalAlpha = 0.65;
			ctx.fillStyle = T.mute;
			ctx.font = MONO_SM;
			ctx.fillText(
				small ? "creds stay local" : "keys & stdio stay here",
				hostX + (small ? 8 : 12),
				lockY + 11,
			);
			ctx.globalAlpha = 0.8;
			ctx.fillStyle = T.acc;
			ctx.beginPath();
			ctx.arc(hostX + hostW - 14, lockY + 8, 2.5, 0, TAU);
			ctx.fill();
			ctx.restore();

			ctx.save();
			const shieldTop = sbY + 4;
			const shieldBot = sbY + boxH - 4;

			const shieldAlpha = (w.monty * 0.45 + w.subprocess * 0.55) * 0.75;
			if (shieldAlpha > 0.02) {
				const cell = 5;
				const halfW = w.subprocess > w.monty ? 10 : 7;
				ctx.fillStyle = T.acc;
				for (let y = shieldTop; y < shieldBot; y += cell) {
					const j = Math.floor(y / cell) & 3;
					for (let dx = -halfW; dx <= halfW; dx += cell) {
						const i = Math.floor((wallX + dx) / cell) & 3;
						const dist = 1 - Math.abs(dx) / (halfW + 1);
						const threshold = (BAYER[i + (j << 2)] + 0.5) / 16;
						if (dist * 0.72 > threshold) {
							ctx.globalAlpha = shieldAlpha * dist;
							ctx.fillRect(wallX + dx - 1, y - 1, 2, 2);
						}
					}
				}
			}

			ctx.strokeStyle = activeId === "inprocess" ? T.mute : T.acc;
			if (activeId === "inprocess") {
				ctx.globalAlpha = 0.65;
				ctx.lineWidth = 1;
				ctx.setLineDash([4, 5]);
				ctx.beginPath();
				ctx.moveTo(wallX, shieldTop);
				ctx.lineTo(wallX, shieldBot);
				ctx.stroke();
				ctx.setLineDash([]);
			} else if (activeId === "monty") {
				ctx.globalAlpha = 0.85;
				ctx.lineWidth = 1.5;
				ctx.beginPath();
				ctx.moveTo(wallX - 2, shieldTop);
				ctx.lineTo(wallX - 2, shieldBot);
				ctx.moveTo(wallX + 2, shieldTop);
				ctx.lineTo(wallX + 2, shieldBot);
				ctx.stroke();
			} else {
				ctx.globalAlpha = 0.9;
				ctx.lineWidth = 2;
				ctx.beginPath();
				ctx.moveTo(wallX - 4, shieldTop);
				ctx.lineTo(wallX - 4, shieldBot);
				ctx.moveTo(wallX + 4, shieldTop);
				ctx.lineTo(wallX + 4, shieldBot);
				ctx.stroke();
			}

			ctx.fillStyle = activeId === "inprocess" ? T.mute : T.acc;
			ctx.globalAlpha = 0.9;
			ctx.font = MONO_SM;
			const tw = ctx.measureText(meta.boundaryTitle).width;
			ctx.fillText(meta.boundaryTitle, wallX - tw / 2, sbY - 6);

			const chStart = sbX + sbW;
			const chEnd = hostX;
			ctx.strokeStyle = T.mute;
			ctx.globalAlpha = 0.35;
			ctx.lineWidth = 1;
			ctx.setLineDash([2, 3]);
			ctx.beginPath();
			ctx.moveTo(chStart, gateY - 3);
			ctx.lineTo(chEnd, gateY - 3);
			ctx.moveTo(chStart, gateY + 3);
			ctx.lineTo(chEnd, gateY + 3);
			ctx.stroke();
			ctx.setLineDash([]);

			const gateR = small ? 9 : 11;
			ctx.fillStyle = T.bg;
			ctx.globalAlpha = 1;
			ctx.beginPath();
			ctx.arc(wallX, gateY, gateR, 0, TAU);
			ctx.fill();
			ctx.strokeStyle = T.acc;
			ctx.lineWidth = 1.25;
			ctx.beginPath();
			ctx.arc(wallX, gateY, gateR, 0, TAU);
			ctx.stroke();

			ctx.restore();

			if (!touch && ptr.in) {
				let l1 = "";
				let l2 = "";
				if (Math.abs(ptr.x - wallX) < gap + 12) {
					[l1, l2] = meta.tooltipBoundary;
				} else if (ptr.x < wallX) {
					[l1, l2] = meta.tooltipSandbox;
				} else {
					[l1, l2] = meta.tooltipHost;
				}

				ctx.font = MONO;
				const tw =
					Math.max(
						ctx.measureText(l1).width,
						ctx.measureText(l2).width,
					) + 16;
				let bx = ptr.x + 14;
				let by = ptr.y + 14;
				if (bx + tw > W - 6) bx = ptr.x - 14 - tw;
				if (by + 38 > H - 6) by = ptr.y - 14 - 38;
				bx = clamp(bx, 6, W - tw - 6);
				by = clamp(by, 6, H - 44);

				ctx.globalAlpha = 0.96;
				ctx.fillStyle = T.bg;
				ctx.fillRect(bx, by, tw, 38);
				ctx.strokeStyle = T.line;
				ctx.lineWidth = 1;
				ctx.strokeRect(bx + 0.5, by + 0.5, tw - 1, 37);
				ctx.globalAlpha = 1;
				ctx.fillStyle = T.ink;
				ctx.fillText(l1, bx + 8, by + 15);
				ctx.fillStyle = T.mute;
				ctx.fillText(l2, bx + 8, by + 29);
			}

			ctx.globalAlpha = 1;
		};

		const frame = () => {
			if (!running) return;
			draw(reduce ? 3.2 : (performance.now() - t0) / 1000);
			raf = requestAnimationFrame(frame);
		};
		raf = requestAnimationFrame(frame);

		const io = new IntersectionObserver(([e]) => {
			if (e.isIntersecting && !running) {
				running = true;
				raf = requestAnimationFrame(frame);
			} else if (!e.isIntersecting) {
				running = false;
				cancelAnimationFrame(raf);
			}
		});
		io.observe(box);

		const onMove = (e: PointerEvent) => {
			const r = cv.getBoundingClientRect();
			ptr.x = e.clientX - r.left;
			ptr.y = e.clientY - r.top;
			ptr.in = true;
		};
		const onLeave = () => {
			ptr.in = false;
		};

		if (!touch) {
			cv.addEventListener("pointermove", onMove);
			cv.addEventListener("pointerleave", onLeave);
		}

		return () => {
			running = false;
			cancelAnimationFrame(raf);
			ro.disconnect();
			io.disconnect();
			mo.disconnect();
			cv.removeEventListener("pointermove", onMove);
			cv.removeEventListener("pointerleave", onLeave);
		};
	}, []);

	const activeMeta = EXECUTORS.find((e) => e.id === executor) ?? EXECUTORS[1];

	return (
		<div
			ref={boxRef}
			className="relative w-full overflow-hidden bg-muted rounded-2xl p-4 md:p-6 flex flex-col gap-3"
		>
			<div className="flex items-center justify-between gap-2 font-mono text-[10px] text-muted-foreground">
				<span className="tracking-[0.14em]">
					{"CODEMODEPY // RUNTIME"}
				</span>
				<span className="truncate text-primary">
					{activeMeta.label.toUpperCase()}
				</span>
			</div>

			<div
				ref={wrapRef}
				className="relative aspect-[1.25/1] md:aspect-[1.6/1]"
			>
				<canvas
					ref={canvasRef}
					className="absolute inset-0 h-full w-full md:cursor-crosshair"
					role="img"
					aria-label="Interactive visualization of CodeModePy isolation boundary and RPC broker across InProcess, Monty, and Subprocess executors"
				/>
			</div>

			<div className="flex flex-wrap items-center justify-between gap-2 pt-1">
				<fieldset
					className="flex flex-wrap items-center gap-1.5 border-0 p-0 m-0 min-w-0"
					aria-label="Executor mode"
				>
					{EXECUTORS.map((item) => {
						const isActive = item.id === executor;
						return (
							<button
								key={item.id}
								type="button"
								aria-pressed={isActive}
								onClick={() => setExecutor(item.id)}
								className={`rounded-lg px-2.5 py-1 font-mono text-[10px] transition-colors cursor-pointer ${
									isActive
										? "bg-background text-foreground shadow-xs ring-1 ring-primary/40"
										: "bg-background/50 text-muted-foreground hover:bg-background/80 hover:text-foreground"
								}`}
							>
								{item.label}
							</button>
						);
					})}
				</fieldset>
				<span className="font-mono text-[9px] text-muted-foreground tracking-wide truncate">
					{activeMeta.shortStatus}
				</span>
			</div>

			<span ref={fgRef} className="hidden text-foreground" />
			<span ref={mutedRef} className="hidden text-muted-foreground" />
			<span ref={accentRef} className="hidden text-primary" />
		</div>
	);
};
