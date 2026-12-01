import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const result = await build({
  root: fileURLToPath(new URL('../', import.meta.url)),
  configFile: false,
  publicDir: false,
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    license: { fileName: 'scheduling-report-licenses.md' },
    lib: {
      entry: fileURLToPath(new URL('../src/schedulingReport.tsx', import.meta.url)),
      name: 'BirdAirspaceScheduling',
      formats: ['iife'],
      cssFileName: 'scheduling-report',
    },
    write: false,
  },
});
const files = (Array.isArray(result) ? result : [result]).flatMap(bundle => bundle.output);
const script = files.find(file => file.type === 'chunk' && file.isEntry)?.code;
const style = files.find(file => file.type === 'asset' && file.fileName.endsWith('.css'))?.source;
const licenses = files.find(file => file.type === 'asset' && file.fileName === 'scheduling-report-licenses.md')?.source;
assert.ok(script && typeof style === 'string', 'The report must have inlined script and styles');
assert.ok(typeof licenses === 'string' && licenses.trim(), 'The report must include its bundled license notices');
assert.equal(files.length, 3, 'The report must build without external assets');

const document = [
  '<!doctype html>',
  '<html lang="en">',
  '<head>',
  '  <meta charset="utf-8">',
  '  <meta name="viewport" content="width=device-width, initial-scale=1">',
  '  <meta name="theme-color" content="#f4f5ef">',
  '  <meta name="description" content="Explore captured JVM scheduling timings for 15 Autumn 2018 stork replays.">',
  '  <title>Bird Airspace | Recorded Java scheduling</title>',
  '  <style>' + style.replace(/<\/style/gi, '<\\/style') + '</style>',
  '</head>',
  '<body>',
  '  <div id="root"></div>',
  '  <noscript>Enable JavaScript to explore the recorded Java schedules.</noscript>',
  '  <script type="text/plain" id="third-party-notices">' + licenses.replace(/<\/script/gi, '<\\/script') + '</script>',
  '  <script>' + script.replace(/<\/script/gi, '<\\/script') + '</script>',
  '</body>',
  '</html>',
  '',
].join('\n');

await mkdir(new URL('../dist/', import.meta.url), { recursive: true });
await writeFile(new URL('../dist/scheduling-report.html', import.meta.url), document);
console.log('Built dist/scheduling-report.html');
