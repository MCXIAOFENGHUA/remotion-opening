import React from 'react';
import {AbsoluteFill, Composition, registerRoot, useCurrentFrame} from 'remotion';

const A: React.FC = () => {
	const f = useCurrentFrame();
	return (
		<AbsoluteFill style={{background: '#05070c', color: '#ffffff', fontSize: 80}}>
			<div style={{position: 'absolute', left: 100 + f, top: 400}}>BENCH {f}</div>
		</AbsoluteFill>
	);
};

registerRoot(() => (
	<Composition id="B" component={A} width={1920} height={1080} fps={30} durationInFrames={60} />
));