import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {FPS, H, W} from './common';
import {Opening} from './Video';

const Root: React.FC = () => (
<Composition id="Opening" component={Opening} width={W} height={H} fps={FPS} durationInFrames={10 * FPS} />
);

registerRoot(Root);
