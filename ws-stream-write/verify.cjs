'use strict';

// Independent Node.js 22+ check. No server listens on a port.
const assert = require('node:assert/strict');
const { duplexPair } = require('node:stream');
const http = require('node:http');
const WebSocket = require(process.argv[2]);
const baseline = process.argv.includes('--original');

async function check(mode, count) {
  const server = http.createServer();
  const failure = new Error('Connector failed');
  const [client, peer] = duplexPair();
  const received = [];
  const writes = [];
  const events = [];
  const errors = [];
  let openCount = 0;
  let wss;
  client.setTimeout = peer.setTimeout = function () {
    return this;
  };
  if (mode === 'reject') {
    server.on('upgrade', (req, socket) => {
      socket.end(
        'HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\nContent-Length: 0\r\n\r\n'
      );
    });
  } else if (mode.startsWith('ok')) {
    wss = new WebSocket.Server({
      server,
      perMessageDeflate: mode === 'ok-deflate'
    });
    wss.on('connection', (ws) => {
      if (mode === 'ok-deflate')
        assert.equal(ws.extensions, 'permessage-deflate');
      ws.on('message', (buf) => {
        received.push(buf.toString());
        if (received.length === count) ws.close();
      });
    });
  }
  const ws = new WebSocket('ws://example.invalid/', {
    createConnection(options, cb) {
      if (mode === 'fail') {
        process.nextTick(cb, failure);
        return;
      }
      if (mode === 'abort') return;
      server.emit('connection', peer);
      return client;
    }
  });
  const stream = WebSocket.createWebSocketStream(ws);
  const data = Array.from({ length: count }, (_, i) => 'abc' + i + ' 🌍');
  const result = new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('Timed out: ' + mode)),
      3500
    );
    ws.once('open', () => {
      openCount++;
    });
    stream.on('error', (err) => {
      events.push('error');
      errors.push(err);
    });
    stream.on('end', () => stream.end());
    stream.on('close', () => {
      clearTimeout(timer);
      events.push('close');
      setImmediate(resolve);
    });
  });
  try {
    stream.resume();
    assert.equal(ws.readyState, WebSocket.CONNECTING);
    for (const [i, text] of data.entries()) {
      stream.write(text, (err) => {
        writes.push(err);
        events.push(i);
      });
    }
    if (mode === 'abort') stream.destroy();
    await result;
    const success = mode.startsWith('ok');
    const lost = baseline && !success;
    assert.equal(openCount, Number(success));
    assert.equal(errors.length, Number(!success));
    if (mode === 'fail') assert.equal(errors[0], failure);
    if (mode === 'abort')
      assert.match(errors[0].message, /closed before the connection/);
    if (mode === 'reject') assert.match(errors[0].message, /503/);
    assert.deepEqual(received, success ? data : []);
    assert.equal(writes.length, lost ? 0 : count);
    for (const value of writes) {
      if (success) assert.equal(value == null, true);
      else assert.equal(value, errors[0]);
    }
    assert.deepEqual(events, [
      ...(lost ? [] : data.keys()),
      ...(success ? [] : ['error']),
      'close'
    ]);
    assert.equal(
      stream.writableLength,
      lost ? Buffer.byteLength(data.join('')) : 0
    );
    assert.equal(ws.listenerCount('open'), success ? 0 : lost ? 2 : 1);
  } finally {
    client.destroy();
    peer.destroy();
    if (wss) wss.close();
    server.close();
  }
}

(async () => {
  let runs = 0;
  for (const mode of ['fail', 'abort', 'reject', 'ok', 'ok-deflate']) {
    for (const count of [1, 2, 8, 128]) {
      try {
        await check(mode, count);
      } catch (err) {
        const message = String(err.message).split('\n').slice(0, 5).join(' ');
        console.error(`::error::${mode} with ${count} writes on ${process.version} - ${message}`);
        throw err;
      }
      runs++;
    }
    console.log(mode, 'OK for 1, 2, 8 and 128 writes');
  }
  console.log(
    process.version,
    baseline ? 'original behavior reproduced' : 'patched behavior verified',
    runs,
    'cases'
  );
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
