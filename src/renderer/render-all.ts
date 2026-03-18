/**
 * Batch render script — renders all compositions locally.
 * Usage: npx tsx src/renderer/render-all.ts [--composition SocialIntro] [--output-dir out]
 */

import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { COMPOSITIONS, type CompositionId } from './lambda';

const args = process.argv.slice(2);
const compositionArg = args.find((_, i) => args[i - 1] === '--composition');
const outputDir = args.find((_, i) => args[i - 1] === '--output-dir') ?? 'out';

mkdirSync(resolve(process.cwd(), outputDir), { recursive: true });

const toRender = compositionArg
  ? [COMPOSITIONS[compositionArg as CompositionId]].filter(Boolean)
  : Object.values(COMPOSITIONS);

if (toRender.length === 0) {
  console.error(`Unknown composition: ${compositionArg}`);
  console.error(`Available: ${Object.keys(COMPOSITIONS).join(', ')}`);
  process.exit(1);
}

console.log(`\n🎬 Rendering ${toRender.length} composition(s)...\n`);

for (const comp of toRender) {
  const output = resolve(process.cwd(), outputDir, comp.defaultOutput.split('/').pop()!);
  console.log(`▶ Rendering ${comp.id} → ${output}`);

  try {
    execSync(
      `npx remotion render src/index.ts ${comp.id} ${output} --codec h264`,
      { stdio: 'inherit', cwd: process.cwd() },
    );
    console.log(`✅ ${comp.id} complete\n`);
  } catch (error) {
    console.error(`❌ ${comp.id} failed\n`);
    process.exit(1);
  }
}

console.log('🎉 All renders complete!');
