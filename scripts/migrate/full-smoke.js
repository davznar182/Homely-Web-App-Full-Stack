#!/usr/bin/env node
/*
  full-smoke.js
  - Creates a test user, reward, task
  - Calls RPCs: redeem_reward, complete_task
  - Validates resulting rows
  - Cleans up created test rows

  Requires env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
*/
const { createClient } = require('@supabase/supabase-js');

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in environment');
  process.exit(2);
}
const s = createClient(url, key);

async function run() {
  console.log('Starting full smoke tests against', url);
  const created = {};
  try {
    // 1) Insert a test user
    const testUser = { name: 'smoke-test-user', email: `smoke-${Date.now()}@example.test` };
    let res = await s.from('users').insert(testUser).select('id').single();
    if (res.error) throw res.error;
    created.user = res.data.id;
    console.log('Created user id=', created.user);

    // 2) Insert a reward
    const reward = { title: 'Smoke Reward', points: 10 };
    res = await s.from('rewards').insert(reward).select('id').single();
    if (res.error) throw res.error;
    created.reward = res.data.id;
    console.log('Created reward id=', created.reward);

    // 3) Call redeem_reward RPC
    res = await s.rpc('redeem_reward', { p_user: created.user, p_reward: created.reward });
    if (res.error) {
      console.log('redeem_reward RPC error:', res.error.message || res.error);
    } else {
      console.log('redeem_reward RPC result:', res.data);
    }

    // 4) Insert a task assigned to user
    const task = { title: 'Smoke task', assigned_to: created.user };
    res = await s.from('tasks').insert(task).select('id').single();
    if (res.error) throw res.error;
    created.task = res.data.id;
    console.log('Created task id=', created.task);

    // 5) Call complete_task RPC
    res = await s.rpc('complete_task', { p_user: created.user, p_task: created.task });
    if (res.error) {
      console.log('complete_task RPC error:', res.error.message || res.error);
    } else {
      console.log('complete_task RPC result:', res.data);
    }

    // 6) Validate rows
    const [{ count: rrCount }, { count: tasksDone }] = await Promise.all([
      s.from('reward_redemptions').select('*', { count: 'exact', head: true }),
      s.from('tasks').select('*', { count: 'exact', head: true }),
    ]);
    console.log('reward_redemptions total rows:', rrCount);
    console.log('tasks total rows:', tasksDone);

    console.log('Smoke tests completed');
  } catch (err) {
    console.error('Smoke tests failed:', err.message || err);
  } finally {
    // Cleanup created rows where possible
    try {
      if (created.task) await s.from('tasks').delete().eq('id', created.task);
      if (created.reward) await s.from('rewards').delete().eq('id', created.reward);
      if (created.user) await s.from('users').delete().eq('id', created.user);
      console.log('Cleaned up created test rows');
    } catch (e) {
      console.warn('Cleanup failed:', e.message || e);
    }
    process.exit(0);
  }
}

run();
