import React from 'react';
import { Composition } from 'remotion';
import { SocialIntro } from './compositions/SocialIntro';
import { ParticleShowcase } from './compositions/ParticleShowcase/ParticleShowcase';
import { RemotionShowcase } from './compositions/RemotionShowcase/RemotionShowcase';
import { ThreeShowcase } from './compositions/ThreeShowcase';
import { CinematicLogo } from './compositions/CinematicLogo';
import { NeonWaterLogo } from './compositions/NeonWaterLogo';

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
      <Composition
        id="ThreeShowcase"
        component={ThreeShowcase}
        durationInFrames={1500}
        fps={60}
        width={1920}
        height={1080}
      />
      <Composition
        id="CinematicLogo"
        component={CinematicLogo}
        durationInFrames={720}
        fps={60}
        width={1920}
        height={1080}
      />
      <Composition
        id="NeonWaterLogo"
        component={NeonWaterLogo}
        durationInFrames={720}
        fps={60}
        width={1920}
        height={1080}
      />
    </>
  );
};
