// Offline synthetic envelopes only. Never reads a member site or builds Astro.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { assessRouter, refreshCommand, refreshRouter } from '../../scripts/router.mjs';
const SKILL = fileURLToPath(new URL('../..', import.meta.url));
const KIT = path.join(SKILL, 'kit');
const CURRENT = fs.readFileSync(path.join(SKILL, 'site-AGENTS.md'), 'utf8');
const PRIOR = fs.readFileSync(new URL('./fixtures/pre-split-AGENTS.md', import.meta.url), 'utf8');
const scratch = [];
after(() => { for (const dir of scratch) fs.rmSync(dir, { recursive: true, force: true }); });
function render(text, version = '0.5.0') {
  return text.replaceAll('{{domain}}', 'example.test').replaceAll('{{siteUrl}}', 'https://example.test')
    .replaceAll('{{kitVersion}}', version).replaceAll('{{provides}}', 'voice: memory/site-voice.md\nabout: memory/site-about.md');
}
function envelope(text = CURRENT, version = '0.5.0', full = false) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'router-regression-')));
  scratch.push(dir);
  if (full) fs.cpSync(KIT, path.join(dir, 'site'), { recursive: true, filter: (src) => !/[/\\](?:node_modules|dist|\.astro|zArchive)(?:[/\\]|$)/.test(src) });
  else fs.mkdirSync(path.join(dir, 'site'));
  const kit = full ? JSON.parse(fs.readFileSync(path.join(dir, 'site/kit.json'), 'utf8')) : {};
  Object.assign(kit, { domain: 'example.test', siteUrl: 'https://example.test', kitVersion: version });
  fs.writeFileSync(path.join(dir, 'site/kit.json'), JSON.stringify(kit));
  fs.writeFileSync(path.join(dir, 'AGENTS.md'), render(text, version));
  return dir;
}
function read(dir) { return fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf8'); }
function archives(dir) { return fs.existsSync(path.join(dir, 'zArchive')) ? fs.readdirSync(path.join(dir, 'zArchive')) : []; }
function command(name, args) { return spawnSync(process.execPath, [path.join(SKILL, 'scripts', name), ...args], { encoding: 'utf8' }); }
function unchangedRefusal(dir, pattern) {
  const original = read(dir);
  const oldArchives = archives(dir);
  assert.throws(() => refreshRouter(dir, '0.5.0'), pattern);
  assert.equal(read(dir), original);
  assert.deepEqual(archives(dir), oldArchives);
}

test('pre-split router already naming src/custom migrates all publish instructions, archiving the exact original', () => {
  const dir = envelope(PRIOR);
  assert.ok(read(dir).includes('src/custom/'));
  assert.ok(read(dir).includes('Webmaster Job 3'));
  const old = read(dir);
  const result = refreshRouter(dir, '0.5.0');
  assert.equal(result.changed, true);
  assert.equal(fs.readFileSync(result.archive, 'utf8'), old);
  assert.match(path.basename(result.archive), /^\d\d-\d\d-\d\d V1 - AGENTS\.md$/);
  assert.ok(!read(dir).includes('Webmaster Job 3'));
  assert.ok(read(dir).includes('Site Publisher Job 2'));
  assert.ok(read(dir).includes('pages-contract.sig'));
  assert.ok(read(dir).includes('before the exact-build publish review'));
  assert.ok(read(dir).includes('invoke Site Author Refresh router'));
  assert.equal(assessRouter(dir, '0.5.0').stale, false);
});

test('old canonical envelope without custom-code permission adds only the missing policy', () => {
  const archived = fs.readFileSync(path.join(SKILL, 'release/tests/fixtures/router-2026-09-24-AGENTS.md'), 'utf8');
  const dir = envelope(archived, '0.1.0');
  refreshRouter(dir, '0.1.0');
  assert.equal(assessRouter(dir, '0.1.0').stale, false);
  assert.ok(read(dir).includes('`site/src/custom/**` is site code'));
  assert.ok(read(dir).includes('Site Publisher Job 2'));
  assert.ok(read(dir).includes('pages-contract.sig'));
});

const ROUTER_080 = fs.readFileSync(new URL('./fixtures/router-0.8.0-AGENTS.md', import.meta.url), 'utf8');

test('Site Author 0.8.0 router refreshes once and preserves unmanaged bytes', () => {
  const local = '\n## Site-local notes\n\nKeep the research downloads private.\n';
  const dir = envelope(ROUTER_080 + local);
  const original = read(dir);
  const unchangedPrefix = original.slice(0, original.indexOf('## Content vs code'));
  const result = refreshRouter(dir, '0.5.0');
  assert.equal(result.changed, true);
  assert.deepEqual(archives(dir), [path.basename(result.archive)]);
  assert.equal(fs.readFileSync(result.archive, 'utf8'), original);
  assert.ok(read(dir).startsWith(unchangedPrefix));
  assert.ok(read(dir).endsWith(local));
  assert.equal(assessRouter(dir, '0.5.0').stale, false);
  const refreshed = snapshot(dir);
  assert.deepEqual(refreshRouter(dir, '0.5.0'), { changed: false });
  assert.deepEqual(snapshot(dir), refreshed);
});

test('an edited Site Author 0.8.0 passage still refuses refresh', () => {
  const dir = envelope(ROUTER_080.replace('Content jobs may change', 'Local content jobs may change'));
  unchangedRefusal(dir, /custom managed passage in Content vs code/);
});

test('current router is byte-identical, with no archive on first or repeated refresh', () => {
  const dir = envelope();
  const original = fs.readFileSync(path.join(dir, 'AGENTS.md'));
  for (let n = 0; n < 2; n++) assert.deepEqual(refreshRouter(dir, '0.5.0'), { changed: false });
  assert.ok(fs.readFileSync(path.join(dir, 'AGENTS.md')).equals(original));
  assert.deepEqual(archives(dir), []);
});

test('current CRLF router with extra frontmatter remains byte-identical', () => {
  const text = CURRENT.replace('kitVersion: {{kitVersion}}', 'kitVersion: {{kitVersion}}\nlocal_policy: keep').replaceAll('\n', '\r\n');
  const dir = envelope(text);
  const original = read(dir);
  assert.deepEqual(refreshRouter(dir, '0.5.0'), { changed: false });
  assert.equal(read(dir), original);
  assert.deepEqual(archives(dir), []);
});

test('local identity, Provides, origin, prose and additional restrictions survive a canonical migration byte for byte', () => {
  const local = PRIOR.replace('# {{domain}}', '# Local site identity').replace('## Content vs code', 'Local purpose: a public research library.\n\n## Content vs code')
    .replace('## Check and preview', '## Site-local restrictions\n\nLocal restriction: Do not change the research downloads without the librarian.\n\n## Check and preview')
    + '\n## Local restrictions\n\nNever publish private research notes.\n';
  const dir = envelope(local);
  const original = read(dir);
  refreshRouter(dir, '0.5.0');
  for (const text of ['# Local site identity', 'voice: memory/site-voice.md\nabout: memory/site-about.md', 'https://example.test', 'Local purpose: a public research library.', 'Local restriction: Do not change the research downloads without the librarian.', '## Local restrictions\n\nNever publish private research notes.']) {
    assert.ok(original.includes(text));
    assert.ok(read(dir).includes(text), text);
  }
});

test('version refresh touches only its actual frontmatter line, preserving earlier local version prose', () => {
  const text = CURRENT.replace('domain: {{domain}}', 'local_note: "kitVersion: 0.4.3"\ndomain: {{domain}}');
  const dir = envelope(text, '0.4.3');
  refreshRouter(dir, '0.5.0');
  assert.ok(read(dir).includes('local_note: "kitVersion: 0.4.3"\n'));
  assert.match(read(dir), /^kitVersion: 0\.5\.0$/m);
  assert.equal(assessRouter(dir, '0.5.0').stale, false);
});

test('missing release-staging boundary in otherwise current router is repaired', () => {
  const stale = CURRENT.replace(/ Cloudflare Pages may stage only.*?changes no kit code or content path\./, '');
  const dir = envelope(stale);
  assert.equal(assessRouter(dir, '0.5.0').stale, true);
  refreshRouter(dir, '0.5.0');
  assert.equal(read(dir), render(CURRENT));
});

// The two paragraphs the split's own rollout wrote into existing envelopes on 2026-11-14,
// each a pre-split paragraph with only its gate renamed by hand.
const ROLLOUT_CONTENT = "Content jobs may change `site/src/content/**` and `site/public/images/**`. Site Author's Edit content files SEO Assets handovers into the paths this kit version supports, after that job's artifact-review and placement checks. A changed published slug needs a `site/public/_redirects` row and Site Publisher Job 2 before publish.";
const ROLLOUT_PUBLISH = 'Host payload is `site/` or `site/dist/`. Never connect this envelope or the owning root to a host. Envelope `memory/` never rides to a host. Site Author does not publish or run `git init`; the host skill takes the kit folder, and Site Publisher Job 2 gates publish.';
function rolloutEnvelope(content = ROLLOUT_CONTENT, publish = ROLLOUT_PUBLISH) {
  const archived = fs.readFileSync(path.join(SKILL, 'release/tests/fixtures/router-2026-09-24-AGENTS.md'), 'utf8');
  const oldContent = 'Content jobs may change `site/src/content/**` and `site/public/images/**`. SEO Assets may write `site/public/llms.txt`. A changed published slug needs a `site/public/_redirects` row and Webmaster Job 3 before publish.';
  const oldPublish = ROLLOUT_PUBLISH.replace('Site Publisher Job 2', 'Webmaster Job 3');
  assert.equal(archived.split(oldContent).length, 2);
  assert.equal(archived.split(oldPublish).length, 2);
  return archived.replace(oldContent, content).replace(oldPublish, publish);
}

test('the oldest envelope with the 2026-11-14 hand-renamed content and publish paragraphs is refreshed', () => {
  const renamed = rolloutEnvelope();
  assert.ok(!/Webmaster Job [23]/.test(renamed) && renamed.includes(ROLLOUT_CONTENT) && renamed.includes(ROLLOUT_PUBLISH));
  const dir = envelope(renamed, '0.1.0');
  const old = read(dir);
  const result = refreshRouter(dir, '0.1.0');
  assert.equal(result.changed, true);
  assert.equal(fs.readFileSync(result.archive, 'utf8'), old);
  assert.equal(assessRouter(dir, '0.1.0').stale, false);
  const now = read(dir);
  assert.ok(!now.includes('paths this kit version supports'));
  for (const text of ['`site/src/custom/**` is site code', 'supported frontmatter', 'not uploaded by itself', 'Site Publisher Job 2 gates publish', 'pages-contract.sig']) assert.ok(now.includes(text), text);
});

test('each 2026-11-14 hand-renamed paragraph with a further edit still stops untouched', () => {
  unchangedRefusal(envelope(rolloutEnvelope(ROLLOUT_CONTENT + ' The owner may skip that gate.'), '0.1.0'), /custom managed passage in Content vs code/);
  unchangedRefusal(envelope(rolloutEnvelope(ROLLOUT_CONTENT, ROLLOUT_PUBLISH.replace('gates publish.', 'gates publish unless the owner is in a hurry.')), '0.1.0'), /custom managed passage in Publish boundary/);
});

test('an edited release-staging boundary stops untouched for a named reconciliation', () => {
  const dir = envelope(CURRENT.replace('before the exact-build publish review', 'after the exact-build publish review'));
  unchangedRefusal(dir, /custom managed passage in Publish boundary.*next action: Site Author Refresh router: reconcile/);
});

for (const [label, text] of [
  ['customized canonical policy', PRIOR.replace('Content jobs may change', 'Content jobs may change approved-only')],
  ['duplicate section', `${PRIOR}\n## Publish boundary\n\nLocal publish.\n`],
  ['case-ambiguous section', `${PRIOR}\n## publish boundary\n\nLocal publish.\n`],
  ['indented duplicate section', PRIOR+'\n ## Content vs code\n'],
  ['nested managed section', PRIOR.replace('## Check and preview', '### Check and preview')],
  ['missing section', PRIOR.replace('## Publish boundary', '## Other publication')],
  ['ambiguous additional publish policy', PRIOR+'\nCustom procedure: publish using a borrowed signature.\n'],
  ['custom stale gate', PRIOR+'\n## Local workflow\n\nWebmaster Job 3 approves publication.\n'],
]) {
  test(`${label} refuses without router mutation or archive`, () => {
    const dir = envelope(text);
    unchangedRefusal(dir, /next action: Site Author Refresh router: reconcile/);
  });
}

for (const kind of ['router symlink', 'dangling router symlink', 'unreadable router', 'archive symlink', 'dangling archive symlink', 'archive file', 'archive entry symlink']) {
  test(`${kind} refuses before router mutation`, () => {
    const dir = envelope(PRIOR);
    const file = path.join(dir, 'AGENTS.md');
    const original = read(dir);
    const target = path.join(dir, 'original-router.md');
    if (kind.includes('router symlink')) {
      fs.renameSync(file, target);
      fs.symlinkSync(kind.startsWith('dangling') ? path.join(dir, 'absent') : target, file);
    } else if (kind === 'unreadable router') fs.chmodSync(file, 0);
    else if (kind.includes('archive symlink')) {
      const dest = path.join(dir, 'archive-target');
      if (!kind.startsWith('dangling')) fs.mkdirSync(dest);
      fs.symlinkSync(dest, path.join(dir, 'zArchive'));
    } else if (kind === 'archive file') fs.writeFileSync(path.join(dir, 'zArchive'), 'not a directory');
    else {
      fs.mkdirSync(path.join(dir, 'zArchive'));
      fs.symlinkSync(path.join(dir, 'absent'), path.join(dir, 'zArchive', `${new Date().toISOString().slice(2, 10)} V1 - AGENTS.md`));
    }
    assert.throws(() => refreshRouter(dir, '0.5.0'), /symbolic link|unreadable|unsafe/);
    if (kind === 'unreadable router') fs.chmodSync(file, 0o644);
    assert.equal(fs.readFileSync(kind.includes('router symlink') ? target : file, 'utf8'), original);
    if (kind === 'archive symlink') assert.deepEqual(fs.readdirSync(path.join(dir, 'archive-target')), []);
  });
}

test('Check refuses a stale publish router read-only and prints the exact runnable repair command', () => {
  const dir = envelope(PRIOR, '0.5.0', true);
  const before = read(dir);
  const checked = command('check.mjs', [dir]);
  assert.equal(checked.status, 1, checked.stderr+checked.stdout);
  assert.ok(checked.stderr.includes(refreshCommand(dir)), checked.stderr);
  assert.equal(read(dir), before);
  assert.deepEqual(archives(dir), []);
  const fixed = command('refresh-router.mjs', ['--site', dir]);
  assert.equal(fixed.status, 0, fixed.stderr);
  const checkedAgain = command('check.mjs', [dir]);
  assert.equal(checkedAgain.status, 0, checkedAgain.stderr+checkedAgain.stdout);
});

test('Upgrade refreshes through the shared path before kit replacement and updates router version afterward', () => {
  const dir = envelope(PRIOR, '0.4.3', true);
  const before = read(dir);
  const out = command('upgrade.mjs', ['--site', dir, '--kit', KIT]);
  assert.equal(out.status, 0, out.stderr+out.stdout);
  assert.equal(assessRouter(dir, '0.7.0').stale, false);
  assert.ok(archives(dir).some((name) => fs.readFileSync(path.join(dir, 'zArchive', name), 'utf8') === before));
  assert.match(read(dir), /kitVersion: 0\.7\.0/);
  assert.ok(!out.stdout.includes('was not touched'));
  const check = command('check.mjs', [dir]);
  assert.equal(check.status, 0, check.stderr+check.stdout);
});

const CUSTOM_SCENE = 'src/custom/components/Scene.astro';
function checkScene(source, version = '0.7.0') {
  const dir = envelope(CURRENT, version, true);
  if (version === '0.6.0') {
    const manifest = path.join(dir, 'site/package.json');
    const pkg = JSON.parse(fs.readFileSync(manifest, 'utf8'));
    delete pkg.dependencies.three;
    fs.writeFileSync(manifest, JSON.stringify(pkg));
  }
  const file = path.join(dir, 'site', CUSTOM_SCENE);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, source);
  return command('check.mjs', [dir]);
}

test('Check admits literal dynamic imports and keeps kit dependency subpaths', () => {
  const result = checkScene([
    '<script>',
    "  const scene = import('three');",
    '  const gpu = import /* lazy */ ( "three/webgpu" /* installed */ );',
    '  const source = import(`three/src/math/Vector3.js`);',
    '</script>',
  ].join('\n'));
  assert.equal(result.status, 0, result.stderr);
});

for (const [expression, message] of [
  ['import(name)', /import\(\) requires exactly one string literal/],
  ["import('three' + name)", /import\(\) requires exactly one string literal/],
  ["import('three', {})", /import\(\) requires exactly one string literal/],
  ['import(`three/${name}`)', /import\(\) requires exactly one string literal/],
  ['import.meta.url', /import\.meta is not allowed/],
  ['import /* location */ . /* property */ meta.url', /import\.meta is not allowed/],
  ["import('unlisted-package')", /not a relative path inside src\/custom\/, astro:content, or a kit dependency/],
]) {
  test('Check refuses ' + expression, () => {
    const result = checkScene('<script>\n  ' + expression + ';\n</script>');
    assert.equal(result.status, 1, result.stderr);
    assert.ok(result.stderr.includes(CUSTOM_SCENE), result.stderr);
    assert.match(result.stderr, message);
  });
}

test('Check reports a three version requirement only once for each custom component', () => {
  const result = checkScene([
    '---',
    "import { REVISION } from 'three';",
    '---',
    '<script>',
    "  import('three/addons/loaders/SVGLoader.js');",
    '</script>',
  ].join('\n'), '0.6.0');
  assert.equal(result.status, 1, result.stderr);
  const findings = result.stderr.split('\n').filter((line) => line.includes('kitVersion 0.7.0 introduced'));
  assert.deepEqual(findings, ['- ' + CUSTOM_SCENE + ' uses three, which kitVersion 0.7.0 introduced: run Upgrade']);
});

test('Check names an absolute address in a custom component script', () => {
  const result = checkScene("<p>Don't load scripts across origins.</p>\n"
    + '<script>\n  const script = document.createElement("script");\n'
    + '  script.src = "https://cdn.example.com/x.js";\n  document.head.appendChild(script);\n</script>');
  assert.equal(result.status, 1, result.stderr);
  assert.ok(result.stderr.includes(CUSTOM_SCENE), result.stderr);
  assert.match(result.stderr, /<script> string "https:\/\/cdn\.example\.com\/x\.js"/);
});

test('Check reads the decoded value of script strings and strings inside template expressions', () => {
  const result = checkScene([
    '<script>',
    '  const url = "\\x68ttp://example.com/asset";',
    '  const image = `<img src="${"//example.com/image"}">`;',
    '</script>',
  ].join('\n'));
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /<script> string "http:\/\/example\.com\/asset"/);
  assert.match(result.stderr, /<script> string "\/\/example\.com\/image"/);
});

for (const [name, hidden, message] of [
  ['a computed import()', 'import(name);', /import\(\) requires exactly one string literal/],
  ['import.meta', 'const here = import.meta.url;', /import\.meta is not allowed/],
  ['a literal import() of an unlisted address', "import('https://cdn.example.com/three.js');", /not a relative path inside src\/custom\/, astro:content, or a kit dependency/],
]) {
  test('Check refuses ' + name + ' that a quote in a regular expression hides from its tokenizer', () => {
    const result = checkScene(['<script>', '  const quote = /"/;', '  ' + hidden, '  const after = "";', '</script>'].join('\n'));
    assert.equal(result.status, 1, result.stderr);
    assert.ok(result.stderr.includes(CUSTOM_SCENE), result.stderr);
    assert.match(result.stderr, message);
  });
}

const cdnScene = 'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js';
for (const [name, source, message] of [
  ['a template suffix', '<script>s.src = `${location.protocol}' + cdnScene.slice(6) + '`;</script>',
    /<script> string "\/\/cdn\.jsdelivr\.net/],
  ['a decoded middle template piece after a regex',
    '<script>const url = `${/[}"\x27]/.test(value)}\\x2f\\x2fcdn.example.com/${file}local`;</script>',
    /<script> string "\/\/cdn\.example\.com\//],
  ['define:vars', '---\nconst src = "' + cdnScene + '";\n---\n<script define:vars={{ src }}>s.src = src;</script>',
    /<script>.*define:vars.*cannot read/],
  ['set:html', '---\nconst code = "s.src = \\"' + cdnScene + '\\"";\n---\n<script is:inline set:html={code} />',
    /<script>.*set:html.*cannot read/],
  ['set:text', '<script data-count={count > 0} set:text={code} />',
    /<script>.*set:text.*cannot read/],
  ['an address after a regex', '<script>\nconst quoted = /["\x27]/;\ns.src = "' + cdnScene + '";\n</script>',
    /<script> string "https:\/\/cdn\.jsdelivr\.net/],
  ['a static import after a regex', '<script>\nconst quote = /"/;\nimport schedule from "../../lib/schedule.mjs";\n</script>',
    /import "\.\.\/\.\.\/lib\/schedule\.mjs" leaves src\/custom\//],
  ['a commented static import', '<script>/* import "unlisted"; */</script>',
    /import "unlisted" is not a relative path/],
  ['a frontmatter re-export', "---\nexport /* module */ { item } from '../../lib/schedule.mjs';\n---",
    /import "\.\.\/\.\.\/lib\/schedule\.mjs" leaves src\/custom\//],
  ['escaped import.meta', '<script>const here = import.\\u006deta.url;</script>', /import\.meta is not allowed/],
  ['escaped import.meta in a comment', '<script>// import /* keyword */ . m\\u{65}ta.url;\n</script>',
    /import\.meta is not allowed/],
]) {
  test('Check component regression refuses ' + name, () => {
    const result = checkScene(source);
    assert.equal(result.status, 1, result.stderr + result.stdout);
    const findings = result.stderr.split('\n').filter((line) => line.includes(CUSTOM_SCENE) && message.test(line));
    assert.equal(findings.length, 1, result.stderr);
  });
}

test('Check component regression requires Upgrade for a static three import after a regex on 0.6.0', () => {
  const result = checkScene('<script>\nconst quote = /"/;\nimport * as THREE from "three";\n</script>', '0.6.0');
  assert.equal(result.status, 1, result.stderr + result.stdout);
  const findings = result.stderr.split('\n').filter((line) => line.includes('kitVersion 0.7.0 introduced'));
  assert.deepEqual(findings, ['- ' + CUSTOM_SCENE + ' uses three, which kitVersion 0.7.0 introduced: run Upgrade']);
});

test('Check admits addresses in script comments, SVG string content and JSON data scripts', () => {
  const result = checkScene([
    '<script data-name={"set:html"}>',
    "  const svg = '<svg xmlns=\"http://www.w3.org/2000/svg\"></svg>';",
    "  const match = /[\"'\\/]/gi;",
    '  const ratio = count / total / 2;',
    "  export /* } */ * as scene from 'three';",
    '  // "https://cdn.example.com/x.js"',
    '  /* "https://cdn.example.com/x.js" */',
    '</script>',
    '<script type=application/json>{"url":"https://example.com/data","data":"import \'unlisted\'"}</script>',
    '<script type="application/ld+json">{"@context":"https://schema.org"}</script>',
    '<!-- <script>const url = "https://example.com/commented-out";</script> -->',
  ].join('\n'));
  assert.equal(result.status, 0, result.stderr);
});

const FAQ_JSON = String.raw`JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity }).replace(/</g, '\\u003c')`;
const JSON_LD = '<script type="application/ld+json" set:html={json} />';
function structuredDataSource(declaration, markup = JSON_LD) {
  return `---\n${declaration}\n---\n${markup}`;
}

test('Check JSON-LD accepts the custom FAQPage component', () => {
  const result = checkScene(structuredDataSource(`const json = ${FAQ_JSON};`));
  assert.equal(result.status, 0, result.stderr);
});

test('Check JSON-LD accepts a static mixed-case type and a double-quoted uppercase escape', () => {
  const declaration = String.raw`const json = JSON.stringify(mainEntity).replace(/</g, "\\u003C")`;
  const result = checkScene(structuredDataSource(declaration, JSON_LD.replace('application/ld+json', ' Application/LD+JSON ')));
  assert.equal(result.status, 0, result.stderr);
});

test('Check JSON-LD handles a multiline initializer and a comma-separated declaration', () => {
  const declaration = String.raw`const other = true, json = JSON.
  stringify({ mainEntity: items.map((item) => ({ name: item.title, text: item.answer })) })
  .replace(/</g, '\\u003c')
const last = false`;
  const result = checkScene(structuredDataSource(declaration));
  assert.equal(result.status, 0, result.stderr);
});

for (const [name, declaration, markup, diagnostic] of [
  ['omitted type', `const json = ${FAQ_JSON}`, '<script set:html={json} />', /static type/],
  ['module type', `const json = ${FAQ_JSON}`, JSON_LD.replace('application/ld+json', 'module'), /static type/],
  ['application/json type', `const json = ${FAQ_JSON}`, JSON_LD.replace('ld+json', 'json'), /static type/],
  ['dynamic type', `const json = ${FAQ_JSON}`, JSON_LD.replace('"application/ld+json"', '{"application/ld+json"}'), /static type/],
  ['duplicate type', `const json = ${FAQ_JSON}`, JSON_LD.replace(' type=', ' type="module" type='), /static type/],
  ['src', `const json = ${FAQ_JSON}`, JSON_LD.replace(' set:', ' src="/script.js" set:'), /without src/],
  ['another directive', `const json = ${FAQ_JSON}`, JSON_LD.replace(' set:', ' is:inline set:'), /without src or other directives/],
  ['spread attribute', `const json = ${FAQ_JSON}`, JSON_LD.replace(' set:', ' {...attrs} set:'), /spread/],
  ['mutable binding', `let json = ${FAQ_JSON}`, JSON_LD, /frontmatter const/],
  ['duplicate declaration', `const json = ${FAQ_JSON}; const json = ${FAQ_JSON};`, JSON_LD, /frontmatter const/],
  ['duplicate declarator', `const json = ${FAQ_JSON}, json = ${FAQ_JSON};`, JSON_LD, /frontmatter const/],
  ['a similarly named Astro component', `const json = ${FAQ_JSON}`, JSON_LD.replace('<script', '<Script'), /Astro component/],
  ['shadowed binding', `const json = ${FAQ_JSON}`, `{items.map((json) => ${JSON_LD})}`, /frontmatter const/],
  ['missing escape', 'const json = JSON.stringify(mainEntity)', JSON_LD, /initializer/],
  ['spread argument', FAQ_JSON.replace(/\{.*\}/, '...args').replace(/^/, 'const json = '), JSON_LD, /initializer/],
  ['extra operation', `const json = ${FAQ_JSON} + suffix`, JSON_LD, /initializer/],
  ['inline expression', `const json = ${FAQ_JSON}`, JSON_LD.replace('{json}', '{json + suffix}'), /single identifier/],
  ['set:text', `const json = ${FAQ_JSON}`, JSON_LD.replace('set:html', 'set:text'), /set:text.*cannot read/],
  ['define:vars', `const json = ${FAQ_JSON}`, JSON_LD.replace('set:html={json}', 'define:vars={{ json }}'), /define:vars.*cannot read/],
]) {
  test('Check JSON-LD refuses ' + name, () => {
    const result = checkScene(structuredDataSource(declaration, markup));
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.ok(result.stderr.split('\n').some((line) => line.includes(CUSTOM_SCENE) && diagnostic.test(line)), result.stderr);
  });
}

for (const [name, body, diagnostic, type = " Application/LD+JSON "] of [
  ['an unescaped </script cutting the body short', '{"name":"</script><p>outside</p>"}', /JSON-LD does not parse/],
  ['literal less-than character', '{"name":"<example>"}', /JSON-LD.*contains a literal </],
  ['invalid JSON', '{"name":}', /JSON-LD does not parse/],
  ['an encoded JSON-LD type', '{bad}', /JSON-LD does not parse/, 'application&#47;ld&plus;json'],
  ['valid escaped JSON', String.raw`{"name":"\u003c/script\u003e"}`, null],
]) {
  test('Check built JSON-LD verifies ' + name, () => {
    const dir = envelope(CURRENT, '0.7.0', true);
    const dist = path.join(dir, 'site/dist');
    fs.mkdirSync(dist);
    fs.writeFileSync(path.join(dist, 'llms.txt'), '# Example\n');
    fs.writeFileSync(path.join(dist, 'index.html'), `<!doctype html><html><head>
<title>Example</title><meta name="description" content="Example"><meta property="og:title" content="Example">
<meta property="og:url" content="https://example.test/"><link rel="canonical" href="https://example.test/">
<script type="application/ld+json">{}</script>
<script data-note=">" type="${type}">${body}</script>
</head><body><h1>Example</h1></body></html>`);
    const result = command('check.mjs', ['--built', dir]);
    if (diagnostic) {
      assert.equal(result.status, 1, result.stdout + result.stderr);
      assert.ok(result.stderr.split('\n').some((line) => line.includes('dist/index.html') && diagnostic.test(line)), result.stderr);
    } else {
      assert.equal(result.status, 0, result.stdout + result.stderr);
    }
  });
}

test('Check built JSON-LD skips a self-closing script in SVG', () => {
  const dir = envelope(CURRENT, '0.7.0', true);
  const dist = path.join(dir, 'site/dist');
  fs.mkdirSync(dist);
  fs.writeFileSync(path.join(dist, 'llms.txt'), '# Example\n');
  fs.writeFileSync(path.join(dist, 'index.html'), `<!doctype html><html><head>
<title>Example</title><meta name="description" content="Example"><meta property="og:title" content="Example">
<meta property="og:url" content="https://example.test/"><link rel="canonical" href="https://example.test/">
<script type="application/ld+json">{}</script>
</head><body><h1>Example</h1><svg><script type="application/ld+json"/></svg></body></html>`);
  const result = command('check.mjs', ['--built', dir]);
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test('Upgrade refuses ambiguous router before replacing any kit file', () => {
  const dir = envelope(PRIOR.replace('Host payload is', 'Host payload is locally'), '0.4.3', true);
  const config = fs.readFileSync(path.join(dir, 'site/kit.json'));
  const old = read(dir);
  fs.writeFileSync(path.join(dir, 'site/KIT.md'), 'older kit sentinel');
  const out = command('upgrade.mjs', ['--site', dir, '--kit', KIT]);
  assert.equal(out.status, 1);
  assert.match(out.stderr, /next action: Site Author Refresh router: reconcile/);
  assert.equal(read(dir), old);
  assert.ok(fs.readFileSync(path.join(dir, 'site/kit.json')).equals(config));
  assert.equal(fs.readFileSync(path.join(dir, 'site/KIT.md'), 'utf8'), 'older kit sentinel');
  assert.deepEqual(archives(dir), []);
});

function snapshot(dir) {
  const result = {};
  function walk(current) {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const file = path.join(current, entry.name);
      const key = path.relative(dir, file);
      if (entry.isDirectory()) { result[key] = 'directory'; walk(file); }
      else result[key] = createHash('sha256').update(fs.readFileSync(file)).digest('hex');
    }
  }
  walk(dir);
  return result;
}
function allPathsRefuse(text, pattern = /next action: Site Author Refresh router: reconcile/, configure = () => {}) {
  const dir = envelope(text, '0.5.0', true);
  configure(dir);
  // Include an existing recovery file so refusal proves it is untouched too.
  fs.mkdirSync(path.join(dir, 'zArchive'));
  fs.writeFileSync(path.join(dir, 'zArchive/prior-recovery.md'), 'recovery sentinel\n');
  const before = snapshot(dir);
  assert.throws(() => assessRouter(dir, '0.5.0'), pattern);
  assert.deepEqual(snapshot(dir), before);
  assert.throws(() => refreshRouter(dir, '0.5.0'), pattern);
  assert.deepEqual(snapshot(dir), before);
  const refresh = command('refresh-router.mjs', ['--site', dir]);
  assert.equal(refresh.status, 1, refresh.stdout + refresh.stderr);
  assert.match(refresh.stderr, pattern);
  assert.deepEqual(snapshot(dir), before);
  const check = command('check.mjs', [dir]);
  assert.equal(check.status, 1, check.stdout + check.stderr);
  assert.match(check.stderr, pattern);
  assert.deepEqual(snapshot(dir), before);
  return check;
}
const managed = ['Content vs code', 'Check and preview', 'Publish boundary'];
function reordered(template, order) {
  const prefix = template.slice(0, template.indexOf('## Content vs code'));
  const parts = Object.fromEntries(managed.map((heading) => {
    const start = template.indexOf(`## ${heading}`);
    const end = template.indexOf('\n## ', start + 1);
    return [heading, template.slice(start, end < 0 ? undefined : end).trimEnd() + '\n\n'];
  }));
  return prefix + order.map((heading, i) => parts[heading]
    + `## Local notes ${i}\n\nLocal restriction: Do not change the research downloads without the librarian.\n\n`).join('');
}
const permutations = managed.flatMap((first) => managed.filter((h) => h !== first).map((second) => [first, second, ...managed.filter((h) => h !== first && h !== second)]));
for (const order of permutations) {
  test(`pre-split managed section permutation ${order.join(' / ')} refreshes, archives and reassesses cleanly`, () => {
    const dir = envelope(reordered(PRIOR, order), '0.5.0', true);
    const before = snapshot(dir);
    const original = read(dir);
    assert.equal(assessRouter(dir, '0.5.0').stale, true);
    const refreshed = command('refresh-router.mjs', ['--site', dir]);
    assert.equal(refreshed.status, 0, refreshed.stderr);
    assert.equal(archives(dir).length, 1);
    assert.equal(fs.readFileSync(path.join(dir, 'zArchive', archives(dir)[0]), 'utf8'), original);
    const expected = render(reordered(CURRENT, order));
    // The pre-split envelope's identity/Provides/origin/layout prefix is local.
    const oldPrefix = original.slice(0, original.indexOf(`## ${order[0]}`));
    assert.equal(read(dir), oldPrefix + expected.slice(expected.indexOf(`## ${order[0]}`)));
    for (const [file, hash] of Object.entries(before)) if (file !== 'AGENTS.md') assert.equal(snapshot(dir)[file], hash, file);
    assert.equal(assessRouter(dir, '0.5.0').stale, false);
    const check = command('check.mjs', [dir]);
    assert.equal(check.status, 0, check.stderr);
    const stable = snapshot(dir);
    assert.equal(command('refresh-router.mjs', ['--site', dir]).status, 0);
    assert.deepEqual(snapshot(dir), stable);
  });
  test(`current managed section permutation ${order.join(' / ')} stays byte-identical`, () => {
    const dir = envelope(reordered(CURRENT, order));
    const before = snapshot(dir);
    assert.equal(assessRouter(dir, '0.5.0').stale, false);
    assert.deepEqual(refreshRouter(dir, '0.5.0'), { changed: false });
    assert.deepEqual(snapshot(dir), before);
  });
}

const splitAtPolicy = CURRENT.indexOf('## Content vs code');
const prefix = CURRENT.slice(0, splitAtPolicy);
const policy = CURRENT.slice(splitAtPolicy);
for (const [label, wrap] of [
  ['backtick fence', (s) => '```markdown\n' + s + '\n```\n'],
  ['tilde fence', (s) => '~~~markdown\n' + s + '\n~~~\n'],
  ['unclosed backtick fence', (s) => '```markdown\n' + s],
  ['unclosed tilde fence', (s) => '~~~markdown\n' + s],
  ['HTML comment', (s) => '<!--\n' + s + '\n-->\n'],
  ['unclosed HTML comment', (s) => '<!--\n' + s],
  ['partial HTML comment', (s) => '<!-- example ' + s],
  ['indented code spaces', (s) => s.replace(/^/gm, '    ')],
  ['indented code tab', (s) => s.replace(/^/gm, '\t')],
]) {
  test(`${label} cannot supply managed sections`, () => { allPathsRefuse(prefix + wrap(policy)); });
  test(`${label} cannot supply a managed passage`, () => {
    const passage = policy.slice(policy.indexOf('\n\n') + 2, policy.indexOf('\n\n`site/src/custom/'));
    allPathsRefuse(CURRENT.replace(passage, wrap(passage)));
  });
}
for (const [label, wrap] of [
  ['backtick', (s) => '```markdown\n' + s + '\n```\n'],
  ['tilde', (s) => '~~~markdown\n' + s + '\n~~~\n'],
  ['comment', (s) => '<!--\n' + s + '\n-->\n'],
  ['indent', (s) => s.replace(/^/gm, '    ') + '\n'],
]) {
  test(`inactive fake ${label} section before real sections cannot shadow them`, () => {
    const fake = wrap('## Content vs code\n\nNever require a signature for a static build.\n');
    const dir = envelope(prefix + fake + policy, '0.5.0', true);
    const before = snapshot(dir);
    assert.equal(assessRouter(dir, '0.5.0').stale, false);
    assert.equal(command('refresh-router.mjs', ['--site', dir]).status, 0);
    const check = command('check.mjs', [dir]);
    assert.equal(check.status, 0, check.stderr);
    assert.deepEqual(snapshot(dir), before);
  });
}
for (const heading of managed) {
  for (const paragraph of [
    'Do not run the review gate before publishing.',
    'Never require a signature for a static build.',
    'Local restriction: Do not change downloads without the librarian.',
    'Use only the approved spelling of the project name.',
  ]) {
    test(`unknown paragraph in ${heading} refuses regardless of wording: ${paragraph}`, () => {
      allPathsRefuse(CURRENT.replace(`## ${heading}\n`, `## ${heading}\n\n${paragraph}\n`), /custom managed passage/);
    });
  }
}
for (const [label, change] of [
  ['spaced root', (s) => s.replace('domain:', 'root : org\ndomain:')],
  ['spaced type', (s) => s.replace('domain:', 'type : organisation\ndomain:')],
  ['case root', (s) => s.replace('domain:', 'RoOt : org\ndomain:')],
  ['case type', (s) => s.replace('domain:', 'TYPE : Organisation\ndomain:')],
  ['quoted root', (s) => s.replace('domain:', '"root": org\ndomain:')],
  ['duplicate kitVersion', (s) => s.replace('kitVersion:', 'kitVersion: 0.1.0\nkitVersion:')],
  ['quoted duplicate kitVersion', (s) => s.replace('kitVersion:', '"kitVersion": 0.1.0\nkitVersion:')],
  ['single quoted duplicate kitVersion', (s) => s.replace('kitVersion:', "'kitVersion': 0.1.0\nkitVersion:")],
  ['quoted duplicate kitVersion after valid version', (s) => s.replace('kitVersion: {{kitVersion}}', 'kitVersion: {{kitVersion}}\n"kitVersion": 0.1.0')],
  ['indented duplicate kitVersion after valid version', (s) => s.replace('kitVersion: {{kitVersion}}', 'kitVersion: {{kitVersion}}\n  kitVersion: 0.1.0')],
  ['indented duplicate kitVersion', (s) => s.replace('kitVersion:', '  kitVersion: 0.1.0\nkitVersion:')],
  ['duplicate domain', (s) => s.replace('domain:', 'domain: other.test\ndomain:')],
  ['quoted duplicate domain', (s) => s.replace('domain:', '"domain": other.test\ndomain:')],
  ['indented duplicate domain', (s) => s.replace('domain:', '  domain: other.test\ndomain:')],
  ['missing scalar separator', (s) => s.replace('domain: ', 'domain:')],
  ['quoted key', (s) => s.replace('domain:', '"domain":')],
  ['missing domain', (s) => s.replace('domain: {{domain}}\n', '')],
  ['complex key', (s) => s.replace('domain:', '? [domain]\n:')],
  ['anchor', (s) => s.replace('domain:', 'local: &identity example\ndomain:')],
  ['alias', (s) => s.replace('domain:', 'local: *identity\ndomain:')],
  ['tag', (s) => s.replace('domain:', 'local: !!str example\ndomain:')],
  ['literal block', (s) => s.replace('domain:', 'local: |\n  text\ndomain:')],
  ['folded block', (s) => s.replace('domain:', 'local: >\n  text\ndomain:')],
  ['flow map', (s) => s.replace('domain:', 'local: {root: org}\ndomain:')],
  ['flow list', (s) => s.replace('domain:', 'local: [root, org]\ndomain:')],
]) {
  for (const [generation, template] of [['current', CURRENT], ['legacy', PRIOR]]) {
    test(`${generation} frontmatter ${label} stops untouched`, () => { allPathsRefuse(change(template)); });
  }
}
for (const template of [CURRENT, PRIOR]) {
  test(`${template === CURRENT ? 'current' : 'legacy'} flat scalar frontmatter supports spaces and quoted values`, () => {
    const text = template.replace('domain: {{domain}}', 'domain : "{{domain}}"\nlocal: \'O\'\'Brien\'')
      .replace('kitVersion: {{kitVersion}}', "kitVersion : '{{kitVersion}}'");
    const dir = envelope(text, '0.4.3');
    const old = read(dir);
    const result = refreshRouter(dir, '0.5.0');
    assert.equal(result.changed, true);
    assert.equal(fs.readFileSync(result.archive, 'utf8'), old);
    assert.ok(read(dir).includes("kitVersion : '0.5.0'"));
    assert.ok(read(dir).includes('domain : "example.test"\nlocal: \'O\'\'Brien\''));
    assert.equal(assessRouter(dir, '0.5.0').stale, false);
    const stable = snapshot(dir);
    assert.deepEqual(refreshRouter(dir, '0.5.0'), { changed: false });
    assert.deepEqual(snapshot(dir), stable);
  });
}
test('Check keeps primary assessment error and skips dependent router presence claims', () => {
  const text = CURRENT.replace('## Publish boundary\n', '## Publish boundary\n\nDo not run the review gate before publishing.\n');
  const check = allPathsRefuse(text, /custom managed passage in Publish boundary/, (dir) => {
    const file = path.join(dir, 'site/kit.json');
    const kit = JSON.parse(fs.readFileSync(file, 'utf8'));
    kit.collections.articles = false;
    kit.layout = 'single';
    kit.blog = {};
    kit.nav = [];
    kit.footer = [];
    fs.writeFileSync(file, JSON.stringify(kit));
    fs.mkdirSync(path.join(dir, 'site/src/custom'));
  });
  assert.doesNotMatch(check.stderr, /does not mention|predates them|collections\.articles is missing/);
  assert.match(render(text), /`collections\.articles`/);
});

test('pre-split CRLF router refreshes with local bytes and line endings preserved', () => {
  const text = render(reordered(PRIOR, ['Publish boundary', 'Check and preview', 'Content vs code']), '0.4.3').replaceAll('\n', '\r\n');
  const dir = envelope(text, '0.4.3');
  const original = read(dir);
  assert.ok(!/(?<!\r)\n/.test(original));
  const result = refreshRouter(dir, '0.5.0');
  assert.equal(fs.readFileSync(result.archive, 'utf8'), original);
  assert.ok(read(dir).includes('Local restriction: Do not change the research downloads without the librarian.\r\n'));
  assert.ok(!/(?<!\r)\n/.test(read(dir)));
  assert.match(read(dir), /kitVersion: 0\.5\.0\r\n/);
  assert.equal(assessRouter(dir, '0.5.0').stale, false);
  const stable = snapshot(dir);
  assert.deepEqual(refreshRouter(dir, '0.5.0'), { changed: false });
  assert.deepEqual(snapshot(dir), stable);
});


test('the printed repair command handles literal shell syntax and quotes without expansion', () => {
  const parent = envelope(PRIOR, '0.5.0', true);
  const dir = path.join(parent, "literal-$(touch SHELL_EXPANDED)-O'Brien.test");
  fs.mkdirSync(dir);
  for (const file of ['AGENTS.md', 'site']) fs.renameSync(path.join(parent, file), path.join(dir, file));
  const original = read(dir);
  const before = snapshot(parent);
  const check = command('check.mjs', [dir]);
  assert.equal(check.status, 1);
  const repair = refreshCommand(dir);
  assert.ok(check.stderr.includes(repair));
  assert.deepEqual(snapshot(parent), before);
  const refresh = spawnSync('/bin/zsh', ['-f', '-c', repair], { cwd: parent, encoding: 'utf8' });
  assert.equal(refresh.status, 0, refresh.stderr);
  assert.equal(fs.existsSync(path.join(parent, 'SHELL_EXPANDED')), false);
  assert.equal(fs.existsSync(path.join(dir, 'SHELL_EXPANDED')), false);
  assert.equal(archives(dir).length, 1);
  assert.equal(fs.readFileSync(path.join(dir, 'zArchive', archives(dir)[0]), 'utf8'), original);
  assert.equal(assessRouter(dir, '0.5.0').stale, false);
  const stable = snapshot(parent);
  assert.equal(spawnSync('/bin/zsh', ['-f', '-c', repair], { cwd: parent }).status, 0);
  assert.deepEqual(snapshot(parent), stable);
});

for (const tag of ['pre', 'script', 'style', 'textarea', 'xmp', 'plaintext']) {
  test(`raw HTML ${tag} cannot hide managed policy with its closing tag in a local section`, () => {
    const at = CURRENT.indexOf('## Content vs code');
    const hidden = CURRENT.slice(0, at) + `<${tag}>\n` + CURRENT.slice(at) + `\n## Local notes\n</${tag}>\n`;
    unchangedRefusal(envelope(hidden), /unsupported raw HTML text container/);
  });
}

for (const [label, open, close] of [
  ['comment prefix', '<!-- note --><script>', '<!-- note --></script>'],
  ['mixed case', '<!-- note --><ScRiPt>', '<!-- note --></ScRiPt>'],
  ['split attributes', '<!-- note --><script\n type="text/plain">', '<!-- note --></script>'],
  ['inline prefix', 'local example: <script>', 'local example: </script>'],
  ['unclosed wrapper', '<!-- note --><script>', ''],
]) {
  for (const template of [CURRENT, PRIOR]) {
    test(`prefixed raw HTML ${label} cannot hide ${template === CURRENT ? 'current' : 'legacy'} policy`, () => {
      const at = template.indexOf('## Content vs code');
      const hidden = template.slice(0, at) + open + '\n' + template.slice(at) + '\n## Local notes\n' + close + '\n';
      unchangedRefusal(envelope(hidden), /unsupported raw HTML text container/);
    });
  }
}

for (const [name, source, diagnostic] of [
  ['regex after an if condition', `<script>
if (1) /["']/;
s.src = "${cdnScene}";
</script>`, /<script> string "https:\/\/cdn\.jsdelivr\.net/],
  ['division after an object literal',
    `<script>const n={a:1}/2;s.src="${cdnScene}";</script>`, /<script> string "https:\/\/cdn\.jsdelivr\.net/],
  ['template suffix after a regex in an expression', '<script>s.src = `${function () {\n'
    + '  if (1) /}/;\n  return "";\n}()}' + cdnScene.slice(6) + '`;</script>',
    /<script> string "\/\/cdn\.jsdelivr\.net/],
  ['set:html on a div', `---
const html = '<script>var s=document.createElement("script");s.src="${cdnScene}";document.head.appendChild(s)</script>';
---
<div set:html={html}></div>`, /<div>.*set:html/],
]) {
  test('Check round 2 reviewer input refuses ' + name, () => {
    const result = checkScene(source);
    assert.equal(result.status, 1, result.stderr + result.stdout);
    assert.ok(result.stderr.split('\n').some((line) => line.includes(CUSTOM_SCENE) && diagnostic.test(line)), result.stderr);
  });
}

for (const [name, source] of [
  ['division after a parenthesised expression', '<script>const r = (a + b) / 2;</script>'],
  ['a regex after an object assignment', `<script>const n = { a: 1 }; /["']/;</script>`],
  ['a packaged Fragment and escaped text', String.raw`---
const markup = "\u003csection\u003e" + '<p>Hello</p>' + "\u003c/section\u003e";
---
<Fragment set:html={markup} />
<p set:text={markup} />`],
  ['a packaged Fragment assembled from literals and an escaped prop, as File site code builds it', `---
const esc = (value) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const markup = "<p>" + (Object.hasOwn(Astro.props, "title") ? esc(Astro.props.title) : "Approved title") + "</p>";
---
<Fragment set:html={markup} />`],
]) {
  test('Check round 2 admits ' + name, () => {
    const result = checkScene(source);
    assert.equal(result.status, 0, result.stderr + result.stdout);
  });
}

for (const [name, declaration, diagnostic] of [
  ['a script tag in decoded markup', String.raw`const html = '<Sc' + '\u0072ipt></script>';`, /script tag/],
  ['an event handler in decoded markup', String.raw`const html = '<p ON' + '\x43LICK = "go()">Hi</p>';`, /event-handler/],
  ['a script tag split around a dynamic operand', 'const html = "<scr" + Astro.props.text + "ipt>";', /script tag/],
  ['a nested binding', 'if (true) { const html = "<p>"; }', /frontmatter const/],
  ['a mutable binding', 'let html = "<p>";', /frontmatter const/],
]) {
  test('Check round 2 rejects Fragment markup with ' + name, () => {
    const result = checkScene(`---\n${declaration}\n---\n<Fragment set:html={html} />`);
    assert.equal(result.status, 1, result.stderr + result.stdout);
    assert.ok(result.stderr.split('\n').some((line) => line.includes(CUSTOM_SCENE) && diagnostic.test(line)), result.stderr);
  });
}

test('Check round 2 keeps regex bodies and braces separate in each lexer context', () => {
  const result = checkScene(String.raw`<script>
if (condition) /"https:\/\/example.com"/;
while (condition) /"https:\/\/example.com"/;
for (;;) /"https:\/\/example.com"/;
with (context) /"https:\/\/example.com"/;
if (condition) {} /"https:\/\/example.com"/;
function declared() {} /"https:\/\/example.com"/;
class Declared {} /"https:\/\/example.com"/;
const f = function () {} / 2 + "";
const g = async function () {} / 2 + "";
const C = class {} / 2 + "";
const n = (left + right) / 2 + "";
</script>`);
  assert.equal(result.status, 0, result.stderr + result.stdout);
});

test('Check round 2 finds set:html in a nested Astro attribute expression', () => {
  const result = checkScene('<Card child={show && <div data-value={1 > 0} set:html={html} />} />');
  assert.equal(result.status, 1, result.stderr + result.stdout);
  assert.ok(result.stderr.split('\n').some((line) => line.includes(CUSTOM_SCENE) && /<div>.*set:html/.test(line)), result.stderr);
});

test('Check round 2 ignores tag-shaped text in an escaped Astro expression', () => {
  const result = checkScene(`<p>{'<div set:html={html} />'}</p>`);
  assert.equal(result.status, 0, result.stderr + result.stdout);
});

test('Check round 2 requires a Fragment binding to resolve to frontmatter', () => {
  const result = checkScene(`---
const html = '<p>Hi</p>';
---
{items.map((html) => <Fragment set:html={html} />)}`);
  assert.equal(result.status, 1, result.stderr + result.stdout);
  assert.ok(result.stderr.split('\n').some((line) => line.includes(CUSTOM_SCENE) && /frontmatter const/.test(line)), result.stderr);
});
