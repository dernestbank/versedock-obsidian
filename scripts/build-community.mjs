// Obsidian installs three files. Keep WEB, Strong's and SQLite inside main.js.
// The reproducible study pack contains data only. Each installed part must fit Sync Standard.
import { readFile, mkdir, copyFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gzipSync, gunzipSync, zipSync, unzipSync } from 'fflate';
import path from 'node:path';

const output = 'dist/community';
const sha256 = data => createHash('sha256').update(data).digest('hex');
const syncLimit = 5_000_000;
const checkSize = (name, data) => {
  if (data.length + 32 >= syncLimit) throw Error(name + ' exceeds the Sync Standard budget.');
};
const resources = {}, parts = {}, index = [], notices = [];
// ZIP uses local calendar fields. A fixed local date produces identical bytes in every timezone.
const mtime = new Date(2000, 0, 1);
let group = {}, bytes = 0;
function flush() {
  if (!bytes) return;
  const name = index.length + '.zip';
  const part = zipSync(group, { level: 8, mtime });
  checkSize(name, part);
  const decoded = unzipSync(part);
  const files = {};
  for (const [key, data] of Object.entries(group)) {
    if (!data.equals(decoded[key])) throw Error('Study pack changed ' + key);
    files[key] = data.length;
  }
  parts[name] = part;
  index.push({ bytes: part.length, sha256: sha256(part), files });
  group = {};
  bytes = 0;
}

for (const library of ['webp', 'strongs', 'crossrefs', 'mhc', 'interlinear']) {
  const folder = path.join('library', library);
  const manifest = JSON.parse(await readFile(path.join(folder, 'manifest.json'), 'utf8'));
  const files = library === 'interlinear' ? manifest.chapters.map(c => c.file)
    : library === 'strongs' ? ['G.json', 'H.json'] : manifest.books.map(b => b.code + '.json');
  const names = ['manifest.json', 'SOURCE-LICENSE.md', ...files];
  if (new Set(names).size !== names.length) throw Error('Duplicate resource in ' + library);
  for (const file of names) {
    if (!/^(?:[A-Za-z0-9-]+\.json|SOURCE-LICENSE\.md)$/.test(file)) throw Error('Unexpected resource filename: ' + file);
    const key = library + '/' + file;
    const data = await readFile(path.join(folder, file));
    checkSize(key, data);
    if (file === 'SOURCE-LICENSE.md') notices.push(data.toString('utf8'));
    if (library === 'webp' || library === 'strongs') {
      const gzip = gzipSync(data, {level: 8, mtime: 0});
      if (!data.equals(gunzipSync(gzip))) throw Error('Embedded library changed ' + key);
      resources[key] = [data.length, Buffer.from(gzip).toString('base64')];
    } else {
      if (bytes + data.length > 4_500_000) flush();
      group[key] = data;
      bytes += data.length;
    }
  }
  flush();
}
const pack = zipSync(parts, {level: 0, mtime});
const study = { bytes: pack.length, sha256: sha256(pack), parts: index };
const count = Object.keys(resources).length + index.reduce((sum, p) => sum + Object.keys(p.files).length, 0);
if (count !== 1399) throw Error('Unexpected offline library inventory');
await mkdir(output, {recursive: true});
const license = await readFile('LICENSE', 'utf8');
const noticesText = [license, ...notices].join('\n\n').replaceAll('*/', '* /');
const bundle = await readFile('dist/manual/main.js', 'utf8');
const main = Buffer.from('"use strict";\nconst SWORDDOCK_LIBRARY=' + JSON.stringify(resources)
  + ';\nconst SWORDDOCK_STUDY=' + JSON.stringify(study) + ';\n' + bundle + '\n/*\n' + noticesText + '\n*/\n');
checkSize('main.js', main);
for (const file of ['manifest.json', 'styles.css']) {
  checkSize(file, await readFile(file));
  await copyFile(file, path.join(output, file));
}
await writeFile('dist/SwordDock-study.zip', pack);
await writeFile(path.join(output, 'main.js'), main);
await copyFile(path.join(output, 'main.js'), 'main.js');
console.log(count, 'verified resources. Community main.js', main.length, 'bytes. Study pack', pack.length,
  'bytes in', index.length, 'parts. SHA-256', study.sha256);
