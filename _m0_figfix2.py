# -*- coding: utf-8 -*-
"""S-01 / Q4 的两图对照：右图标签写「持续下降」，曲线却是往上走的。

    纵轴是投诉率，画布上「往下」才是「降」。原图右栏五个点 y 从 74 到 40，
    一路上抬 = 投诉率一路上升，与标签、与讲解（换考核后结果才真的改）全都反着。
    左栏同样有问题：标的是「先降后回」，终点却停在 60（比起点 74 高），
    读成「降回去之后比原来更差」，与讲解里「行为又回到老样子」不符。

    修法：左右都按同一把尺子重画——0‰ 在 y=150，5.2‰ 在 y=74，每 ‰ 约 14.6px。
    左：5.2 → 4.2 → 4.8 → 5.2 → 5.3（先降后回，末点只比原值高一点点）
    右：5.2 → 4.2 → 3.4 → 2.6 → 1.9（持续下降，每段都往下）
    标签「持续下降」从 y=66 挪到 y=80，避开下行的曲线。

用法：python _m0_figfix2.py   （可重跑，已修过就跳过）
"""
import json, io, os

BASE = os.path.dirname(os.path.abspath(__file__))

OLD_L = 'M24,74 L64,92 L104,72 L144,60 L200,64'
OLD_R = 'M244,74 L284,70 L324,52 L364,44 L420,40'
OLD_LB = '<text x="330" y="66" fill="#3D4844" font-size="10">持续下降</text>'
NEW_L = 'M24,74 L64,88 L104,80 L144,74 L200,72'
NEW_R = 'M244,74 L284,86 L324,94 L364,102 L420,110'
NEW_LB = '<text x="330" y="80" fill="#3D4844" font-size="10">持续下降</text>'


def patch(svg):
    """返回 (新 svg, 是否改过)。老的已经不在、新的已经在 → 视为已修。"""
    if NEW_L in svg and NEW_R in svg and NEW_LB in svg:
        return svg, False
    for o in (OLD_L, OLD_R, OLD_LB):
        if o not in svg:
            raise SystemExit('图纸跟预期不一致，找不到：' + o[:40])
    svg = svg.replace(OLD_L, NEW_L).replace(OLD_R, NEW_R).replace(OLD_LB, NEW_LB)
    return svg, True


# ---------- 题库 JSON ----------
p = os.path.join(BASE, '系统思维题库数据.json')
d = json.load(io.open(p, encoding='utf-8'))
n = 0
for it in d['items']:
    if it.get('id') == 'S-01 / Q4':
        it['figHtml'], ch = patch(it['figHtml'])
        n += 1 if ch else 0
json.dump(d, io.open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('题库：改 %d 张（S-01 / Q4）' % n)

# ---------- 母本 ----------
p = os.path.join(BASE, '系统思维P0知识点与样题.html')
h = io.open(p, encoding='utf-8').read()
pos = h.find('<span class="qid">S-01 / Q4</span>')
if pos < 0:
    raise SystemExit('母本里找不到 S-01 / Q4')
a = h.find('<div class="fig">', pos)
b = h.find('</div>', a) + len('</div>')
block = h[a:b]
new_block, ch = patch(block)
h = h[:a] + new_block + h[b:]
io.open(p, 'w', encoding='utf-8').write(h)
print('母本：%s' % ('改 1 张' if ch else '已是最新'))
