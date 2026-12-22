"""Windows only. python monitor.py label command arg ... or python monitor.py inventory. Requires psutil."""
import ctypes as c
from ctypes import wintypes as w
import json, pathlib, subprocess, sys, time, psutil
root=pathlib.Path.cwd()
out=root/'artifacts/memory-performance'
out.mkdir(parents=True,exist_ok=True)
class Info(c.Structure):
    _fields_=[('cb',w.DWORD)]+[(x,c.c_size_t) for x in 'used limit peak total free cache kernel paged nonpaged page'.split()]+[('counts',w.DWORD*3)]
def system():
    s=Info()
    if not c.windll.psapi.GetPerformanceInfo(c.byref(s),c.sizeof(s)): raise c.WinError()
    return [round(n*s.page/2**20) for n in (s.free,s.used,s.limit)]
def tcp():
    counts={}
    bypid={}
    ports=set()
    for x in psutil.net_connections(kind='tcp'):
        counts[x.status]=counts.get(x.status,0)+1
        if x.laddr.port>=49152: ports.add(x.laddr.port)
        a=bypid.setdefault(x.pid or 0,{})
        a[x.status]=a.get(x.status,0)+1
    return [len(ports),counts,bypid]
def safe():
    free,used,limit=system()
    return free>=8192 and limit-used>=16384 and used<limit*.8 and tcp()[0]<8192
def row(p):
    with p.oneshot():
        name=p.name()
        m=p.memory_info()
        try: args=' '.join(p.cmdline()).lower()
        except psutil.Error: args=''
        tag=next((k for k in ['--type=gpu','--type=renderer','--type=utility','tsserver','extensionhost','vitest','playwright','wrangler','esbuild','vite','codex','mcp/server'] if k in args),'')
        try: local=p.cwd().lower()==str(root).lower()
        except psutil.Error: local=False
        return [p.pid,p.ppid(),name,tag,local,int(p.create_time()),round(m.private/2**20,2),round(m.rss/2**20,2),round(sum(p.cpu_times()[:2]),2),p.num_handles()]
def inventory():
    rows=[]
    for p in psutil.process_iter():
        try: rows.append(row(p))
        except (psutil.Error,OSError): pass
    return sorted(rows,key=lambda r:-r[6])
def main(label,cmd):
    if not label.replace('-','').isalnum(): raise ValueError(label)
    if not cmd:
        rows=inventory()
        (out/(label+'.json')).write_text(json.dumps([system(),rows,tcp()]))
        for name in ['node.exe','Code.exe','chrome.exe','codex.exe','workerd.exe','esbuild.exe']:
            a=[r for r in rows if r[2].lower()==name.lower()]
            print(name,len(a),round(sum(r[6] for r in a)))
        for r in rows:
            if r[2]=='node.exe': print(*r[:5],*r[6:8])
        return
    if not safe(): raise SystemExit('Insufficient headroom')
    with (out/(label+'.log')).open('w') as log,(out/(label+'.jsonl')).open('w') as data:
        start=time.monotonic()
        print(json.dumps([0,system(),[],tcp()]),file=data)
        proc=psutil.Popen(cmd,stdout=log,stderr=subprocess.STDOUT)
        seen={proc.pid:proc}
        peak=0
        try:
            while proc.poll() is None:
                rows=[]
                for p in list(seen.values()):
                    try:
                        if p.is_running():
                            for child in p.children(): seen[child.pid]=child
                            rows.append(row(p))
                    except (psutil.Error,OSError): pass
                mb=sum(r[6] for r in rows)
                peak=max(mb,peak)
                print(json.dumps([round(time.monotonic()-start,2),system(),rows,tcp()]),file=data,flush=True)
                if not safe() or mb>4096: raise SystemExit('Stopped at safety threshold')
                time.sleep(.35)
        finally:
            # Only descendants of this exact launch. psutil verifies PID creation times.
            for p in reversed(list(seen.values())):
                try:
                    if p.is_running(): p.terminate()
                except psutil.NoSuchProcess: pass
            time.sleep(1)
            print(json.dumps([round(time.monotonic()-start,2),system(),[row(p) for p in seen.values() if p.is_running()],tcp()]),file=data)
            print(label,'seconds',round(time.monotonic()-start,1),'peak private MiB',round(peak),'system',system())
        sys.exit(proc.returncode)
if __name__=='__main__': main(sys.argv[1],sys.argv[2:])

