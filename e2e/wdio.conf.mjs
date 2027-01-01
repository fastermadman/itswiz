import path from 'node:path';
const here = import.meta.dirname;

export const config = {
  runner: 'local',
  specs: ['./specs/*.e2e.mjs'],
  maxInstances: 1,
  capabilities: [{
    browserName: 'obsidian',
    browserVersion: 'latest',
    'wdio:obsidianOptions': {
      installerVersion: 'latest',
      plugins: [path.resolve(here, '../plugin')],
      vault: 'vault',
    },
    'goog:chromeOptions': {
      args: [
        // No test may reach itslearning or MinerU: inside Obsidian, no host name resolves.
        // A system proxy would resolve names itself, so no proxy either.
        '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost',
        '--no-proxy-server',
        // Root (cloud containers) cannot use Chromium's sandbox.
        ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []),
      ],
    },
  }],
  services: ['obsidian'],
  reporters: ['spec'],
  framework: 'mocha',
  mochaOpts: { timeout: 60000 },
  cacheDir: path.resolve(here, '.obsidian-cache'),
  logLevel: 'warn',
};
