import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { screenWeek, firstWeek, weeksOnMonitor } from '../src/weeks.ts';
import { summarize, trailingDays } from '../src/contributions.ts';
import { scoreSignals } from '../src/bumper.ts';
import { center, createMotion, initialPose, stops, travelStep } from '../src/path.ts';
import { address, roomPaths } from '../src/links.ts';

// The portfolio's pinball case study uses these times, in milliseconds.
test('the 120 ms second pulse only scores on a different switch', () => {
  for (const bumper of ['A', 'B']) {
    const scores = scoreSignals([
      { at: 0, bumper: 'A' },
      { at: 120, bumper },
      { at: 340, bumper: 'A' },
    ]);
    assert.deepEqual(
      scores.map((x) => x.total),
      bumper === 'A' ? [500, 500, 1000] : [500, 1000, 1500],
    );
  }
});

test('the cooldown expires exactly 300 ms after the last scored signal', () => {
  const scores = scoreSignals([0, 299, 300, 301, 599, 600].map((at) => ({ at, bumper: 'A' })));
  assert.deepEqual(
    scores.map((x) => x.points),
    [500, 0, 500, 0, 0, 500],
  );
});

test('the four direct links carry real HTML and both poster sizes', () => {
  assert.deepEqual(stops, ['about', 'pinball', 'experience', 'contact']);
  const headings = ['Quintin Vizza', 'Pinball', 'Experience', 'Contact'];
  for (const [i, id] of stops.entries()) {
    const page = readFileSync('../public/cave/' + (i === 0 ? 'index' : id) + '.html', 'utf8');
    assert.ok(page.includes('data-stage="' + id + '"'));
    assert.ok(page.includes('<h1 class="water-title">' + headings[i] + '</h1>'));
    assert.equal((page.match(/data-stop="/g) || []).length, 4);
    assert.doesNotMatch(page, /route-meter|Scroll to explore|Swipe to explore|<footer/);
    // The four destinations must remain direct links even without a timeline or JS.
    const links = page.match(/<a\b[^>]+>/g);
    assert.ok(links?.length >= 7 && links.every(tag => /tabindex="0"/i.test(tag)));
    for (const stop of stops) assert.ok(links.some(tag => tag.includes('data-stop="' + stop + '"') &&
      tag.includes('href="' + roomPaths[stops.indexOf(stop)] + '#' + stop + '"')));
    assert.ok(page.includes('/castle#cave'));
    assert.ok(page.includes('rel="canonical" href="https://www.quintinvizza.dev' + roomPaths[i] + '"'));
    assert.doesNotMatch(page, /noindex|nofollow|localhost|127\.0\.0\.1/);
    assert.match(page, /src="\/cave\/app\.js"/);
    assert.ok(page.includes('/resume'));
    if (id === 'contact') assert.ok(page.includes('mailto:' + address));
    if (i < 2) assert.ok(page.includes('/projects/' + ['arcade', 'pinball'][i]));
    for (const axis of ['l', 'p']) {
      const image = 'assets/' + id + '-' + axis + '.webp';
      assert.ok(page.includes(image) && existsSync('../public/cave/' + image));
    }
  }
});

test('entry poses are independent, even during immediate reversal', () => {
  const before = initialPose(0),
    after = initialPose(3);
  after.progress = 1.3;
  assert.equal(before.progress, 0);
  for (let d = -7; d < 54; d += 0.1) assert.ok(Math.abs(center(d + 0.01) - center(d)) < 0.01);
});

test('camera timing stays unchanged on regular frames and bounds recovery after a stall', () => {
  const camera = createMotion(1);
  camera.goal.progress = 3;
  // A previous delay must never carry into the start of a new trip.
  assert.equal(travelStep(camera, 550, 70), 70);
  camera.speed = 0.002;
  for (const gap of [8, 16, 33, 67]) assert.equal(travelStep(camera, gap, gap), gap);
  // After a 550 ms gap, no update can advance more than 35% above the usual step.
  const steps = [550, ...Array(40).fill(16)].map((gap) => travelStep(camera, gap, Math.min(70, gap)));
  assert.ok(steps[0] > 70 && steps[0] < 95);
  assert.ok(steps.slice(1).every((n) => n >= 16 && n <= 21.6));
  assert.ok(Math.abs(steps.reduce((sum, n) => sum + n, 0) - (70 + 160 + 40 * 16)) < 1e-6);
  assert.equal(steps.at(-1), 16);
});

test('reversing or dragging the camera drops late frames from the previous trip', () => {
  for (const partial of [false, true]) {
    const camera = createMotion(1);
    camera.goal.progress = 3;
    camera.speed = 0.002;
    travelStep(camera, 300, 70);
    assert.ok(camera.travelLag > 0);
    if (partial) camera.partial = true;
    else camera.goal.progress = 0;
    assert.equal(travelStep(camera, 16, 16), 16);
    assert.equal(camera.travelLag, 0);
  }
});

test('the local font files and notices accompany the material used in the scene', () => {
  const css = readFileSync('../public/cave/passage.css', 'utf8');
  for (const file of ['BricolageGrotesque-Latin', 'IBMPlexSans-Variable', 'PressStart2P-Latin']) {
    const font = 'assets/' + file + '.woff2';
    assert.ok(css.includes('url(' + font + ')'));
    assert.equal(readFileSync('../public/cave/' + font).toString('ascii', 0, 4), 'wOF2');
    assert.ok(existsSync('../public/cave/assets/' + file.split('-')[0] + '-OFL.txt'));
  }
  const mineral = readFileSync('src/mineral.webp');
  assert.equal(mineral.toString('ascii', 8, 12), 'WEBP');
  assert.ok(readFileSync('../public/cave/world.js', 'utf8').includes(mineral.toString('base64')));
  const notice = readFileSync('../public/cave/licenses/dark-rock-02.txt', 'utf8');
  const provenance = JSON.parse(readFileSync('tools/stone-source.json', 'utf8'));
  assert.ok(notice.includes(provenance.source) && notice.includes(provenance.license));
});

test('calendar stats use tooltip counts, including ties, gaps and incomplete weeks', () => {
  // December 16 public contribution page, independently summed by date.
  const {days,total} = JSON.parse(readFileSync('src/calendar.json','utf8'));
  const counts = days.map(row=>row[2]);
  assert.equal(total,984);
  assert.ok(days.every(([,level,n]) => Number.isInteger(n) && n>=0 && (level===0)===(n===0)));
  const a=summarize(counts);
  assert.deepEqual([a.total,a.active,a.longest],[total,139,58]);
  assert.equal(days[a.end][0],'2026-11-17');
  assert.equal(days[a.end-a.longest+1][0],'2026-09-21');
  assert.equal(days[a.peak][0],'2026-11-12');
  assert.deepEqual(trailingDays(counts,a.peak),{first:327,values:[16,37,24,17,1,18,38],total:151,max:38});
  assert.equal(trailingDays(counts,days.length-1).total,12);
  assert.deepEqual(trailingDays([0,4,2],0),{first:0,values:[0],total:0,max:1});
  assert.deepEqual(summarize([0,9,1,0,9,0]),{total:19,active:3,longest:2,end:2,peak:4});
});

test('the monitor overview can include every visible week, including the first week', () => {
  const {days} = JSON.parse(readFileSync('src/calendar.json', 'utf8'));
  assert.equal(days.length, 368);
  assert.equal(weeksOnMonitor, 13);
  assert.equal(days[0][0], '2025-12-14');
  assert.equal(days.at(-1)[0], '2026-12-16');
  const lastWeek = 52;
  for (const [i,[date]] of days.entries()) {
    const expected = new Date(Date.UTC(2025, 11, 14+i)).toISOString().slice(0,10);
    assert.equal(date, expected);
    for(const size of [3,4,5,13]) for(let from=0;from<=lastWeek;from++){
      const weeks = firstWeek(i,from,size,lastWeek);
      const crt = screenWeek(weeks,size);
      assert.ok(weeks >= 0 && weeks + size <= 53);
      assert.ok(i >= weeks*7 && i < (weeks+size)*7);
      assert.ok(crt >= 0 && crt+13 <= 53);
      assert.ok(crt <= weeks && crt+13 >= weeks+size);
      assert.equal(firstWeek(i,crt,13,lastWeek),crt);
      if(weeks+size<=13) assert.equal(crt,0);
      if(size===13) assert.equal(crt,weeks);
    }
  }
});

// Digests of the optimized GLBs after Khronos validation. Test the exact
// inflater used by the scene against Node's separate gzip implementation.
test('all five embedded Blender exports decode to the validated files', async () => {
  const {createRequire} = await import('node:module');
  const require = createRequire(import.meta.url);
  const loader = require.resolve('three/addons/libs/fflate.module.js', { paths: [process.env.PORTFOLIO_ROOT || process.cwd()] });
  const {pathToFileURL} = await import('node:url');
  const {gunzipSync} = await import(pathToFileURL(loader).href);
  const {gunzipSync: nativeGunzip} = await import('node:zlib');
  const {createHash} = await import('node:crypto');
  const digests = {
    RetroPie: '4b69c2ec4cbf5db1771562c5842668c0723aa8d884a9734dfc0ad60b78669a3c',
    Pioneers: '87b8739051b12b5d37ccbe62bfad55fddf1e099f407b04dc1eb632c129af70c1',
    Sunny: '06b24963b6e210df321d64a2ad75c29ca6a7ae02af93bccb4ccc4c5850dc95c2',
    Keepsakes: '04255e247b69411654d2d99071b50dfb5b255793199103155f7c65527243bd5c',
    Desk: '013bbb0cb80a44e1dd2ad5e5aa7833a679f5b9b1ae885a7e0916cb16825cd013',
  };
  for (const [model,hash] of Object.entries(digests)) {
    const input = readFileSync('src/models/' + model + '.gz');
    const bytes = Buffer.from(gunzipSync(new Uint8Array(input)).buffer);
    assert.ok(bytes.equals(nativeGunzip(input)));
    assert.equal(bytes.toString('ascii', 0, 4), 'glTF');
    assert.equal(bytes.readUInt32LE(4), 2);
    assert.equal(bytes.readUInt32LE(8), bytes.length);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), hash);
  }
});

test('only the controller and the heart inlay have a second finish, with one shadow per wall mount', async () => {
  const { gunzipSync } = await import('node:zlib');
  const glb = gunzipSync(readFileSync('src/models/Keepsakes.gz'));
  const data = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const rewarded = [];
  for (const { name, mesh } of data.nodes) {
    const [surface] = data.meshes[mesh].primitives;
    const { COLOR_0, _SCORED } = surface.attributes;
    if (_SCORED == null) continue;
    for (const key of ['count', 'type', 'componentType', 'normalized']) {
      assert.equal(data.accessors[COLOR_0][key], data.accessors[_SCORED][key], name + ' ' + key);
    }
    rewarded.push(name);
  }
  assert.deepEqual(rewarded.sort(), ['Wall_Continue', 'Wall_Lives']);
  const shadow = gunzipSync(readFileSync('src/models/WallShade.gz'));
  const area = 128 * 128;
  assert.equal(shadow.length, area * 4);
  for (let i = 0; i < 4; ++i) {
    const tile = shadow.subarray(i * area, (i + 1) * area);
    assert.ok(tile.includes(0) && tile.some(shade => shade > 0));
  }
});
