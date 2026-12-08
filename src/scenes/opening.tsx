import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {Atmos, Bubbles, C, FONT, GlowDefs, H, Steam, W, dash, ramp, rnd} from '../common';

const Svg: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
	<svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', ...style}}>
		<GlowDefs />
		{children}
	</svg>
);

// ① 核电站：发光线描剖面，堆芯在重拍上亮起，结尾推近到堆芯并白闪（0–64）
export const Nuclear: React.FC = () => {
	const f = useCurrentFrame();
	const d = ramp(f, 1, 24); // 线描画出
	const coreOn = ramp(f, 16, 26); // 拍点 2 上堆芯亮
	const pipeOn = ramp(f, 26, 44);
	const push = interpolate(f, [40, 64], [1, 2.9], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: Easing.in(Easing.cubic),
	});
	const flash = ramp(f, 58, 64);
	const pulse = 0.9 + 0.1 * Math.sin(f / 2.5);
	const domeX = 780;
	const baseY = 792;
	const coreY = 668;

	// 管道：堆芯 → 汽轮机，长度用于光点流动
	const seg = [
		[domeX + 62, 622],
		[domeX + 300, 622],
		[domeX + 300, 700],
		[domeX + 560, 700],
	];

	const travel = (p: number) => {
		const lens: number[] = [];
		for (let i = 0; i < seg.length - 1; i++) {
			lens.push(Math.hypot(seg[i + 1][0] - seg[i][0], seg[i + 1][1] - seg[i][1]));
		}
		const total = lens.reduce((a, b) => a + b, 0);
		let s = p * total;
		for (let i = 0; i < lens.length; i++) {
			if (s <= lens[i]) {
				const u = s / lens[i];
				return [
					seg[i][0] + (seg[i + 1][0] - seg[i][0]) * u,
					seg[i][1] + (seg[i + 1][1] - seg[i][1]) * u,
				];
			}
			s -= lens[i];
		}
		return seg[seg.length - 1];
	};

	return (
		<AbsoluteFill>
			<Atmos tint={C.cyan} seed={1} glowAt={[41, 62]} glow={0.75 + coreOn * 0.7} />
			<Svg style={{transform: `scale(${push})`, transformOrigin: `${domeX}px ${coreY}px`}}>
				{/* 地平线与透视网格 */}
				<g stroke={C.cyan} strokeWidth={1.2} fill="none" opacity={0.3}>
					<line x1={0} y1={baseY} x2={W} y2={baseY} {...dash(ramp(f, 0, 16))} />
					{Array.from({length: 16}).map((_, i) => (
						<line
							key={i}
							x1={W / 2 + (i - 7.5) * 66}
							y1={baseY}
							x2={W / 2 + (i - 7.5) * 300}
							y2={H}
							opacity={0.45}
						/>
					))}
					{/* 远山剪影 */}
					<path
						d="M0,792 L120,696 L210,760 L330,660 L470,792"
						opacity={0.5}
						{...dash(ramp(f, 2, 20))}
					/>
				</g>

				{/* 冷却塔 */}
				<g filter="url(#g1)" stroke={C.cyan} strokeWidth={2.6} fill="none" opacity={0.9}>
					<path
						d={`M1240,${baseY} C1300,600 1308,452 1268,326 L1524,326 C1484,452 1492,600 1552,${baseY}`}
						{...dash(d)}
					/>
					<ellipse cx={1396} cy={326} rx={128} ry={15} {...dash(ramp(f, 4, 26))} />
					{[420, 520, 620, 720].map((y, i) => (
						<path
							key={i}
							d={`M${1272 + (y - 326) * 0.03},${y} Q1396,${y + 13} ${1520 - (y - 326) * 0.03},${y}`}
							opacity={0.3}
							{...dash(ramp(f, 6 + i * 2, 28))}
						/>
					))}
					<line x1={1396} y1={326} x2={1396} y2={792} opacity={0.15} />
				</g>
				<Steam
					x={1396}
					y={318}
					start={2}
					rate={2}
					life={74}
					rise={340}
					spread={190}
					size={58}
					opacity={0.3}
					wind={150}
					seed={3}
				/>

				{/* 安全壳 */}
				<g filter="url(#g1)" stroke={C.cyan} strokeWidth={2.8} fill="none">
					<path
						d={`M${domeX - 196},${baseY} L${domeX - 196},566 A196,196 0 0 1 ${domeX + 196},566 L${domeX + 196},${baseY}`}
						{...dash(d)}
						opacity={0.95}
					/>
					<path
						d={`M${domeX - 164},${baseY} L${domeX - 164},574 A164,164 0 0 1 ${domeX + 164},574 L${domeX + 164},${baseY}`}
						opacity={0.35}
						{...dash(ramp(f, 5, 28))}
					/>
					<line x1={domeX} y1={380} x2={domeX} y2={440} opacity={0.3} />
					{Array.from({length: 4}).map((_, i) => (
						<line
							key={i}
							x1={domeX - 150 + i * 100}
							y1={700}
							x2={domeX - 150 + i * 100}
							y2={770}
							opacity={0.25}
						/>
					))}
				</g>

				{/* 压力容器 + 燃料棒 */}
				<g filter="url(#g1)" stroke={C.cyan} strokeWidth={2.4} fill="none" opacity={0.35 + coreOn * 0.65}>
					<rect x={domeX - 58} y={582} width={116} height={172} rx={56} {...dash(ramp(f, 8, 28))} />
					{[-34, -17, 0, 17, 34].map((dx, i) => (
						<line
							key={i}
							x1={domeX + dx}
							y1={622}
							x2={domeX + dx}
							y2={722}
							stroke={C.steam}
							strokeWidth={1.6}
							{...dash(ramp(f, 10 + i * 2, 32))}
						/>
					))}
				</g>
				{/* 堆芯辉光：整个画面唯一的亮核 */}
				<circle cx={domeX} cy={coreY} r={190 * pulse} fill="url(#coreG)" opacity={coreOn * 0.95} />
				<circle cx={domeX} cy={coreY} r={44} fill="#ffffff" opacity={coreOn * 0.55} filter="url(#soft)" />
				<circle
					cx={domeX}
					cy={coreY}
					r={64 + coreOn * 26}
					fill="none"
					stroke={C.steam}
					strokeWidth={2}
					opacity={coreOn * 0.5 * (1 - (f % 40) / 40)}
				/>

				{/* 蒸汽发生器与汽轮机 */}
				<g filter="url(#g1)" stroke={C.cyan} strokeWidth={2.4} fill="none" opacity={0.55 + pipeOn * 0.45}>
					<path d={`M${domeX + 62},622 L${domeX + 300},622 L${domeX + 300},700 L${domeX + 560},700`} {...dash(pipeOn)} />
					<path d="M1310,652 L1420,626 L1420,748 L1310,722 Z" {...dash(ramp(f, 30, 50))} />
					<circle cx={1365} cy={687} r={26} {...dash(ramp(f, 32, 50))} opacity={0.8} />
					<path d="M1420,687 L1560,687" {...dash(ramp(f, 34, 52))} stroke={C.amber} />
					<circle
						cx={1365}
						cy={687}
						r={8}
						fill={C.steam}
						opacity={ramp(f, 36, 46)}
						style={{transform: `rotate(${f * 18}deg)`, transformOrigin: `${1365}px 687px`}}
					/>
				</g>
				{/* 流动的光点 */}
				{Array.from({length: 9}).map((_, i) => {
					const p = ((f * 0.028 + i / 9) % 1) * pipeOn;
					const [x, y] = travel(p);
					return <circle key={i} cx={x} cy={y} r={5.5} fill={C.steam} opacity={pipeOn * 0.95} filter="url(#g1)" />;
				})}
				{/* 汽轮机出口的白汽 */}
				<Steam x={1400} y={720} start={38} rate={3} life={44} rise={180} spread={150} size={40} opacity={0.24} seed={9} />
			</Svg>
			{/* 收尾白闪，作为硬切的入场 */}
			<AbsoluteFill style={{background: '#ffffff', opacity: flash}} />
		</AbsoluteFill>
	);
};

// ② 是烧开水：巨大锅体剖面，火焰与气泡，重拍上蒸汽喷发（0–64）
export const Pot: React.FC = () => {
	const f = useCurrentFrame();
	const enter = 1 - ramp(f, 0, 8); // 白闪余量
	const burst = ramp(f, 15, 21);
	const burstAmp = 1 - ramp(f, 21, 60);
	const cam = interpolate(f, [0, 64], [1.12, 1.0], {extrapolateRight: 'clamp'});
	const shake = burstAmp * 7;
	const cx = W / 2;
	const potTop = 372;
	const potBot = 742;
	const wl = potTop + 84 - Math.sin(f / 4) * 7;
	const flare = ramp(f, 15, 18) * (1 - ramp(f, 24, 40));

	return (
		<AbsoluteFill>
			<Atmos tint={C.amber} seed={5} glowAt={[50, 78]} glow={1.35} />
			<Svg
				style={{
					transform: `scale(${cam}) translate(${Math.sin(f * 2.2) * shake}px, ${Math.cos(f * 1.8) * shake}px)`,
					transformOrigin: '50% 62%',
				}}
			>
				{/* 灶台 */}
				<g stroke={C.gold} strokeWidth={3} fill="none" opacity={0.5}>
					<line x1={cx - 700} y1={potBot + 150} x2={cx + 700} y2={potBot + 150} />
					<path d={`M${cx - 420},${potBot + 150} q0,-70 90,-70 M${cx + 420},${potBot + 150} q0,-70 -90,-70`} opacity={0.4} />
				</g>
				{/* 火床辉光 */}
				<ellipse cx={cx} cy={potBot + 108} rx={470} ry={80} fill="url(#emberG)" opacity={0.95} />
				{/* 火舌：两侧小、中间高 */}
				{Array.from({length: 9}).map((_, i) => {
					const u = i / 8;
					const x = cx - 300 + u * 600;
					const h = 120 + (1 - Math.abs(u - 0.5) * 1.6) * 190;
					const fl = 0.78 + 0.22 * Math.sin(f * 0.6 + i * 1.6) + 0.1 * Math.sin(f * 1.4 + i * 2.7);
					const hh = h * fl;
					const tw = 26;
					const sway = Math.sin(f * 0.34 + i) * 16;
					const d1 = `M${x - tw},${potBot + 150} C${x - tw},${potBot + 150 - hh * 0.45} ${x + sway - 8},${potBot + 150 - hh * 0.72} ${x + sway},${potBot + 150 - hh} C${x + sway + 8},${potBot + 150 - hh * 0.72} ${x + tw},${potBot + 150 - hh * 0.45} ${x + tw},${potBot + 150} Z`;
					return (
						<g key={i}>
							<path d={d1} fill="url(#flameG)" opacity={0.92} />
							<path
								d={`M${x - tw * 0.45},${potBot + 150} C${x - tw * 0.45},${potBot + 150 - hh * 0.3} ${x + sway * 0.6},${potBot + 150 - hh * 0.5} ${x + sway * 0.6},${potBot + 150 - hh * 0.6} C${x + sway * 0.6},${potBot + 150 - hh * 0.5} ${x + tw * 0.45},${potBot + 150 - hh * 0.3} ${x + tw * 0.45},${potBot + 150} Z`}
								fill={C.gold}
								opacity={0.8}
							/>
						</g>
					);
				})}
				{/* 锅里的水 */}
				<path
					d={`M${cx - 336},${wl} Q${cx},${wl + 16 * Math.sin(f / 3.2)} ${cx + 336},${wl} L${cx + 306},${potBot - 12} Q${cx},${potBot + 22} ${cx - 306},${potBot - 12} Z`}
					fill="url(#waterG)"
				/>
				<Bubbles
					x0={cx - 286}
					x1={cx + 286}
					yBottom={potBot - 14}
					yTop={wl + 14}
					n={58}
					seed={4}
					intensity={0.45 + burst * 0.55}
				/>
				{/* 水面高光线 */}
				<path
					d={`M${cx - 330},${wl} Q${cx},${wl + 16 * Math.sin(f / 3.2)} ${cx + 330},${wl}`}
					stroke={C.steam}
					strokeWidth={2.5}
					fill="none"
					opacity={0.7}
					filter="url(#g1)"
				/>
				{/* 锅体线描 */}
				<g filter="url(#g1)" stroke={C.gold} strokeWidth={4.5} fill="none">
					<path
						d={`M${cx - 356},${potTop} L${cx - 316},${potBot} Q${cx},${potBot + 46} ${cx + 316},${potBot} L${cx + 356},${potTop}`}
					/>
					<ellipse cx={cx} cy={potTop} rx={356} ry={37} opacity={0.85} />
					<ellipse cx={cx} cy={potTop} rx={330} ry={29} opacity={0.4} strokeWidth={2} />
					<path d={`M${cx - 356},${potTop + 32} q-78,4 -78,52`} />
					<path d={`M${cx + 356},${potTop + 32} q78,4 78,52`} />
					{/* 锅身高光 */}
					<path d={`M${cx - 250},${potTop + 70} q-16,220 26,400`} opacity={0.35} strokeWidth={3} />
				</g>
				{/* 蒸汽：常驻 + 重拍喷发 */}
				<Steam x={cx} y={potTop - 6} rate={2} life={54} rise={280} spread={520} size={62} opacity={0.3} seed={7} wind={0} />
				<Steam
					x={cx}
					y={potTop - 6}
					start={15}
					rate={1}
					life={44}
					rise={560}
					spread={430}
					size={100}
					opacity={0.46 * burstAmp}
					seed={11}
					wind={-40}
				/>
			</Svg>
			<AbsoluteFill style={{background: '#ffffff', opacity: enter * 0.85}} />
			<AbsoluteFill
				style={{
					background: `radial-gradient(circle at 50% 62%, ${C.gold}22 0%, transparent 45%)`,
					opacity: flare,
				}}
			/>
		</AbsoluteFill>
	);
};

// ③ 片名卡：光扫揭开的发光水壶海报（0–63）
export const TitleCard: React.FC = () => {
	const f = useCurrentFrame();
	const dur = 63;
	const sweep = interpolate(f, [0, 15, 40, 52], [-0.45, 0.35, 0.85, 1.5], {extrapolateRight: 'clamp'});
	const reveal = ramp(f, 2, 14);
	const d = ramp(f, 3, 34);
	const t1 = ramp(f, 5, 15);
	const t2 = ramp(f, 12, 22);
	const out = ramp(f, 56, 63);
	const cx = W / 2;
	// 水壶
	const bodyY = 640;

	return (
		<AbsoluteFill>
			<Atmos tint={C.amber} seed={13} glowAt={[50, 52]} glow={1.0} count={70} />
			<Svg>
				{/* 光扫底：一道横扫的亮带 */}
				<g opacity={1 - reveal * 0.85}>
					<rect x={sweep * W - 200} y={0} width={420} height={H} fill={`${C.gold}18`} />
					<rect x={sweep * W - 6} y={0} width={6} height={H} fill={C.gold} opacity={0.85} filter="url(#g1)" />
				</g>
				{/* 水壶主体 */}
				<g filter="url(#g1)" stroke={C.amber} strokeWidth={3.4} fill="none" opacity={reveal}>
					{/* 壶身 */}
					<path
						d={`M${cx - 210},${bodyY - 150} C${cx - 250},${bodyY - 20} ${cx - 210},${bodyY + 118} ${cx - 70},${bodyY + 132} L${cx + 90},${bodyY + 132} C${cx + 224},${bodyY + 118} ${cx + 258},${bodyY - 20} ${cx + 214},${bodyY - 150}`}
						{...dash(d)}
					/>
					{/* 壶口 */}
					<ellipse cx={cx} cy={bodyY - 152} rx={210} ry={26} {...dash(ramp(f, 8, 26))} />
					{/* 壶盖 */}
					<path d={`M${cx - 44},${bodyY - 168} q44,-34 88,0`} {...dash(ramp(f, 12, 28))} />
					<circle cx={cx} cy={bodyY - 194} r={11} {...dash(ramp(f, 14, 28))} />
					{/* 壶嘴 */}
					<path d={`M${cx + 214},${bodyY - 100} q112,26 138,-92`} {...dash(ramp(f, 16, 34))} />
					<path d={`M${cx + 214},${bodyY - 18} q104,-6 140,-96`} {...dash(ramp(f, 18, 36))} opacity={0.6} />
					{/* 提梁 */}
					<path d={`M${cx - 196},${bodyY - 120} q196,-176 392,0`} {...dash(ramp(f, 20, 40))} strokeWidth={4} />
				</g>
				<Steam x={cx + 322} y={bodyY - 186} rate={2} life={64} rise={300} spread={90} size={40} opacity={0.42} seed={17} wind={90} />
				{/* 壶口蒸汽 */}
				<Steam x={cx} y={bodyY - 168} rate={3} life={50} rise={170} spread={150} size={30} opacity={0.22} seed={19} />
				{/* 海报标题 */}
				<text
					x={cx}
					y={300}
					textAnchor="middle"
					fill={C.ink}
					opacity={t1}
					style={{
						fontFamily: FONT,
						fontSize: 62,
						fontWeight: 500,
						letterSpacing: 22,
						transform: `translateY(${(1 - t1) * 18}px)`,
					}}
				>
					人类的发展
				</text>
				<text
					x={cx}
					y={412}
					textAnchor="middle"
					fill={C.amber}
					opacity={t2}
					filter="url(#g1)"
					style={{
						fontFamily: FONT,
						fontSize: 126,
						fontWeight: 900,
						letterSpacing: 8,
						transform: `translateY(${(1 - t2) * 26}px) scale(${0.94 + t2 * 0.06})`,
						transformOrigin: `${cx}px 412px`,
					}}
				>
					本质是烧开水
				</text>
				<line
					x1={cx - 300}
					y1={352}
					x2={cx - 300 + 600 * ramp(f, 10, 26)}
					y2={352}
					stroke={C.amber}
					strokeWidth={2}
					opacity={0.55}
				/>
			</Svg>
			<AbsoluteFill style={{background: C.bg, opacity: out}} />
			{/* 入场白闪：必须淡出，否则整张卡变白屏 */}
			<AbsoluteFill style={{background: '#ffffff', opacity: (1 - ramp(f, 0, 7)) * 0.85}} />
		</AbsoluteFill>
	);
};

// ④ 仙人洞陶罐：洞穴、篝火、绳纹陶罐；第二句推近看水沸腾（0–127）
export const Cave: React.FC = () => {
	const f = useCurrentFrame();
	const pushAt = 64; // 全片第 8.49s 的重拍
	const zoom = interpolate(f, [pushAt - 4, pushAt + 26], [1, 2.05], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: Easing.inOut(Easing.cubic),
	});
	const d = ramp(f, 0, 22);
	const fireOn = ramp(f, 2, 12);
	const numIn = ramp(f, 30, 36);
	const numSettle = interpolate(f, [30, 44], [1.5, 1], {extrapolateRight: 'clamp'});
	const cx = W / 2;
	const groundY = 850;
	const jarX = cx - 40;
	const jarY = groundY - 16;

	return (
		<AbsoluteFill>
			<Atmos tint={C.amber} seed={23} glowAt={[48, 74]} glow={1.0 + fireOn * 0.35} count={100} />
			<Svg
				style={{
					transform: `scale(${zoom})`,
					transformOrigin: `${jarX}px ${jarY - 90}px`,
				}}
			>
				{/* 洞穴拱形 */}
				<g filter="url(#g1)" stroke={C.gold} strokeWidth={3} fill="none" opacity={0.75}>
					<path
						d={`M196,${groundY} C220,470 520,150 960,150 C1400,150 1700,470 1724,${groundY}`}
						{...dash(d)}
					/>
					<path
						d={`M300,${groundY} C330,540 600,250 960,250 C1320,250 1590,540 1620,${groundY}`}
						{...dash(ramp(f, 4, 28))}
						opacity={0.35}
					/>
				</g>
				{/* 岩壁纹理 */}
				<g stroke={C.dim} strokeWidth={1.2} opacity={0.28} fill="none">
					{Array.from({length: 18}).map((_, i) => {
						const x = 240 + rnd(i) * 1440;
						const y = 260 + rnd(i + 5) * 420;
						const w = 30 + rnd(i + 9) * 70;
						return (
							<path
								key={i}
								d={`M${x},${y} q${w / 2},${18 + rnd(i + 3) * 24} ${w},${-6}`}
								{...dash(ramp(f, 8 + i * 0.6, 34 + i * 0.6))}
							/>
						);
					})}
				</g>
				{/* 地面 */}
				<g stroke={C.dim} strokeWidth={2} opacity={0.5} fill="none">
					<line x1={120} y1={groundY} x2={1800} y2={groundY} {...dash(ramp(f, 6, 26))} />
					<path d={`M120,${groundY} L60,${H} M1800,${groundY} L1860,${H}`} opacity={0.4} />
				</g>
				{/* 篝火（陶罐后方） */}
				<ellipse cx={cx + 250} cy={groundY - 10} rx={150} ry={36} fill="url(#emberG)" opacity={fireOn * 0.9} />
				{Array.from({length: 6}).map((_, i) => {
					const u = i / 5;
					const x = cx + 160 + u * 180;
					const h = 90 + (1 - Math.abs(u - 0.5) * 1.8) * 110;
					const fl = 0.75 + 0.25 * Math.sin(f * 0.62 + i * 1.9);
					const hh = h * fl;
					const sway = Math.sin(f * 0.4 + i) * 12;
					return (
						<g key={i} opacity={fireOn}>
							<path
								d={`M${x - 18},${groundY - 6} C${x - 18},${groundY - 6 - hh * 0.5} ${x + sway - 6},${groundY - 6 - hh * 0.75} ${x + sway},${groundY - 6 - hh} C${x + sway + 6},${groundY - 6 - hh * 0.75} ${x + 18},${groundY - 6 - hh * 0.5} ${x + 18},${groundY - 6} Z`}
								fill="url(#flameG)"
							/>
						</g>
					);
				})}
				{/* 柴堆 */}
				<g stroke={C.dim} strokeWidth={3} opacity={0.7} fill="none">
					<line x1={cx + 150} y1={groundY - 4} x2={cx + 300} y2={groundY - 26} />
					<line x1={cx + 152} y1={groundY - 26} x2={cx + 296} y2={groundY - 2} />
				</g>
				{/* 陶罐：绳纹 */}
				<g filter="url(#g1)" stroke={C.amber} strokeWidth={3.6} fill="none">
					<path
						d={`M${jarX - 96},${jarY - 12} C${jarX - 168},${jarY - 150} ${jarX - 128},${jarY - 232} ${jarX - 96},${jarY - 258} L${jarX + 96},${jarY - 258} C${jarX + 128},${jarY - 232} ${jarX + 168},${jarY - 150} ${jarX + 96},${jarY - 12} Z`}
						{...dash(ramp(f, 10, 32))}
					/>
					<ellipse cx={jarX} cy={jarY - 258} rx={96} ry={17} {...dash(ramp(f, 12, 34))} />
					{/* 绳纹：竖向曲折 */}
					{Array.from({length: 7}).map((_, i) => {
						const u = i / 6;
						const x = jarX - 78 + u * 156;
						const top = jarY - 250 + Math.abs(u - 0.5) * 40;
						const bot = jarY - 32;
						const zig = 9;
						let dd = `M${x},${top}`;
						let y = top;
						let s = i % 2 === 0 ? 1 : -1;
						while (y < bot) {
							y = Math.min(bot, y + zig);
							dd += ` L${x + s * 7},${y}`;
							s = -s;
						}
						return <path key={i} d={dd} strokeWidth={1.6} opacity={0.5} {...dash(ramp(f, 18 + i * 1.6, 44 + i * 1.6))} />;
					})}
					{/* 罐口的水 */}
					<ellipse cx={jarX} cy={jarY - 250} rx={82} ry={13} fill="url(#waterG)" stroke="none" opacity={0.9} />
				</g>
				{/* 罐中冒的汽 */}
				<Steam x={jarX} y={jarY - 262} start={62} rate={2} life={48} rise={250} spread={120} size={34} opacity={0.34} seed={31} wind={40} />
				{/* 起泡（第二句） */}
				<g opacity={ramp(f, 66, 76)}>
					<Bubbles
						x0={jarX - 66}
						x1={jarX + 66}
						yBottom={jarY - 246}
						yTop={jarY - 262}
						n={14}
						seed={37}
						intensity={0.9}
						start={66}
						color={C.steam}
					/>
				</g>
				{/* 大字：20,000 年前 */}
				<g opacity={numIn}>
					<text
						x={1420}
						y={330}
						textAnchor="middle"
						fill={C.gold}
						filter="url(#g1)"
						style={{
							fontFamily: FONT,
							fontSize: 96,
							fontWeight: 900,
							letterSpacing: 6,
							transform: `scale(${numSettle})`,
							transformOrigin: '1420px 300px',
						}}
					>
						20,000 年前
					</text>
					<text
						x={1420}
						y={382}
						textAnchor="middle"
						fill={C.dim}
						style={{fontFamily: FONT, fontSize: 26, fontWeight: 500, letterSpacing: 4}}
					>
						江西 仙人洞遗址
					</text>
				</g>
				{/* 底部出处小字 */}
				<text
					x={W - 60}
					y={H - 150}
					textAnchor="end"
					fill={C.dim}
					opacity={ramp(f, 40, 50) * 0.85}
					style={{fontFamily: FONT, fontSize: 19, letterSpacing: 1}}
				>
					陶片年代见 Wu et al., Science 336 (2012)
				</text>
			</Svg>
		</AbsoluteFill>
	);
};