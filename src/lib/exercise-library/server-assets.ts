import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { getExercise } from './workout-guide-adapter';

const require = createRequire(`${process.cwd()}/package.json`);

function resolvePackageAsset(assetPath: string) {
  const packageJson = require.resolve('@bryllim/workout-guide/package.json');
  const packageRoot = path.dirname(packageJson);
  const resolved = path.resolve(packageRoot, assetPath);
  if (!resolved.startsWith(`${path.join(packageRoot, 'assets')}${path.sep}`)) {
    throw new Error('Invalid Workout Guide asset path');
  }
  return resolved;
}

export async function readExerciseFrame(idOrSlug: string, frameIndex: 1 | 2 | 3) {
  const exercise = getExercise(idOrSlug);
  const frame = exercise?.frames.find((item) => item.index === frameIndex);
  if (!frame) return null;
  return { frame, bytes: new Uint8Array(await readFile(resolvePackageAsset(frame.assetPath))) };
}
