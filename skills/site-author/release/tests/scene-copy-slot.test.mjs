import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SKILL = fileURLToPath(new URL('../..', import.meta.url));
const KIT = join(SKILL, 'kit');
const COMPONENT = readFileSync(new URL('./fixtures/CopySlotScene.astro', import.meta.url), 'utf8');
const PAGE = readFileSync(new URL('./fixtures/copy-slot.mdx', import.meta.url), 'utf8');

function script(name, ...args) {
  return spawnSync(process.execPath, [join(SKILL, 'scripts', name), ...args], { encoding: 'utf8' });
}

function output(result) {
  return [result.stdout, result.stderr, result.error?.message].filter(Boolean).join('\n');
}

function fixture(t, { component = COMPONENT, page = PAGE } = {}) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'kit-scene-copy-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  writeFileSync(join(root, 'AGENTS.md'), '# Fixture\n\n| Directory | Holds |\n| --- | --- |\n| `sites/` | Sites |\n');
  const stoodUp = script('stand-up.mjs', '--root', root, '--domain', 'example.test',
    '--site-url', 'https://example.test', '--kit', KIT, '--articles', 'none');
  assert.equal(stoodUp.status, 0, output(stoodUp));

  const envelope = join(root, 'sites', 'example.test');
  const site = join(envelope, 'site');
  const components = join(site, 'src', 'custom', 'components');
  mkdirSync(components, { recursive: true });
  writeFileSync(join(components, 'CopySlotScene.astro'), component);
  writeFileSync(join(site, 'src', 'content', 'pages', 'copy-slot.mdx'), page);
  return { envelope, site };
}

test('a scene copy slot builds and passes both checks with one page-owned h1', (t) => {
  const { envelope, site } = fixture(t);
  const source = script('check.mjs', envelope);
  assert.equal(source.status, 0, output(source));

  // Reuse the installed kit dependencies, as the LeadForm build tests do.
  cpSync(join(KIT, 'node_modules'), join(site, 'node_modules'), {
    recursive: true,
    verbatimSymlinks: true,
  });
  const build = spawnSync('npm', ['run', 'build'], {
    cwd: site,
    encoding: 'utf8',
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
  });
  assert.equal(build.status, 0, output(build));
  const built = script('check.mjs', '--built', envelope);
  assert.equal(built.status, 0, output(built));

  const html = readFileSync(join(site, 'dist', 'copy-slot.html'), 'utf8');
  assert.match(html, /<div data-scene-copy>\s*<h1>Make room for the scene<\/h1>\s*<p>This copy belongs to the page\.<\/p>\s*<\/div>/);
  assert.equal([...html.matchAll(/<h1\b/gi)].length, 1);
  assert.match(html, /<svg\b[^>]*data-scene-still[^>]*><title>A circle at rest<\/title>/);
  assert.match(html, /<p data-scene-description>A circle on a square canvas\.<\/p>/);
});

test('check counts a page h1 in scene copy alongside a second h1 in the body', (t) => {
  const { envelope } = fixture(t, { page: PAGE + '\n<h1>Second page heading</h1>\n' });
  const result = script('check.mjs', envelope);
  assert.equal(result.status, 1, output(result));
  assert.match(result.stderr, /copy-slot\.mdx: showTitle false requires exactly one h1 in the body, found 2/);
});

test('check refuses a script tag split between the scene copy fragment constants', (t) => {
  const component = COMPONENT
    .replace('\\u003cdiv data-scene-copy\\u003e";', '\\u003cdiv data-scene-copy\\u003e\\u003cscr";')
    .replace('const markupAfter =\n  "', 'const markupAfter =\n  "ipt\\u003e');
  const { envelope } = fixture(t, { component });
  const result = script('check.mjs', envelope);
  assert.equal(result.status, 1, output(result));
  assert.match(result.stderr, /CopySlotScene\.astro:.*frontmatter's string literals, joined, contain a script tag/);
});
