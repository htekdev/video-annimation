import React from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame } from 'remotion';
import { GradientMesh } from '../../components/backgrounds/GradientMesh';
import { GridPattern } from '../../components/backgrounds/GridPattern';
import { AnimatedText } from '../../components/text/AnimatedText';
import { GlowPulse } from '../../components/effects/GlowPulse';
import { LogoReveal } from './LogoReveal';
import { HeroText } from './HeroText';
import { GlitchTransition } from './GlitchTransition';
import { NeonGlow } from './NeonGlow';
import { CallToAction } from './CallToAction';
import { clamp } from '../../utils/math';

const BG_COLOR = '#0a0a0f';
const ELECTRIC_BLUE = '#00d4ff';
const HOT_PINK = '#ff006e';

/**
 * SocialIntro — 10-second (600 frames @ 60fps) social media channel intro.
 *
 * Timeline:
 *   [0–120]   Dark open + particle burst → V logo reveal
 *   [100–240] Hero text "VISIONFORGE" drops in (overlaps logo)
 *   [220–280] Glitch transition
 *   [260–480] Tagline "Create • Inspire • Dominate" fades in
 *   [460–600] CTA "SUBSCRIBE" + outro
 */
export const SocialIntro: React.FC = () => {
  const frame = useCurrentFrame();

  // Global vignette opacity
  const vignetteOpacity = 0.6 + Math.sin(frame * 0.02) * 0.1;

  return (
    <AbsoluteFill style={{ backgroundColor: BG_COLOR }}>
      {/* Layer 1: Animated gradient mesh background */}
      <GradientMesh
        colors={['#0a0a1a', '#0d0520', '#0a1225', '#100a1e']}
        speed={0.002}
        scale={0.6}
        seed={42}
      />

      {/* Layer 2: Subtle animated grid */}
      <GridPattern
        spacing={50}
        dotSize={1}
        color="rgba(0, 212, 255, 0.06)"
        pulse
        pulseSpeed={0.02}
      />

      {/* Layer 3: Ambient neon glow (always present) */}
      <NeonGlow opacity={clamp(frame / 30, 0, 1)} />

      {/* Scene 1: Logo Reveal [0–120] */}
      <Sequence from={0} durationInFrames={120}>
        <LogoReveal startFrame={0} duration={120} />
      </Sequence>

      {/* Scene 2: Hero Text [100–240] — overlaps logo reveal */}
      <Sequence from={100} durationInFrames={140}>
        <HeroText startFrame={0} duration={140} />
      </Sequence>

      {/* Scene 3: Glitch Transition [220–280] */}
      <Sequence from={220} durationInFrames={60}>
        <GlitchTransition startFrame={0} duration={60} />
      </Sequence>

      {/* Scene 4: Tagline [260–480] */}
      <Sequence from={260} durationInFrames={220}>
        <Tagline />
      </Sequence>

      {/* Scene 5: CTA + Outro [460–600] */}
      <Sequence from={460} durationInFrames={140}>
        <CallToAction startFrame={0} duration={140} />
      </Sequence>

      {/* Global vignette overlay */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          background: `radial-gradient(ellipse at center, transparent 40%, ${BG_COLOR} 100%)`,
          opacity: vignetteOpacity,
          pointerEvents: 'none',
        }}
      />
    </AbsoluteFill>
  );
};

/**
 * Tagline scene — "Create • Inspire • Dominate"
 * Fades in with glow, each word staggers in.
 */
const Tagline: React.FC = () => {
  const frame = useCurrentFrame();

  // Fade out at end of sequence
  const fadeOut = clamp((220 - frame) / 30, 0, 1);

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'center',
        alignItems: 'center',
        opacity: fadeOut,
      }}
    >
      <GlowPulse
        color={HOT_PINK}
        baseBlur={8}
        pulseBlur={16}
        speed={0.08}
        baseOpacity={0.5}
      >
        <AnimatedText
          text="Create  •  Inspire  •  Dominate"
          animation="fade"
          stagger={0.5}
          fontSize={42}
          fontFamily="'Inter', system-ui, sans-serif"
          fontWeight={300}
          color={ELECTRIC_BLUE}
          textAlign="center"
          startFrame={0}
          duration={50}
          style={{ letterSpacing: '4px' }}
        />
      </GlowPulse>
    </AbsoluteFill>
  );
};
