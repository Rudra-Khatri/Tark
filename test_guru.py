import os
import tempfile
from pathlib import Path
import pytest
from fastapi.testclient import TestClient
from mathcheck import compare, number
from sympy import symbols, solve
import server

@pytest.fixture
def client(monkeypatch,tmp_path):
    monkeypatch.setattr(server,'postgres','')
    monkeypatch.setattr(server,'db',str(tmp_path/'test.db'))
    monkeypatch.setattr(server,'key',None)
    with server.sqlite3.connect(server.db) as db:db.executescript(Path('001.sql').read_text())
    return TestClient(server.app)

def test_isolation_and_outage(client):
    other=TestClient(server.app)
    assert client.get('/api/state').json()['data']=={}
    assert client.post('/api/state',json={}).status_code==403
    headers={'X-Guru':'1'}
    assert client.post('/api/state',headers=headers,json={'h':[1]}).status_code==200
    assert client.get('/api/state').json()['data']=={'h':[1]}
    assert other.get('/api/state').json()['data']=={}
    assert client.post('/api/speak',headers=headers,json={}).status_code==503
    assert client.get('/.env').status_code==404

def test_invalid_upload(client,monkeypatch):
    client.get('/api/state')
    monkeypatch.setattr(server,'key',True)
    assert client.post('/api/pages',headers={'X-Guru':'1'},files={'file':('fake.jpg',b'not image')}).status_code==415

@pytest.mark.parametrize('a,b,v',[('1/2','0.5',True),('1/2','3/6',True),('3 A','3 V',None),('3 A','3',False),('3 A','6/2 A',True),('x = ±5','-5, +5',True),('x = ±5','5',False),('x = ±7','±5',False),('3','1/0',None),('3','import os',None)])
def test_equivalence(a,b,v):assert compare(a,b) is v

def test_bank():
    rows=[line.split('|') for line in Path('bank.ts').read_text(encoding='utf8').splitlines() if line.count('|')==5 and 'split(' not in line]
    assert len(rows)==64
    assert len(set(r[0] for r in rows))==64
    for r in rows:assert all(r) and r[1]!=r[2]
    x=symbols("x",real=True)
    for i,n in enumerate([25,49]):assert compare(rows[i][1],','.join(map(str,solve(x*x-n,x))))
    assert solve(x*x-4*x,x)==[0,4] and solve(x*x+4,x)==[]
    for i,value in {4:6,5:24,8:4,9:7,10:-4,12:4,13:5,16:15,17:2+9*3,18:sum(range(1,21)),19:-4,20:.5,21:1,22:1,24:5,26:5,27:6,28:.5,29:.5,30:.65,31:.5,32:30,33:4,37:1.5,38:2,41:3,42:3,43:.2,55:100}.items():
        assert float(number(rows[i][1])[0])==pytest.approx(value)

