import React from 'react';
import { Composition } from 'remotion';
import { LyricVideo } from './LyricVideo';
import type { VideoProps } from './types';

const fallback: VideoProps = {
  title: 'démo', width: 1920, height: 1080, fps: 30, theme: 'default', audio: null, duration: 6, captionSource: 'estimate',
  beats: null, illustrations: [],
  captions: [{ id: 'L001', text: 'Projet sans paroles', start: 1, end: 4, words: [
    { text: 'Projet', start: 1, end: 1.8 }, { text: 'sans', start: 1.8, end: 2.4 }, { text: 'paroles', start: 2.4, end: 4 }] }],
};

export const Root: React.FC = () => (
  <Composition
    id="LyricVideo"
    component={LyricVideo}
    defaultProps={fallback}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={180}
    calculateMetadata={({ props }) => ({
      width: props.width, height: props.height, fps: props.fps,
      durationInFrames: Math.max(1, Math.round(props.duration * props.fps)),
    })}
  />
);
