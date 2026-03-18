import React from 'react';
import { useCurrentFrame, useVideoConfig, spring } from 'remotion';
import { clamp } from '../../utils/math';
import { easeOutCubic, easeOutElastic, staggerProgress } from '../../utils/easing';

export type TextAnimation = 'fade' | 'slideUp' | 'slideDown' | 'bounce' | 'spring' | 'scale' | 'none';

interface AnimatedTextProps {
  text: string;
  animation?: TextAnimation;
  /** Stagger delay between characters (0–1 range, fraction of total duration) */
  stagger?: number;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: number;
  color?: string;
  textAlign?: 'left' | 'center' | 'right';
  /** Frame offset to start the animation */
  startFrame?: number;
  /** Duration in frames */
  duration?: number;
  style?: React.CSSProperties;
}

export const AnimatedText: React.FC<AnimatedTextProps> = ({
  text,
  animation = 'spring',
  stagger = 0.3,
  fontSize = 72,
  fontFamily = 'Inter, system-ui, sans-serif',
  fontWeight = 700,
  color = '#ffffff',
  textAlign = 'center',
  startFrame = 0,
  duration = 30,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = clamp((frame - startFrame) / duration, 0, 1);
  const characters = text.split('');

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: textAlign === 'center' ? 'center' : textAlign === 'right' ? 'flex-end' : 'flex-start',
        alignItems: 'center',
        flexWrap: 'wrap',
        ...style,
      }}
    >
      {characters.map((char, i) => {
        const charProgress = staggerProgress(progress, i, characters.length, stagger);
        const charStyle = getCharStyle(animation, charProgress, frame - startFrame, fps, i);

        return (
          <span
            key={`${i}-${char}`}
            style={{
              display: 'inline-block',
              fontSize,
              fontFamily,
              fontWeight,
              color,
              whiteSpace: 'pre',
              ...charStyle,
            }}
          >
            {char}
          </span>
        );
      })}
    </div>
  );
};

function getCharStyle(
  animation: TextAnimation,
  progress: number,
  relativeFrame: number,
  fps: number,
  index: number,
): React.CSSProperties {
  switch (animation) {
    case 'fade':
      return { opacity: progress };

    case 'slideUp':
      return {
        opacity: progress,
        transform: `translateY(${(1 - easeOutCubic(progress)) * 40}px)`,
      };

    case 'slideDown':
      return {
        opacity: progress,
        transform: `translateY(${(1 - easeOutCubic(progress)) * -40}px)`,
      };

    case 'bounce':
      return {
        opacity: clamp(progress * 3, 0, 1),
        transform: `translateY(${(1 - easeOutElastic(progress)) * -60}px)`,
      };

    case 'spring': {
      const s = progress > 0
        ? spring({ frame: Math.floor(progress * 30), fps, config: { damping: 12, stiffness: 200, mass: 0.5 } })
        : 0;
      return {
        opacity: clamp(progress * 2, 0, 1),
        transform: `translateY(${(1 - s) * 50}px) scale(${0.5 + s * 0.5})`,
      };
    }

    case 'scale':
      return {
        opacity: progress,
        transform: `scale(${easeOutCubic(progress)})`,
      };

    case 'none':
    default:
      return { opacity: 1 };
  }
}
