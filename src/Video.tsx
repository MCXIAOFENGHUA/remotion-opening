import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {C, Caption, FPS} from './common';
import {Cave, Nuclear, Pot, TitleCard} from './scenes/opening';

// ---- 时间轴：每个画面都从实测重拍开始（beats.json: BPM 113.33, 4 拍一小节）----
export const SHOTS = [
	{from: 0, to: 64, C: Nuclear}, // ① 0.00s  第 1 小节：核电站
	{from: 64, to: 128, C: Pot}, // ② 2.14s  第 2 小节：烧开水
	{from: 128, to: 191, C: TitleCard}, // ③ 4.26s  第 3 小节：片名卡
	{from: 191, to: 318, C: Cave}, // ④ 6.38s / 8.49s：陶罐两拍
];

export const LINES = [
	{id: 'h1', from: 0, to: 64, text: '[核电站]最核心的工作', hook: true},
	{id: 'h2', from: 64, to: 128, text: '是[烧开水]', hook: true},
	{id: 'l3', from: 191, to: 255, text: '两万年前 江西仙人洞的[陶罐]'},
	{id: 'l4', from: 255, to: 318, text: '第一次能把水架在火上[烧]'},
];

type Cue = {f: number; file: string; vol: number; dur: number};

// 音效：乐器音高对齐配乐的 E 羽调（E G A B D），全部由 tools/sfx.py 合成
const CUES: Cue[] = [
	{f: 0, file: 'bell_E3_low', vol: 0.55, dur: 150}, // 冷开场：低编钟落地
	{f: 16, file: 'bell_B3', vol: 0.34, dur: 105}, // 堆芯亮起（第 2 拍）
	{f: 52, file: 'whoosh', vol: 0.3, dur: 30}, // 推近穿越的前导
	{f: 64, file: 'drum', vol: 0.5, dur: 40}, // 硬切进锅（重拍）
	{f: 75, file: 'steam', vol: 0.5, dur: 60}, // 蒸汽喷发
	{f: 84, file: 'bubbles', vol: 0.22, dur: 60}, // 沸腾气泡
	{f: 120, file: 'whoosh', vol: 0.26, dur: 30}, // 片名卡前导
	{f: 128, file: 'bell_E4', vol: 0.42, dur: 105}, // 片名卡砸下
	{f: 191, file: 'ignite', vol: 0.34, dur: 48}, // 篝火点起
	{f: 191, file: 'qin_E4', vol: 0.3, dur: 75}, // 陶罐出现
	{f: 221, file: 'qin_A4', vol: 0.26, dur: 75}, // 20,000 年落下
	{f: 255, file: 'qin_B4', vol: 0.3, dur: 75}, // 推近陶罐
	{f: 262, file: 'bubbles', vol: 0.2, dur: 60}, // 罐中起泡
	{f: 276, file: 'steam', vol: 0.24, dur: 60}, // 白汽升起
];

export const Opening: React.FC = () => {
	const f = useCurrentFrame();
	// 配乐淡入淡出（只在首尾几帧，不压乐句）
	const musicVol = interpolate(f, [0, 20, 300, 318], [0, 0.9, 0.9, 0], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	return (
		<AbsoluteFill style={{backgroundColor: C.bg}}>
			{SHOTS.map((s) => (
				<Sequence key={s.from} from={s.from} durationInFrames={s.to - s.from} name={`shot-${s.from / 30}s`}>
					<s.C />
				</Sequence>
			))}

			{LINES.map((l) => (
				<Sequence key={l.id} from={l.from} durationInFrames={l.to - l.from} name={l.id}>
					<Caption text={l.text} hook={l.hook} dur={l.to - l.from} />
				</Sequence>
			))}

			<Audio src={staticFile('music.mp3')} volume={musicVol} />
			{CUES.map((c, i) => (
				<Sequence key={'c' + i} from={c.f} durationInFrames={c.dur} name={`sfx-${c.file}`}>
					<Audio src={staticFile(`sfx/${c.file}.wav`)} volume={c.vol} />
				</Sequence>
			))}
		</AbsoluteFill>
	);
};

export const TOTAL = 318;
export const FPSX = FPS;