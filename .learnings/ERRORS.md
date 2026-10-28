# ERRORS · 系统思维学习工作台

> 只记「跑起来出错 / 出错了但不报错」的。已修的标 `resolved` 并写清修法。
> 经验性结论在 `LEARNINGS.md`，这里保留现场。

---

## [ERR-20261028-001] modByCode 传小写模块键，静默返回空数组

**Logged**: 2026-10-28T09:45+08:00
**Priority**: high
**Status**: resolved
**Area**: frontend

### Error
无报错。章末测验点进去，抽到 0 道题，页面直接回首页。

### Context
- 操作：`modByCode(MOD)`，`MOD` 来自存档键为 `'m0'`，而内部只比对 `'M0'`
- 环境：单文件产物，Chrome / Edge

### Suggested Fix
入口处统一大小写（`modByCode(code.toUpperCase())`），并让调用方对空结果断言，不静默降级。

### Metadata
- Reproducible: yes
- Related Files: `_tpl.html`
- See Also: LRN-20261028-008

---

## [ERR-20261028-002] 微信 UA 请求线上页返回 403

**Logged**: 2026-10-28T09:45+08:00
**Priority**: critical
**Status**: wont_fix
**Area**: infra

### Error
```
GET https://sys-thinking.app.workbuddy.host/sys-think.html?sharecode=***
UA: ... MicroMessenger/8.0.44
→ 403
```
返回体是平台自己的引导页：「当前应用不支持在微信内打开」。

### Context
- 桌面 Edge / iPhone Safari / Android Chrome 均 200；两种微信 UA 均 403
- 1100 宽与 390 宽结果相同 → 与视口无关，是 UA 级拦截
- 拦截发生在返回 HTML 之前，页面 JS 一行未执行

### Suggested Fix
不在页面层解决。文档如实写「微信内会先看到平台引导页，复制链接到浏览器打开」；页面内的导出降级保留，供不按 UA 拦截的托管方使用。

### Metadata
- Reproducible: yes
- Related Files: `README.md`, `投稿文案.md`, 母本 7.20
- See Also: LRN-20261028-002

---

## [ERR-20261028-003] Playwright 的 innerText 读 SVG 抛错

**Logged**: 2026-10-28T09:45+08:00
**Priority**: low
**Status**: resolved
**Area**: tests

### Error
`locator.innerText: Error: Node is not an HTMLElement`

### Context
对 `<svg>` / `<text>` 取 `innerText`，SVG 元素没有该属性。

### Suggested Fix
SVG 一律用 `textContent`；需要布局信息时取 `getBBox()`。

### Metadata
- Reproducible: yes
- Related Files: 各 `_test_*.js`
- See Also: —

---

## [ERR-20261028-004] pair 视图只传 ltick 时刻度整段不出

**Logged**: 2026-10-28T09:45+08:00
**Priority**: high
**Status**: resolved
**Area**: frontend

### Error
无报错。双栏对照演示只有两条曲线，横轴一个刻度都没有。

### Context
渲染门的条件是 `if (xtick)`，而有的演示两栏时间尺度不同，只传了 `ltick`。

### Suggested Fix
门控改 `if (ltick || xtick)`。同时首刻度 `text-anchor:start`、末刻度 `end`，否则首格被 SVG 左边裁掉、两栏交界的标签叠成一团。

### Metadata
- Reproducible: yes
- Related Files: `_tpl.html`（`pair` 视图）
- See Also: LRN-20261028-013

---

## [ERR-20261028-005] 总览页脚注解释状态字，格子里却只有编号

**Logged**: 2026-10-28T09:45+08:00
**Priority**: medium
**Status**: resolved
**Area**: frontend

### Error
脚注写「□ 没开始 / ▣ 做到一半 / ■ 已过」，格子里只显示「S-01」这样的编号，用户找不到那个符号。

### Context
跨模块总览第一版，格子只放考点编号，状态信息在脚注里用文字描述。

### Suggested Fix
格子里加第二行状态字，脚注只解释这行字。**「说的和做的」第三次撞车**——设计者以为脚注是图例，学习者看到的是两张不相干的东西。

### Metadata
- Reproducible: yes
- Related Files: `_tpl.html`（总览）
- See Also: LRN-20261028-015

---

## [ERR-20261028-006] reset 不删章末成绩，重置后界面自相矛盾

**Logged**: 2026-10-28T09:45+08:00
**Priority**: high
**Status**: resolved
**Area**: frontend

### Error
点「重置本模块」后，考点全变「没开始」，但页面仍显示「章末 已过」，下一模块的门还开着。

### Context
`reset()` 只 `delete SAVE.mods[MOD]`。章末成绩存在 `SAVE.quiz[MOD]`，门禁依据 `isGated()` 读的又是它。

### Suggested Fix
`reset()` 同时 `delete SAVE.quiz[MOD]`；`SAVE.gate` 一并清。定起点 `SAVE.cold` 是历史快照，不跟着清。

### Metadata
- Reproducible: yes
- Related Files: `_tpl.html`
- See Also: LRN-20261028-005

---

## [ERR-20261028-007] 导出断言 `/"v": 2/` 因不缩进而失败

**Logged**: 2026-10-28T09:45+08:00
**Priority**: low
**Status**: resolved
**Area**: tests

### Error
断言「导出文本是 v2 格式」失败，实际导出内容是对的。

### Context
`exportText()` 用 `JSON.stringify(obj)`（无缩进），产出 `{"v":2,...}`，而断言按美化后的 `"v": 2` 写。

### Suggested Fix
正则改 `/"v":\s?2/`。**断言被测字符串时，先看一眼被测方到底怎么生成的**，别按脑内的格式写。

### Metadata
- Reproducible: yes
- Related Files: `_test_n0.js`
- See Also: LRN-20261028-004

---

## [ERR-20261028-008] 母本 CSS 被重复插入 8 份

**Logged**: 2026-10-28T09:45+08:00
**Priority**: medium
**Status**: resolved
**Area**: config

### Error
无报错。母本里 `<style>` 中出现 8 段完全相同的 `table.bstep` 规则。

### Context
`apply_html()` 每次都往里插，没有「已存在则跳过」判断；构建链跑了很多轮。

### Suggested Fix
插之前查标记字符串；幂等验收固定验四份 md5（数据层 / 产物 / 题库 JSON / 母本），加发布目录后变六份。

### Metadata
- Reproducible: yes
- Related Files: `_m0_build.py`
- See Also: LRN-20261028-012

---

## [ERR-20261028-009] 线上 `/favicon.ico` 404

**Logged**: 2026-10-28T09:45+08:00
**Priority**: low
**Status**: resolved
**Area**: infra

### Error
```
GET https://sys-thinking.app.workbuddy.host/favicon.ico 404 (Not Found)
```
控制台一条红字。本地 `file://` 打开不出现，只在静态托管暴露。

### Context
模板 head 没有 `rel="icon"`，浏览器按约定去要根目录图标。

### Suggested Fix
head 放 data URI 内联 SVG 图标；加断言「必须有内联 icon」＋「任何 `src`/`href` 不许是 `http(s):`」（排除 SVG 命名空间字符串）。

### Metadata
- Reproducible: yes
- Related Files: `_tpl.html`, `_test_n0.js`
- See Also: LRN-20261028-010

---

## [ERR-20261028-010] 字符串替换式重构漏了两个右括号，浏览器直接报错

**Logged**: 2026-10-28T09:45+08:00
**Priority**: high
**Status**: resolved
**Area**: frontend

### Error
页面白屏，控制台 `Uncaught SyntaxError: Unexpected token ')'`。

### Context
改「判分后把反馈推到眼前」这条链路时，用字符串替换批量改了 `fbInto(...)` 调用，两处替换后括号不配对。

### Suggested Fix
改完立刻用 headless 打开页面并挂 `pageerror` 监听；断言「0 条 JS 错误」应进常规验收，不能等人工发现白屏。
纯文本替换改函数调用时，改完先 `node --check` 类语法检查（产物是 HTML，可用 `new Function(scriptText)` 粗验）。

### Metadata
- Reproducible: yes
- Related Files: `_tpl.html`
- See Also: LRN-20261028-004
