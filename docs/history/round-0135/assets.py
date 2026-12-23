# raw dir (decoded log) -> explore/img/native-chrome/*.webp + explore/lib/native-chrome-clips.js
import sys, json, os, glob
from PIL import Image, ImageChops
raw, repo = sys.argv[1], sys.argv[2]
out = os.path.join(repo, 'explore/img/native-chrome'); os.makedirs(out, exist_ok=True)
for f in glob.glob(out + '/*.webp'): os.remove(f)
m = json.load(open(os.path.join(raw, 'meta.json')))
data = {'q1': {}, 'q2': {}}
total = 0
for clip in m['clips']:
    opt = clip['opt']; frames = []; prev = None; prevname = None; n = 0
    for i, fr in enumerate(clip['frames']):
        im = Image.open(os.path.join(raw, 'q1-%s-%02d.jpg' % (opt, i))).convert('RGB')
        same = prev is not None and max(ImageChops.difference(im, prev).getextrema()[c][1] for c in range(3)) <= 24
        if same: name = prevname   # a frame that looks like the one before it reuses its file
        else:
            name = 'q1-%s-%02d' % (opt.lower(), n); n += 1
            im.save(os.path.join(out, name + '.webp'), 'WEBP', quality=78, method=6); total += os.path.getsize(os.path.join(out, name + '.webp'))
            prev, prevname = im, name
        frames.append({'f': name, 'cap': fr['cap'], 't': fr['t']})
    data['q1'][opt] = {'w': clip['w'], 'h': clip['h'], 'frames': frames}
    print(opt, len(frames), 'frames,', n, 'files')
caps = {'light': 'Light', 'dark': 'Dark'}
for name, meta in sorted(m['metas'].items()):
    if not name.startswith('q2-'): continue
    im = Image.open(os.path.join(raw, name + '.jpg')).convert('RGB')
    fn = name.lower(); im.save(os.path.join(out, fn + '.webp'), 'WEBP', quality=82, method=6); total += os.path.getsize(os.path.join(out, fn + '.webp'))
    data['q2'].setdefault(meta['opt'], []).append({'f': fn, 'cap': caps[meta['theme']] + (', green accent' if meta['seed'] == 'green' else ', no accent (Mono)'), 'k': (meta['seed'] != 'green', meta['theme'] != 'light')})
    data['q2w'], data['q2h'] = im.size[0] // 2, im.size[1] // 2
for k in data['q2']: data['q2'][k] = [{'f': x['f'], 'cap': x['cap']} for x in sorted(data['q2'][k], key=lambda x: x['k'])]
js = ('/* The Browser Parts lab\'s recordings (explore/native-chrome.html, round 135): GENERATED from the capture in CI\n'
      '   (docs/history/round-0135/capture.mjs, whose log holds the frames); each frame is img/native-chrome/<f>.webp, a frame\n'
      '   that looks like the one before it reuses its file. cap: what is happening; t: ms from the first frame. */\n'
      'window.NC_CLIPS = ' + json.dumps(data, ensure_ascii=False, indent=None, separators=(', ', ': ')) + ';\n')
open(os.path.join(repo, 'explore/lib/native-chrome-clips.js'), 'w').write(js)
print('total KB', total // 1024)
