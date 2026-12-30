const loopback = { host: "127.0.0.1", strictPort: true };

export const webServer = { ...loopback, port: 5173 };
export const storeServer = { ...loopback, port: 5174 };
export const runnerPort = 5175;
export const runnerUrl = `ws://${loopback.host}:${runnerPort}/bot`;
export const storeOrigin = `http://${storeServer.host}:${storeServer.port}`;
export const webOrigin = `http://${webServer.host}:${webServer.port}`;
