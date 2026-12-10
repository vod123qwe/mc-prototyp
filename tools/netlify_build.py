"""Build the Netlify copy of the prototype (Jarek, 10.12): the same files, plus a light password gate.

- the root (/) shows gate.html; every other page first checks that the gate was passed in this browser, otherwise it goes to the gate;
- the password itself is not here, only its hash (cyrb53, seed 27), the same one gate.html checks;
- robots: nothing is indexed.
Usage: python tools/netlify_build.py <out-dir>   then   npx netlify-cli deploy --dir <out-dir> --site <site id>
Not real security: the files can still be fetched directly. It only keeps the link from being opened by chance.
"""
import re, shutil, sys
from pathlib import Path

SRC = Path(__file__).resolve().parent.parent
OUT = Path(sys.argv[1]).resolve()
HASH = re.search(r"var HASH = '([0-9a-z]+)';", (SRC / 'gate.html').read_text(encoding='utf-8')).group(1)
SKIP = {'.git', 'tools', 'node_modules', '.netlify'}

if OUT.exists():
    shutil.rmtree(OUT)
shutil.copytree(SRC, OUT, ignore=lambda d, names: [n for n in names if n in SKIP or n.endswith('.py')])

GUARD = ("<script>/* the shared copy sits behind a light gate (see gate.html) */(function(){try{if(localStorage.getItem('bc-gate')!=='%s')"
         "location.replace('/gate.html?next='+encodeURIComponent(location.pathname+location.search));}catch(e){}})();</script>") % HASH
for page in OUT.glob('*.html'):
    if page.name == 'gate.html':
        continue
    html = page.read_text(encoding='utf-8')
    html = re.sub(r'(<head[^>]*>)', r'\1\n' + GUARD.replace('\\', '\\\\'), html, count=1)
    page.write_text(html, encoding='utf-8')

(OUT / '_redirects').write_text('/  /gate.html  200!\n', encoding='utf-8')   # forced: index.html exists, a plain 200 would be shadowed
(OUT / 'robots.txt').write_text('User-agent: *\nDisallow: /\n', encoding='utf-8')
(OUT / '_headers').write_text('/*\n  X-Robots-Tag: noindex, nofollow\n', encoding='utf-8')
print('built', OUT, 'pages guarded:', len([p for p in OUT.glob('*.html') if p.name != 'gate.html']))
