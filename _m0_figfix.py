# -*- coding: utf-8 -*-
"""M0 题图去偏色：四条被单独着色的曲线／边，实际都在指向答案。
统一墨色，靠位置标签判读；图注里指出答案的句子一并删掉。"""
import json, io, re, os
BASE = os.path.dirname(os.path.abspath(__file__))

S02Q1 = '''<svg viewBox="0 0 440 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="平均住院日与床位使用率两条线，三年里一条微降、一条持平">
          <g stroke="#DCD7CD" stroke-width="1.2"><line x1="42" y1="152" x2="418" y2="152"/><line x1="42" y1="152" x2="42" y2="26"/></g>
          <path d="M42,58 L117,62 L192,68 L267,72 L342,76 L418,80" stroke="#3D4844" stroke-width="2.2" fill="none"/>
          <path d="M42,44 L117,43 L192,45 L267,43 L342,44 L418,43" stroke="#3D4844" stroke-width="2.2" fill="none"/>
          <g font-family="-apple-system,'PingFang SC',sans-serif" font-size="10.5" fill="#6B7671">
            <text x="42" y="20">数值</text>
            <text x="418" y="168" text-anchor="end">三年</text>
            <text x="414" y="36" text-anchor="end" fill="#3D4844">床位使用率 97%</text>
            <text x="414" y="94" text-anchor="end" fill="#3D4844">平均住院日 7.6 天</text>
          </g>
        </svg>
        <figcaption>两条线的纵轴不是一把尺——只看形状，别比高低</figcaption>'''

S02S1 = '''<svg viewBox="0 0 440 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="体测达标率与续卡率两条线，两年里一条几乎平、一条持续上升">
          <g stroke="#DCD7CD" stroke-width="1.2"><line x1="42" y1="152" x2="418" y2="152"/><line x1="42" y1="152" x2="42" y2="26"/></g>
          <path d="M42,96 L117,94 L192,98 L267,95 L342,97 L418,95" stroke="#3D4844" stroke-width="2.2" fill="none"/>
          <path d="M42,60 L117,52 L192,48 L267,44 L342,40 L418,38" stroke="#3D4844" stroke-width="2.2" fill="none"/>
          <g font-family="-apple-system,'PingFang SC',sans-serif" font-size="10.5" fill="#6B7671">
            <text x="42" y="20">数值</text>
            <text x="418" y="168" text-anchor="end">两年</text>
            <text x="414" y="32" text-anchor="end" fill="#3D4844">续卡率 96%</text>
            <text x="414" y="112" text-anchor="end" fill="#3D4844">体测达标率 41%</text>
          </g>
        </svg>
        <figcaption>两条线的纵轴不是一把尺——只看形状，别比高低</figcaption>'''

S06Q1 = '''<svg viewBox="0 0 440 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="疫苗冷链链路，标了四条边">
          <defs>
            <marker id="s6a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 Z" fill="#6B7671"/></marker>
          </defs>
          <g stroke="#6B7671" stroke-width="1.6" fill="none">
            <path d="M116,66 L172,66" marker-end="url(#s6a)"/>
            <path d="M276,66 L332,66" marker-end="url(#s6a)"/>
            <path d="M372,104 L276,104" marker-end="url(#s6a)"/>
          </g>
          <g font-family="-apple-system,'PingFang SC',sans-serif" font-size="11.5" fill="#3D4844">
            <rect x="24" y="48" width="92" height="34" rx="6" fill="#fff" stroke="#A8A29A"/><text x="70" y="70" text-anchor="middle">疫苗供应商</text>
            <rect x="172" y="48" width="104" height="34" rx="6" fill="#fff" stroke="#A8A29A"/><text x="224" y="70" text-anchor="middle">区域冷库</text>
            <rect x="332" y="48" width="80" height="34" rx="6" fill="#fff" stroke="#A8A29A"/><text x="372" y="70" text-anchor="middle">接种门诊</text>
            <rect x="184" y="120" width="80" height="30" rx="6" fill="#F7F5F0" stroke="#A8A29A"/><text x="224" y="140" text-anchor="middle" font-size="10.5">库温表 −20℃</text>
          </g>
          <g font-family="-apple-system,'PingFang SC',sans-serif" font-size="10.5" fill="#6B7671">
            <text x="144" y="61" text-anchor="middle">① 冷链车</text>
            <text x="304" y="61" text-anchor="middle">② 疫苗箱</text>
            <text x="324" y="96" text-anchor="middle">③ 每日上报接种量</text>
            <text x="224" y="164" text-anchor="middle">④ 冷库墙上的库温表</text>
          </g>
        </svg>'''

S06S1 = '''<svg viewBox="0 0 440 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="燃气抢修流程，四条边都是虚线">
          <defs>
            <marker id="s6c" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 Z" fill="#6B7671"/></marker>
          </defs>
          <g stroke="#6B7671" stroke-width="1.6" fill="none" stroke-dasharray="5 4">
            <path d="M116,61 L170,61" marker-end="url(#s6c)"/>
            <path d="M272,61 L330,61" marker-end="url(#s6c)"/>
            <path d="M40,82 L40,126" marker-end="url(#s6c)"/>
            <path d="M224,78 L224,104 L68,104 L68,84" marker-end="url(#s6c)"/>
          </g>
          <g font-family="-apple-system,'PingFang SC',sans-serif" font-size="11.5" fill="#3D4844">
            <rect x="20" y="44" width="96" height="34" rx="6" fill="#fff" stroke="#A8A29A"/><text x="68" y="66" text-anchor="middle">调度中心</text>
            <rect x="176" y="44" width="96" height="34" rx="6" fill="#fff" stroke="#A8A29A"/><text x="224" y="66" text-anchor="middle">抢修队</text>
            <rect x="336" y="44" width="84" height="34" rx="6" fill="#fff" stroke="#A8A29A"/><text x="378" y="66" text-anchor="middle">阀门</text>
            <rect x="20" y="132" width="96" height="34" rx="6" fill="#fff" stroke="#A8A29A"/><text x="68" y="154" text-anchor="middle">小区用户</text>
          </g>
          <g font-family="-apple-system,'PingFang SC',sans-serif" font-size="10.5" fill="#6B7671">
            <text x="143" y="52" text-anchor="middle">① 派工单</text>
            <text x="301" y="52" text-anchor="middle">② 关阀指令</text>
            <text x="146" y="98" text-anchor="middle">③ 关阀确认回传</text>
            <text x="50" y="116" fill="#3D4844" font-size="10">④ 复供通知</text>
          </g>
        </svg>'''

NEW = {'S-02 / Q1': S02Q1, 'S-02 / S1': S02S1, 'S-06 / Q1': S06Q1, 'S-06 / S1': S06S1}

d = json.load(io.open(os.path.join(BASE, '系统思维题库数据.json'), encoding='utf-8'))
n = 0
for it in d['items']:
    if it['id'] in NEW:
        it['figHtml'] = NEW[it['id']]
        n += 1
json.dump(d, io.open(os.path.join(BASE, '系统思维题库数据.json'), 'w', encoding='utf-8'),
          ensure_ascii=False, indent=1)
print('json 更新', n, '张图')

# 同步母本：按 qid 定位，替换其后第一个 <div class="fig">…</div>
p = os.path.join(BASE, '系统思维P0知识点与样题.html')
h = io.open(p, encoding='utf-8').read()
m2 = 0
for qid, svg in NEW.items():
    pos = h.find('<span class="qid">%s</span>' % qid)
    if pos < 0:
        print('  ! 母本找不到', qid); continue
    a = h.find('<div class="fig">', pos)
    if a < 0:
        print('  ! 母本该题无图', qid); continue
    b = h.find('</div>', a) + len('</div>')
    h = h[:a] + '<div class="fig">\n        ' + svg + '\n      </div>' + h[b:]
    m2 += 1
io.open(p, 'w', encoding='utf-8').write(h)
print('母本更新', m2, '张图')
