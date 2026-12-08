import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {FPS, H, W} from './common';
import {Opening, TOTAL} from './Video';

const Root: React.FC = () => (
<Composition id="Opening" component={Opening} width={W} height={H} fps={FPS} durationInFrames={TOTAL} />
);

registerRoot(Root);
