"""Run one guarded batch and independently sample the verified local review process."""
import datetime, json, pathlib, psutil, subprocess, sys, time, urllib.request

root = pathlib.Path("artifacts/phase-6f2")
root.mkdir(parents=True, exist_ok=True)
p = psutil.Process(int(sys.argv[1]))
assert pathlib.Path(p.cwd()) == pathlib.Path.cwd()
assert "port:5174,strictPort:true,hmr:false,watch:null" in " ".join(p.cmdline())
assert any(c.laddr.port == 5174 and c.status == "LISTEN" for c in p.net_connections())
print(p.pid, datetime.datetime.fromtimestamp(p.create_time()), flush=True)
for file, token in [('WorldMapLab.tsx','historical'),('../components/WorldMap.tsx','scorched'),('../components/mapLandscape.ts','campfires'),('../components/worldMap.css','Feather'),('../components/RunMapTransition.tsx','treasuryColor'),('mapStudies.css','map-study')]:
    assert pathlib.Path('src/dev',file).stat().st_mtime < p.create_time()
    assert token in urllib.request.urlopen('http://127.0.0.1:5174/src/dev/'+file).read().decode()

with (root/'server.jsonl').open('a') as f:
    child = subprocess.Popen([sys.executable,'docs/audits/memory-performance/monitor.py',*sys.argv[2:]])
    while child.poll() is None:
        mb = p.memory_info().private/1048576
        print(json.dumps([time.time(),p.pid,p.create_time(),mb,p.num_handles()]),file=f,flush=True)
        if mb > 1800 and p.is_running():
            p.terminate()
            break
        time.sleep(.35)
    sys.exit(child.wait())
