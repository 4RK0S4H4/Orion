import sys
from PIL import Image
fs=sys.argv[1:];ims=[Image.open('out/'+f+'.png') for f in fs];w=max(i.size[0] for i in ims);h=sum(i.size[1] for i in ims)
c=Image.new('RGB',(w,h),(255,255,255));y=0
for f,i in zip(fs,ims):
  d=Image.new('RGB',i.size,(14,14,14) if 'no-air' in f or 'night' in f else (255,255,255));d.paste(i,(0,0),i if i.mode=='RGBA' else None);c.paste(d,(0,y));y+=i.size[1]
c.save('v.png')