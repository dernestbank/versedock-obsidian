// Fresh native Obsidian startup and process restart from the packaged preview.
// Run with a desktop session (or Xvfb) and a local Obsidian executable.
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, writeFile, copyFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { tmpdir, release } from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright-core';
import { createReaderAnnotations, verifyRestartedAnnotations } from './verify-reader-annotations.mjs';

const [executable, archive, upgradeDirectory] = process.argv.slice(2);
if (!executable || !archive) throw Error('Expected an Obsidian executable and a SwordDock preview ZIP.');
const scratch = await mkdtemp(path.join(tmpdir(), 'sworddock-native-'));
const vault = path.join(scratch, 'vault');
const profile = path.join(scratch, 'profile');
const pluginDir = path.join(vault, '.obsidian', 'plugins', 'versedock');
await mkdir(pluginDir, { recursive: true });
await mkdir(profile);
const directoryInstall = (await stat(archive)).isDirectory();
async function copyDirectoryAssets(from) {
  for (const file of ['manifest.json', 'main.js', 'styles.css']) await copyFile(path.join(from, file), path.join(pluginDir, file));
}
if (directoryInstall) await copyDirectoryAssets(archive);
else execFileSync(process.platform === 'win32' ? 'python' : 'python3', ['-m', 'zipfile', '-e', path.resolve(archive), pluginDir]);
if (process.env.SWORDDOCK_TEST_ASAR) await copyFile(process.env.SWORDDOCK_TEST_ASAR, path.join(profile, path.basename(process.env.SWORDDOCK_TEST_ASAR)));
const packageHash = createHash('sha256').update(await readFile(directoryInstall ? path.join(archive,'main.js') : archive)).digest('hex');
const legacy = JSON.parse(await readFile(path.join(pluginDir, 'manifest.json'), 'utf8')).version === '0.1.11';
await writeFile(path.join(profile, 'obsidian.json'), JSON.stringify({
  vaults: { '5d0c000000000001': { path: vault, ts: Date.now(), open: true } }, updateDisabled: true
}));

async function runDesktop(check) {
  const child = spawn(path.resolve(executable), ['--user-data-dir=' + profile, '--remote-debugging-port=0'], {
    stdio: ['ignore', 'pipe', 'pipe']
  });
  const exit = once(child, 'exit');
  let browser;
  try {
    const endpoint = new Promise(resolve => {
      let buffer = '';
      const inspect = chunk => {
        buffer = (buffer + chunk.toString()).slice(-8192);
        const match = /DevTools listening on (ws:\/\/127\.0\.0\.1:\d+\/devtools\/browser\/[\w-]+)\s/.exec(buffer);
        if (match) resolve(match[1]);
      };
      child.stderr.on('data', inspect);
      child.stdout.on('data', inspect);
    });
    const address = await Promise.race([endpoint, exit.then(([code]) => { throw Error('Obsidian exited during startup (' + code + ').'); }),
      delay(60000, null, {ref: false}).then(() => { throw Error('Obsidian did not open its local test connection.'); })]);
    browser = await chromium.connectOverCDP(address);
    const context = browser.contexts()[0];
    await context.setOffline(true);
    let page;
    for (let attempt = 0; attempt < 300 && !page; attempt++) {
      page = context.pages().find(candidate => candidate.url().startsWith('app://obsidian.md/index.html'));
      if (!page) await delay(100);
    }
    assert.ok(page, 'Obsidian did not open its vault window.');
    await page.waitForFunction(() => window.app?.vault?.adapter?.getBasePath?.());
    assert.equal(path.resolve(await page.evaluate(() => app.vault.adapter.getBasePath())), path.resolve(vault));
    try {
      await check(page, context);
    } catch (error) {
      console.error('Disposable vault state:', await page.evaluate(() => ({
        enabled: [...app.plugins.enabledPlugins],
        pluginLoaded: !!app.plugins.plugins.versedock,
        dialogs: [...document.querySelectorAll('.modal')].map(dialog => dialog.innerText.slice(0, 400))
      })));
      throw error;
    }
    // Quit the application normally so Obsidian can persist vault trust and workspace state.
    await page.evaluate(() => { setTimeout(() => window.electron.remote.app.quit(), 0); });
    await Promise.race([exit, delay(15000, null, {ref: false}).then(() => { throw Error('Native quit did not finish.'); })]);
  } finally {
    await browser?.close();
    if (child.exitCode === null && child.signalCode === null) child.kill();
    await Promise.race([exit, delay(15000, null, { ref: false }).then(() => { throw Error('Disposable Obsidian process did not stop.'); })]);
  }
}

async function command(page, id) {
  const executed = await page.evaluate(id => app.commands.executeCommandById('versedock:' + id), id);
  assert.ok(executed, 'Missing native command ' + id);
}
async function textContrast(locator) {
  return locator.evaluate(element => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d');
    const fill = color => { ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1); };
    const luminance = () => {
      const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data, v => {
        const channel = v / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const layers = [];
    for (let el = element; el; el = el.parentElement) layers.push(getComputedStyle(el).backgroundColor);
    fill('white');
    layers.reverse().forEach(fill);
    const background = luminance();
    fill(getComputedStyle(element).color);
    const foreground = luminance();
    return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
  });
}

async function checkLibraryContrast(page, library) {
  const importButton = library.getByRole('button', { name: 'Import local file', exact: true });
  const selectedTab = library.getByRole('tab', { name: 'My library', selected: true, exact: true });
  assert.ok(await importButton.isEnabled());
  assert.ok(await selectedTab.isEnabled());
  // Catppuccin Latte tokens and its competing button selector. :where() scopes
  // the fixture to the Library without changing the theme rule's specificity.
  const palette = await page.addStyleTag({ content: `
    .vd-library {
      --background-primary: #eff1f5;
      --text-normal: #4c4f69;
      --text-on-accent: #e6e9ef;
      --text-accent: #7287fd;
      --interactive-accent: var(--text-accent);
      --interactive-accent-hover: var(--text-accent);
      --interactive-normal: #ccd0da;
      --interactive-hover: #bcc0cc;
      --background-modifier-hover: #e0e2e8;
    }
    :where(.vd-library) button.mod-cta:not(.clickable-icon) { background-color: var(--interactive-normal); }
    :where(.vd-library) button.mod-cta:hover { background-color: var(--interactive-hover); }
    .vd-library .vd-text-button { transition: none !important; }
  ` });
  try {
    const samples = {};
    for (const [label, control] of [['Import', importButton], ['My library', selectedTab]]) {
      // Move the pointer outside the controls before each normal-state reading.
      await library.getByRole('heading', { name: 'Module Library', exact: true }).hover();
      samples[label] = await textContrast(control);
      await control.hover();
      samples[label + ' hover'] = await textContrast(control);
    }
    assert.ok(Object.values(samples).every(ratio => ratio >= 4.5),
      'Library text requires 4.5:1 contrast. Measured ' + JSON.stringify(samples));
    return samples;
  } finally {
    await palette.evaluate(style => style.remove());
  }
}

async function observeCompanion(page) {
  const reader = page.locator('.vd-reader:visible');
  await reader.locator('.vd-interlinear-word').first().waitFor();
  assert.match(await reader.locator('.vd-interlinear-head').innerText(), /Berean interlinear companion\s+John 3:16/);
  const text = await reader.locator('.vd-verse[data-verse="16"]').innerText();
  assert.match(text, legacy ? /only begotten Son/i : /his only born Son/i);
  if (legacy) {
    const contrast = await textContrast(reader.locator('.vd-verse.is-selected .vd-red-letter').first());
    assert.ok(contrast >= 4.5, 'Selected red-letter verse contrast: ' + contrast.toFixed(2));
  }
  const words = reader.locator('.vd-interlinear-word');
  assert.equal(await words.count(), 25);
  await words.first().click();
  await reader.locator('.vd-interlinear-detail').getByText(/Strong’s dictionary:/).waitFor();
  return reader.getByLabel('Interlinear word order');
}

async function studyFrame(page, step) {
  if (!process.env.SWORDDOCK_CAPTURE_DIR) return;
  await page.screenshot({path:path.join(process.env.SWORDDOCK_CAPTURE_DIR,'setup-' + step + '.png'), animations:'disabled'});
}
async function setUpStudy(page, library) {
  if (process.env.SWORDDOCK_CAPTURE_DIR) {
    await page.evaluate(()=> { app.workspace.leftSplit.collapse(); app.workspace.rightSplit.collapse(); });
    await page.locator('.notice').first().waitFor({state:'hidden',timeout:10000});
    await delay(350);
  }
  const setup = library.getByRole('button', {name:'Set up offline study', exact:true});
  await setup.waitFor({timeout:10000});
  if (process.env.SWORDDOCK_CAPTURE_DIR)
    await library.locator('.vd-study-setup').screenshot({path:path.join(process.env.SWORDDOCK_CAPTURE_DIR,'offline-start.png')});
  await studyFrame(page, 0);
  await setup.click();
  const modal = page.locator('.modal:has(.vd-study-setup):visible');
  await modal.getByRole('button', {name:'Download study pack'}).waitFor();
  if (process.env.SWORDDOCK_CAPTURE_DIR)
    await modal.screenshot({path:path.join(process.env.SWORDDOCK_CAPTURE_DIR,'offline-study.png')});
  await modal.getByRole('button',{name:'Choose ZIP'}).hover();
  await studyFrame(page, 1);
  const input = modal.getByLabel('Offline study ZIP');
  await input.setInputFiles({name:'wrong.zip',mimeType:'application/zip',buffer:Buffer.from('invalid')});
  await modal.getByRole('status').filter({hasText:/Choose the matching/}).waitFor({timeout:3000});
  await input.setInputFiles(path.resolve('dist/SwordDock-study.zip'));
  try { await modal.waitFor({state:'hidden',timeout:45000}); }
  catch (error) { console.error('Setup dialog:',await modal.innerText()); throw error; }
  assert.equal(await page.evaluate(()=>app.plugins.plugins.versedock.interlinear.available),true);
  await library.getByText('5 installed resources', {exact:true}).waitFor();
  if (process.env.SWORDDOCK_CAPTURE_DIR)
    await library.locator('.vd-library-aside').screenshot({path:path.join(process.env.SWORDDOCK_CAPTURE_DIR,'study-installed.png')});
  await studyFrame(page, 2);
  result.offlineStudyInstalled = true;
}

const result = { platform: process.platform, os: release(), packageSha256: packageHash };
await runDesktop(async (page, context) => {
  const trust = page.getByRole('button', {name: 'Trust author and enable plugins'});
  await trust.click();
  let toggle;
  for (let attempt = 0; attempt < 300 && !toggle; attempt++) {
    for (const candidate of context.pages()) {
      const control = candidate.locator('[data-plugin-id="versedock"] .checkbox-container');
      if (await control.isVisible()) { toggle = control; break; }
    }
    if (!toggle) await delay(100);
  }
  assert.ok(toggle, 'Missing SwordDock switch in Community plugins.');
  await toggle.click();
  await page.waitForFunction(() => window.app?.commands?.commands?.['versedock:open-reader']);
  const settingsPage = toggle.page();
  if (settingsPage !== page) await settingsPage.close();
  else await page.keyboard.press('Escape');

  await command(page, 'open-reader');
  const scripture = page.locator('.vd-reader:visible .vd-verse[data-verse="16"]');
  await scripture.waitFor();
  assert.match(await scripture.innerText(), /his only born Son, that whoever believes in him/i);
  if (process.env.SWORDDOCK_TEST_ANNOTATIONS) {
    await createReaderAnnotations(page, scratch);
    await scripture.locator('.vd-verse-num').click();
  }
  await command(page, 'open-library');
  const library = page.locator('.vd-library:visible');
  if (directoryInstall && !upgradeDirectory) {
    const ready = await page.evaluate(async()=>{
      const p=app.plugins.plugins.versedock;
      return [p.library.metadata?.verseCount, (await p.lexicon.lookup('H6965'))?.lemma, p.interlinear.available];
    });
    assert.deepEqual(ready,[31103,'קוּם',false]);
    await setUpStudy(page, library);
  }
  await library.getByText(legacy ? '6 installed resources' : '5 installed resources', {exact: true}).waitFor();
  result.libraryContrast = await checkLibraryContrast(page, library);
  await library.getByRole('button', {name: legacy ? 'Read KJV with companion' : 'Read WEB with companion'}).click();
  const order = await observeCompanion(page);
  if (process.env.SWORDDOCK_CAPTURE_DIR) {
    await page.evaluate(()=> { app.workspace.leftSplit.collapse(); app.workspace.rightSplit.collapse(); });
    await page.locator('.notice').first().waitFor({state:'hidden',timeout:10000});
    await page.locator('.vd-reader:visible .vd-interlinear').evaluate(el=>el.scrollTop=0);
    await page.mouse.move(4, 64);
    await page.locator('.tooltip:visible').first().waitFor({state:'hidden', timeout:3000});
    await studyFrame(page, 3);
  }
  await order.selectOption('english');
  // A restart must read the saved settings from disk.
  const settingsPath = path.join(pluginDir, 'data.json');
  let saved;
  for (let attempt = 0; attempt < 100; attempt++) {
    saved = await readFile(settingsPath, 'utf8').then(JSON.parse).catch(() => null);
    if (saved?.bibleEdition === (legacy ? 'kjv' : 'webp') && saved?.interlinear?.order === 'english') break;
    await delay(100);
  }
  assert.equal(saved?.interlinear?.order, 'english');
  assert.equal(saved?.bibleEdition, legacy ? 'kjv' : 'webp');
  result.window = await page.title();
  result.freshInstall = true;
});
if (upgradeDirectory) await copyDirectoryAssets(upgradeDirectory);
await runDesktop(async page => {
  if (upgradeDirectory) {
    const expected = JSON.parse(await readFile(path.join(upgradeDirectory, 'manifest.json'), 'utf8'));
    await page.waitForFunction(v => window.app?.plugins?.plugins?.versedock?.manifest.version === v, expected.version);
    await page.waitForFunction(() => window.app?.commands?.commands?.['versedock:open-reader'] && app.workspace.layoutReady);
    result.upgradedVersion = expected.version;
    if (!await page.evaluate(()=>app.plugins.plugins.versedock.interlinear.available)) {
      await command(page, 'open-library');
      await setUpStudy(page, page.locator('.vd-library:visible'));
    }
  }
  await page.waitForFunction(() => window.app?.commands?.commands?.['versedock:open-reader']);
  await command(page, 'open-reader');
  const order = await observeCompanion(page);
  assert.equal(await order.inputValue(), 'english');
  await page.screenshot({path: path.join(scratch, 'restarted-reader.png')});
  result.restartedCompanionWords = 25;
  const resources = await page.evaluate(async () => {
    const p = app.plugins.plugins.versedock;
    const refs = await p.crossReferences.lookup(p.currentRef);
    const commentary = await p.commentary.lookup(p.currentRef);
    return [refs.length, commentary.length, (await p.lexicon.lookup('G25'))?.text];
  });
  assert.ok(resources[0] > 0 && resources[1] > 0 && /to love/.test(resources[2]));
  result.restartedStudyResources = true;
  if (process.env.SWORDDOCK_TEST_ANNOTATIONS) {
    await verifyRestartedAnnotations(page);
    result.restartedAnnotations = true;
  }
  if (process.env.SWORDDOCK_TEST_INSPECTOR) {
    const { verifyStudyInspector } = await import('./verify-study-inspector.mjs');
    await verifyStudyInspector(page);
    const { verifyReaderStudy } = await import('./verify-reader-study.mjs');
    await verifyReaderStudy(page);
    result.importedWordStudy = true;
  }
});
console.log(JSON.stringify(result, null, 2));
console.log('Native QA vault and capture:', scratch);
