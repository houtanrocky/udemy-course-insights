// Minimal loopback-only Firefox Remote Debugging Protocol client. Playwright
// drives the pages; RDP only installs the real temporary add-on, as web-ext does.
import net from 'node:net';

export async function freePort() {
  const server = net.createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}

export async function connectFirefox(port) {
  const socket = net.createConnection({ host: '127.0.0.1', port });
  await new Promise((resolve, reject) => { socket.once('connect', resolve); socket.once('error', reject); });
  let buffer = Buffer.alloc(0);
  let pending;
  socket.on('data', chunk => {
    buffer = Buffer.concat([buffer, chunk]);
    while (true) {
      const colon = buffer.indexOf(58);
      if (colon < 0) return;
      const length = Number(buffer.subarray(0, colon).toString());
      if (!Number.isSafeInteger(length) || length < 0) { socket.destroy(); return; }
      if (buffer.length < colon + 1 + length) return;
      const message = JSON.parse(buffer.subarray(colon + 1, colon + 1 + length).toString());
      buffer = buffer.subarray(colon + 1 + length);
      if (pending && pending.matches(message)) {
        const request = pending;
        pending = null;
        clearTimeout(request.timer);
        if (message.error) request.reject(new Error(`${message.error}: ${message.message}`));
        else request.resolve(message);
      }
    }
  });
  socket.on('error', error => { pending?.reject(error); clearTimeout(pending?.timer); pending = null; });
  function request(to, type, params, matches) {
    if (pending) throw new Error('Firefox RDP requests must be sequential');
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { pending = null; reject(new Error(`Firefox RDP ${type} timed out`)); }, 10_000);
      pending = { resolve, reject, timer, matches: message => message.from === to && (message.error || matches(message)) };
      const data = Buffer.from(JSON.stringify({ to, type, ...params }));
      socket.write(Buffer.concat([Buffer.from(`${data.length}:`), data]));
    });
  }
  const root = await request('root', 'getRoot', {}, message => !!message.addonsActor);
  return {
    addons() { return request('root', 'listAddons', {}, message => Array.isArray(message.addons)); },
    async install(directory) {
      const response = await request(root.addonsActor, 'installTemporaryAddon', { addonPath: directory, openDevTools: false }, message => !!message.addon);
      return response.addon;
    },
    disconnect() { clearTimeout(pending?.timer); socket.destroy(); },
  };
}
