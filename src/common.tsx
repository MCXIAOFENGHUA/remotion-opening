import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';

export const W = 1920;
export const H = 1080;
export const FPS = 30;

// 色板：一个主色相（火焰琥珀），一个副色（蒸汽青）
export const C = {
	bg: '#04060b',
	amber: '#ffb04a',
	fire: '#ff6a1f',
	gold: '#ffe2a6',
	cyan: '#7fe3ff',
	steam: '#d8f4ff',
	ink: '#eef2f7',
	dim: '#7d8aa0',
};

// beats.py 实测：BPM 113.33，一拍 0.52943s，首拍 0.0232s，4 拍一小节
export const SPB = 0.52943;
export const OFF = 0.0232;
export const beatF = (i: number) => Math.round((OFF + SPB * i) * FPS);
export const barF = (i: number) => (i === 0 ? 0 : beatF(i * 4));

export const FONT = "'Noto Sans CJK SC','Noto Sans SC','PingFang SC',sans-serif";

// 确定性伪随机：只由序号决定
export const rnd = (i: number) => {
	const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
	return x - Math.floor(x);
};

export const ramp = (
	f: number,
	a: number,
	b: number,
	ease: (t: number) => number = Easing.bezier(0.22, 1, 0.36, 1),
) =>
	interpolate(f, [a, b], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: ease,
	});

// 线描逐渐画出
export const dash = (p: number) => ({
	pathLength: 1,
	strokeDasharray: 1,
	strokeDashoffset: 1 - p,
});

export const GlowDefs: React.FC = () => (
	<defs>
		{/* 只保留一个轻量辉光滤镜（区域收窄、单次模糊），大面积柔光全部改用径向渐变，
		    渲染速度提升数倍；视觉上仍是连续整体辉光，不出现毛刺 */}
		<filter id="g1" x="-30%" y="-30%" width="160%" height="160%">
			<feGaussianBlur stdDeviation="3.5" result="b" />
			<feMerge>
				<feMergeNode in="b" />
				<feMergeNode in="SourceGraphic" />
			</feMerge>
		</filter>
		{/* 兼容旧引用：g2 / soft 降级为极轻模糊，避免大区域重采样 */}
		<filter id="g2" x="-20%" y="-20%" width="140%" height="140%">
			<feGaussianBlur stdDeviation="6" />
		</filter>
		<filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
			<feGaussianBlur stdDeviation="8" />
		</filter>
		<radialGradient id="steamG">
			<stop offset="0" stopColor="#eafaff" stopOpacity="0.85" />
			<stop offset="0.45" stopColor="#d8f4ff" stopOpacity="0.4" />
			<stop offset="1" stopColor="#d8f4ff" stopOpacity="0" />
		</radialGradient>
		<linearGradient id="flameG" x1="0" y1="1" x2="0" y2="0">
			<stop offset="0" stopColor="#fff3cf" />
			<stop offset="0.25" stopColor={C.amber} />
			<stop offset="0.65" stopColor={C.fire} stopOpacity="0.8" />
			<stop offset="1" stopColor={C.fire} stopOpacity="0" />
		</linearGradient>
		<radialGradient id="coreG">
			<stop offset="0" stopColor="#ffffff" />
			<stop offset="0.15" stopColor={C.cyan} stopOpacity="0.9" />
			<stop offset="0.5" stopColor={C.cyan} stopOpacity="0.25" />
			<stop offset="1" stopColor={C.cyan} stopOpacity="0" />
		</radialGradient>
		<radialGradient id="emberG">
			<stop offset="0" stopColor="#fff1c9" />
			<stop offset="0.2" stopColor={C.amber} stopOpacity="0.8" />
			<stop offset="0.6" stopColor={C.fire} stopOpacity="0.2" />
			<stop offset="1" stopColor={C.fire} stopOpacity="0" />
		</radialGradient>
		<linearGradient id="waterG" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stopColor={C.cyan} stopOpacity="0.45" />
			<stop offset="1" stopColor="#0b2a4a" stopOpacity="0.6" />
		</linearGradient>
	</defs>
);

// 环境层：光雾 + 漂浮微尘 + 暗角
export const Atmos: React.FC<{
	tint: string;
	seed?: number;
	count?: number;
	glowAt?: [number, number];
	glow?: number;
}> = ({tint, seed = 0, count = 90, glowAt = [50, 55], glow = 1}) => {
	const f = useCurrentFrame();
	const a = Math.round(0x38 * glow)
		.toString(16)
		.padStart(2, '0');
	return (
		<AbsoluteFill style={{background: C.bg}}>
			<AbsoluteFill
				style={{
					background: `radial-gradient(ellipse 55% 45% at ${glowAt[0]}% ${glowAt[1]}%, ${tint}${a} 0%, ${tint}10 45%, transparent 75%)`,
				}}
			/>
			<svg width={W} height={H} style={{position: 'absolute'}}>
				{Array.from({length: count}).map((_, i) => {
					const sp = 0.3 + rnd(i * 7 + seed) * 0.9;
					const x = (((rnd(i + seed) * W + f * sp * 0.4 + Math.sin(f / 40 + i) * 8) % W) + W) % W;
					const y = (((rnd(i * 3 + seed + 1) * H - f * sp) % H) + H) % H;
					const r = 0.7 + rnd(i * 5 + seed) * 2.0;
					const o = (0.12 + 0.45 * rnd(i * 9 + seed)) * (0.65 + 0.35 * Math.sin(f / 12 + i));
					return <circle key={i} cx={x} cy={y} r={r} fill={tint} opacity={o} />;
				})}
			</svg>
			<AbsoluteFill
				style={{
					background:
						'radial-gradient(ellipse 75% 70% at 50% 50%, transparent 55%, rgba(0,0,0,0.78) 100%)',
				}}
			/>
		</AbsoluteFill>
	);
};

// 蒸汽：一串柔化的圆，确定性地出生、上升、扩散、消失
export const Steam: React.FC<{
	x: number;
	y: number;
	start?: number;
	rate?: number;
	life?: number;
	rise?: number;
	spread?: number;
	size?: number;
	color?: string;
	opacity?: number;
	seed?: number;
	wind?: number;
}> = ({
	x,
	y,
	start = 0,
	rate = 3,
	life = 60,
	rise = 320,
	spread = 80,
	size = 40,
	color = C.steam,
	opacity = 0.5,
	seed = 0,
	wind = 40,
}) => {
	const f = useCurrentFrame();
	const t = f - start;
	if (t < 0) return null;
	const n = Math.ceil(life / rate);
	const base = Math.floor(t / rate);
	const items: React.ReactNode[] = [];
	for (let j = n; j >= 0; j--) {
		const id = base - j;
		if (id < 0) continue;
		const age = t - id * rate;
		const p = age / life;
		if (p > 1 || p < 0) continue;
		const r1 = rnd(id * 13 + seed);
		const r2 = rnd(id * 29 + seed + 3);
		const px = x + (r1 - 0.5) * spread * (0.3 + p) + wind * p * p + Math.sin(age / 9 + id) * 10 * p;
		const py = y - rise * (1 - (1 - p) * (1 - p));
		const r = size * (0.35 + p * 1.6) * (0.7 + r2 * 0.6);
		const o = opacity * Math.sin(Math.PI * Math.min(1, p * 1.3)) * (1 - p * 0.3);
		items.push(
			<circle
				key={id}
				cx={px}
				cy={py}
				r={r}
				fill={color === C.steam ? 'url(#steamG)' : color}
				opacity={Math.max(0, o)}
			/>,
		);
	}
	// 用渐变代替整组高斯模糊：柔边来自渐变本身，省掉大区域重采样
	return <g>{items}</g>;
};

// 火舌
export const Flames: React.FC<{
	x: number;
	y: number;
	w: number;
	h: number;
	n?: number;
	seed?: number;
	grow?: number;
}> = ({x, y, w, h, n = 7, seed = 0, grow = 1}) => {
	const f = useCurrentFrame();
	const out: React.ReactNode[] = [];
	for (let i = 0; i < n; i++) {
		const u = n === 1 ? 0.5 : i / (n - 1);
		const cx = x - w / 2 + u * w;
		const center = 1 - Math.abs(u - 0.5) * 1.2;
		const fl = 0.75 + 0.25 * Math.sin(f * 0.55 + i * 1.7 + seed) + 0.12 * Math.sin(f * 1.3 + i * 3.1);
		const th = h * center * fl * grow;
		const tw = (w / n) * 0.9;
		const sway = Math.sin(f * 0.3 + i + seed) * tw * 0.3;
		const tongue = (k: number) =>
			`M${cx - tw * k},${y} C${cx - tw * k},${y - th * k * 0.45} ${cx + sway - tw * 0.3 * k},${y - th * k * 0.7} ${cx + sway},${y - th * k} C${cx + sway + tw * 0.3 * k},${y - th * k * 0.7} ${cx + tw * k},${y - th * k * 0.45} ${cx + tw * k},${y} Z`;
		out.push(<path key={'o' + i} d={tongue(1)} fill="url(#flameG)" opacity={0.85} />);
		out.push(<path key={'i' + i} d={tongue(0.5)} fill={C.gold} opacity={0.7} />);
	}
	// 火焰柔光由 flameG 渐变的透明端承担，不再对整组做高斯模糊
	return <g>{out}</g>;
};

// 气泡：在矩形区域内由下往上
export const Bubbles: React.FC<{
	x0: number;
	x1: number;
	yBottom: number;
	yTop: number;
	n?: number;
	seed?: number;
	color?: string;
	intensity?: number;
	start?: number;
}> = ({x0, x1, yBottom, yTop, n = 40, seed = 0, color = C.steam, intensity = 1, start = 0}) => {
	const f = useCurrentFrame() - start;
	if (f < 0) return null;
	return (
		<g>
			{Array.from({length: n}).map((_, i) => {
				const period = 24 + rnd(i * 3 + seed) * 36;
				const p = ((f + rnd(i * 7 + seed) * period) % period) / period;
				const x = x0 + rnd(i * 11 + seed) * (x1 - x0) + Math.sin(f / 5 + i) * 5;
				const y = yBottom - (yBottom - yTop) * p;
				const r = (3 + rnd(i * 13 + seed) * 9) * (0.6 + p * 0.7);
				const o = intensity * (p < 0.88 ? 0.8 : (1 - p) * 6.6);
				return <circle key={i} cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={2} opacity={o} />;
			})}
		</g>
	);
};

// 字幕：[词] 高亮；hook=true 为开头大字金句
const parse = (s: string) => {
	const out: {t: string; hi: boolean}[] = [];
	s.split(/(\[[^\]]+\])/).forEach((p) => {
		if (!p) return;
		if (p.startsWith('[')) out.push({t: p.slice(1, -1), hi: true});
		else out.push({t: p, hi: false});
	});
	return out;
};

export const Caption: React.FC<{text: string; hook?: boolean; dur: number}> = ({text, hook, dur}) => {
	const f = useCurrentFrame();
	const segs = parse(text);
	let k = 0;
	const size = hook ? 104 : 52;
	const step = hook ? 1.6 : 1.1;
	const out = 1 - ramp(f, dur - 4, dur);
	return (
		<AbsoluteFill
			style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: hook ? 230 : 72, opacity: out}}
		>
			<div
				style={{
					fontFamily: FONT,
					fontSize: size,
					fontWeight: hook ? 900 : 500,
					color: C.ink,
					whiteSpace: 'nowrap',
					letterSpacing: hook ? 6 : 2,
					textShadow: hook
						? '0 0 30px rgba(255,176,74,0.3), 0 4px 18px rgba(0,0,0,0.9)'
						: '0 2px 12px rgba(0,0,0,0.95), 0 0 3px rgba(0,0,0,1)',
				}}
			>
				{segs.map((s, si) =>
					[...s.t].map((ch, ci) => {
						const idx = k++;
						const p = ramp(f, idx * step, idx * step + (hook ? 7 : 4));
						return (
							<span
								key={si + '-' + ci}
								style={{
									display: 'inline-block',
									opacity: p,
									transform: `translateY(${(1 - p) * (hook ? 26 : 10)}px) scale(${hook ? 1 + (1 - p) * 0.35 : 1})`,
									color: s.hi ? C.amber : undefined,
									fontWeight: s.hi ? (hook ? 900 : 700) : undefined,
									textShadow: s.hi ? `0 0 24px ${C.amber}aa, 0 0 6px ${C.fire}` : undefined,
								}}
							>
								{ch}
							</span>
						);
					}),
				)}
			</div>
		</AbsoluteFill>
	);
};
