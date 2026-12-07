// The kind of test an app has: it loads .env and checks the key. When it fails, the assertion prints the value.
import assert from 'node:assert';
import test from 'node:test';

process.loadEnvFile('.env');
test('Stripe key is a live key', () => {
  assert.match(process.env.STRIPE_SECRET_KEY, /^sk_live_/);
});
