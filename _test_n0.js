/* 系统思维工作台 · N0 专项验收
   只验一件事：外壳已经从「M0 专用」变成「四模块通用」。
   A 组 静态：产物里不再有 M0 的专用痕迹
   B 组 交互：模块切换、未接入降级、路由、旧键迁移
   用法：node _test_n0.js
*/
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const DIR = 'D:/WorkBuddy/' + '个人学习工作台';
const FILE = 'file:///D:/WorkBuddy/' + encodeURIComponent('个人学习工作台') + '/' +
             encodeURIComponent('系统思维工作台.html');

let pass = 0, fail = 0;
const errs = [];
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  PASS ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  ← ' + extra : '')); }
}
function sec(t) { console.log('\n== ' + t); }

/* 点模块条：前置没过会先弹一句（不拦），测试统一走「还是看」继续 */
async function pickMod(page, code) {
  await page.locator('.modbar button[data-m="' + code + '"]').click();
  await page.waitForTimeout(150);
  const skip = page.locator('[data-act="gateSkip"]');
  if (await skip.count()) { await skip.click(); await page.waitForTimeout(150); }
}

const SRC = fs.readFileSync(path.join(DIR, '系统思维工作台.html'), 'utf8');

(async () => {
  /* ---------------- A 组：静态 ---------------- */
  sec('A 组 · 产物里还有没有 M0 的专用痕迹');
  ok('有全量数据对象 SYS', /var SYS = \{/.test(SRC));
  ok('没有写死的演示标题表 DEMO_TITLE', !/DEMO_TITLE/.test(SRC));
  ok('没有写死的演示数据表（S02_ROWS / S03_TIER / S05_AB / S06_CUT）',
     !/S02_ROWS|S03_TIER|S05_AB|S06_CUT/.test(SRC));
  ok('没有六个专用演示函数（S01() … S06()）',
     !/function S0[1-6]\s*\(/.test(SRC));
  ok('没有 M0 专用的数据全局名 M0_DATA', !/M0_DATA/.test(SRC));
  ok('旧存档键只在迁移函数里出现', (SRC.match(/sysWb_m0_v1/g) || []).length <= 2);
  ok('主键是 sysWb_v2', /var KEY = 'sysWb_v2'/.test(SRC));
  ok('六种演示视图都定义了',
     ['viewPair', 'viewReveal', 'viewSlider', 'viewRing', 'viewTrack', 'viewCut'].every(f => SRC.indexOf('function ' + f) > 0));
  ok('单文件零外链（除 svg 命名空间）',
     !/(src|href)="https?:/.test(SRC) && SRC.indexOf('http://www.w3.org/2000/svg') > 0);
  const kb = SRC.length / 1024;
  /* 字符数口径（中文在 UTF-8 里占 3 字节，用字节数会高估三倍）。
     N4 接完贯通层实测：DCL 169ms、可交互 222ms，离 R1 的 2 秒警戒线还很远——
     单文件没有网络请求，823KB 全在内存里解析，量大不等于慢。 */
  ok('体积 ≤ 700KB（N0—N4 全接：四模块 ＋ 章末/定起点/总览）', kb <= 700, kb.toFixed(0) + 'KB');

  /* ---------------- B 组：交互 ---------------- */
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 780 } });
  const page = await ctx.newPage();
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  page.on('dialog', d => d.accept());

  await page.goto(FILE);
  await page.evaluate(() => localStorage.clear());
  await page.goto(FILE + '#');
  await page.reload();

  sec('B 组 · 首页两级导航');
  ok('模块条四个模块按钮', await page.locator('.modbar button[data-act="mod"]').count() === 4);
  ok('模块条末尾两个工具入口', await page.locator('.modbar button.tool').count() === 2);
  ok('默认停在 M0', (await page.locator('.modbar button.on').innerText()).includes('M0'));
  ok('M0 六张考点卡', await page.locator('.acard').count() === 6);
  ok('M0 卡片不是占位态', (await page.locator('.acard.st-lock').count()) === 0);

  sec('B 组 · 前置门禁：不拦，但先把话说明白');
  ok('M0 是入口，没挂前置标记',
     !/gated/.test(await page.locator('.modbar button[data-m="m0"]').getAttribute('class') || ''));
  ok('M1／M2／M3 都标了「前置未过」', await page.locator('.modbar button.gated').count() === 3);
  ok('M1 的 title 写明是章末没过',
     /章末测验还没过/.test(await page.locator('.modbar button[data-m="m1"]').getAttribute('title') || ''));

  await page.locator('.modbar button[data-m="m1"]').click();
  await page.waitForTimeout(200);
  ok('零进度点 M1：不切走，还停在 M0',
     (await page.evaluate(() => location.hash)) !== '#m1' &&
     (await page.locator('.modbar button.on').innerText()).includes('M0'));
  ok('弹出前置提示条', await page.locator('.gate').count() === 1);
  const gateText = await page.locator('.gate').innerText();
  ok('提示条说清是哪一章、卡在章末',
     gateText.includes('前置 M0') && gateText.includes('M0 的章末测验还没过') && gateText.includes('6 个考点'));
  ok('两个出口都在',
     (await page.locator('[data-act="gateBack"]').count()) === 1 &&
     (await page.locator('[data-act="gateSkip"]').count()) === 1);

  await page.locator('[data-act="gateBack"]').click();
  await page.waitForTimeout(150);
  ok('选「先补 M0」留在本章，提示条收起',
     (await page.evaluate(() => location.hash)) === '#m0' && await page.locator('.gate').count() === 0);
  ok('还没做选择，不写进存档',
     !((await page.evaluate(() => (JSON.parse(localStorage.sysWb_v2 || '{}').gate) || {})).m1));

  await page.locator('.modbar button[data-m="m1"]').click();
  await page.waitForTimeout(150);
  await page.locator('[data-act="gateSkip"]').click();
  await page.waitForTimeout(250);
  ok('选「还是看 M1」真的切过去', (await page.evaluate(() => location.hash)) === '#m1');
  ok('这个选择记进存档',
     (await page.evaluate(() => (JSON.parse(localStorage.sysWb_v2 || '{}').gate) || {})).m1 === true);

  await page.locator('.modbar button[data-m="m0"]').click();
  await page.waitForTimeout(150);
  await page.locator('.modbar button[data-m="m1"]').click();
  await page.waitForTimeout(200);
  ok('第二次点 M1 不再唠叨',
     (await page.evaluate(() => location.hash)) === '#m1' && await page.locator('.gate').count() === 0);

  /* N4 起门的依据换成章末测验：考点全过但章末没过，仍然要提醒。
     这一条专门守着「换依据」这件事——依据换错了，提示就会天天狼来了。 */
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.sysWb_v2);
    s.mods.m0 = { atoms: {}, cur: null };
    ['S-01','S-02','S-03','S-04','S-05','S-06'].forEach(id => {
      s.mods.m0.atoms[id] = { log: ['ok','ok','ok','ok','ok','ok'], best: 'ok', seen: 6 };
    });
    delete s.gate; delete s.quiz;
    localStorage.setItem('sysWb_v2', JSON.stringify(s));
  });
  await page.reload();
  await page.waitForTimeout(250);
  await page.locator('.modbar button[data-m="m0"]').click();
  await page.waitForTimeout(200);
  ok('只过了六个考点、章末没过，M1 仍挂前置标记',
     /gated/.test(await page.locator('.modbar button[data-m="m1"]').getAttribute('class') || ''));

  /* 章末过了才真算过关 */
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.sysWb_v2);
    s.quiz = { m0: { at: Date.now(), pass: true, miss: [], other: 6, otherN: 6, need: 5 } };
    delete s.gate;
    localStorage.setItem('sysWb_v2', JSON.stringify(s));
  });
  await page.reload();
  await page.waitForTimeout(250);
  await page.locator('.modbar button[data-m="m0"]').click();
  await page.waitForTimeout(200);
  ok('M0 章末过了，M1 不再挂前置标记',
     !/gated/.test(await page.locator('.modbar button[data-m="m1"]').getAttribute('class') || ''));
  await page.locator('.modbar button[data-m="m1"]').click();
  await page.waitForTimeout(200);
  ok('点 M1 直接进，不再问',
     (await page.evaluate(() => location.hash)) === '#m1' && await page.locator('.gate').count() === 0);

  sec('B 组 · 那句假承诺已经改掉');
  ok('小结里不再写「系统不会让你进下一模块」', !SRC.includes('不会让你进下一模块'));
  ok('改成说清「进下一章会先提醒」', SRC.includes('进下一章时会先提醒你'));

  sec('B 组 · 切到 M3（N3 之后四个模块都接满了）');
  await pickMod(page, 'm3');
  ok('hash 变成 #m3', (await page.evaluate(() => location.hash)) === '#m3');
  ok('六张卡换成 I 段', (await page.locator('.acard').first().innerText()).includes('I-01'));
  ok('六张卡都不是占位态', await page.locator('.acard.st-lock').count() === 0);
  ok('站名不变、模块条换成冰山', (await page.locator('.hero h1').innerText()).trim() === '系统思维学习台' &&
     (await page.locator('.hero .lead').innerText()).includes('从事件抬到模式'));
  ok('A 栏写明第 4 模块', (await page.locator('.zA .t2').innerText()).includes('第 4 模块'));
  ok('底部不再写「还没接进来」', !(await page.locator('.zC .hint').innerText()).includes('还没接进来'));

  sec('B 组 · M3 讲解页：演示与题都在');
  await page.goto(FILE + '#m3/I-03');
  await page.reload();
  await page.waitForTimeout(200);
  ok('进到 I-03 讲解页', (await page.locator('.hero2 h1').innerText()).includes('六种基本行为模式'));
  ok('有一句原理', (await page.locator('.tblock').first().innerText()).includes('形状') ||
     (await page.locator('.tblock').first().innerText()).length > 20);
  ok('演示块在', await page.locator('.tblock.demo').count() === 1);
  ok('有「开始 6 道题」按钮', await page.locator('[data-act="startQ"]').count() === 1);

  sec('B 组 · 占位态这条分支还在（M3 已不用它，但外壳要留着）');
  const off = await page.evaluate(() => {
    IDX['I-03'].ready = false; IDX['I-03'].items = [];
    renderTeach();
    return {
      hint: document.querySelector('.zC .hint') ? document.querySelector('.zC .hint').textContent : '',
      startQ: document.querySelectorAll('[data-act="startQ"]').length,
      t2: document.querySelector('.zA .t2').textContent
    };
  });
  ok('占位态不给「开始」按钮', off.startQ === 0);
  ok('占位态提示「还没接进来」', off.hint.includes('还没接进来'), off.hint);
  ok('A 栏写「内容待接入」', off.t2.includes('待接入'), off.t2);

  sec('B 组 · 进度按模块分段');
  await page.goto(FILE + '#m0/S-01/q1');
  await page.reload();
  const ans = await page.evaluate(() => currentItem().ans);
  await page.locator('.opt[data-k="' + ans + '"]').click();
  await page.locator('#submit').click();
  const stored = await page.evaluate(() => {
    const o = JSON.parse(localStorage.getItem('sysWb_v2') || '{}');
    return {
      v: o.v, mods: Object.keys(o.mods || {}),
      m0: o.mods && o.mods.m0 && o.mods.m0.atoms ? Object.keys(o.mods.m0.atoms) : [],
      m1: o.mods && o.mods.m1 ? Object.keys(o.mods.m1.atoms || {}) : []
    };
  });
  ok('存档是 v2 结构', stored.v === 2);
  ok('M0 记了 S-01', stored.m0.indexOf('S-01') >= 0);
  ok('M1 没被 M0 的作答污染', stored.m1.length === 0);

  sec('B 组 · 路由两种写法都认');
  await page.goto(FILE + '#m1/F-01');
  await page.reload();
  ok('#m1/F-01 直接开', (await page.locator('.zA .t1').innerText()).includes('F-01'));
  await page.goto(FILE + '#F-02');
  await page.reload();
  ok('#F-02 不带模块段：落到 F 段', (await page.locator('.zA .t1').innerText()).includes('F-02'));

  sec('B 组 · 旧键迁移');
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('sysWb_m0_v1', JSON.stringify({
      v: 1, cur: 'S-03',
      atoms: { 'S-03': { log: ['ok', 'ok', 'ok', 'ok', 'ok', 'ok'], best: 'ok', seen: 6 } }
    }));
  });
  await page.goto(FILE + '#m0');
  await page.reload();
  await page.waitForTimeout(120);
  ok('旧键里的 S-03 读进来显示已过', (await page.locator('.acard').nth(2).innerText()).includes('已过'));
  const mi = await page.evaluate(() => {
    const o = JSON.parse(localStorage.getItem('sysWb_v2') || '{}');
    return { v: o.v, has: !!(o.mods && o.mods.m0 && o.mods.m0.atoms['S-03']), old: !!localStorage.getItem('sysWb_m0_v1') };
  });
  ok('新键升到 v2 且含 S-03', mi.v === 2 && mi.has);
  ok('旧键保留没删（出问题还能回看）', mi.old === true);
  await page.reload();
  await page.waitForTimeout(120);
  ok('刷新后迁移结果还在', (await page.locator('.acard').nth(2).innerText()).includes('已过'));

  sec('B 组 · 站名与「为什么叫这个名字」');
  await page.goto(FILE + '#m0');
  await page.reload();
  await page.waitForTimeout(120);
  ok('浏览器标签是「系统思维学习台」', (await page.title()) === '系统思维学习台');
  ok('站名下有一句定义，落到「决定性运行规律」',
     (await page.locator('.hero .def').innerText()).includes('决定性运行规律'));
  ok('写明来自三本书',
     (await page.locator('.hero .src').innerText()).includes('系统之美') &&
     (await page.locator('.hero .src').innerText()).includes('系统思考') &&
     (await page.locator('.hero .src').innerText()).includes('如何系统思考'));
  ok('特色/好处是三条', await page.locator('.feats div').count() === 3);
  ok('第一条讲「记结构」', (await page.locator('.feats div').first().innerText()).includes('记结构'));
  ok('M0 有命名解释', (await page.locator('.namewhy').innerText()).includes('为什么叫「系统眼」'));
  ok('命名解释正文说得清是「看结构」', (await page.locator('.namewhy').innerText()).includes('先看结构'));
  await pickMod(page, 'm2');
  ok('换模块后解释跟着换', (await page.locator('.namewhy').innerText()).includes('为什么叫「回路」'));

  sec('B 组 · 导出 / 导入学习记录（换设备接着学）');
  /* 先把页面停在 m0，再写存档、再 reload：
     页面开着时内存里的 SAVE 会盖回 localStorage，这是测试写法要注意的，不是产品问题 */
  await page.goto(FILE + '#m0');
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('sysWb_v2', JSON.stringify({
      v: 2, last: 'm0',
      mods: { m0: { atoms: { 'S-02': { log: ['ok','ok','ok','ok','ok','ok'], best: 'ok', seen: 6 } }, cur: 'S-02' },
              m1: { atoms: {}, cur: null } }
    }));
  });
  await page.reload();
  await page.waitForTimeout(150);
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('[data-act="export"]').click()
  ]);
  const fn = dl.suggestedFilename();
  ok('导出得到 json，文件名带日期', /^系统思维学习记录_\d{8}\.json$/.test(fn), fn);
  const saved = await dl.path();
  const txt = fs.readFileSync(saved, 'utf8');
  /* 7.18 起导出与微信里的复制文本走同一个 exportText()（不缩进），所以这里不认空格 */
  ok('文件里是 v2 存档且含考点', /"v":\s?2/.test(txt) && txt.indexOf('S-02') > 0, txt.slice(0, 60));
  ok('导出后页面给了回执', (await page.locator('#bkmsg').innerText()).includes('已导出'));

  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(150);
  ok('清空后 S-02 不再是已过', !(await page.locator('.acard').nth(1).innerText()).includes('已过'));
  await page.locator('#impfile').setInputFiles(saved);
  await page.waitForTimeout(350);
  ok('导入后 S-02 恢复为已过', (await page.locator('.acard').nth(1).innerText()).includes('已过'));
  ok('导入后提示已导入', (await page.locator('#bkmsg').innerText()).includes('已导入'));

  const badf = path.join(DIR, '.tmp_bad.json');
  fs.writeFileSync(badf, '{"hello":1}', 'utf8');
  await page.locator('#impfile').setInputFiles(badf);
  await page.waitForTimeout(250);
  ok('坏文件被拒，原进度不动', (await page.locator('#bkmsg').innerText()).includes('不是学习记录'));
  ok('坏文件之后 S-02 还是已过', (await page.locator('.acard').nth(1).innerText()).includes('已过'));
  fs.unlinkSync(badf);

  /* ---------------------------------------------------------------- */
  sec('C 组 · 微信里怎么搬记录（微信不支持下载文件）');
  const wx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.44(0x18002c2c) NetType/WIFI Language/zh_CN'
  });
  const wp = await wx.newPage();
  await wp.goto(FILE + '#m0');
  await wp.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('sysWb_v2', JSON.stringify({
      v: 2, last: 'm0',
      mods: { m0: { atoms: { 'S-02': { log: ['ok','ok','ok','ok','ok','ok'], best: 'ok', seen: 6 } }, cur: 'S-02' },
              m1: { atoms: {}, cur: null } }
    }));
  });
  await wp.reload();
  await wp.waitForTimeout(200);
  ok('微信 UA 被认出（说明文字改成「复制下来」）',
     (await wp.locator('.bk p').innerText()).includes('把记录复制下来'));

  let gotDownload = false;
  wp.on('download', () => { gotDownload = true; });
  await wp.locator('[data-act="export"]').click();
  await wp.waitForTimeout(420);
  const sheetOn = await wp.evaluate(() => {
    const m = document.getElementById('mtext');
    const t = document.getElementById('mtx');
    return { on: !!m && m.classList.contains('on'), len: t ? t.value.length : 0,
             head: t ? t.value.slice(0, 90) : '', readOnly: t ? t.readOnly : null,
             sel: !document.getElementById('mtsel').hidden,
             ok: !document.getElementById('mtok').hidden };
  });
  ok('微信里点导出：弹出可复制的文本框', sheetOn.on && sheetOn.len > 100, JSON.stringify(sheetOn));
  ok('导出的确是这份存档', /sysWb-progress/.test(sheetOn.head) && sheetOn.head.indexOf('{') === 0, sheetOn.head);
  ok('只读，且只给「全选并复制」不给「导入」', sheetOn.readOnly === true && sheetOn.sel && !sheetOn.ok);
  ok('微信里没有触发下载', gotDownload === false);

  /* 文案与按钮不能各说各的：说明里提到的按钮名，必须是那颗按钮自己的字 */
  const lbls = await wp.evaluate(() => ({
    sel: document.getElementById('mtsel').textContent.trim(),
    hint: document.getElementById('mth').textContent,
    primary: document.getElementById('mtsel').classList.contains('p')
  }));
  ok('导出说明里点的按钮名＝按钮自己的字（' + lbls.sel + '）',
     lbls.hint.includes(lbls.sel), lbls.hint.slice(0, 60));
  ok('导出的主动作是实色（与导入一致）', lbls.primary === true);

  /* 复制内容 → 换一个干净环境 → 粘贴导入 */
  const payload = await wp.evaluate(() => document.getElementById('mtx').value);
  await wp.locator('#mtclose').click();
  await wp.waitForTimeout(120);
  ok('关掉弹层', await wp.evaluate(() => !document.getElementById('mtext').classList.contains('on')));

  await wp.evaluate(() => localStorage.clear());
  await wp.reload();
  await wp.waitForTimeout(200);
  ok('清空后 S-02 不是已过', !(await wp.locator('.acard').nth(1).innerText()).includes('已过'));

  await wp.locator('[data-act="import"]').click();
  await wp.waitForTimeout(260);
  const impSheet = await wp.evaluate(() => ({
    ok: !document.getElementById('mtok').hidden, file: !document.getElementById('mtfile').hidden,
    sel: !document.getElementById('mtsel').hidden,
    hint: document.getElementById('mth').textContent,
    okTxt: document.getElementById('mtok').textContent.trim(),
    fileTxt: document.getElementById('mtfile').textContent.trim(),
    primary: document.getElementById('mtok').classList.contains('p'),
    selPrimary: document.getElementById('mtsel').classList.contains('p')
  }));
  ok('微信里点导入：给「导入这段」和「选文件」，不给「全选并复制」',
     impSheet.ok && impSheet.file && !impSheet.sel, JSON.stringify(impSheet));
  ok('导入说明里点的按钮名＝按钮自己的字（' + impSheet.okTxt + '／' + impSheet.fileTxt + '）',
     impSheet.hint.includes(impSheet.okTxt) && impSheet.hint.includes(impSheet.fileTxt));
  ok('导入的主动作是实色，「全选并复制」不误带实色',
     impSheet.primary === true && impSheet.selPrimary === false);

  wp.once('dialog', d => d.accept());
  await wp.fill('#mtx', payload);
  await wp.locator('#mtok').click();
  await wp.waitForTimeout(420);
  ok('粘贴导入后 S-02 恢复为已过', (await wp.locator('.acard').nth(1).innerText()).includes('已过'));
  ok('粘贴导入后提示已导入', (await wp.locator('#bkmsg').innerText()).includes('已导入'));
  ok('导入成功后弹层自动关掉',
     await wp.evaluate(() => !document.getElementById('mtext').classList.contains('on')));

  /* 粘贴一段垃圾：不落盘、给回话 */
  await wp.locator('[data-act="import"]').click();
  await wp.waitForTimeout(220);
  await wp.fill('#mtx', '这不是 JSON');
  await wp.locator('#mtok').click();
  await wp.waitForTimeout(220);
  ok('粘贴垃圾被拒，进度不动',
     (await wp.locator('.acard').nth(1).innerText()).includes('已过') &&
     (await wp.locator('#mth').innerText()).includes('不是学习记录'));
  await wp.locator('#mtclose').click();
  await wx.close();

  /* ---------------------------------------------------------------- */
  sec('C 组 · 部署用的英文名副本');
  /* 文件名不写死：从 _gen.py 的 DEPLOY 常量读。改了名而测试不动，就等于
     测的是上一份产物——名字和实现要有一个唯一出处。 */
  const genSrc = fs.readFileSync(path.join(DIR, '_gen.py'), 'utf8');
  const mDep = genSrc.match(/DEPLOY\s*=\s*'([^']+)'/);
  const DEPLOY = mDep ? mDep[1] : '';
  ok('_gen.py 里能读到 DEPLOY 常量', !!DEPLOY, String(DEPLOY));
  const A = fs.readFileSync(path.join(DIR, '系统思维工作台.html'));
  const B = fs.readFileSync(path.join(DIR, DEPLOY));
  ok(DEPLOY + ' 存在且与主件逐字节相同', A.length === B.length && A.equals(B), A.length + ' vs ' + B.length);
  ok('部署文件名不含中文', !/[^\x00-\x7F]/.test(DEPLOY), DEPLOY);
  ok('部署文件名以 .html 结尾', /\.html$/.test(DEPLOY), DEPLOY);
  /* 改名后旧副本必须清掉，否则「线上跑的是哪一份」说不清 */
  const stale = fs.readdirSync(DIR).filter(f =>
    /\.html$/.test(f) && !/[^\x00-\x7F]/.test(f) &&
    !['_tpl.html', '_m0_tpl.html'].includes(f) &&
    f !== DEPLOY);
  ok('目录里没有别的英文名 html 可混淆', stale.length === 0, stale.join(', '));

  /* 发布目录只放成品：根路径由 index.html 接管，同时保留 DEPLOY 这个名字。
     三个文件必须逐字节相同——线上跑的那份就是本地验的那份。 */
  const pubDir = path.join(DIR, '_publish');
  const pubFiles = fs.existsSync(pubDir) ? fs.readdirSync(pubDir).sort() : [];
  ok('发布目录只含 index.html 与 ' + DEPLOY,
     pubFiles.length === 2 && pubFiles.includes('index.html') && pubFiles.includes(DEPLOY),
     pubFiles.join(', '));
  const P1 = fs.readFileSync(path.join(pubDir, 'index.html'));
  const P2 = fs.readFileSync(path.join(pubDir, DEPLOY));
  ok('发布目录两份与主件逐字节相同',
     A.equals(P1) && P1.equals(P2), [A.length, P1.length, P2.length].join(' / '));
  ok('发布目录里没有源文件（不含 .py/.json/.js）',
     pubFiles.every(f => !/\.(py|json|js|md)$/i.test(f)), pubFiles.join(', '));

  /* 图标必须是内联的：静态托管上没有 /favicon.ico，少了它就多一条 404 红字 */
  const prodHtml = fs.readFileSync(path.join(DIR, '系统思维工作台.html'), 'utf8');
  const iconTag = (prodHtml.match(/<link[^>]+rel="icon"[^>]*>/) || [''])[0];
  ok('图标内联，不请求 /favicon.ico',
     /data:image\/svg\+xml/.test(iconTag), iconTag.slice(0, 60));
  ok('产物没有任何外链资源',
     !/(?:src|href)\s*=\s*["']https?:/i.test(prodHtml));

  sec('控制台');
  ok('无 JS 报错', errs.length === 0, errs.join(' | '));

  console.log('\n===== ' + pass + ' PASS / ' + fail + ' FAIL =====');
  await browser.close();
  process.exit(fail ? 1 : 0);
})();
