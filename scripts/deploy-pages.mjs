import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function run(cmd, cwd, extraEnv = {}) {
  execSync(cmd, {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, ...extraEnv },
  });
}

const repoRoot = process.cwd();
const remoteUrl = execSync('git remote get-url origin', { cwd: repoRoot })
  .toString()
  .trim();

const repoNameMatch = remoteUrl.match(/\/([^/]+?)(?:\.git)?$/);
const basePath = process.env.VITE_BASE_PATH || (repoNameMatch ? `/${repoNameMatch[1]}/` : './');

console.log(`Building production bundle with VITE_BASE_PATH=${basePath}...`);
run('npm run build', repoRoot, { VITE_BASE_PATH: basePath });

const distDir = path.join(repoRoot, 'dist');
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gh-pages-deploy-'));

try {
  fs.cpSync(distDir, tmpDir, { recursive: true });
  // Prevent Jekyll from ignoring files/folders starting with underscore
  fs.writeFileSync(path.join(tmpDir, '.nojekyll'), '');

  run('git init -b gh-pages', tmpDir);
  run(`git remote add origin "${remoteUrl}"`, tmpDir);
  run('git add -A', tmpDir);
  run('git commit -m "Deploy GitHub Pages build"', tmpDir);
  run('git push --force origin gh-pages', tmpDir);
  console.log('Successfully deployed dist/ to gh-pages branch.');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
