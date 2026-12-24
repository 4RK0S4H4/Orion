import sys,os,glob
from PIL import Image
T={'hero-air':2200,'hero-no-air':2200,'hero-m-air':1000,'hero-m-no-air':1000,'half':1300,'half-night':1300,'open':2200,'open-night':2200,'shelf':2200,'shelf-night':2200,'ports':2000,'ports-m':1000,'macro-slack-water-air':1800,'macro-slack-water-no-air':1800,'macro-sea-fret-air':1800,'macro-sea-fret-no-air':1800,'map-low':1200,'map-low-night':1200}
os.makedirs('../../img',exist_ok=True)
for f in sorted(glob.glob('final/*.png')):
  n=os.path.basename(f)[:-4];w=T.get(n,760 if n.startswith('tile') else None)
  if not w:continue
  i=Image.open(f);i=i.resize((w,round(i.size[1]*w/i.size[0])),Image.LANCZOS)
  if n.startswith('map'): i=i.convert('RGB')
  i.save(f'../../img/{n}.webp',quality=80,method=6,alpha_quality=85);print(n,i.size,os.path.getsize(f'../../img/{n}.webp')//1024,'KB')
