// Peekaboo sync server. No dependencies: run with `node server/server.js` (Node 18+).
// Keeps shared notes, who they are shared with, and pushes changes to everyone live.
//   PORT (default 8787), DATA (default server/data.json), HOST (default 0.0.0.0)
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { merge3 } = require('../merge.js');

const PORT = +process.env.PORT || 8787;
const HOST = process.env.HOST || '0.0.0.0';
const DATA = process.env.DATA || path.join(__dirname, 'data.json');
const MAX_BODY = 25 * 1024 * 1024;

let db = { users: {}, docs: {} };      // users[username] = { name, hash }, docs[sid] = { sid, owner, members:[usernames], text, images, color, rev, updated, by }
try { db = Object.assign(db, JSON.parse(fs.readFileSync(DATA, 'utf8'))); } catch (e) {}
let saveT = null;
function save() {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    const tmp = DATA + '.tmp';
    try { fs.writeFileSync(tmp, JSON.stringify(db)); fs.renameSync(tmp, DATA); } catch (e) { console.error('save failed', e.message); }
  }, 200);
}

const hash = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
const uname = (u) => String(u || '').toLowerCase().trim();
const validName = (u) => /^[a-z0-9._-]{3,20}$/.test(u);

// live connections: username -> Set(res)
const streams = new Map();
function pushTo(users, event, data) {
  const msg = 'event: ' + event + '\ndata: ' + JSON.stringify(data) + '\n\n';
  users.forEach((u) => (streams.get(u) || []).forEach((res) => { try { res.write(msg); } catch (e) {} }));
}
function view(d) {
  return {
    sid: d.sid, owner: d.owner, text: d.text, images: d.images || {}, color: d.color || '', group: d.group || '', rev: d.rev, updated: d.updated, by: d.by,
    members: d.members.map((u) => ({ u, name: (db.users[u] && db.users[u].name) || u }))
  };
}

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'content-type,x-user,x-secret');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
}
function send(res, code, obj) {
  cors(res);
  res.writeHead(code, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(obj));
}
function body(req) {
  return new Promise((resolve, reject) => {
    let n = 0; const chunks = [];
    req.on('data', (c) => { n += c.length; if (n > MAX_BODY) { reject(new Error('too big')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); } catch (e) { reject(new Error('bad json')); } });
    req.on('error', reject);
  });
}
// Who is calling? First time a username shows up, it is claimed with that secret.
function auth(req, url) {
  const u = uname(req.headers['x-user'] || url.searchParams.get('u'));
  const s = req.headers['x-secret'] || url.searchParams.get('s');
  if (!validName(u) || !s || String(s).length < 16) return null;
  const rec = db.users[u];
  if (!rec) return null;
  return rec.hash === hash(s) ? u : null;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  if (req.method === 'OPTIONS') { cors(res); res.writeHead(204); return res.end(); }
  try {
    if (p === '/api/ping') return send(res, 200, { ok: true });

    if (p === '/api/register' && req.method === 'POST') {
      const b = await body(req);
      const u = uname(b.username), s = String(b.secret || '');
      if (!validName(u) || s.length < 16) return send(res, 400, { error: 'Bad username or secret.' });
      const rec = db.users[u];
      if (rec && rec.hash !== hash(s)) return send(res, 403, { error: 'The username "' + u + '" is already used by someone else on this server.' });
      db.users[u] = { name: String(b.name || u).slice(0, 24), hash: hash(s) };
      save();
      return send(res, 200, { ok: true });
    }

    const me = auth(req, url);
    if (!me) return send(res, 401, { error: 'Not signed in to the share server.' });

    if (p === '/api/events') {
      cors(res);
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
      res.write('retry: 3000\n\n');
      if (!streams.has(me)) streams.set(me, new Set());
      streams.get(me).add(res);
      const ka = setInterval(() => { try { res.write(': ka\n\n'); } catch (e) {} }, 20000);
      req.on('close', () => { clearInterval(ka); const s = streams.get(me); if (s) { s.delete(res); if (!s.size) streams.delete(me); } });
      return;
    }

    if (p === '/api/user') {
      const t = uname(url.searchParams.get('name'));
      return send(res, 200, { exists: !!db.users[t], name: db.users[t] ? db.users[t].name : '' });
    }

    if (p === '/api/docs' && req.method === 'GET') {
      return send(res, 200, { docs: Object.values(db.docs).filter((d) => d.members.includes(me)).map(view) });
    }

    if (p === '/api/docs' && req.method === 'POST') {            // start sharing a note
      const b = await body(req);
      const sid = String(b.sid || '').replace(/[^a-z0-9]/gi, '').slice(0, 40);
      if (!sid) return send(res, 400, { error: 'Missing note id.' });
      if (db.docs[sid]) return send(res, 409, { error: 'This note is already shared.' });
      db.docs[sid] = { sid, owner: me, members: [me], text: String(b.text || ''), images: b.images && typeof b.images === 'object' ? b.images : {}, color: String(b.color || ''), group: String(b.group || '').replace(/\s+/g, ' ').trim().slice(0, 30), rev: 1, updated: Date.now(), by: me };
      save();
      return send(res, 200, { doc: view(db.docs[sid]) });
    }

    let m = /^\/api\/docs\/([a-z0-9]+)\/(push|add|remove|leave)$/i.exec(p);
    if (m && req.method === 'POST') {
      const d = db.docs[m[1]];
      if (!d || !d.members.includes(me)) return send(res, 404, { error: 'That shared note was not found.' });
      const b = await body(req);

      if (m[2] === 'push') {
        const base = String(b.base == null ? '' : b.base), text = String(b.text == null ? '' : b.text);
        let result = d.text;
        if (text !== d.text) result = d.text === base ? text : merge3(base, text, d.text);
        const imgs = b.images && typeof b.images === 'object' ? b.images : {};
        let changed = result !== d.text;
        Object.keys(imgs).forEach((k) => { if (!(k in (d.images || {}))) { d.images = d.images || {}; d.images[k] = imgs[k]; changed = true; } });
        if (typeof b.color === 'string' && b.color && b.color !== d.color) { d.color = b.color; changed = true; }
        if (changed) {
          d.text = result; d.rev++; d.updated = Date.now(); d.by = me; save();
          pushTo(d.members, 'doc', view(d));
        }
        return send(res, 200, { doc: view(d) });
      }
      if (m[2] === 'add') {
        const t = uname(b.username);
        if (!db.users[t]) return send(res, 404, { error: 'Nobody called "' + t + '" has connected to this server yet. Ask them to open Peekaboo once while online.' });
        if (d.members.includes(t)) return send(res, 409, { error: db.users[t].name + ' already has this note.' });
        d.members.push(t); d.rev++; save();
        pushTo(d.members, 'doc', view(d));
        return send(res, 200, { doc: view(d) });
      }
      if (m[2] === 'remove' || m[2] === 'leave') {
        const t = m[2] === 'leave' ? me : uname(b.username);
        if (t !== me && d.owner !== me) return send(res, 403, { error: 'Only the owner can remove other people.' });
        if (!d.members.includes(t)) return send(res, 404, { error: 'That person does not have this note.' });
        if (t === d.owner) {                                   // the owner stops sharing: everyone keeps a plain copy
          const all = d.members.slice(); delete db.docs[d.sid]; save();
          pushTo(all, 'gone', { sid: d.sid });
          return send(res, 200, { gone: true });
        }
        d.members = d.members.filter((x) => x !== t); d.rev++; save();
        pushTo([t], 'gone', { sid: d.sid });
        pushTo(d.members, 'doc', view(d));
        return send(res, 200, t === me ? { gone: true } : { doc: view(d) });
      }
    }
    return send(res, 404, { error: 'Not found.' });
  } catch (e) {
    return send(res, 400, { error: e.message || 'Bad request.' });
  }
});

server.listen(PORT, HOST, () => console.log('Peekaboo sync server listening on http://' + (HOST === '0.0.0.0' ? 'localhost' : HOST) + ':' + PORT + '  (data: ' + DATA + ')'));
