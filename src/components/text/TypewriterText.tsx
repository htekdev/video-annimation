import React from 'react';
import { useCurrentFrame } from 'remotion';
import { clamp } from '../../utils/math';

interface TypewriterTextProps {
  text: string;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: number;
  color?: string;
  /** Characters revealed per frame */
  speed?: number;
  /** Frame to start typing */
  startFrame?: number;
  /** Show blinking cursor */
  showCursor?: boolean;
  cursorColor?: string;
  style?: React.CSSProperties;
}

export const TypewriterText: React.FC<TypewriterTextProps> = ({
  text,
  fontSize = 48,
  fontFamily = '"JetBrains Mono", monospace',
  fontWeight = 400,
  color = '#ffffff',
  speed = 0.5,
  startFrame = 0,
  showCursor = true,
  cursorColor = '#00d4ff',
  style,
}) => {
  const frame = useCurrentFrame();
  const elapsed = Math.max(0, frame - startFrame);
  const charsVisible = clamp(Math.floor(elapsed * speed), 0, text.length);
  const visibleText = text.slice(0, charsVisible);
  const cursorVisible = showCursor && (frame % 30 < 20);

  return (
    <div
      style={{
        fontSize,
        fontFamily,
        fontWeight,
        color,
        whiteSpace: 'pre-wrap',
        ...style,
      }}
    >
      {visibleText}
      {cursorVisible && (
        <span
          style={{
            display: 'inline-block',
            width: fontSize * 0.05,
            height: fontSize * 0.9,
            backgroundColor: cursorColor,
            marginLeft: 2,
            verticalAlign: 'text-bottom',
          }}
        />
      )}
    </div>
  );
};
