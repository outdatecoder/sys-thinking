/* 系统思维工作台 · 安全专项（P0 最小安全测试层）
   对应审查报告 P0：把"安全测试真正接入"落成可执行的负向用例。
   A 组 路由注入：恶意 location.hash 不产生注入节点、不抛错
   B 组 数据完整性：畸形/恶意导入 JSON、恶意 localStorage 不反射、不崩溃
   C 组 供应链：产物零外链资源（除 svg 命名空间 / data:）
   D 组 CSP 就绪：页面无内联事件处理器属性（default-src 'self' 不会误伤）
   用法：node _test_sec.js
   前置：需 playwright + Edge（与 _test_*.js 同环境）。本文件只做语法与逻辑设计，
        实际执行由用户在已装 playwright 的环境运行；审查沙箱不装依赖、不联网。
*/
const { chromium } = require('playwright');
// 浏览器通道：本机默认用 Edge；换机器或 CI 时设 PW_CHANNEL=chromium 走 playwright 自带浏览器
const PW_CHANNEL = process.env.PW_CHANNEL || 'msedge';
const launchOpts = () => (PW_CHANNEL === 'chromium' ? { headless: true } : { channel: PW_CHANNEL, headless: true });
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const DIR = __dirname;
const FILE = pathToFileURL(path.join(DIR, '系统思维工作台.html')).href;

let pass = 0, fail = 0;
const errs = [];
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  PASS ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  ← ' + extra : '')); }
}
function sec(t) { console.log('\n== ' + t); }

const MAL_IMG = '<img src=x onerror=alert(1)>';
const MAL_SCRIPT = '<script>alert(1)<\/script>';

(async () => {
  /* ---------------- C 组：静态供应链（node 即可，无需浏览器） ---------------- */
  sec('C 组 · 产物零外链资源');
  const prodHtml = fs.readFileSync(path.join(DIR, '系统思维工作台.html'), 'utf8');
  ok('产物没有任何外链资源 (src|href)="https?:',
     !/(?:src|href)\s*=\s*["']https?:/i.test(prodHtml));
  ok('允许的 svg 命名空间存在（不是误杀校验）',
     prodHtml.indexOf('http://www.w3.org/2000/svg') > 0);

  /* ---------------- A 组 + B 组 + D 组：浏览器端 ---------------- */
  const browser = await chromium.launch(launchOpts());
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 780 } });
  const page = await ctx.newPage();
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  page.on('dialog', d => d.accept());

  /* ---- A 组：恶意 location.hash ---- */
  sec('A 组 · 恶意 location.hash 路由注入');

  // A1: 链接里带恶意片段（真实攻击向量：钓鱼链接）
  await page.goto(FILE);
  await page.evaluate(() => localStorage.clear());
  await page.goto(FILE + '#' + encodeURIComponent(MAL_IMG));
  ok('恶意 <img onerror> 片段没有变成真实 DOM 节点',
     await page.evaluate(() => document.querySelector('img[onerror]') === null));
  ok('哈希里没有注入出 <script>alert(1)</script>',
     await page.evaluate(() =>
       !Array.from(document.scripts).some(s => (s.textContent || '').includes('alert(1)'))));

  // A2: 模块段后挂恶意脚本片段 m0/<script>...（走白名单路由，应回落首页）
  await page.evaluate(() => localStorage.clear());
  await page.goto(FILE + '#m0/' + encodeURIComponent(MAL_SCRIPT));
  ok('m0/ 后挂 <script> 不注入、回落首页',
     await page.evaluate(() =>
       (document.querySelector('.hero, .hero2') !== null) &&
       !Array.from(document.scripts).some(s => (s.textContent || '').includes('alert(1)'))));

  // A3: 载入后再改写哈希（hashchange 触发 route）
  await page.evaluate(() => localStorage.clear());
  await page.goto(FILE);
  await page.evaluate(() => { try { location.hash = '<img src=x onerror=alert(1)>'; } catch (e) {} });
  await page.waitForTimeout(120);
  ok('运行时改写哈希为恶意串不注入',
     await page.evaluate(() => document.querySelector('img[onerror]') === null));

  // A4: 恶意哈希整轮无 JS 报错
  ok('恶意哈希轮次无 pageerror / console error', errs.length === 0, errs.join(' | '));

  /* ---- B 组：数据完整性（导入 + 持久化） ---- */
  sec('B 组 · 畸形/恶意数据不反射、不崩溃');

  // B1: 通过导入入口吃进恶意但合法 JSON（含 HTML 载荷字段）
  await page.evaluate(() => localStorage.clear());
  await page.goto(FILE);
  await page.reload();
  const b1base = errs.length;
  const importMal = JSON.stringify({ v: 2, evil: MAL_IMG, mods: {} });
  await page.evaluate((t) => { try { window.applyImport(t); } catch (e) {} }, importMal);
  ok('恶意导入 JSON 不把载荷反射成 DOM 节点',
     await page.evaluate(() => document.querySelector('img[onerror]') === null));
  ok('恶意导入 JSON 不抛未捕获异常', errs.length === b1base, errs.slice(b1base).join(' | '));

  // B2: 畸形导入 JSON（非法 JSON）被应用层 try/catch 吞掉
  const b2base = errs.length;
  await page.evaluate(() => { try { window.applyImport('{ this is not json '); } catch (e) {} });
  ok('畸形导入 JSON 不崩溃（应用已容错）', errs.length === b2base, errs.slice(b2base).join(' | '));

  // B3: 恶意 localStorage（非法 JSON）载入不崩溃
  const b3base = errs.length;
  await page.evaluate(() => { try { localStorage.setItem('sysWb_v2', MAL_IMG); } catch (e) {} });
  await page.reload();
  ok('非法 JSON 的 localStorage 不抛未捕获异常（loadSave 已容错）',
     errs.length === b3base, errs.slice(b3base).join(' | '));
  ok('非法 localStorage 不渲染出注入节点',
     await page.evaluate(() => document.querySelector('img[onerror]') === null));

  // B4: 合法但含载荷的 localStorage（额外字段）不反射
  const b4base = errs.length;
  await page.evaluate(() => {
    try { localStorage.setItem('sysWb_v2', JSON.stringify({ v: 2, evil: MAL_IMG })); } catch (e) {}
  });
  await page.reload();
  ok('含载荷字段的合法 localStorage 不反射成 DOM',
     await page.evaluate(() => document.querySelector('img[onerror]') === null));
  ok('合法带载荷 localStorage 无未捕获异常', errs.length === b4base, errs.slice(b4base).join(' | '));

  ok('数据完整性轮次无 pageerror / console error', errs.length === 0, errs.join(' | '));

  /* ---- D 组：CSP 就绪 ---- */
  sec('D 组 · CSP 就绪（内联事件处理器属性）');
  await page.evaluate(() => localStorage.clear());
  await page.goto(FILE);
  ok('页面无内联事件处理器属性（onclick/onerror/onload…）— default-src \'self\' 不会误伤',
     await page.evaluate(() =>
       document.querySelectorAll(
         '[onclick],[onerror],[onload],[onmouseover],[onsubmit],[onchange],[oninput]'
       ).length === 0));

  // P1 闭环：CSP meta 必须存在且关键指令齐备（file:// 与 https 都应生效）
  const csp = await page.evaluate(() => {
    const m = document.querySelector('meta[http-equiv="Content-Security-Policy"]');
    return m ? m.getAttribute('content') : '';
  });
  ok('部署产物含 CSP meta', csp.length > 0, csp || '未找到 CSP meta');
  ok('CSP 含 default-src \'self\'（P1 验收硬指标）',
     /default-src\s+'self'/.test(csp), csp);
  ok('CSP 放行内联脚本/样式（单文件架构必须，否则白屏）',
     /script-src[^;]*'unsafe-inline'/.test(csp) && /style-src[^;]*'unsafe-inline'/.test(csp), csp);
  ok('CSP 含 object-src \'none\' 与 base-uri \'none\'（纵深防御）',
     /object-src\s+'none'/.test(csp) && /base-uri\s+'none'/.test(csp), csp);

  sec('控制台');
  ok('整轮无 JS 报错', errs.length === 0, errs.join(' | '));

  console.log('\n===== ' + pass + ' PASS / ' + fail + ' FAIL =====');
  await browser.close();
  process.exit(fail ? 1 : 0);
})();
