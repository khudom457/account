#!/usr/bin/env python3
"""Exercise the actual D1 mutation SQL against SQLite with transactions and concurrent buyers."""
from pathlib import Path
import re
import sqlite3
import tempfile
import threading
import unittest

ROOT = Path(__file__).resolve().parents[2]
QUERIES = dict(re.findall(r'export const (\w+) = `([\s\S]*?)`;', (ROOT / 'lib/store-queries.ts').read_text()))
AT = '2026-11-29T00:00:00.000Z'

def connection(path=':memory:'):
    db = sqlite3.connect(path, timeout=10)
    db.execute('PRAGMA foreign_keys=ON')
    return db

def install(db):
    for file in sorted((ROOT / 'drizzle').glob('*.sql')):
        db.executescript(file.read_text())
    db.execute("INSERT INTO store_users VALUES('alice','Alice','alice@example.test','admin',1000,?)", (AT,))
    db.execute("INSERT INTO store_users VALUES('bob','Bob','bob@example.test','customer',1000,?)", (AT,))
    db.execute("INSERT INTO store_products VALUES('p','Demo product','account','KH',250,NULL,'[]','Demo',1,0,NULL)")
    db.executemany("INSERT INTO store_inventory VALUES(?,'p',?,NULL,?)", [('i1','DEMO-1',AT),('i2','DEMO-2',AT)])
    db.commit()

def order(db, oid, uid, qty, request_id, price=250):
    # D1 batch() executes each operation in order as one rollback-on-failure transaction.
    with db:
        db.execute('BEGIN IMMEDIATE')
        db.execute(QUERIES['INSERT_ORDER'], (oid,price,qty,price*qty,'monthly',1,request_id,AT,uid,'p',price,0,price*qty,qty))
        db.execute(QUERIES['RESERVE_INVENTORY'], (oid,'p',qty,oid,uid))
        db.execute(QUERIES['DEBIT_ORDER'], (oid,uid,oid,uid))
        db.execute(QUERIES['RECORD_ORDER_TRANSACTION'], ('purchase_'+oid,oid))

def review(db, tid, token, status='approved'):
    with db:
        db.execute('BEGIN IMMEDIATE')
        db.execute(QUERIES['REVIEW_TOPUP'], (status,'Verified demo',token,'alice',tid))
        db.execute(QUERIES['CREDIT_TOPUP'], (tid,token,tid,token))
        db.execute(QUERIES['RECORD_TOPUP_TRANSACTION'], ('topup_'+tid,AT,tid,token))

class AtomicStoreTests(unittest.TestCase):
    def setUp(self):
        self.db=connection()
        install(self.db)
    def tearDown(self):
        self.db.close()
    def balance(self,uid='alice'):
        return self.db.execute('SELECT balance_cents FROM store_users WHERE id=?',(uid,)).fetchone()[0]
    def test_purchase_reserves_exact_units_and_debits_once(self):
        order(self.db,'order1','alice',2,'request-1')
        self.assertEqual(self.balance(),500)
        self.assertEqual(self.db.execute("SELECT COUNT(*) FROM store_inventory WHERE order_id='order1'").fetchone()[0],2)
        self.assertEqual(self.db.execute('SELECT amount_cents FROM store_transactions').fetchone()[0],-500)
    def test_retry_with_same_request_id_never_debits_again(self):
        order(self.db,'order1','alice',1,'request-1')
        order(self.db,'order2','alice',1,'request-1')
        self.assertEqual(self.balance(),750)
        self.assertEqual(self.db.execute('SELECT COUNT(*) FROM store_orders').fetchone()[0],1)
        self.assertEqual(self.db.execute('SELECT COUNT(*) FROM store_transactions').fetchone()[0],1)
    def test_insufficient_funds_and_stock_do_not_partially_write(self):
        self.db.execute("UPDATE store_users SET balance_cents=100 WHERE id='alice'")
        self.db.commit()
        order(self.db,'poor','alice',1,'request-poor')
        order(self.db,'short','bob',3,'request-short')
        self.assertEqual(self.balance(),100)
        self.assertEqual(self.balance('bob'),1000)
        self.assertEqual(self.db.execute('SELECT COUNT(*) FROM store_orders').fetchone()[0],0)
        self.assertEqual(self.db.execute('SELECT COUNT(*) FROM store_inventory WHERE order_id IS NULL').fetchone()[0],2)
    def test_stale_price_is_rejected(self):
        self.db.execute("UPDATE store_products SET price_cents=300 WHERE id='p'")
        self.db.commit()
        order(self.db,'stale','alice',1,'request-stale')
        self.assertEqual(self.balance(),1000)
        self.assertEqual(self.db.execute('SELECT COUNT(*) FROM store_orders').fetchone()[0],0)
    def test_topup_repeated_approval_credits_once(self):
        self.db.execute("INSERT INTO store_topups(id,user_id,amount_cents,reference,status,note,created_at) VALUES('t','bob',700,'ref','pending','',?)", (AT,))
        self.db.commit()
        review(self.db,'t','first')
        review(self.db,'t','second')
        review(self.db,'t','third','rejected')
        self.assertEqual(self.balance('bob'),1700)
        self.assertEqual(self.db.execute("SELECT status FROM store_topups WHERE id='t'").fetchone()[0],'approved')
        self.assertEqual(self.db.execute("SELECT COUNT(*) FROM store_transactions WHERE type='topup'").fetchone()[0],1)
    def test_rejected_topup_never_credits(self):
        self.db.execute("INSERT INTO store_topups(id,user_id,amount_cents,reference,status,note,created_at) VALUES('t','bob',700,'ref','pending','',?)", (AT,))
        self.db.commit()
        review(self.db,'t','first','rejected')
        review(self.db,'t','second')
        self.assertEqual(self.balance('bob'),1000)
        self.assertEqual(self.db.execute('SELECT COUNT(*) FROM store_transactions').fetchone()[0],0)
    def test_database_failure_rolls_back_entire_purchase(self):
        self.db.execute("INSERT INTO store_transactions VALUES('purchase_order1','alice','test',1,'Conflict',?)",(AT,))
        self.db.commit()
        with self.assertRaises(sqlite3.IntegrityError):
            order(self.db,'order1','alice',1,'request1')
        self.assertEqual(self.balance(),1000)
        self.assertEqual(self.db.execute('SELECT COUNT(*) FROM store_orders').fetchone()[0],0)
        self.assertEqual(self.db.execute('SELECT COUNT(*) FROM store_inventory WHERE order_id IS NULL').fetchone()[0],2)
    def test_concurrent_buyers_cannot_oversell(self):
        with tempfile.TemporaryDirectory() as tmp:
            path=str(Path(tmp)/'store.sqlite')
            setup=connection(path)
            install(setup)
            setup.execute("DELETE FROM store_inventory WHERE id='i2'")
            setup.commit();setup.close()
            errors=[]
            def buy(uid):
                db=connection(path)
                try: order(db,uid+'-order',uid,1,uid+'-request')
                except Exception as e: errors.append(e)
                finally: db.close()
            a=threading.Thread(target=buy,args=('alice',))
            b=threading.Thread(target=buy,args=('bob',))
            a.start();b.start();a.join();b.join()
            self.assertEqual(errors,[])
            result=connection(path)
            self.assertEqual(result.execute('SELECT COUNT(*) FROM store_orders').fetchone()[0],1)
            self.assertEqual(result.execute('SELECT SUM(balance_cents) FROM store_users').fetchone()[0],1750)
            self.assertEqual(result.execute('SELECT COUNT(*) FROM store_inventory WHERE order_id IS NOT NULL').fetchone()[0],1)
            result.close()

if __name__ == '__main__':
    unittest.main(verbosity=2)
