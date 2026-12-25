from pathlib import Path
from struct import pack
from cairosvg import svg2png
logo=Path('ui/logo.svg').read_text()
icon=('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient x2="1" y2="1" id="paper"><stop stop-color="#fff4d9"/><stop offset="1" stop-color="#ffbfaa"/></linearGradient></defs><rect x="4" y="4" width="92" height="92" rx="22" fill="url(#paper)"/>'+logo.replace('<svg ','<svg x="13" y="12" width="74" height="74" ')+'</svg>').encode()
def png(n):
 return svg2png(bytestring=icon,output_width=n,output_height=n)
Path('android/res/drawable-nodpi/study.png').write_bytes(png(256))
ic=b''
for tag,n in [('icp4',16),('icp5',32),('icp6',64),('ic07',128),('ic08',256),('ic09',512),('ic10',1024),('ic11',32),('ic12',64),('ic13',256),('ic14',512)]:
 d=png(n);ic+=tag.encode()+pack('>I',len(d)+8)+d
Path('desktop/StudyLogz.icns').write_bytes(b'icns'+pack('>I',len(ic)+8)+ic)
