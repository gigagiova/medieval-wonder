import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join, posix } from 'node:path';
import { defineConfig } from 'vite';

// Only downloaded on failure. Keep an independent, versioned copy of the
// actual resident models and all the image references from their glTFs.
function residentBackup() {
  const files: Record<string, string> = {};
  function add(path: string) {
    if (files[path]) return;
    const bytes = readFileSync('public/' + path);
    if (path.endsWith('.webp')) {
      files[path] = 'data:image/webp;base64,' + bytes.toString('base64');
    } else {
      files[path] = bytes.toString();
      for (const image of JSON.parse(files[path]).images ?? []) {
        add(posix.join(posix.dirname(path), image.uri));
      }
    }
  }
  for (const name of ['hand.json', 'hand_far.json', 'folds.webp']) add('models/people/' + name);
  for (const name of readdirSync('public/models/anso').sort()) {
    if (name !== 'study.webp' && /\.(json|webp)$/.test(name)) add('models/anso/' + name);
  }
  for (const name of ['cat', 'dog']) {
    add('models/animals/' + name + '.json');
    add('models/animals/' + name + '.webp');
  }
  return JSON.stringify(files);
}

// The runtime can use any subset that finishes before its generation step.
const packs = new Map<string, Buffer>();
function compileWorld() {
  const dir = mkdtempSync(join(process.cwd(), '.bene-world-'));
  const manifest: Record<string, string> = {};
  try {
    execFileSync(process.execPath, ['--import', 'tsx', 'tools/compile-world.ts', dir], { stdio: 'inherit' });
    for (const key of ['streets', 'surfaces', 'tree']) {
      const data = readFileSync(join(dir, key + '.bin'));
      const hash = createHash('sha256').update(data).digest('hex');
      packs.set('assets/' + key + '-' + hash + '.bin', data);
      manifest[key] = hash;
    }
    return manifest;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const source = residentBackup();
const fileName = 'assets/residents-' + createHash('sha256').update(source).digest('hex').slice(0, 12) + '.json';
function atlasData() {
  return execFileSync(process.execPath, ['--import', 'tsx', 'tools/build-atlas.ts'], { maxBuffer: 8 << 20 });
}
export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 2000, rollupOptions: { input: ['index.html', 'map/index.html'] } },
  define: { 'import.meta.env.RESIDENT_BACKUP': JSON.stringify('./' + fileName) },
  plugins: [
    {
      name: 'compiled-world',
      apply: 'build',
      config() {
        return { define: { 'import.meta.env.WORLD_PACK': JSON.stringify(compileWorld()) } };
      },
      generateBundle() {
        for (const [fileName, source] of packs) this.emitFile({ type: 'asset', fileName, source });
      },
    },
    {
      name: 'reconstruction-atlas',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'map/plan.json', source: atlasData() });
      },
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const [path, query] = req.url!.split('?');
          if (path === '/map') {
            res.writeHead(301, { Location: '/map/' + (query ? '?' + query : '') });
            res.end();
          } else if (path === '/map/plan.json') {
            res.setHeader('Content-Type', 'application/json');
            res.end(atlasData());
          } else next();
        });
      },
    },
    {
      name: 'resident-backup',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName, source });
      },
      configureServer(server) {
        server.middlewares.use('/' + fileName, (_, res) => {
          res.setHeader('Content-Type', 'application/json');
          res.end(source);
        });
      },
    },
  ],
});
