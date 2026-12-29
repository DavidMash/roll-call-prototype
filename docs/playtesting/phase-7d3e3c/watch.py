from pathlib import Path
import time,sys,psutil,json
sys.path.insert(0,'docs/audits/memory-performance')
import monitor
here=Path('artifacts/phase-7d3e3c')
for sub in ['recordings','raw','screenshots']:
 (here/sub).mkdir(parents=True,exist_ok=True)
assert not (here/'stop').exists(), 'Previous review stopped. Rename the stop sentinel before starting again.'
assert not any(c.status=='LISTEN' and c.laddr.port==5174 for c in psutil.net_connections(kind='tcp'))
assert monitor.safe()
with (here/'vite.log').open('w') as log:
 p=psutil.Popen(['node',str(Path(__file__).with_name('serve.mjs'))],stdout=log,stderr=log)
 try:
  info=dict(pid=p.pid,start=p.create_time(),peak=0,handles=0)
  while p.is_running() and not (here/'stop').exists():
   mb=round(p.memory_info().private/1048576,2)
   info.setdefault('initial',mb)
   info.update(current=mb,peak=max(info['peak'],mb),handles=p.num_handles())
   (here/'server.json').write_text(json.dumps(info))
   if mb>1500 or not monitor.safe(): break
   time.sleep(5)
 finally:
  if p.is_running():p.terminate()
