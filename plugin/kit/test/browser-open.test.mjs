// Opening the sign-in link: the URL must reach the browser whole, `&`s included (Windows used to cut it).
// Run: node --test plugin/kit/test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

process.env.DENO_STUDIO_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-home-'));
const { browserCommand } = await import('../lib/api.mjs');

const URL_WITH_PARAMS = 'https://x.supabase.co/auth/v1/oauth/authorize?response_type=code&client_id=abc&redirect_uri=http%3A%2F%2F127.0.0.1%3A53682%2Fcallback&state=s';

test('windows opens the link without cmd.exe, so & is not a command separator', () => {
  const [cmd, args] = browserCommand(URL_WITH_PARAMS, 'win32');
  assert.notEqual(cmd.toLowerCase(), 'cmd');
  assert.equal(cmd, 'rundll32');
  assert.deepEqual(args, ['url.dll,FileProtocolHandler', URL_WITH_PARAMS]);
});

test('macOS and Linux pass the whole URL as one argument', () => {
  assert.deepEqual(browserCommand(URL_WITH_PARAMS, 'darwin'), ['open', [URL_WITH_PARAMS]]);
  assert.deepEqual(browserCommand(URL_WITH_PARAMS, 'linux'), ['xdg-open', [URL_WITH_PARAMS]]);
});
