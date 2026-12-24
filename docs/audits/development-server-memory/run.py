"""Windows. Invoke through the project monitor. Only the temporary copy is edited."""
import json, os, pathlib, psutil, subprocess, sys, tempfile, time, zipfile

mode = sys.argv[1]
assert mode in ('A', 'B', 'C','D','G','U')
label = sys.argv[2]
assert label.isalnum()
assert not ('--current' in sys.argv and '--before' in sys.argv)
repo = pathlib.Path.cwd()
out = repo/'artifacts/phase-6e4'
out.mkdir(exist_ok=True, parents=True)
assert not list(out.glob(label+'.*')), 'Use a fresh label'
here = pathlib.Path(__file__).resolve().parent
env = {k:v for k,v in os.environ.items() if not k.startswith(('ROLL_CALL_', 'VITE_'))}
env['VITE_LOCAL_GUEST_PLAY'] = 'true'
with tempfile.TemporaryDirectory(prefix='roll-e4-') as tmp:
    root = pathlib.Path(tmp)
    archive = root/'base.zip'
    subprocess.run(['git','archive','--format=zip','-o',str(archive),'16b31e1' if '--before' in sys.argv else 'HEAD'],check=True)
    with zipfile.ZipFile(archive) as z:
        z.extractall(root)
    archive.unlink()
    if '--current' in sys.argv:
        for f in ('vite.config.ts','server/viteAccountPlugin.ts'):
            (root/f).write_bytes((repo/f).read_bytes())
    if mode == 'D':
        import secrets
        env.update(ROLL_CALL_BASE_URL='http://127.0.0.1:4194',ROLL_CALL_BETTER_AUTH_SECRET=secrets.token_hex(32),
                   ROLL_CALL_GOOGLE_CLIENT_ID='local-probe',ROLL_CALL_GOOGLE_CLIENT_SECRET='local-probe',
                   ROLL_CALL_DATABASE_PATH=str(root/'.roll-call/probe.sqlite'))
    junction = root/'node_modules'
    subprocess.run(['cmd','/c','mklink','/J',str(junction),str(repo/'node_modules')],check=True)
    try:
        with (out/(label+'.os')).open('w') as log:
            driver = psutil.Popen(['node',str(here/'browser.mjs'),mode,str(out/label)],cwd=root,env=env)
            try:
                start = time.monotonic()
                pid = out/(label+'.pid')
                peak = 0
                server = None
                while driver.poll() is None:
                    if not server and pid.exists():
                        server = psutil.Process(int(pid.read_text()))
                        assert server.ppid() == driver.pid
                    if server and server.is_running():
                        try:
                            m = server.memory_info()
                            peak = max(peak,m.private)
                            sockets = server.net_connections('tcp')
                            print(json.dumps([time.time(),server.pid,server.create_time(),m.private,m.rss,
                                server.num_handles(),server.num_threads(),len(server.children()),
                                sum(x.status=='ESTABLISHED' for x in sockets)]), file=log, flush=True)
                        except psutil.NoSuchProcess:
                            break
                    if peak >= 1800*2**20 or time.monotonic()-start > 360:
                        raise RuntimeError('Vite private/time guard')
                    time.sleep(.25)
                if driver.wait(timeout=8):
                    raise RuntimeError('probe failed')
                print('Vite peak MiB',peak/2**20)
            finally:
                if driver.is_running():
                    for child in reversed(driver.children(recursive=True)):
                        if child.is_running():
                            child.terminate()
                    if driver.is_running():
                        driver.terminate()
    finally:
        junction.rmdir()  # unlink only the junction
