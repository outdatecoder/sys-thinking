/* 系统思维工作台 · 图文方向自检
   图形里写了「持续下降」「上升」这类方向词，曲线就得真的往那边走。
   S-01 / Q4 曾把「持续下降」画成一路上抬的线——标签和线各说各话，
   人眼扫一遍才发现。这套只查能机械判定的那一类：短方向词 + 折线。
   折线不含贝塞尔（C／S／Q）、不带箭头（因果图里的边）；
   复合词（先降后回）和长句跳过，留给人工看。

   用法：node _test_fig.js
*/
const { chromium } = require('playwright');
// 浏览器通道：本机默认用 Edge；换机器或 CI 时设 PW_CHANNEL=chromium 走 playwright 自带浏览器
const PW_CHANNEL = process.env.PW_CHANNEL || 'msedge';
const launchOpts = () => (PW_CHANNEL === 'chromium' ? { headless: true } : { channel: PW_CHANNEL, headless: true });
const path = require('path');
const { pathToFileURL } = require('url');

const FILE = pathToFileURL(path.join(__dirname, '系统思维工作台.html')).href;
const DOC = pathToFileURL(path.join(__dirname, '系统思维P0知识点与样题.html')).href;

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  PASS ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  ← ' + extra : '')); }
}
function sec(t) { console.log('\n== ' + t); }

/* 在页面里跑：把每张图里的「方向词 ↔ 折线走向」逐条对一遍 */
const SCAN = () => {
  const DOWN = ['下降', '下滑', '回落', '走低', '微降', '在降'];
  const UP = ['上升', '走高', '抬升', '上扬', '在升'];
  const FLAT = ['持平', '几乎不动', '走平', '不再变'];

  function polylines(svg) {
    const out = [];
    for (const p of svg.querySelectorAll('path')) {
      const d = p.getAttribute('d') || '';
      if (!/^M/.test(d.trim())) continue;
      if (/[CSQA]/.test(d)) continue;                       // 贝塞尔 / 弧线不看
      if (p.getAttribute('marker-end')) continue;           // 因果图的边不看
      const nums = d.match(/-?\d+(?:\.\d+)?/g) || [];
      if (nums.length < 6) continue;
      const pts = [];
      for (let i = 0; i + 1 < nums.length; i += 2) pts.push([+nums[i], +nums[i + 1]]);
      out.push(pts);
    }
    return out;
  }
  function yAt(pts, x) {
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1];
      if (x >= Math.min(a[0], b[0]) - 0.5 && x <= Math.max(a[0], b[0]) + 0.5) {
        const t = (b[0] === a[0]) ? 0 : (x - a[0]) / (b[0] - a[0]);
        return { y: a[1] + (b[1] - a[1]) * t, dy: b[1] - a[1] };
      }
    }
    return null;
  }

  return function scanFig(svg) {
    const rows = [];
    const lines = polylines(svg);
    if (!lines.length) return rows;
    for (const t of svg.querySelectorAll('text')) {
      const s = (t.textContent || '').trim();
      let dir = null;
      if (DOWN.some(w => s.includes(w))) dir = 'down';
      else if (UP.some(w => s.includes(w))) dir = 'up';
      else if (FLAT.some(w => s.includes(w))) dir = 'flat';
      if (!dir) continue;
      if (s.length > 8 || /先|后|回|不再/.test(s)) { rows.push({ s, dir, skip: '复合词或长句' }); continue; }
      const x = parseFloat(t.getAttribute('x'));
      if (!isFinite(x)) { rows.push({ s, dir, skip: '无 x 坐标' }); continue; }
      let best = null;
      for (const pts of lines) {
        const hit = yAt(pts, x);
        if (!hit) continue;
        const d = Math.abs(hit.y - parseFloat(t.getAttribute('y')));
        if (!best || d < best.d) best = { d, dy: hit.dy, y: hit.y };
      }
      if (!best) { rows.push({ s, dir, skip: '该 x 处没有折线' }); continue; }
      rows.push({ s, dir, dy: best.dy, labelY: +t.getAttribute('y'), curveY: best.y });
    }
    return rows;
  };
};

function judge(rows) {
  const bad = [];
  for (const r of rows) {
    if (r.skip) continue;
    const dy = r.dy;
    if (r.dir === 'down' && !(dy > 0.5)) bad.push(r.s + '（说降，线上抬 ' + dy.toFixed(1) + 'px）');
    if (r.dir === 'up' && !(dy < -0.5)) bad.push(r.s + '（说升，线在下走 ' + dy.toFixed(1) + 'px）');
    if (r.dir === 'flat' && Math.abs(dy) > 6) bad.push(r.s + '（说平，线走了 ' + dy.toFixed(1) + 'px）');
  }
  return bad;
}

(async () => {
  const browser = await chromium.launch(launchOpts());
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 900 } });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));

  /* ---------- 一、产物里的题图（M0—M2） ---------- */
  await page.goto(FILE + '#m0');
  await page.waitForTimeout(300);
  const prod = await page.evaluate(src => {
    const scan = eval('(' + src + ')')();
    const out = [];
    for (const m of SYS.modules) for (const a of m.atoms) for (const it of a.items) {
      if (!it.fig) continue;
      const svg = new DOMParser().parseFromString(it.fig, 'text/html').querySelector('svg');
      if (!svg) continue;
      const rows = scan(svg);
      if (rows.length) out.push({ id: it.id, rows });
    }
    return out;
  }, SCAN.toString());

  sec('A 组 · 产物里每张题图，方向词与折线同向');
  let checked = 0, skipped = 0;
  const all = [];
  for (const f of prod) {
    for (const r of f.rows) { if (r.skip) skipped++; else { checked++; all.push(Object.assign({ id: f.id }, r)); } }
    const bad = judge(f.rows);
    if (bad.length) console.log('   ' + f.id + ' → ' + bad.join('；'));
  }
  ok('机械可判的方向词都查过了（' + checked + ' 条，另 ' + skipped + ' 条留给人工）', checked >= 1, checked);
  ok('没有「标签说降、线在升」这类打架', judge(all).length === 0, judge(all).join('；'));

  sec('B 组 · S-01 / Q4 两图逐条对过（这轮修的题）');
  const s01 = prod.find(f => f.id === 'S-01 / Q4');
  ok('这张图能扫到', !!s01);
  const dir = (s01 ? s01.rows : []).find(r => r.s === '持续下降');
  ok('右图标了「持续下降」', !!dir);
  ok('右图曲线确实在往下走', !!dir && !dir.skip && dir.dy > 0, dir ? JSON.stringify(dir) : '');
  ok('「持续下降」四个字落在曲线的上方', !!dir && !dir.skip && dir.labelY < dir.curveY - 6,
     dir ? 'labelY ' + dir.labelY + ' / 曲线 ' + Math.round(dir.curveY) : '');
  const s01geo = await page.evaluate(() => {
    const it = MAIN.find(x => x.id === 'S-01 / Q4') ||
      (function () { for (const m of SYS.modules) for (const a of m.atoms) for (const x of a.items) if (x.id === 'S-01 / Q4') return x; })();
    return it ? it.id : null;
  });
  const geo = await page.evaluate(() => {
    let fig = null;
    for (const m of SYS.modules) for (const a of m.atoms) for (const it of a.items) if (it.id === 'S-01 / Q4') fig = it.fig;
    const svg = new DOMParser().parseFromString(fig, 'text/html').querySelector('svg');
    const lines = [];
    for (const p of svg.querySelectorAll('path')) {
      const d = p.getAttribute('d') || '';
      if (!/^M/.test(d.trim())) continue;
      const nums = (d.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
      const pts = []; for (let i = 0; i + 1 < nums.length; i += 2) pts.push([nums[i], nums[i + 1]]);
      if (pts.length >= 3) lines.push(pts);
    }
    return { n: lines.length, left: lines[0], right: lines[1] };
  });
  ok('两栏各一条折线', geo.n === 2, geo.n);
  ok('左图「先降后回」——先掉下去，回到起点附近（终点与起点相差 ≤8px）',
     !!geo.left && (geo.left[1][1] > geo.left[0][1] + 4) &&
     Math.abs(geo.left[geo.left.length - 1][1] - geo.left[0][1]) <= 8,
     geo.left ? JSON.stringify(geo.left) : '');
  ok('右图单调往下，中途不回头',
     !!geo.right && geo.right.every((p, i) => i === 0 || p[1] >= geo.right[i - 1][1] - 0.5),
     geo.right ? JSON.stringify(geo.right) : '');

  sec('C 组 · 母本里的样题图（含还没接进产物的 M3）');
  await page.goto(DOC);
  await page.waitForTimeout(400);
  const docRes = await page.evaluate(src => {
    const scan = eval('(' + src + ')')();
    const out = [];
    for (const box of document.querySelectorAll('.fig')) {
      const svg = box.querySelector('svg');
      if (!svg) continue;
      const q = box.closest('.q');
      const qid = q && q.querySelector('.qid') ? q.querySelector('.qid').textContent.trim() : '（无编号）';
      const rows = scan(svg);
      if (rows.length) out.push({ id: qid, rows });
    }
    return out;
  }, SCAN.toString());
  let c2 = 0, s2 = 0;
  const all2 = [];
  for (const f of docRes) {
    for (const r of f.rows) { if (r.skip) s2++; else { c2++; all2.push(Object.assign({ id: f.id }, r)); } }
    const bad = judge(f.rows);
    if (bad.length) console.log('   ' + f.id + ' → ' + bad.join('；'));
  }
  ok('母本图也扫了（' + c2 + ' 条可判，另 ' + s2 + ' 条跳过）', c2 >= 1, c2);
  ok('母本没有同类打架', judge(all2).length === 0, judge(all2).join('；'));

  ok('页面无报错', errs.length === 0, errs.join(' | '));

  console.log('\n===== ' + pass + ' PASS / ' + fail + ' FAIL =====');
  await browser.close();
  process.exit(fail ? 1 : 0);
})();
