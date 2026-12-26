from pathlib import Path
import pytest
from fastapi.testclient import TestClient
from mathcheck import compare
import server

@pytest.fixture
def client(monkeypatch, tmp_path):
    monkeypatch.setattr(server, 'postgres', '')
    monkeypatch.setattr(server, 'db', str(tmp_path / 'test.db'))
    monkeypatch.setattr(server, 'key', None)
    with server.sqlite3.connect(server.db) as db:
        db.executescript(Path('001.sql').read_text())
    return TestClient(server.app)

def test_isolation_and_outage(client):
    other = TestClient(server.app)
    assert client.get('/api/state').json()['data'] == {}
    assert client.post('/api/state', json={}).status_code == 403
    headers = {'X-Tark': '1'}
    assert client.post('/api/state', headers=headers, json={'h': [1]}).status_code == 200
    assert client.get('/api/state').json()['data'] == {'h': [1]}
    assert other.get('/api/state').json()['data'] == {}
    assert client.post('/api/speak', headers=headers, json={}).status_code == 503
    assert client.get('/.env').status_code == 404

def test_invalid_upload(client, monkeypatch):
    client.get('/api/state')
    monkeypatch.setattr(server, 'key', True)
    assert client.post('/api/pages', headers={'X-Tark': '1'}, files={'file': ('fake.jpg', b'not image')}).status_code == 415

@pytest.mark.parametrize('a,b,v', [
    ('1/2', '0.5', True),
    ('1/2', '3/6', True),
    ('0.99', '99%', True),
    ('0.5', '60%', False),
    ('0.25', '1/4', True),
    ('3', '1/0', None),
    ('3', 'import os', None),
])
def test_equivalence(a, b, v):
    assert compare(a, b) is v

def test_bank():
    rows = [
        line.split('|')
        for line in Path('bank.ts').read_text(encoding='utf8').splitlines()
        if line.count('|') == 5 and 'split(' not in line
    ]
    assert len(rows) == 64
    assert len(set(r[0] for r in rows)) == 64
    for r in rows:
        assert all(r) and r[1] != r[2]
