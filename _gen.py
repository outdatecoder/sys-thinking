# -*- coding: utf-8 -*-
"""合成：_tpl.html + _data_all.js → 系统思维工作台.html（本地看）+ sys-think.html（部署用）
题图里的箭头用了 <marker>，定义留在母本，这里按引用逐个取回来补进产物。
"""
import io, os, re, shutil

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = '系统思维工作台.html'
# 部署用的名字：URL 里不出现中文，微信分享才不会被编码成一大串 %E7%B3%BB…
DEPLOY = 'sys-think.html'
# 旧名。改过一次名，产物目录里不能留着它，否则「线上跑的是哪一份」说不清。
DEPLOY_OLD = ['sys-thinking.html']
# 发布目录：只放成品，不放心算脚本、母本、题库 JSON。
# 根目录里有 _tpl.html、_m0_tpl.html、几个原型页，直接发布整个项目会让「入口是哪一页」说不清。
PUB = '_publish'


def defs_from_master(data_js, master_html):
    refs = set(re.findall(r'url\(#([^)]+)\)', data_js))
    h = io.open(master_html, encoding='utf-8').read()
    out = []
    for rid in sorted(refs):
        m = re.search(r'<marker[^>]*\sid="' + re.escape(rid) + r'".*?</marker>', h, re.S)
        if m:
            out.append(m.group(0))
        else:
            print('  ! 母本里找不到 marker:', rid)
    return ('<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'
            + ''.join(out) + '</defs></svg>', len(out), len(refs))


def main():
    tpl = io.open(os.path.join(BASE, '_tpl.html'), encoding='utf-8').read()
    data = io.open(os.path.join(BASE, '_data_all.js'), encoding='utf-8').read()
    defs, got, need = defs_from_master(data, os.path.join(BASE, '系统思维P0知识点与样题.html'))
    if '/*__SYS_DATA__*/' not in tpl:
        raise SystemExit('模板里没有数据占位符')
    out = tpl.replace('/*__SYS_DATA__*/', data)
    out = out.replace('<!--__SYS_DEFS__-->', defs)
    p = os.path.join(BASE, OUT)
    io.open(p, 'w', encoding='utf-8').write(out)
    # 两份逐字节相同：本地看中文名，部署上传英文名。**只由这里生成，别手改副本。**
    q = os.path.join(BASE, DEPLOY)
    shutil.copyfile(p, q)
    # 旧名字的副本要清掉：留着就会有人打开错的那一份，然后以为线上没更新
    for old in DEPLOY_OLD:
        r = os.path.join(BASE, old)
        if os.path.exists(r):
            os.remove(r)
            print('removed 旧副本', old)
    print('marker 定义 %d / 引用 %d' % (got, need))
    print('written', OUT, os.path.getsize(p), 'bytes')
    print('written', DEPLOY, os.path.getsize(q), 'bytes（部署用，与上面同一份）')

    # 发布目录：只留 index.html（根路径直接打开）和 DEPLOY（用户指定的名字）。
    # 两份都由同一份产物 copy 出来，'w' 之外不写任何内容，保证逐字节相同。
    d = os.path.join(BASE, PUB)
    if not os.path.isdir(d):
        os.makedirs(d)
    for f in os.listdir(d):
        fp = os.path.join(d, f)
        if os.path.isfile(fp):
            os.remove(fp)
    for name in ('index.html', DEPLOY):
        shutil.copyfile(p, os.path.join(d, name))
    print('published', PUB + '/', 'index.html +', DEPLOY, os.path.getsize(os.path.join(d, 'index.html')), 'bytes')


if __name__ == '__main__':
    main()
