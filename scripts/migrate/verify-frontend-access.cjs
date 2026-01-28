/*
  verify-frontend-access.cjs
  Node script (CommonJS) to test typical frontend (anon) access patterns.

  Usage:
    set SUPABASE_URL=https://<project>.supabase.co
    set SUPABASE_ANON_KEY=<anon_key>
    node scripts/migrate/verify-frontend-access.cjs

  This script attempts:
  - read from `rewards` (public list)  -> expected: allowed
  - read from `users` (sensitive)     -> expected: DENIED under RLS; if allowed, that's a problem
  - call `redeem_reward` RPC (should be DENIED for anon) -> expected: DENIED
  It prints results and exit code 0 if checks match expectations, non-zero otherwise.
*/
const { createClient } = require('@supabase/supabase-js');

const url = process.env.SUPABASE_URL;
const anon = process.env.SUPABASE_ANON_KEY;

if (!url || !anon) {
  console.error('SUPABASE_URL and SUPABASE_ANON_KEY must be set in env');
  process.exit(2);
}

const supabase = createClient(url, anon, {
  auth: { persistSession: false },
});

(async () => {
  try {
    console.log('1) Fetching top 5 rewards (should succeed)');
    const { data: rewards, error: rerr } = await supabase.from('rewards').select('*').limit(5);
    if (rerr) {
      console.error('rewards select ERROR:', rerr.message || rerr);
      process.exitCode = 3;
    } else {
      console.log('rewards OK, count:', Array.isArray(rewards) ? rewards.length : 0);
    }

    console.log('\n2) Attempting to read users (should be DENIED in production with RLS)');
    const { data: users, error: uerr } = await supabase.from('users').select('id, name').limit(1);
    if (uerr) {
      console.log('users select DENIED as expected:', uerr.message);
    } else {
      console.warn('users select RETURNED rows — this may be a security issue. Returned:', users);
      process.exitCode = 4;
    }

    console.log('\n3) Attempting to call RPC redeem_reward with fake params (should be DENIED)');
    const fakeUser = '00000000-0000-0000-0000-000000000000';
    const fakeReward = '00000000-0000-0000-0000-000000000000';
    const { data: rpcData, error: rpcErr } = await supabase.rpc('redeem_reward', {
      p_user: fakeUser,
      p_reward: fakeReward,
    });
    if (rpcErr) {
      console.log('RPC denied as expected:', rpcErr.message || rpcErr);
    } else {
      console.warn('RPC returned data — check RPC security and RLS settings:', rpcData);
      process.exitCode = 5;
    }

    if (!process.exitCode)
      console.log('\nAll frontend-access checks passed (results as expected).');
  } catch (err) {
    console.error('Unexpected error:', err && err.message ? err.message : err);
    process.exitCode = 10;
  }
})();
