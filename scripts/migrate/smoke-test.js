#!/usr/bin/env node
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function run() {
  try {
    console.log('Running smoke tests against', SUPABASE_URL);
    // Simple insert/select test for users
    const tempId = `smoke-${Date.now()}`;
    const { data: udata, error: uerr } = await supabase
      .from('users')
      .insert([{ name: 'smoke-test', avatar: '🧪' }])
      .select();
    if (uerr) throw uerr;
    console.log('Users insert OK:', udata?.[0]?.id);

    // Test RPCs if available
    try {
      const userId = udata?.[0]?.id;
      const { data: rpcData, error: rpcErr } = await supabase.rpc('redeem_reward', {
        p_user: userId,
        p_reward: null,
      });
      if (rpcErr)
        console.warn('redeem_reward rpc returned error (expected if no reward):', rpcErr.message);
      else console.log('redeem_reward rpc response:', rpcData);
    } catch (e) {
      console.warn('redeem_reward rpc failed (may be ok):', e.message);
    }

    console.log('Smoke tests finished');
    process.exit(0);
  } catch (err) {
    console.error('Smoke tests failed', err);
    process.exit(1);
  }
}

run();
