"""Make the original single-file, offline browser download. Run at project root."""
import base64
import re
from pathlib import Path

source = Path('web')
out = Path('build/StudyLogz.html')
out.parent.mkdir(exist_ok=True)


def asset(name, mime):
    encoded = base64.b64encode((source / name).read_bytes()).decode('ascii')
    return f'data:{mime};base64,{encoded}'


def read(name):
    return (source / name).read_text(encoding='utf-8')


page = read('index.html')
page = page.replace('<link rel="stylesheet" href="app.css">', '<style>'+read('app.css')+'</style>')
page = re.sub('<link rel="preload".*?>', '', page)
sprites = read('doodles.svg').replace('<svg ', '<svg style="position:absolute;width:0;height:0" ', 1)
page = page.replace('<body>', '<body>'+sprites)
for js in source.glob('*.js'):
    page = page.replace(f'<script src="{js.name}"></script>', '<script>'+read(js.name)+'</script>')
page = page.replace('doodles.svg#', '#')
for name, mime in [('logo.svg','image/svg+xml'),('tomato.png','image/png'),
                   ('dm.woff2','font/woff2'),('nunito.woff2','font/woff2')]:
    page = page.replace(name, asset(name,mime))
page = page.replace('</body>', '<template id="licenses">'+Path('LICENSE').read_text(encoding='utf-8')+'\n'+read('licenses.txt')+'</template></body>')
page = page.replace('const id=()=>crypto.randomUUID()', "const id=()=>Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16)).join('-')")
assert not re.findall(r'(?:src|href)="(?!#|data:)', page)
out.write_text(page, encoding='utf-8')
print(f'Created {out}')
