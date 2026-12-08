import { mkdir, readFile, writeFile } from 'node:fs/promises';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const files = [
  ['/', 'text/html; charset=utf-8', 'index.html'],
  ['/styles.css', 'text/css; charset=utf-8', 'styles.css'],
  ['/app.js', 'text/javascript; charset=utf-8', 'app.js']
];
const assets = await Promise.all(files.map(async ([path, type, file]) => [path, type, file === 'index.html' ? (await read(file)).replace('</head>', '<meta name="ffh-backend" content="enabled"></head>') : await read(file)]));
const source = await read('worker/api.mjs');
const entry = `
${source}
const assets = new Map(${JSON.stringify(assets.map(([path, type, body]) => [path, {type, body}]))});
export default {
  async fetch(request, env) {
    const {pathname} = new URL(request.url);
    if (pathname.startsWith('/api/')) {
      try { return await handleApi(request, env); }
      catch (error) {
        console.error('Activity request failed', error.message);
        return respond({error: 'storage_unavailable'}, 503);
      }
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed', {status: 405});
    }
    const asset = assets.get(pathname);
    if (!asset) return new Response('Not found', {status: 404});
    return new Response(request.method === 'HEAD' ? null : asset.body, {
      headers: {'Content-Type': asset.type, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff'}
    });
  }
};
`;
const output = new URL('../dist/server/', import.meta.url);
await mkdir(output, {recursive:true});
await writeFile(new URL('index.js', output), entry);
