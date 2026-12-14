"""Local teacher gateway. Start with python station.py, then use the printed URL."""
import re, datetime as dt, hashlib, hmac, json, math, os, secrets, sqlite3, sys
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
from urllib.request import Request,urlopen,build_opener,HTTPRedirectHandler
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from threading import Lock

HOME=Path(__file__).resolve().parent
DB=Path(os.getenv('STATION_DB',Path.home()/'.plant-station'/'lab.sqlite3'))
DB.parent.mkdir(parents=True,exist_ok=True)
PORT=int(os.getenv('STATION_PORT','8765'))
KEY=os.getenv('STATION_KEY') or secrets.token_urlsafe(24)
DEVICE=os.getenv('STATION_DEVICE') or secrets.token_urlsafe(24)
MUTEX=Lock()
units={'temperature':'C','humidity':'%','light':'lux','co2':'ppm','ph':'pH'}
zones=[dict(id=f'Z{i+1:02}',level_index=i//3+1,position_index=i%3+1,light_group_id='L'+str(i//3+1),environment_cluster_id='shared') for i in range(9)]
def connect():
    return sqlite3.connect(DB,timeout=10)
with connect() as c:
    c.executescript("""
    CREATE TABLE IF NOT EXISTS readings(uid TEXT PRIMARY KEY,zone TEXT,stamp TEXT,digest TEXT,payload TEXT);
    CREATE INDEX IF NOT EXISTS moment ON readings(stamp);
    CREATE TABLE IF NOT EXISTS bindings(device TEXT,zone TEXT,installed TEXT,removed TEXT,PRIMARY KEY(device,installed));
    CREATE TABLE IF NOT EXISTS notes(uid TEXT PRIMARY KEY,stamp TEXT,payload TEXT);
    CREATE TRIGGER IF NOT EXISTS frozen BEFORE UPDATE ON readings BEGIN SELECT RAISE(ABORT,'append only');END;
    CREATE TRIGGER IF NOT EXISTS keep BEFORE DELETE ON readings BEGIN SELECT RAISE(ABORT,'append only');END;
    """)
def now():return dt.datetime.now(dt.timezone.utc).isoformat()
def utc(s):
    if not re.fullmatch(r'\d{4}-\d\d-\d\dT\d\d:[0-5]\d(?::[0-5]\d(?:\.\d{1,6})?)?(Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)',s):raise ValueError('timestamp')
    t=dt.datetime.fromisoformat(s.replace('Z','+00:00'))
    if not t.tzinfo:raise ValueError('timezone required')
    return t.astimezone(dt.timezone.utc).isoformat()
def ingest(c,r):
    z=r['zone_id'];m=r['metric'];d=r['device_id'];v=r['value'];time=utc(r['observed_at'])
    if z not in [x['id'] for x in zones] or m not in units or r['unit']!=units[m]:raise ValueError('zone, metric or unit')
    if not isinstance(d,str) or not d.strip() or len(d)>80:raise ValueError('device')
    if v is not None and (type(v) not in [float,int] or not math.isfinite(v)):raise ValueError('number or null')
    source=r['source']
    if source not in ['measured','manual','simulated']:raise ValueError('source')
    if source=='measured' and not c.execute("SELECT 1 FROM bindings WHERE device=? AND zone=? AND installed<=? AND (removed IS NULL OR removed>?)",(d,z,time,time)).fetchone():raise ValueError('device not bound at observation')
    for field in ('sensor_id','sample_id','calibration_ref','missing_reason','idempotency_key'):
        item=r.get(field)
        if item is not None and (not isinstance(item,str) or item.strip()!=item):raise ValueError(field)
    key=r.get('idempotency_key') or '|'.join([z,time,m,source,str(r.get('sample_id',''))])
    if r.get('sensor_id') and not r.get('idempotency_key'):
        # Preserve replay protection for pre-upgrade records without a probe in the key.
        old_uid=hashlib.sha256((d+'|'+key).encode()).hexdigest()
        old=c.execute('SELECT payload FROM readings WHERE uid=?',(old_uid,)).fetchone()
        if not old or json.loads(old[0]).get('sensor_id')!=r['sensor_id']:
            key=json.dumps([key,r['sensor_id']])
    uid=hashlib.sha256((d+'|'+key).encode()).hexdigest()
    digest=hashlib.sha256(json.dumps(r,sort_keys=True).encode()).hexdigest()
    existing=c.execute("SELECT digest FROM readings WHERE uid=?",(uid,)).fetchone()
    if existing:
        if existing[0]!=digest:raise ValueError('conflicting replay')
        return 0
    q=r.get('quality_flag','valid')
    if q not in ['valid','missing','suspect','out_of_range','uncalibrated','duplicate','clock_skew']:raise ValueError('quality')
    if v is not None and (q=='missing' or r.get('missing_reason')):raise ValueError('value with missing flag')
    if v is None:
        if not r.get('missing_reason'):raise ValueError('missing_reason')
        q='missing'
    elif (m=='humidity' and not 0<=v<=100) or (m=='temperature' and v< -273.15) or (m in ('light','co2') and v<0) or (m=='ph' and not 0<=v<=14):q='out_of_range'
    elif dt.datetime.fromisoformat(time)>dt.datetime.now(dt.timezone.utc)+dt.timedelta(minutes=5):q='clock_skew'
    elif q=='valid' and (source=='measured' and not r.get('calibration_ref') or m=='ph' and (not r.get('sample_id') or not r.get('calibration_ref'))):q='uncalibrated'
    out={k:r.get(k) for k in ('device_id','zone_id','metric','unit','value','source','missing_reason','sample_id','calibration_ref','sensor_id')}
    out.update(id=uid,observed_at=time,received_at=now(),quality_flag=q,payload_hash=digest)
    c.execute("INSERT INTO readings VALUES(?,?,?,?,?)",(uid,z,time,digest,json.dumps(out)))
    return 1
def zone_id(module):
    if not re.fullmatch('[ZAM]0[1-9]',module):raise ValueError('module')
    return 'Z'+module[1:]
def module_input(r):
    return dict(zone_id=zone_id(r['module_id']),device_id=r.get('device_id') or r['sensor_id'],
                sensor_id=r['sensor_id'],observed_at=r['timestamp'],metric=r['metric'],unit=r['unit'],
                value=r['value'],source=r['origin'],quality_flag=r['quality'],
                calibration_ref=r.get('calibration_id'),sample_id=r.get('sample_id'),missing_reason=r.get('missing_reason'))
def module_output(r):
    return dict(module_id='A'+r['zone_id'][1:],timestamp=r['observed_at'],metric=r['metric'],unit=r['unit'],
                value=r['value'],origin=r['source'],quality=r['quality_flag'],device_id=r['device_id'],
                sensor_id=r['sensor_id'] or r['device_id'],calibration_id=r['calibration_ref'],
                sample_id=r['sample_id'],missing_reason=r['missing_reason'])
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args):return None
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def reply(self,code,obj):
        html=isinstance(obj,bytes)
        body=obj if html else json.dumps(obj).encode()
        self.send_response(code);self.send_header('Content-Type',('text/html' if html else 'application/json')+'; charset=utf-8')
        self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body)
    def do_GET(self):self.run(False)
    def do_POST(self):self.run(True)
    def run(self,post):
        try:
            url=urlsplit(self.path);p=url.path;q=parse_qs(url.query)
            if self.headers.get('Host') not in [f'localhost:{PORT}',f'127.0.0.1:{PORT}']:return self.reply(403,{})
            if p=='/' and not post:
                page=next((x for x in [HOME/'dist/teacher/index.html',HOME/'01_教師工作版.html',HOME/'dist/publicsite/index.html'] if x.exists()),None)
                return self.reply(200,page.read_bytes()) if page else self.reply(404,{})
            token=self.headers.get('Authorization','')
            admin=hmac.compare_digest(token,'Bearer '+KEY)
            if not admin and not (post and p=='/api/v1/ingest/readings' and hmac.compare_digest(token,'Bearer '+DEVICE)):return self.reply(401,{'error':'unauthorized'})
            if post:
                size=int(self.headers.get('Content-Length',0))
                if not 0<size<2000000:raise ValueError('size')
                data=json.loads(self.rfile.read(size))
            if p=='/legacy' and not post:
                req=Request('http://127.0.0.1:8000/api/v1/readings',headers={'Authorization':self.headers.get('X-Teacher','')})
                with build_opener(NoRedirect).open(req,timeout=5) as f:return self.reply(200,json.load(f))
            with MUTEX,connect() as c:
                if p=='/api/v1/zones' and not post:out={'zones':zones,'bindings':c.execute('SELECT * FROM bindings ORDER BY installed').fetchall()}
                elif p=='/v1/modules' and not post:
                    out={'modules':[dict(module_id='A'+z['id'][1:],zone_id=z['id']) for z in zones]}
                elif p=='/v1/readings' and post:
                    out={'inserted':ingest(c,module_input(data))}
                elif p=='/bind' and post:
                    z=data['zone_id'];d=data['device_id'].strip();t=utc(data['installed_at'])
                    if not d or z not in [x['id'] for x in zones]:raise ValueError('binding')
                    if c.execute('SELECT 1 FROM bindings WHERE (zone=? OR device=?) AND installed>=?',(z,d,t)).fetchone():raise ValueError('installation order')
                    c.execute('UPDATE bindings SET removed=? WHERE (zone=? OR device=?) AND removed IS NULL',(t,z,d))
                    c.execute('INSERT INTO bindings VALUES(?,?,?,NULL)',(d,z,t));out={'ok':True}
                elif p=='/api/v1/ingest/readings' and post:
                    batch=data.get('readings',[data])
                    if not isinstance(batch,list) or not 1<=len(batch)<=1000:raise ValueError('batch')
                    n=sum(ingest(c,r) for r in batch)
                    out={'inserted':n,'duplicates':len(batch)-n}
                elif p in ('/api/v1/readings','/v1/readings') and not post:
                    z=q.get('zone_id',[None])[0];lo=utc(q['from'][0]) if 'from' in q else '';hi=utc(q['to'][0]) if 'to' in q else 'Z'
                    if p=='/v1/readings' and 'module_id' in q:z=zone_id(q['module_id'][0])
                    if lo>hi:raise ValueError('range')
                    items=[json.loads(row[0]) for row in c.execute('SELECT payload FROM readings WHERE stamp BETWEEN ? AND ? AND (? IS NULL OR zone=?) ORDER BY stamp DESC LIMIT 10001',(lo,hi,z,z))]
                    if p=='/v1/readings':items=[module_output(r) for r in items]
                    out={'readings':items[:10000],'truncated':len(items)>10000}
                elif p=='/notebook' and post:
                    k=secrets.token_hex(12);c.execute('INSERT INTO notes VALUES(?,?,?)',(k,now(),json.dumps(data,allow_nan=False)));out={'id':k}
                elif p=='/notebook' and not post:out=[dict(id=a,time=b,entry=json.loads(d)) for a,b,d in c.execute('SELECT * FROM notes ORDER BY stamp DESC LIMIT 100')]
                else:return self.reply(404,{})
            self.reply(200,out)
        except (ValueError,KeyError,TypeError,IndexError,AttributeError,OverflowError,sqlite3.Error):self.reply(422,{'error':'check fields, timestamps, calibration, binding or conflict'})
        except OSError:self.reply(502,{'error':'upstream unavailable'})
if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',PORT),Handler)
    print(f'http://127.0.0.1:{PORT}/#m08\nTeacher: {KEY}\nDevice: {DEVICE}',flush=True)
    server.serve_forever()
