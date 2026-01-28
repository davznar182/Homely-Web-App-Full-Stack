// export_all_json.cjs
// Exports core public schema tables to data/*.json using the SUPABASE_SERVICE_ROLE_KEY

const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set');
  process.exit(2);
}

const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });

const tables = [
  'users',
  'tasks',
  'rewards',
  'reward_redemptions',
  'activities',
  'notifications',
  'task_templates',
  'badges',
  'user_badges',
  'home_config',
];

async function dumpTable(table) {
  console.log('Exporting', table);
  const { data, error } = await supabase.from(table).select('*');
  if (error) {
    console.error('Error exporting', table, error.message || error);
    return { table, ok: false, error: error.message || error };
  }
  const outdir = path.join(process.cwd(), 'data');
  if (!fs.existsSync(outdir)) fs.mkdirSync(outdir, { recursive: true });
  fs.writeFileSync(path.join(outdir, `${table}.json`), JSON.stringify(data || [], null, 2));
  return { table, ok: true, count: (data || []).length };
}

(async () => {
  const results = [];
  for (const t of tables) {
    // eslint-disable-next-line no-await-in-loop
    results.push(await dumpTable(t));
  }
  console.log('\nExport results:');
  console.table(
    results.map((r) => ({ table: r.table, ok: r.ok, count: r.count || 0, error: r.error || '' }))
  );
  console.log('\nFiles written to ./data/*.json');
})();
