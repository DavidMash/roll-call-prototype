"""Remove the blank browser launch leader only. Retain every Camp frame in order."""
from pathlib import Path
import subprocess as sp
import json
from shutil import copy2

root = Path('artifacts/phase-7d2b')
raw = root / 'raw'
raw.mkdir(exist_ok=True)
files = sorted((root/'recordings').glob('*.webm'))
assert len(files) == 11
ff = ['ffmpeg','-v','error','-xerror','-threads','1']
for dest in files:
    src = raw / dest.name
    marker = raw / (dest.name + '.done')
    if not src.exists() or (marker.exists() and dest.stat().st_mtime > marker.stat().st_mtime):
        copy2(dest,src)
    # The moon and lit fire are already visible on the first rendered frame.
    pixels = sp.check_output(ff+['-i',str(src),'-t','3','-vf','scale=48:64:flags=area','-pix_fmt','rgb24','-f','rawvideo','-'])
    stride = 48*64*3
    def clearing(frame):
        return sum(frame)/len(frame)<30 and any(r>115 and r-b>70 for r,b in zip(frame[::3],frame[2::3]))
    first = next(i for i in range(len(pixels)//stride) if clearing(pixels[i*stride:(i+1)*stride]))
    if first:
        sp.run(ff+['-i',str(src),'-vf',f'trim=start_frame={first},setpts=PTS-STARTPTS','-c:v','libvpx','-threads','1','-deadline','realtime','-cpu-used','5','-crf','8','-b:v','5M','-y',str(dest)],check=True)
    marker.write_text(str(first))
    sp.run(ff+['-i',str(dest),'-f','null','-'],check=True)
    probe = json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(dest)]))
    video, = probe['streams']
    size = (video['width'],video['height'])
    assert size == {'10':(844,390),'11':(1280,800)}.get(dest.name[:2],(540,1170))
    seconds = float(probe['format']['duration'])
    assert seconds >= {'05':29,'06':1.35,'09':3.4,'07':4}.get(dest.name[:2],5.6)
    print(dest.name,first,size,seconds)
