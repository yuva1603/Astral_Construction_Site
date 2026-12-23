process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-key';

const { test, before, after, mock } = require('node:test');
const assert = require('node:assert');
const WebSocket = require('ws');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Enquiry = require('../models/Enquiry');
const createApp = require('../app');
const { attachLive } = require('../live');
const { buildFrame, parseFrame } = require('../live/stomp');
const { createFloors } = require('../live/floors');

let server; let live; let port;
before(async () => {
  server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  live = attachLive(server);
  port = server.address().port;
});
after(() => { live.close(); server.close(); });

const connect = async (token = '') => {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/live`, 'v12.stomp');
  const frames = []; const waiting = [];
  ws.on('message', (d) => { const text = d.toString(); if (text === '\n') return; const next = waiting.shift(); if (next) next(text); else frames.push(text); });
  await new Promise((resolve) => ws.once('open', resolve));
  const read = () => (frames.length ? Promise.resolve(frames.shift()) : new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('no frame')), 3000);
    waiting.push((t) => { clearTimeout(timer); resolve(t); });
  }));
  ws.send(buildFrame('CONNECT', { 'accept-version': '1.2', token }));
  assert.equal(parseFrame(await read()).command, 'CONNECTED');
  return { ws, read, subscribe: (destination) => ws.send(buildFrame('SUBSCRIBE', { id: '1', destination })) };
};
const body = (frame) => JSON.parse(frame.slice(frame.indexOf('\n\n') + 2, -1));
const call = (method, url, data) => fetch(`http://127.0.0.1:${port}${url}`, { method, headers: { 'Content-Type': 'application/json' }, body: data && JSON.stringify(data) });

test('a hold reaches other browsers, and only its owner can release it', async () => {
  const c = await connect(); c.subscribe('/topic/floors');
  await new Promise((r) => setTimeout(r, 100));
  const res = await call('POST', '/api/floors/20/hold');
  assert.equal(res.status, 201);
  const { token } = await res.json();
  const pushed = body(await c.read());
  assert.equal(pushed.floor, 20);
  assert.equal(pushed.token, undefined);
  assert.equal((await call('POST', '/api/floors/20/hold')).status, 409);
  assert.equal((await call('DELETE', '/api/floors/20/hold', { token: 'wrong' })).status, 403);
  assert.equal((await call('DELETE', '/api/floors/20/hold', { token })).status, 200);
  assert.deepEqual(body(await c.read()), { floor: 20, until: null });
  c.ws.close();
});

test('floors outside the tower and a third hold are refused', async () => {
  for (const bad of ['3', '42', 'x', '5.5']) assert.equal((await call('POST', `/api/floors/${bad}/hold`)).status, 400);
  const a = await (await call('POST', '/api/floors/10/hold')).json();
  const b = await (await call('POST', '/api/floors/11/hold')).json();
  assert.equal((await call('POST', '/api/floors/12/hold')).status, 429);
  await call('DELETE', '/api/floors/10/hold', { token: a.token });
  await call('DELETE', '/api/floors/11/hold', { token: b.token });
});

test('a hold ends by itself', async () => {
  const changes = [];
  const floors = createFloors({ onChange: (c) => changes.push(c), holdMs: 30 });
  floors.hold(30, 'me');
  await new Promise((r) => setTimeout(r, 90));
  assert.deepEqual(changes.at(-1), { floor: 30, until: null });
});

test('customer leads are only sent to admins', async () => {
  const visitor = await connect(); visitor.subscribe('/topic/leads');
  assert.equal(parseFrame(await visitor.read()).command, 'ERROR');

  mock.method(User, 'findById', () => ({ select: async () => ({ username: 'boss' }) }));
  mock.method(Enquiry.prototype, 'save', async function save() { return this; });
  const admin = await connect(jwt.sign({ id: '507f1f77bcf86cd799439011' }, process.env.JWT_SECRET));
  admin.subscribe('/topic/leads');
  await new Promise((r) => setTimeout(r, 100));
  const res = await call('POST', '/api/enquiries', { name: 'Lead One', phone: '0000000000', email: 'a@b.co', projectInterested: 'Nilaveen Sealine' });
  assert.equal(res.status, 201);
  assert.equal(body(await admin.read()).name, 'Lead One');
  admin.ws.close();
});

test('browsers cannot publish, or use unknown topics', async () => {
  const a = await connect(); a.ws.send(buildFrame('SEND', { destination: '/topic/floors' }, '{}'));
  assert.equal(parseFrame(await a.read()).command, 'ERROR');
  const b = await connect(); b.subscribe('constructor');
  assert.equal(parseFrame(await b.read()).command, 'ERROR');
});
