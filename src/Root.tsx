import React from 'react';
import { Composition } from 'remotion';
import { SocialIntro } from './compositions/SocialIntro';
import { ParticleShowcase } from './compositions/ParticleShowcase/ParticleShowcase';
import { RemotionShowcase } from './compositions/RemotionShowcase/RemotionShowcase';

export const Root: React.FC = () => {
  return (
    <>
      <Composition
        id="SocialIntro"
        component={SocialIntro}
        durationInFrames={600}
        fps={60}
        width={1920}
        height={1080}
      />
      <Composition
        id="ParticleShowcase"
        component={ParticleShowcase}
        durationInFrames={1200}
        fps={60}
        width={1920}
        height={1080}
      />
      <Composition
        id="RemotionShowcase"
        component={RemotionShowcase}
        durationInFrames={1800}
        fps={60}
        width={1920}
        height={1080}
      />
    </>
  );
};
