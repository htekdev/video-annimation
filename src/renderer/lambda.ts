/**
 * Lambda rendering config — reuses vidspec's AWS infrastructure.
 * 
 * NOTE: serveUrl must be updated after deploying THIS project's Remotion bundle to S3.
 * Use `npx remotion lambda sites create src/index.ts --site-name video-annimation` to deploy.
 */

export const UPLOAD_LAMBDA_URL =
  'https://b3l3kweyu677j2eoj7lo3bx3mm0femcw.lambda-url.us-east-1.on.aws/';

export const LAMBDA_CONFIG = {
  region: 'us-east-1' as const,
  functionName: 'remotion-render-4-0-429-mem2048mb-disk2048mb-240sec',
  /**
   * Update this after deploying the Remotion site:
   * npx remotion lambda sites create src/index.ts --site-name video-annimation
   */
  serveUrl: 'https://remotionlambda-useast1-ch26m4gumr.s3.us-east-1.amazonaws.com/sites/video-annimation/index.html',
};

export const COMPOSITIONS = {
  SocialIntro: {
    id: 'SocialIntro',
    defaultOutput: 'out/social-intro.mp4',
    durationInFrames: 600,
    fps: 60,
  },
  ParticleShowcase: {
    id: 'ParticleShowcase',
    defaultOutput: 'out/particle-showcase.mp4',
    durationInFrames: 1200,
    fps: 60,
  },
  RemotionShowcase: {
    id: 'RemotionShowcase',
    defaultOutput: 'out/remotion-showcase.mp4',
    durationInFrames: 1800,
    fps: 60,
  },
  ThreeShowcase: {
    id: 'ThreeShowcase',
    defaultOutput: 'out/three-showcase.mp4',
    durationInFrames: 1500,
    fps: 60,
  },
  CinematicLogo: {
    id: 'CinematicLogo',
    defaultOutput: 'out/cinematic-logo.mp4',
    durationInFrames: 720,
    fps: 60,
  },
  NeonWaterLogo: {
    id: 'NeonWaterLogo',
    defaultOutput: 'out/neon-water-logo.mp4',
    durationInFrames: 720,
    fps: 60,
  },
} as const;

export type CompositionId = keyof typeof COMPOSITIONS;
