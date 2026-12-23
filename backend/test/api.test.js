process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-key';

const { test, before, after, beforeEach, mock } = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Enquiry = require('../models/Enquiry');
const createApp = require('../app');

let server;
let base;
const start = async () => {
  server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
};
const send = (method, url, body, token) => fetch(base + url, {
  method,
  headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
  body: body && JSON.stringify(body)
});
const lead = { name: 'Test', phone: '0000000000', email: 'a@b.co', projectInterested: 'Nilaveen Sealine' };

// A new app per test keeps the rate-limit counters separate
beforeEach(async () => { mock.restoreAll(); if (server) server.close(); await start(); });
before(() => mock.method(console, 'error', () => {}));
after(() => server.close());

test('enquiries need a token', async () => {
  assert.equal((await send('GET', '/api/enquiries')).status, 401);
});

test('a token signed with the old public key is refused', async () => {
  const forged = jwt.sign({ id: '507f1f77bcf86cd799439011' }, ['Voora', 'SuperSecretSecret123!'].join(''));
  assert.equal((await send('GET', '/api/enquiries', null, forged)).status, 401);
});

test('a valid token for a deleted account is refused', async () => {
  mock.method(User, 'findById', () => ({ select: async () => null }));
  const token = jwt.sign({ id: '507f1f77bcf86cd799439011' }, process.env.JWT_SECRET);
  assert.equal((await send('GET', '/api/enquiries', null, token)).status, 401);
  assert.equal((await send('DELETE', '/api/projects/507f1f77bcf86cd799439011', null, token)).status, 401);
});

test('an admin can sign in and read enquiries', async () => {
  const user = new User({ username: 'boss', password: await bcrypt.hash('right-pass', 4) });
  mock.method(User, 'findOne', async () => user);
  mock.method(User, 'findById', () => ({ select: async () => user }));
  mock.method(Enquiry, 'find', () => ({ sort: async () => [{ name: 'Lead' }] }));
  assert.equal((await send('POST', '/api/auth/login', { username: 'boss', password: 'wrong' })).status, 401);
  const res = await send('POST', '/api/auth/login', { username: 'boss', password: 'right-pass' });
  assert.equal(res.status, 200);
  const list = await send('GET', '/api/enquiries', null, (await res.json()).token);
  assert.deepEqual(await list.json(), [{ name: 'Lead' }]);
});

test('login refuses objects and missing bodies', async () => {
  assert.equal((await send('POST', '/api/auth/login', { username: { $ne: null }, password: 'x' })).status, 400);
  assert.equal((await send('POST', '/api/auth/login')).status, 400);
});

test('login is limited after 10 failures', async () => {
  mock.method(User, 'findOne', async () => null);
  const codes = [];
  for (let i = 0; i < 11; i += 1) codes.push((await send('POST', '/api/auth/login', { username: 'a', password: 'b' })).status);
  assert.deepEqual(codes, [...Array(10).fill(401), 429]);
});

test('enquiries are checked, then saved', async () => {
  const saved = [];
  mock.method(Enquiry.prototype, 'save', async function save() { saved.push(this); return this; });
  assert.equal((await send('POST', '/api/enquiries', { ...lead, projectInterested: '' })).status, 400);
  assert.equal((await send('POST', '/api/enquiries', { ...lead, email: 'nope' })).status, 400);
  assert.equal((await send('POST', '/api/enquiries', { ...lead, message: 'x'.repeat(2001) })).status, 400);
  assert.equal((await send('POST', '/api/enquiries', { ...lead, type: 'bogus' })).status, 201);
  assert.equal(saved.length, 1);
  assert.equal(saved[0].type, 'general');
});

test('form limit does not block reading enquiries', async () => {
  mock.method(Enquiry.prototype, 'save', async function save() { return this; });
  let last;
  for (let i = 0; i < 21; i += 1) last = (await send('POST', '/api/enquiries', lead)).status;
  assert.equal(last, 429);
  assert.equal((await send('GET', '/api/enquiries')).status, 401);
});

test('the server will not start without JWT_SECRET', () => {
  const env = { ...process.env, JWT_SECRET: '', MONGO_URI: '' };
  const run = spawnSync(process.execPath, [path.join(__dirname, '../server.js')], { env, encoding: 'utf8', timeout: 20000 });
  assert.notEqual(run.status, 0);
  assert.match(run.stderr, /JWT_SECRET is not set/);
});
