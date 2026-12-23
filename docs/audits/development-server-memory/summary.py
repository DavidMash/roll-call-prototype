"""Join the nearest Windows observation to each post-collection Node sample."""
import json, pathlib, sys, datetime

root = pathlib.Path('artifacts/phase-6e4')
mb = 2**20
for name in sys.argv[1:]:
    def rows(ext):
        return [json.loads(line) for line in (root/(name+ext)).read_text().splitlines()]
    samples = rows('.os')
    print(name, samples[0][1], datetime.datetime.fromtimestamp(samples[0][2]).astimezone(),
          'peak', round(max(s[3] for s in samples)/mb,1))
    print('stage private ws heapBefore heapAfter capacity external buffers ids cached changes gc frames reloads req')
    for row in rows('.jsonl'):
        x = row['post']
        os = min(samples, key=lambda s: abs(s[0]-x['time']/1000))
        vals = [*os[3:5],row['pre']['mem']['heapUsed'],*[x['mem'][k] for k in
            ('heapUsed','heapTotal','external','arrayBuffers')]]
        print(row['stage'],*[round(v/mb,1) for v in vals],x['ids'],x['cached'],x['changes'],
              x['gc'],row['frames'],row['reloads'],x['requests'])
