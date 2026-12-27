const assert = require('node:assert/strict');
const { execFileSync, execSync } = require('node:child_process');
const { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const test = require('node:test');

const uuidV4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const config = require('../../.devcontainer/devcontainer.json');
const template = require('../package.json');
const placeholder = '00000000-0000-0000-0000-000000000001';

test('the shipped UUID is the placeholder or an initialized UUID', () => {
  if (!uuidV4.test(template.pebble.uuid)) {
    assert.equal(template.pebble.uuid, placeholder);
  }
});

test('setup initializes the template once and regeneration changes only the app ID', (t) => {
  const workspace = config.workspaceFolder.replace('${localWorkspaceFolderBasename}', 'renamed-fork');
  assert.equal(workspace, '/workspaces/renamed-fork/myfirstproject');
  assert.equal(config.postCreateCommand, 'node scripts/uuid.cjs');
  assert.equal(config.onCreateCommand.uuid, undefined);
  const root = mkdtempSync(join(tmpdir(), 'pebble-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const cwd = join(root, workspace);
  mkdirSync(cwd, { recursive: true });
  mkdirSync(join(cwd, 'scripts'));
  const script = 'scripts/uuid.cjs';
  copyFileSync(join(__dirname, 'uuid.cjs'), join(cwd, script));
  const path = join(cwd, 'package.json');
  // Exercise first creation even when running inside an initialized Codespace.
  const expected = { uuid: placeholder, ...template, pebble: { ...template.pebble, uuid: placeholder } };
  writeFileSync(path, JSON.stringify(expected));

  function readManifest() {
    return JSON.parse(readFileSync(path, 'utf8'));
  }

  execSync(config.postCreateCommand, { cwd });
  const first = readManifest();
  assert.match(first.pebble.uuid, uuidV4);
  expected.pebble.uuid = first.pebble.uuid;
  assert.equal(readFileSync(path, 'utf8'), JSON.stringify(expected));
  execSync(config.postCreateCommand, { cwd });
  assert.equal(readFileSync(path, 'utf8'), JSON.stringify(expected));

  execFileSync('npm', ['run', 'regenerate-uuid'], { cwd });
  const next = readManifest();
  assert.match(next.pebble.uuid, uuidV4);
  assert.notEqual(next.pebble.uuid, first.pebble.uuid);
  expected.pebble.uuid = next.pebble.uuid;
  assert.equal(readFileSync(path, 'utf8'), JSON.stringify(expected));
});
