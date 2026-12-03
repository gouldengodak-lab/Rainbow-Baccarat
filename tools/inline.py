# Make a single self-contained index.html (styles, code and pictures all inside), like the site used to be.
# Usage: python3 tools/inline.py index.html   (reads the page template src/index.html; run automatically by tools/build.mjs)
# Why: iPhones crashed loading the page with styles and pictures as separate files; the single file works.
import re, base64, sys, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def data_url(path):
    p = os.path.join(root, path.lstrip('/')); ext = p.rsplit('.', 1)[1]
    mime = {'webp': 'image/webp', 'svg': 'image/svg+xml', 'png': 'image/png'}[ext]
    return 'data:' + mime + ';base64,' + base64.b64encode(open(p, 'rb').read()).decode()
def inline_assets(text):
    return re.sub(r"/assets/(?!cards/)[\w\-]+\.(?:webp|svg|png)", lambda m: data_url(m.group(0)), text)   # card files stay separate (they load later, one by one)
h = open(os.path.join(root, 'src/index.html'), encoding='utf-8').read()
css = open(os.path.join(root, 'css/game.css'), encoding='utf-8').read()
h = h.replace('<link rel="stylesheet" href="/css/game.css">', '<style>\n' + inline_assets(css) + '\n</style>')
for f in ['protect', 'menu', 'table3d', 'game']:
    js = open(os.path.join(root, 'js/' + f + '.js'), encoding='utf-8').read()
    h = h.replace('<script src="/js/' + f + '.js"></script>', '<script>' + inline_assets(js) + '</script>')
h = inline_assets(h)
open(sys.argv[1], 'w', encoding='utf-8').write(h)
print(sys.argv[1], len(h))
