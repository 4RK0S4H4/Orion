from PIL import Image
N=['slack-water','reedbed','mudlark','oyster','sea-fret','buoy'];W,H=384,480
c=Image.new('RGB',(W*6,H*2),(255,255,255));c.paste((14,14,14),(0,H,W*6,2*H))
for i,n in enumerate(N):
  for j,k in enumerate(['air','no-air']):
    im=Image.open(f'out/tile-{n}-{k}.png').resize((W,H));c.paste(im,(i*W,j*H),im)
c.save('v.png')
