const { randomUUID } = require('node:crypto');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const placeholder = '00000000-0000-0000-0000-000000000001';
const path = join(__dirname, '..', 'package.json');
const source = readFileSync(path, 'utf8');
const manifest = JSON.parse(source);

if (manifest.pebble.uuid === placeholder || process.argv[2] === '--regenerate') {
  const uuid = randomUUID();
  // Preserve formatting and verify the target even if another object has the same ID.
  for (const match of source.matchAll(/"uuid"\s*:\s*"([0-9a-f-]+)"/gi)) {
    if (match[1] !== manifest.pebble.uuid) continue;
    const start = match.index + match[0].length - match[1].length - 1;
    const updated = source.slice(0, start) + uuid + source.slice(start + match[1].length);
    if (JSON.parse(updated).pebble.uuid === uuid) {
      writeFileSync(path, updated);
      console.log('New Pebble UUID:', uuid);
      return;
    }
  }
  throw new Error('Could not locate pebble.uuid in package.json');
}
