import struct, plistlib, hashlib
from pathlib import Path
p=Path('StudyLogz.app/Contents')
bin=(p/'MacOS/StudyLogz').read_bytes()
info=(p/'Info.plist').read_bytes()
resources=(p/'_CodeSignature/CodeResources').read_bytes()
def digest(data):
 return hashlib.sha256(data).digest()
for k,v in plistlib.loads(resources)['files2'].items():
 assert digest((p/k).read_bytes())==v['hash2']
assert struct.unpack_from('>II',bin)==(0xcafebabe,2)
for a in range(2):
 cpu,_,off,size,_=struct.unpack_from('>IIIII',bin,8+a*20)
 b=bin[off:off+size]
 assert struct.unpack_from('<II',b)==(0xfeedfacf,cpu)
 ncmd=struct.unpack_from('<I',b,16)[0]; pos=32
 libs=[];start=0
 for i in range(ncmd):
  cmd,length=struct.unpack_from('<II',b,pos)
  if cmd==0xc:
   lib=pos+struct.unpack_from('<I',b,pos+8)[0]
   libs.append(b[lib:b.index(b'\0',lib)].decode())
  if cmd==0x1d:start,span=struct.unpack_from('<II',b,pos+8)
  pos+=length
 print('Architecture',hex(cpu),libs)
 assert start>0
 ss=b[start:start+span]
 magic,full,n=struct.unpack_from('>3I',ss);assert magic==0xfade0cc0
 slots={}
 for i in range(n):
  t,offset=struct.unpack_from('>II',ss,12+8*i)
  slots[t]=ss[offset:offset+struct.unpack_from('>I',ss,offset+4)[0]]
 cd=slots[0]
 _,_,ver,flags,hashOffset,_,special,count,limit,hsize,algorithm,_,pg=struct.unpack_from('>9I4B',cd)
 assert limit==start and flags&2 and hsize==32 and algorithm==2
 assert (count-1)*(1<<pg)<limit<=count*(1<<pg)
 for i in range(count):
  assert digest(b[i<<pg:min((i+1)<<pg,limit)])==cd[hashOffset+32*i:hashOffset+32*(i+1)]
 for i,data in enumerate([info,slots[2],resources],1):
  assert digest(data)==cd[hashOffset-32*i:hashOffset-32*(i-1)]
 print('Verified',count,'code pages plus Info.plist, requirements and all resources')
