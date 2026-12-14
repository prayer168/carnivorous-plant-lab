"""Forward a UTF-8 microSD CSV or a live JSON-lines stream to the local gateway."""
import csv, json, os, sys, time, urllib.request, urllib.error
from pathlib import Path
def send(items):
    key=os.environ.get('STATION_DEVICE')
    if not key:raise SystemExit('Set STATION_DEVICE to the current device key.')
    port=int(os.environ.get('STATION_PORT','8765'))
    req=urllib.request.Request(f'http://127.0.0.1:{port}/api/v1/ingest/readings',data=json.dumps({'readings':items},allow_nan=False).encode(),headers={'Authorization':'Bearer '+key,'Content-Type':'application/json'})
    for delay in (1,2,4,None):
        try:
            with urllib.request.urlopen(req,timeout=8) as f:
                print(f.read().decode(),flush=True)
                return
        except urllib.error.HTTPError as e:raise SystemExit('HTTP '+str(e.code)+' '+e.read().decode())
        except OSError:
            if delay is None:raise
            time.sleep(delay)
if __name__=='__main__':
    if len(sys.argv)==2:
        with Path(sys.argv[1]).open(encoding='utf-8-sig',newline='') as f:
            batch=[]
            for row in csv.DictReader(f):
                row['value']=float(row['value']) if row['value'].strip() else None
                if not row.get('quality_flag'):row.pop('quality_flag',None)
                batch.append(row)
                if len(batch)==500:send(batch);batch=[]
            if batch:send(batch)
    else:
        for line in sys.stdin:
            if line.strip():send([json.loads(line)])
