"""Exercise isolated wallets, input replay and ranking under concurrent attempts."""
import concurrent.futures
import contextlib
import os
import secrets
import tempfile
import time
import unittest
import server

class HarborCases(unittest.TestCase):
    def setUp(self):
        self.folder=tempfile.TemporaryDirectory()
        self.addCleanup(self.folder.cleanup)
        self.addCleanup(setattr,server,'DATA',server.DATA)
        server.DATA=os.path.join(self.folder.name,'test.db')
        server.init()
        for token in ['a','b','c']:
            self.call(token,'enter')

    def call(self,who,path,**payload):
        with contextlib.closing(server.db()) as con,con:
            con.execute('BEGIN IMMEDIATE')
            payload.setdefault('key',secrets.token_hex(16))
            return server.process(con,path,who*64,payload)

    def attempt(self,who,sec):
        run=self.call(who,'start',weapon=0,tickets=0)['run']
        with contextlib.closing(server.db()) as con,con:
            con.execute('UPDATE voyage SET started=? WHERE id=?',(time.time()-sec-1,run['id']))
        params=dict(id=run['id'],log=[],reason='포기',t=sec*30)
        return params,self.call(who,'settle',**params)

    def test_reward_and_receipt(self):
        r=self.call('a','start',weapon=2,tickets=0)['run']
        with self.assertRaises(ValueError):
            self.call('a','settle',id=r['id'],t=9000000,log=[],reason='포기')
        with self.assertRaises(ValueError):
            self.call('a','settle',id=r['id'],t=0,log=[[0,130]],reason='포기')
        self.assertIsNone(self.call('a','profile')['best'])
        self.call('a','cancel',id=r['id'])
        args,out=self.attempt('a',10)
        self.assertEqual(out['result']['score'],10)
        self.assertEqual(out['gold'],1)
        self.assertEqual(self.call('a','settle',**args)['gold'],1)
        self.assertEqual(len(self.call('a','history')['recent']),1)
        self.assertEqual(self.attempt('a',9)[1]['gold'],1)

    def test_order_limits_and_concurrent_balance(self):
        with contextlib.closing(server.db()) as con,con:
            con.execute('UPDATE player SET gold=48 WHERE id=1')
        def buy(q):
            try:
                return self.call('a','buy',count=6)
            except ValueError:
                return None
        with concurrent.futures.ThreadPoolExecutor(2) as executor:
            self.assertEqual(sum(bool(x) for x in executor.map(buy,[1,2])),1)
        self.assertEqual(self.call('a','profile')['gold'],12)
        key=secrets.token_hex(16)
        for _ in range(2):
            self.assertEqual(self.call('a','buy',key=key,count=2)['gold'],0)
        with self.assertRaises(ValueError):
            self.call('a','buy',count=1)
        with self.assertRaises(ValueError):
            self.call('a','start',weapon=0,tickets=3)
        v=self.call('a','start',weapon=1,tickets=8)
        self.assertEqual(v['tickets'],0)
        self.assertEqual(v['run']['tickets'],8)
        self.assertEqual(self.call('a','cancel',id=v['run']['id'])['tickets'],8)
        self.assertIsNone(self.call('a','profile')['best'])

    def test_ticket_clock_and_offline_fallback(self):
        import json
        import subprocess
        from pathlib import Path
        with contextlib.closing(server.db()) as con,con:
            con.execute('UPDATE player SET gold=48 WHERE id=1')
        self.call('a','buy',count=8)
        r=self.call('a','start',weapon=2,tickets=8)['run']
        with contextlib.closing(server.db()) as con,con:
            con.execute('UPDATE voyage SET started=? WHERE id=?',(time.time()-61,r['id']))
        simulator='''
const T=require('./web/tide')
let s=T.create(JSON.parse(process.argv[1]))
while(s.t<1800&&!s.dead){
 while(s.cards.length)T.choose(s,0)
 let u=1+(Math.floor(s.t/16)*5)%128
 if(s.t%16===0)s.log.push([s.t,u])
 T.tick(s,u)
}
console.log(JSON.stringify({log:s.log,t:s.t,reason:s.dead||'포기',clock:s.clock}))
'''
        history=json.loads(subprocess.check_output(['node','-e',simulator,json.dumps(r)],cwd=Path(__file__).resolve().parent))
        self.assertEqual(history['clock'],180)
        self.assertEqual(history['t'],1800)
        self.assertEqual(sum(v>=129 and t==0 for t,v in history['log']),8)
        self.call('a','save',id=r['id'],t=1,log=history['log'][:9])
        self.assertEqual(self.call('a','profile')['gold'],0)
        with self.assertRaises(ValueError):
            self.call('a','cancel',id=r['id'])
        result=self.call('a','settle',id=r['id'],**history)
        self.assertEqual(result['gold'],6)
        self.assertEqual(result['tickets'],0)
        self.assertEqual(result['result']['score'],60)
        self.assertEqual(result['result']['earned'],6)
        self.assertEqual(self.call('a','settle',id=r['id'],**history)['gold'],6)

    def test_board_and_ties(self):
        self.assertEqual(self.call('a','board')['rows'],[])
        self.attempt('a',2)
        self.attempt('b',2)
        self.attempt('a',2)
        self.assertEqual(self.call('a','board')['rank'],1)
        self.assertEqual(self.call('b','board')['rank'],2)
        self.assertEqual(len(self.call('c','board')['rows']),2)
        self.attempt('b',3)
        self.assertEqual(self.call('b','board')['rank'],1)
        self.assertEqual(self.call('a','board')['rank'],2)
        self.assertEqual(len(self.call('a','history')['recent']),2)
        self.assertEqual(self.call('c','history')['recent'],[])

    def test_transfer_and_privacy(self):
        name=self.call('a','profile')['name']
        pin=self.call('a','code')['pin']
        self.assertEqual(self.call('b','link',pin=pin)['name'],name)
        with self.assertRaises(ValueError):
            self.call('c','link',pin=pin)
        r=self.call('a','start',weapon=2,tickets=0)['run']
        with self.assertRaises(ValueError):
            self.call('b','start',weapon=1,tickets=0)
        self.call('a','save',id=r['id'],t=1,log=[[0,12]])
        snap=self.call('b','take',id=r['id'])['run']['snap']
        self.assertEqual(snap,dict(t=1,log=[[0,12]]))
        with self.assertRaises(ValueError):
            self.call('a','settle',id=r['id'],reason='포기',**snap)
        with self.assertRaises(ValueError):
            self.call('b','cancel',id=r['id'])
        self.call('b','settle',id=r['id'],reason='포기',**snap)
        self.assertEqual(self.call('a','board')['rank'],1)
        self.call('b','erase',confirm=name)
        self.assertIsNone(self.call('a','board')['rank'])
        self.call('a','delete',confirm=name)
        with self.assertRaises(ValueError):
            self.call('b','profile')
        self.assertNotEqual(self.call('c','profile')['name'],name)

if __name__=='__main__':
    unittest.main()
