// Sestaví rozšíření pro Chrome (a Edge, Operu, Brave) i Firefox do složky dist/ a zabalí je do .zip.
import { readFileSync, writeFileSync, rmSync, mkdirSync, cpSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const base = JSON.parse(readFileSync('manifest.base.json', 'utf8'));
const targets = {
  chrome: { ...base, background: { service_worker: 'background.js' } },
  firefox: {
    ...base,
    background: { scripts: ['shared.js', 'background.js'] },
    browser_specific_settings: {
      gecko: {
        id: 'lumi@qrust44.github.io',
        strict_min_version: '140.0',
        data_collection_permissions: { required: ['none'] },
      },
    },
  },
};

rmSync('dist', { recursive: true, force: true });
for (const [name, manifest] of Object.entries(targets)) {
  const dir = `dist/${name}`;
  mkdirSync(dir, { recursive: true });
  cpSync('src', dir, { recursive: true });
  writeFileSync(`${dir}/manifest.json`, JSON.stringify(manifest, null, 2));
  execFileSync('zip', ['-qr', `../lumi-${name}-${base.version}.zip`, '.'], { cwd: dir });
  console.log(`✓ dist/lumi-${name}-${base.version}.zip`);
}
