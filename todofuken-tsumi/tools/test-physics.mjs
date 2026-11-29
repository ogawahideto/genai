// 物理バランスの回帰テスト（ヘッドレス Chromium で ../index.html を動かす）
//   cd tools && npm install && npx playwright install chromium && npm test
//
// 1. 単体落下テスト: 47都道府県 × 角度4通り × 位置2通り を、何もない台の中央付近に1個だけ落とす。
//    まともに置いたのに勝手に台から落ちたら NG（以前の「跳ねすぎて落ちる」不具合の再発検知）。
// 2. 自動積みテスト: 塔の重心めがけて落とし続けるボットを20ゲーム走らせ、
//    平均個数と「8px以上跳ね上がった」回数を出す。跳ね上がりは 0 が期待値。
//
// ゲームのグローバル関数（newGame / drop / step / nextPiece / bodyPos …）を直接呼び、
// 実時間ではなくシミュレーションのステップ単位で回すので数秒で終わる。
import { chromium } from 'playwright';
import { fileURLToPath } from 'url';
import fs from 'fs';

const INDEX = fileURLToPath(new URL('../index.html', import.meta.url));
const PLANCK = fileURLToPath(new URL('./node_modules/planck/dist/planck.min.js', import.meta.url));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 400, height: 800 } });
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
// CDN の代わりにローカルの planck を使う（オフラインでも動く・バージョン固定）
if (fs.existsSync(PLANCK)) {
  await page.route('**/planck.min.js', r => r.fulfill({ path: PLANCK, contentType: 'text/javascript' }));
}
await page.route('https://fonts.googleapis.com/**', r => r.abort());
await page.goto('file://' + INDEX);
await page.waitForFunction(() => typeof newGame === 'function' && typeof planck !== 'undefined');

const single = await page.evaluate(() => {
  let fails = [], total = 0, slide = 0;
  for (const p of PREFS) for (const ang of [0, 0.15, -0.3, 1.57]) for (const dx of [-15, 10]) {
    state = 'title'; newGame();
    held = { pref: p, x: 200 + dx, angle: ang }; state = 'aim'; drop();
    const b = bodies[0]; let px = bodyPos(b).x;
    for (let k = 0; k < 900 && state === 'falling'; k++) { step(); const x = bodyPos(b).x; slide += Math.abs(x - px); px = x; }
    total++;
    if (state === 'over') fails.push(`${p.en}(角度${ang}, ずれ${dx})`);
  }
  return { total, fails, avgSlide: +(slide / total).toFixed(1) };
});

const bot = await page.evaluate(() => {
  let seed = 5; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const counts = []; let bounces = 0, drops = 0;
  for (let g = 0; g < 20; g++) {
    newGame();
    for (let n = 0; n < 47 && state !== 'over'; n++) {
      const cx = bodies.length ? bodies.reduce((s, b) => s + bodyPos(b).x, 0) / bodies.length : 200;
      held.x = cx + (Math.random() - .5) * 10;
      held.angle = [0, 0, 0.26, -0.26, 1.57][Math.floor(Math.random() * 5)];
      drop(); drops++;
      const nb = bodies.at(-1); let lowest = -1e9, up = 0;
      for (let k = 0; k < 900 && state === 'falling'; k++) {
        step(); const y = bodyPos(nb).y; lowest = Math.max(lowest, y); up = Math.max(up, lowest - y);
      }
      if (up > 8) bounces++;
      if (state === 'pause') nextPiece();
    }
    counts.push(settledCount);
  }
  counts.sort((a, b) => a - b);
  return { mean: +(counts.reduce((a, b) => a + b) / counts.length).toFixed(1), median: counts[10], max: counts.at(-1), bounces, drops };
});

await browser.close();

console.log('単体落下テスト:', `${single.total - single.fails.length}/${single.total} OK`, `平均すべり ${single.avgSlide}px`);
if (single.fails.length) console.log('  勝手に落ちた:', single.fails.join(', '));
console.log('自動積みテスト:', `平均 ${bot.mean}個 / 中央値 ${bot.median}個 / 最高 ${bot.max}個`, `跳ね上がり ${bot.bounces}/${bot.drops}回`);
if (errors.length) console.log('ページのエラー:', errors.join('\n'));

const ok = single.fails.length === 0 && bot.bounces === 0 && errors.length === 0;
console.log(ok ? 'PASS' : 'FAIL');
process.exit(ok ? 0 : 1);
