"""Night Beacon private service. Python 3.10+ and Node 18+."""
import contextlib
import hashlib
import json
import os
import secrets
import sqlite3
import subprocess
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = os.environ.get('BEACON_DB', str(ROOT/'harbor.sqlite3'))
mutex = threading.BoundedSemaphore(3)
def db():
    con = sqlite3.connect(DATA, timeout=12)
    con.row_factory = sqlite3.Row
    con.execute('PRAGMA foreign_keys=ON')
    return con

def init():
    with contextlib.closing(db()) as con:
        con.executescript("""
        PRAGMA journal_mode=WAL;
        CREATE TABLE IF NOT EXISTS player(
          id INTEGER PRIMARY KEY AUTOINCREMENT, gold INTEGER DEFAULT 0 CHECK(gold>=0),
          tickets INTEGER DEFAULT 0 CHECK(tickets BETWEEN 0 AND 8),
          pin TEXT UNIQUE, expires REAL, linked INTEGER DEFAULT 0);
        CREATE TABLE IF NOT EXISTS device(
          token TEXT PRIMARY KEY, uid INTEGER REFERENCES player ON DELETE CASCADE);
        CREATE TABLE IF NOT EXISTS receipt(
          uid INTEGER REFERENCES player ON DELETE CASCADE, key TEXT, body TEXT, PRIMARY KEY(uid,key));
        CREATE TABLE IF NOT EXISTS voyage(
          id TEXT PRIMARY KEY, uid INTEGER UNIQUE REFERENCES player ON DELETE CASCADE,
          owner TEXT, started REAL, config TEXT, snapshot TEXT);
        CREATE TABLE IF NOT EXISTS record(
          seq INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER REFERENCES player ON DELETE CASCADE,
          id TEXT UNIQUE, score INTEGER, summary TEXT);
        CREATE INDEX IF NOT EXISTS history ON record(uid,seq DESC);
        CREATE INDEX IF NOT EXISTS leaders ON record(uid,score DESC,seq);
        CREATE TABLE IF NOT EXISTS inquiry(
          id INTEGER PRIMARY KEY, uid INTEGER REFERENCES player ON DELETE CASCADE, body TEXT);
        """)

def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()

def check(test,msg='요청을 확인해 주세요.'):
    if not test:
        raise ValueError(msg)

def display(uid):
    return '등대지기 '+str(uid).zfill(5)

def verify(data,now,started,run):
    t=data.get('t')
    log=data.get('log')
    check(type(t)==int and 0<=t<=(now-started+.25)*30 and isinstance(log,list) and len(log)<=t+20000,'기록 검증 실패')
    with mutex:
        try:
            result=subprocess.run(['node',str(ROOT/'replay.js')],input=json.dumps(dict(run=run,t=t,log=log,reason=data.get('reason'))),
                                   capture_output=True,text=True,timeout=60,check=True)
        except subprocess.CalledProcessError:
            raise ValueError('기록 검증 실패')
        return json.loads(result.stdout)

def process(con,path,token,data,preflight=None):
    sql=con.execute
    def one(query,*params):
        return sql(query,params).fetchone()
    user=one('SELECT * FROM player JOIN device ON player.id=device.uid WHERE token=?',token)
    now=time.time()
    if path=='enter' and not user:
        check(len(token)==64 and all(x in '0123456789abcdef' for x in token),'기기 인증 정보 오류')
        uid=sql('INSERT INTO player DEFAULT VALUES').lastrowid
        sql('INSERT INTO device VALUES(?,?)',(token,uid))
        user=one('SELECT * FROM player WHERE id=?',uid)
    check(user,'기기 인증이 만료되었습니다.')
    uid=user['id']
    run=one('SELECT * FROM voyage WHERE uid=?',uid)
    def profile():
        row=one('SELECT * FROM player WHERE id=?',uid)
        info=dict(id=uid,name=display(uid),gold=row['gold'],tickets=row['tickets'],linked=row['linked'],
                  best=one('SELECT max(score) FROM record WHERE uid=?',uid)[0])
        active=one('SELECT * FROM voyage WHERE uid=?',uid)
        if active:
            info['run']=dict(**json.loads(active['config']),mine=active['owner']==token,snap=json.loads(active['snapshot']))
        return info
    if path in ('enter','profile'):
        return profile()
    if path=='history':
        return dict(recent=[json.loads(r[0]) for r in sql('SELECT summary FROM record WHERE uid=? ORDER BY seq DESC LIMIT 20',(uid,))],
                    best=[json.loads(r[0]) for r in sql('SELECT summary FROM record WHERE uid=? ORDER BY score DESC,seq LIMIT 1',(uid,))])
    if path=='board':
        rows=sql("""WITH best AS (
              SELECT uid,score,seq,summary,row_number() OVER(PARTITION BY uid ORDER BY score DESC,seq) n FROM record
            ), ranks AS (
              SELECT uid,score,summary,row_number() OVER(ORDER BY score DESC,seq) rank FROM best WHERE n=1
            ) SELECT * FROM ranks WHERE rank<=100 OR abs(rank-(SELECT rank FROM ranks WHERE uid=?))<=2 ORDER BY rank""",(uid,))
        board=[]
        for row in rows:
            r=json.loads(row['summary'])
            board.append(dict(name=display(row['uid']),rank=row['rank'],me=uid==row['uid'],score=row['score'],weapon=r['weapon'],tickets=r['tickets']))
        return dict(rows=board,rank=next((r['rank'] for r in board if r['me']),None))
    key=data.get('key')
    check(isinstance(key,str) and 12<=len(key)<=100)
    cached=one('SELECT body FROM receipt WHERE uid=? AND key=?',uid,key)
    if cached:
        return dict(**profile(),**json.loads(cached[0]))
    extra={}
    if path=='buy':
        count=data.get('count')
        check(type(count)==int and count>=1)
        check(not run,'항해를 마친 후 구매해 주세요.')
        check(user['tickets']+count<=8,'레벨업권은 8장까지 보유할 수 있습니다.')
        check(user['gold']>=6*count,'골드가 부족합니다.')
        sql('UPDATE player SET gold=gold-?,tickets=tickets+? WHERE id=?',(6*count,count,uid))
    elif path=='start':
        check(not run,'진행 중인 항해가 있습니다.')
        w=data.get('weapon')
        check(type(w)==int and 0<=w<3)
        count=data.get('tickets')
        check(type(count)==int and (count==0 or count==user['tickets'] and count>0),'레벨업권 보유 수량이 바뀌었습니다.')
        game=dict(id=secrets.token_hex(16),weapon=w,tickets=count,seed=secrets.randbits(32))
        sql('UPDATE player SET tickets=tickets-? WHERE id=?',(count,uid))
        sql('INSERT INTO voyage VALUES(?,?,?,?,?,?)',(game['id'],uid,token,now,json.dumps(game),'{"t":0,"log":[]}'))
    elif path in ('save','take','settle','cancel','reject'):
        if not run or run['id']!=data.get('id'):
            previous=one('SELECT summary FROM record WHERE uid=? AND id=?',uid,data.get('id'))
            if path=='settle' and previous:
                return dict(**profile(),result=json.loads(previous[0]))
            raise ValueError('종료된 항해입니다.')
        snap=json.loads(run['snapshot'])
        config=json.loads(run['config'])
        if path=='take':
            sql('UPDATE voyage SET owner=? WHERE uid=?',(token,uid))
        else:
            check(run['owner']==token,'다른 기기에서 이어받았습니다.')
            if path=='cancel':
                check(snap['t']==0 and (config['tickets']==0 or len(snap['log'])<config['tickets']),'이미 전투가 시작되었습니다.')
                sql('UPDATE player SET tickets=tickets+? WHERE id=?',(config['tickets'],uid))
            if path in ('save','settle'):
                t=data.get('t')
                log=data.get('log')
                check(type(t)==int and snap['t']<=t<=(now-run['started']+.35)*30 and isinstance(log,list)
                    and len(log)<=t+20000 and log[:len(snap['log'])]==snap['log'],'기록 검증 실패')
                if path=='save':
                    last=snap['t']
                    for event in log[len(snap['log']):]:
                        check(type(event)==list and len(event)==2 and all(type(v)==int for v in event)
                              and last<=event[0]<=t and 0<=event[1]<=131,'기록 검증 실패')
                        last=event[0]
                    sql('UPDATE voyage SET snapshot=? WHERE uid=?',(json.dumps(dict(t=t,log=log)),uid))
                    return {}
                summary=preflight if preflight is not None else verify(data,now,run['started'],config)
                summary.update(weapon=config['weapon'],tickets=config['tickets'],date=int(time.time()*1000),previous=profile()['best'])
                sql('INSERT INTO record(uid,id,score,summary) VALUES(?,?,?,?)',(uid,run['id'],summary['score'],json.dumps(summary)))
                sql('UPDATE player SET gold=gold+? WHERE id=?',(summary['earned'],uid))
                extra['result']=summary
            if path!='save':
                sql('DELETE FROM voyage WHERE uid=?',(uid,))
    elif path=='code':
        pin=secrets.token_hex(8)
        sql('UPDATE player SET pin=?,expires=? WHERE id=?',(digest(pin),now+300,uid))
        return dict(pin=pin)
    elif path=='link':
        check(not run,'먼저 진행 중인 항해를 마쳐 주세요.')
        target=one('SELECT id FROM player WHERE pin=? AND expires>?',digest(data['pin']),now)
        check(target and target[0]!=uid,'연결 번호가 만료되었거나 올바르지 않습니다.')
        uid=target[0]
        sql('UPDATE device SET uid=? WHERE token=?',(uid,token))
        sql('UPDATE player SET pin=NULL,linked=1 WHERE id=?',(uid,))
        return profile()
    elif path=='support':
        msg=data['message'].strip()
        check(0<len(msg)<=500)
        extra['case']=sql('INSERT INTO inquiry(uid,body) VALUES(?,?)',(uid,msg)).lastrowid
    elif path=='delete':
        check(data['confirm']==display(uid))
        sql('DELETE FROM player WHERE id=?',(uid,))
        return dict(deleted=True)
    elif path=='erase':
        check(data['confirm']==display(uid) and not run,'항해를 마친 후 삭제해 주세요.')
        sql('DELETE FROM record WHERE uid=?',(uid,))
        sql('DELETE FROM receipt WHERE uid=?',(uid,))
    else:
        raise ValueError('알 수 없는 요청입니다.')
    result=dict(**profile(),**extra)
    if path in ('buy','support'):
        sql('INSERT INTO receipt VALUES(?,?,?)',(uid,key,json.dumps(extra)))
    return result

class Harbor(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(ROOT/'web'),**kwargs)
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin','*')
        self.send_header('Access-Control-Allow-Headers','Content-Type, Authorization')
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        super().end_headers()
    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header('Access-Control-Allow-Methods','GET,POST,OPTIONS')
        self.end_headers()
    def do_POST(self):
        try:
            check(self.path.startswith('/api/'))
            size=int(self.headers.get('Content-Length',0))
            check(0<size<=5000000)
            payload=json.loads(self.rfile.read(size))
            check(type(payload)==dict and isinstance(payload.get('id',''),str))
            auth=self.headers.get('Authorization','')
            check(auth.startswith('Bearer ') and len(auth)==71 and all(ch in '0123456789abcdef' for ch in auth[7:]))
            with contextlib.closing(db()) as con, con:
                route=self.path[5:]
                owner=digest(auth[7:])
                checked=None
                if route=='settle':
                    # Verify without blocking unrelated writers. Recheck the owner,
                    # run id and snapshot prefix inside the settlement transaction.
                    state=con.execute('SELECT config,started FROM voyage WHERE id=? AND owner=?',
                                      (payload.get('id'),owner)).fetchone()
                    if state:
                        checked=verify(payload,time.time(),state['started'],json.loads(state['config']))
                if route not in ('board','history','profile'):
                    con.execute('BEGIN IMMEDIATE')
                result=process(con,route,owner,payload,checked)
            status=200
        except ValueError as error:
            status=409
            result=dict(error=str(error) if type(error)==ValueError else '입력 형식 오류')
        except (KeyError,TypeError,OverflowError,AttributeError,RecursionError):
            status,result=400,dict(error='입력 형식 오류')
        except (OSError,sqlite3.Error,subprocess.TimeoutExpired):
            status,result=503,dict(error='항구 서버 응답 지연')
        body=json.dumps(result,ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header('Content-Type','application/json; charset=utf-8')
        self.send_header('Content-Length',str(len(body)))
        self.end_headers()
        self.wfile.write(body)
if __name__=='__main__':
    init()
    ThreadingHTTPServer((os.environ.get('BEACON_HOST','127.0.0.1'),int(os.environ.get('BEACON_PORT',8787))),Harbor).serve_forever()
