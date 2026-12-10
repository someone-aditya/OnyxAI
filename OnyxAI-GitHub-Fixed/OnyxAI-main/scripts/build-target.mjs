import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const target = process.argv[2];
if (!['website', 'desktop'].includes(target)) {
  console.error('Usage: node scripts/build-target.mjs <website|desktop>');
  process.exit(2);
}

const viteCli = path.join(projectRoot, 'node_modules', 'vite', 'bin', 'vite.js');
const result = spawnSync(process.execPath, [viteCli, 'build'], {
  cwd: projectRoot,
  stdio: 'inherit',
  env: { ...process.env, VITE_BUILD_TARGET: target },
});
process.exit(result.status ?? 1);
