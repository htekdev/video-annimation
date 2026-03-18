# Video Animation — Epic Remotion Showcase

Programmatic video generation powered by [Remotion](https://www.remotion.dev/) and React. Three stunning compositions rendered at 60fps.

## 🎬 Compositions

| Video | Duration | Description |
|-------|----------|-------------|
| **SocialIntro** | 10s | Epic social media channel intro — particle burst logo reveal, neon text, glitch transitions |
| **ParticleShowcase** | 20s | Generative art exhibition — explosions, formations, constellations, vortexes, rain |
| **RemotionShowcase** | 30s | Technical demo reel — spring physics, SVG morphing, 3D transforms, data viz, procedural art |

## 🚀 Quick Start

```bash
npm install
npm run remotion:studio    # Open Remotion Studio for live preview
```

## 🎥 Rendering

```bash
# Render individual videos
npm run render:social-intro
npm run render:particles
npm run render:showcase

# Render all
npm run render:all
```

## 🧪 Testing

```bash
npm test                   # Run tests
npm run test:coverage      # Run with coverage
```

## 📁 Project Structure

```
src/
├── compositions/          # Three video compositions
│   ├── SocialIntro/       # Epic channel intro
│   ├── ParticleShowcase/  # Particle animation exhibition
│   └── RemotionShowcase/  # Remotion capabilities demo
├── components/            # Shared reusable components
│   ├── particles/         # Particle physics engine + canvas renderer
│   ├── text/              # Text animation components
│   ├── backgrounds/       # Animated background components
│   └── effects/           # Visual effect components
├── hooks/                 # Custom Remotion hooks
├── utils/                 # Math, noise, color, easing utilities
└── renderer/              # Rendering scripts + Lambda config
```

## ☁️ Lambda Rendering

This project reuses the AWS Lambda infrastructure from [vidspec](../vidspec). To render in the cloud:

1. Deploy the Remotion bundle: `npx remotion lambda sites create src/index.ts --site-name video-annimation`
2. Update `src/renderer/lambda.ts` with the new serve URL
3. Use `npx remotion lambda render` commands

## Tech Stack

- **Remotion 4.0.429** — React-based video rendering
- **TypeScript** — Full type safety
- **Vitest** — Testing with coverage
- **Simplex Noise** — Procedural generation
- **Canvas 2D** — High-performance particle rendering
