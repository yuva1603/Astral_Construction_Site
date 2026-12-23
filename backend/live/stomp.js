// A small STOMP 1.2 server over WebSocket. Browsers can only listen here:
// changes go through the HTTP API, which checks them and then calls publish().
const { WebSocketServer } = require('ws');

const HEARTBEAT_MS = 20000;
const MAX_SUBSCRIPTIONS = 10;

const escapeHeader = (v) => String(v).replace(/[\\\n\r:]/g, (c) => ({ '\\': '\\\\', '\n': '\\n', '\r': '\\r', ':': '\\c' })[c]);
const unescapeHeader = (v) => v.replace(/\\([\\nrc])/g, (_, c) => ({ '\\': '\\', n: '\n', r: '\r', c: ':' })[c]);

const buildFrame = (command, headers = {}, body = '') => (
  `${command}\n${Object.entries(headers).map(([k, v]) => `${k}:${escapeHeader(v)}\n`).join('')}\n${body}\0`
);

const parseFrame = (text) => {
  const clean = text.replace(/^[\r\n]+/, '').replace(/\0[\r\n]*$/, '');
  if (!clean) return null; // heartbeat
  const split = clean.search(/\r?\n\r?\n/);
  const [command, ...lines] = (split === -1 ? clean : clean.slice(0, split)).split(/\r?\n/);
  const headers = {};
  for (const line of lines) {
    const at = line.indexOf(':');
    // The first value wins when a header is repeated
    if (at > 0 && !(line.slice(0, at) in headers)) headers[line.slice(0, at)] = unescapeHeader(line.slice(at + 1));
  }
  return { command, headers };
};

// topics: { '/topic/name': async (token) => boolean }
const createStompServer = ({ server, path, topics }) => {
  const wss = new WebSocketServer({
    server,
    path,
    maxPayload: 8 * 1024,
    handleProtocols: (offered) => (offered.has('v12.stomp') ? 'v12.stomp' : false)
  });
  let nextMessageId = 1;

  const fail = (socket, message) => {
    if (socket.readyState === socket.OPEN) socket.send(buildFrame('ERROR', { message }));
    socket.close();
  };

  const handle = async (socket, { command, headers }) => {
    if (command === 'CONNECT' || command === 'STOMP') {
      if (!(headers['accept-version'] || '').split(',').includes('1.2')) return fail(socket, 'STOMP 1.2 is required');
      socket.token = headers.token || '';
      socket.connected = true;
      return socket.send(buildFrame('CONNECTED', { version: '1.2', 'heart-beat': `${HEARTBEAT_MS},${HEARTBEAT_MS}` }));
    }
    if (!socket.connected) return fail(socket, 'Send CONNECT first');

    if (command === 'SUBSCRIBE') {
      const { id, destination } = headers;
      const allowed = Object.hasOwn(topics, destination || '') && (await topics[destination](socket.token));
      if (!id || !allowed) return fail(socket, 'Subscription refused');
      if (socket.subscriptions.size >= MAX_SUBSCRIPTIONS) return fail(socket, 'Too many subscriptions');
      socket.subscriptions.set(id, destination);
      return undefined;
    }
    if (command === 'UNSUBSCRIBE') return socket.subscriptions.delete(headers.id);
    if (command === 'DISCONNECT') {
      if (headers.receipt) socket.send(buildFrame('RECEIPT', { 'receipt-id': headers.receipt }));
      return socket.close();
    }
    return fail(socket, `${command} is not supported`);
  };

  wss.on('connection', (socket) => {
    socket.subscriptions = new Map();
    socket.lastSeen = Date.now();
    socket.on('error', () => socket.terminate());
    socket.on('message', (data) => {
      socket.lastSeen = Date.now();
      const frame = parseFrame(data.toString());
      if (!frame) return;
      // One after another, so CONNECT is always finished before SUBSCRIBE
      socket.queue = (socket.queue || Promise.resolve())
        .then(() => handle(socket, frame))
        .catch(() => fail(socket, 'Server error'));
    });
  });

  const timer = setInterval(() => {
    for (const socket of wss.clients) {
      if (Date.now() - socket.lastSeen > HEARTBEAT_MS * 2.5) socket.terminate();
      else if (socket.connected && socket.readyState === socket.OPEN) socket.send('\n');
    }
  }, HEARTBEAT_MS);
  timer.unref();
  wss.on('close', () => clearInterval(timer));

  return {
    publish(destination, payload) {
      const body = JSON.stringify(payload);
      for (const socket of wss.clients) {
        if (socket.readyState !== socket.OPEN) continue;
        for (const [id, topic] of socket.subscriptions) {
          if (topic !== destination) continue;
          socket.send(buildFrame('MESSAGE', {
            destination, subscription: id, 'message-id': nextMessageId++, 'content-type': 'application/json'
          }, body));
        }
      }
    },
    close: () => { for (const socket of wss.clients) socket.terminate(); wss.close(); }
  };
};

module.exports = { createStompServer, buildFrame, parseFrame };
