# a CI job log of capture.mjs -> a folder of its JPEG frames and meta.json (then assets.py makes the lab's files)
import sys, json, base64, os, re
log, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
bufs, metas, clips, other = {}, {}, [], {}
for line in open(log, encoding='utf-8', errors='replace'):
    line = line.rstrip('\n')
    m = re.match(r'^\S+Z (.*)$', line)
    if m: line = m.group(1)
    if line.startswith('NCF-BEGIN '):
        _, name, meta = line.split(' ', 2); bufs[name] = []; metas[name] = json.loads(meta)
    elif line.startswith('NCF-END '):
        name = line.split(' ', 1)[1]
        open(os.path.join(out, name + '.jpg'), 'wb').write(base64.b64decode(''.join(bufs[name])))
    elif line.startswith('NCF '):
        _, name, chunk = line.split(' ', 2); bufs[name].append(chunk)
    elif line.startswith('NC-CLIP '):
        clips.append(json.loads(line[8:]))
    elif line.startswith('NC-MEASURE ') or line.startswith('NC-PROOF ') or line.startswith('NC-HOVER '):
        k, v = line.split(' ', 1); other[k] = json.loads(v)
json.dump({'metas': metas, 'clips': clips, **other}, open(os.path.join(out, 'meta.json'), 'w'), indent=1)
print(len(metas), 'images', len(clips), 'clips', list(other))
