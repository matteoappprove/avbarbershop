import esbuild from 'esbuild';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, copyFileSync } from 'node:fs';
const hash = (input) => createHash('sha256').update(input).digest('hex').slice(0, 16);
const built = await esbuild.build({
  entryPoints: ['entry.tsx'],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  minify: true,
  write: false,
  target: ['safari16.4', 'chrome112'],
  define: { 'process.env.NODE_ENV': '"production"', __DEV__: 'false', global: 'globalThis' },
  alias: { 'react-native': 'react-native-web' },
  jsx: 'automatic',
  resolveExtensions: [
    '.web.tsx',
    '.web.ts',
    '.web.jsx',
    '.web.js',
    '.ts',
    '.tsx',
    '.js',
    '.jsx',
    '.json',
  ],
  loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.svg': 'dataurl' },
  plugins: [
    {
      name: 'platform-web',
      setup(b) {
        b.onResolve({ filter: /^\..+\.js$/ }, (args) => {
          const web = resolve(args.resolveDir, args.path.replace(/\.js$/, '.web.js'));
          if (existsSync(web)) return { path: web };
        });
      },
    },
  ],
});
const js = built.outputFiles[0].contents;
const rev = hash(js);
const html = readFileSync('index.html', 'utf8').replaceAll('__JS__', rev);
const sw = readFileSync('sw-template.js', 'utf8');
const files = readdirSync('public').sort();
mkdirSync('dist', { recursive: true });
for (const f of files) copyFileSync('public/' + f, 'dist/' + f);
const all = ['./', './app.js?v=' + rev, ...files.map((f) => './' + f)];
const version = hash(html + sw + files.map((f) => hash(readFileSync('public/' + f))).join(''));
writeFileSync('dist/index.html', html);
writeFileSync('dist/app.js', js);
writeFileSync(
  'dist/sw.js',
  sw.replace('__VERSION__', version).replaceAll('__JS__', rev).replace('__FILES__', JSON.stringify(all)),
);
console.log('AV Barber Shop • web', version, js.length, 'bytes');
