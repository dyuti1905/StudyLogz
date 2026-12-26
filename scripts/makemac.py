from pathlib import Path
import plistlib,base64,re
import shutil
from release import version,build,metadata
metadata(True)
app=Path('build/StudyLogz.app/Contents')
if app.parent.exists():
    shutil.rmtree(app.parent)
(app/'Resources').mkdir(parents=True)
(app/'MacOS').mkdir()
shutil.copyfile('desktop/StudyLogz.icns',app/'Resources/StudyLogz.icns')
info=dict(CFBundleDevelopmentRegion='en',CFBundleName='StudyLogz',CFBundleDisplayName='StudyLogz',CFBundleIdentifier='app.studylogz.personal',CFBundleShortVersionString=version,CFBundleVersion=str(build),NSBluetoothAlwaysUsageDescription='Connect to your nearby Android phone to sync study sessions when you choose.',CFBundlePackageType='APPL',CFBundleExecutable='StudyLogz',CFBundleIconFile='StudyLogz.icns',LSMinimumSystemVersion='13.0',NSHighResolutionCapable=True,NSPrincipalClass='NSApplication',NSHumanReadableCopyright='StudyLogz contributors')
(app/'Info.plist').write_bytes(plistlib.dumps(info))
def asset(name,mime):
 return 'data:'+mime+';base64,'+base64.b64encode(Path('ui',name).read_bytes()).decode()
def read(file):return Path('ui',file).read_text()
s=read("index.html").replace('<link rel="stylesheet" href="app.css">','<style>'+read("app.css")+'</style>')
s=re.sub('<link rel="preload".*?>','',s)
s=s.replace('<body>','<body>'+read('doodles.svg').replace('<svg ','<svg style="position:absolute;width:0;height:0" ',1))
for i in Path('ui').glob('*.js'):
 s=s.replace(f'<script src="{i.name}"></script>','<script>'+i.read_text()+'</script>')
s=s.replace('doodles.svg#','#').replace('logo.svg',asset('logo.svg','image/svg+xml')).replace('tomato.png',asset('tomato.png','image/png'))
for f in ['dm.woff2','nunito.woff2']:
 s=s.replace(f,asset(f,'font/woff2'))
(app/'Resources'/'StudyLogz.html').write_text(s)
(app/'Resources'/'Licenses.txt').write_text(Path('LICENSE').read_text()+'\n'+read('licenses.txt'))
assert not re.findall(r'(?:src|href)="(?!#|data:)',s)
