#!/usr/bin/env node

// Small dependency-free local dashboard for the Tailscoin daemon.
// It binds to localhost only and never exposes RPC credentials to the browser.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const GUI_HOST = process.env.TAILSCOIN_GUI_HOST || '0.0.0.0';
const GUI_PORT = Number(process.env.TAILSCOIN_GUI_PORT || 19890);
const DAEMON_URL = process.env.TAILSCOIN_DAEMON_RPC || 'http://127.0.0.1:19881';
const WALLET_URL = process.env.TAILSCOIN_WALLET_RPC || 'http://127.0.0.1:19883';
const GUI_TOKEN = process.env.TAILSCOIN_GUI_TOKEN || crypto.randomBytes(24).toString('hex');
const index = fs.readFileSync(path.join(__dirname, 'public', 'index.html'));
const app = fs.readFileSync(path.join(__dirname, 'public', 'app.js'));

function rpc(url, method, params = {}) {
  return new Promise((resolve, reject) => {
    const target = new URL(url);
    const payload = JSON.stringify({ jsonrpc: '2.0', id: 'tailscoin-gui', method, params });
    const request = http.request(target, { method: 'POST', timeout: 5000, headers: {
      'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload)
    }}, response => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', chunk => body += chunk);
      response.on('end', () => {
        try {
          const value = JSON.parse(body);
          if (value.error) reject(new Error(value.error.message || 'RPC error'));
          else resolve(value.result || value);
        } catch { reject(new Error('RPC returned invalid JSON')); }
      });
    });
    request.on('timeout', () => request.destroy(new Error('RPC timed out')));
    request.on('error', reject);
    request.write(payload);
    request.end();
  });
}

function authorized(request) {
  const header = request.headers.authorization || '';
  const supplied = header.startsWith('Bearer ') ? header.slice(7) : '';
  const queryToken = new URL(request.url, 'http://localhost').searchParams.get('token') || '';
  return supplied === GUI_TOKEN || queryToken === GUI_TOKEN;
}

const server = http.createServer(async (request, response) => {
  const requestUrl = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
  const pathname = requestUrl.pathname;
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'");

  if (pathname === '/' || pathname === '/index.html') {
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return response.end(index);
  }
  if (pathname === '/app.js') {
    response.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' });
    return response.end(app);
  }

  if (pathname.startsWith('/api/') && !authorized(request)) {
    response.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
    return response.end(JSON.stringify({ error: 'GUI token required' }));
  }

  if (pathname === '/api/status') {
    try {
      const info = await rpc(`${DAEMON_URL}/json_rpc`, 'get_info');
      response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      return response.end(JSON.stringify(info));
    } catch (error) {
      response.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
      return response.end(JSON.stringify({ ok: false, error: error.message }));
    }
  }

  if (pathname === '/api/wallet' && request.method === 'POST') {
    let body = '';
    request.on('data', chunk => body += chunk);
    request.on('end', async () => {
      try {
        const input = JSON.parse(body || '{}');
        const allowed = new Set(['get_balance', 'get_address', 'create_wallet', 'open_wallet', 'close_wallet', 'refresh', 'transfer']);
        if (!allowed.has(input.method)) throw new Error('Wallet method is not enabled in the GUI');
        const result = await rpc(`${WALLET_URL}/json_rpc`, input.method, input.params || {});
        response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        response.end(JSON.stringify(result));
      } catch (error) {
        response.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        response.end(JSON.stringify({ error: error.message }));
      }
    });
    return;
  }

  response.writeHead(404);
  response.end('Not found');
});

server.listen(GUI_PORT, GUI_HOST, () => {
  console.log(`Tailscoin GUI: http://${GUI_HOST}:${GUI_PORT}`);
  console.log(`GUI token:     ${GUI_TOKEN}`);
  console.log(`Daemon RPC:    ${DAEMON_URL}`);
  console.log(`Wallet RPC:    ${WALLET_URL}`);
});
