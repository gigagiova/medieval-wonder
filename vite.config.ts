import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { posix } from 'node:path';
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
  for (const name of ['cat','dog']) {
    add('models/animals/'+name+'.json');
    add('models/animals/'+name+'.webp');
  }
  return JSON.stringify(files);
}

const source = residentBackup();
const fileName = 'assets/residents-' + createHash('sha256').update(source).digest('hex').slice(0, 12) + '.json';
export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 2000 },
  define: { 'import.meta.env.RESIDENT_BACKUP': JSON.stringify('./' + fileName) },
  plugins: [{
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
  }],
});
