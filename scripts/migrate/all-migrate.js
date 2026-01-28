#!/usr/bin/env node
/*
  Plantilla de migración: exportar los JSON desde localStorage (devtools)
  y colocarlos en /data/*.json antes de ejecutar este script.

  Uso:
    SUPABASE_URL=https://... SUPABASE_SERVICE_ROLE_KEY=... node scripts/migrate/all-migrate.js

*/
import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const dataDir = path.join(process.cwd(), 'data');
const loadJSON = (file) => JSON.parse(fs.readFileSync(path.join(dataDir, file), 'utf8'));

// Insert users and build a mapping from old local id -> new uuid
async function migrateUsers(map) {
  const members = loadJSON('homely_members.json');
  for (const m of members) {
    const row = {
      name: m.name,
      avatar: m.avatar,
      points: m.points || 0,
      monthly_points: m.monthlyPoints || 0,
      last_month_reset: m.lastMonthReset || null,
      level: m.level || 1,
      experience: m.experience || 0,
      created_at: m.createdAt || new Date().toISOString(),
    };
    const { data, error } = await supabase.from('users').insert([row]).select();
    if (error) throw error;
    const created = data?.[0];
    if (created) {
      map.users = map.users || {};
      map.users[m.id] = created.id;
    }
  }
  console.log('Users migrated:', Object.keys(map.users || {}).length);
}

async function migrateTasks(map) {
  const tasks = loadJSON('homely_tasks.json');
  for (const t of tasks) {
    const row = {
      title: t.title,
      description: t.description || null,
      assigned_to:
        t.assignedTo && map.users && map.users[t.assignedTo] ? map.users[t.assignedTo] : null,
      due_date: t.dueDate || null,
      status: t.status,
      points: t.points || 0,
      category: t.category || null,
      created_at: t.createdAt || new Date().toISOString(),
      urgency: t.urgency || null,
      type: t.type || null,
      recurrence: t.recurrence || null,
      next_recurrence_date: t.nextRecurrenceDate || null,
    };
    const { data, error } = await supabase.from('tasks').insert([row]).select();
    if (error) throw error;
    const created = data?.[0];
    if (created) {
      map.tasks = map.tasks || {};
      map.tasks[t.id] = created.id;
    }
  }
  console.log('Tasks migrated:', Object.keys(map.tasks || {}).length);
}

async function migrateAll() {
  try {
    console.log('Starting migration...');
    const map = {};
    // Order: users -> rewards -> tasks -> redemptions -> notifications -> activities -> task_templates -> badges -> user_badges -> home_config
    await migrateUsers(map);
    await migrateRewards(map);
    await migrateTasks(map);
    await migrateRedemptions(map);
    await migrateNotifications(map);
    await migrateActivities(map);
    await migrateTaskTemplates(map);
    await migrateBadges(map);
    await migrateUserBadges(map);
    await migrateHomeConfig(map);
    console.log('Migration finished');
  } catch (err) {
    console.error('Migration failed', err);
    process.exit(1);
  }
}

migrateAll();

async function migrateRewards(map) {
  const file = 'homely_rewards.json';
  const pathFile = path.join(dataDir, file);
  if (!fs.existsSync(pathFile)) return console.log('No rewards to migrate');
  const rewards = loadJSON('homely_rewards.json');
  for (const r of rewards) {
    const row = {
      title: r.title,
      description: r.description || null,
      points_cost: r.pointsCost || r.points_cost || 0,
      icon: r.icon || null,
      created_at: r.createdAt || new Date().toISOString(),
    };
    const { data, error } = await supabase.from('rewards').insert([row]).select();
    if (error) throw error;
    const created = data?.[0];
    if (created) {
      map.rewards = map.rewards || {};
      map.rewards[r.id] = created.id;
    }
  }
  console.log('Rewards migrated:', Object.keys(map.rewards || {}).length);
}

async function migrateRedemptions(map) {
  const file = 'homely_redemptions.json';
  const pathFile = path.join(dataDir, file);
  if (!fs.existsSync(pathFile)) return console.log('No redemptions to migrate');
  const redemptions = loadJSON('homely_redemptions.json');
  for (const r of redemptions) {
    const row = {
      reward_id:
        r.rewardId && map.rewards && map.rewards[r.rewardId]
          ? map.rewards[r.rewardId]
          : r.rewardId || r.reward_id || null,
      user_id:
        r.userId && map.users && map.users[r.userId]
          ? map.users[r.userId]
          : r.userId || r.user_id || null,
      points_spent: r.pointsSpent || r.points_spent || 0,
      redeemed_at: r.redeemedAt || r.redeemed_at || new Date().toISOString(),
      status: r.status || 'completed',
    };
    const { data, error } = await supabase.from('reward_redemptions').insert([row]).select();
    if (error) throw error;
    const created = data?.[0];
    if (created) {
      map.redemptions = map.redemptions || {};
      map.redemptions[r.id] = created.id;
    }
  }
  console.log('Redemptions migrated:', Object.keys(map.redemptions || {}).length);
}

async function migrateNotifications(map) {
  const file = 'homely_notifications.json';
  const pathFile = path.join(dataDir, file);
  if (!fs.existsSync(pathFile)) return console.log('No notifications to migrate');
  const notifications = loadJSON('homely_notifications.json');
  for (const n of notifications) {
    const row = {
      user_id:
        n.userId && map.users && map.users[n.userId]
          ? map.users[n.userId]
          : n.userId || n.user_id || null,
      type: n.type || null,
      message: n.message || null,
      data: n.data || null,
      read: !!n.read,
      created_at: n.createdAt || n.created_at || new Date().toISOString(),
    };
    const { data, error } = await supabase.from('notifications').insert([row]).select();
    if (error) throw error;
    const created = data?.[0];
    if (created) {
      map.notifications = map.notifications || {};
      map.notifications[n.id] = created.id;
    }
  }
  console.log('Notifications migrated:', Object.keys(map.notifications || {}).length);
}

async function migrateActivities(map) {
  const file = 'homely_activities.json';
  const pathFile = path.join(dataDir, file);
  if (!fs.existsSync(pathFile)) return console.log('No activities to migrate');
  const activities = loadJSON('homely_activities.json');
  for (const a of activities) {
    const row = {
      user_id:
        a.userId && map.users && map.users[a.userId]
          ? map.users[a.userId]
          : a.userId || a.user_id || null,
      type: a.type || null,
      message: a.message || null,
      data: a.data || null,
      timestamp: a.timestamp || a.createdAt || new Date().toISOString(),
    };
    const { data, error } = await supabase.from('activities').insert([row]).select();
    if (error) throw error;
    const created = data?.[0];
    if (created) {
      map.activities = map.activities || {};
      map.activities[a.id] = created.id;
    }
  }
  console.log('Activities migrated:', Object.keys(map.activities || {}).length);
}

async function migrateTaskTemplates(map) {
  const file = 'homely_custom_routines.json';
  const pathFile = path.join(dataDir, file);
  if (!fs.existsSync(pathFile)) return console.log('No task templates to migrate');
  const templates = loadJSON('homely_custom_routines.json');
  for (const t of templates) {
    const row = {
      name: t.name || t.title || null,
      description: t.description || null,
      metadata: t.metadata || null,
      created_at: t.createdAt || new Date().toISOString(),
    };
    const { data, error } = await supabase.from('task_templates').insert([row]).select();
    if (error) throw error;
    const created = data?.[0];
    if (created) {
      map.task_templates = map.task_templates || {};
      map.task_templates[t.id] = created.id;
    }
  }
  console.log('Task templates migrated:', Object.keys(map.task_templates || {}).length);
}

async function migrateBadges(map) {
  const file = 'homely_badges.json';
  const pathFile = path.join(dataDir, file);
  if (!fs.existsSync(pathFile)) return console.log('No badges to migrate');
  const badges = loadJSON('homely_badges.json');
  for (const b of badges) {
    const row = {
      id: b.id || undefined,
      name: b.name,
      description: b.description || null,
      icon: b.icon || null,
      rarity: b.rarity || null,
    };
    const { data, error } = await supabase.from('badges').insert([row]).select();
    if (error) throw error;
    const created = data?.[0];
    if (created) {
      map.badges = map.badges || {};
      map.badges[b.id] = created.id || b.id;
    }
  }
  console.log('Badges migrated:', Object.keys(map.badges || {}).length);
}

async function migrateUserBadges(map) {
  const file = 'homely_user_badges.json';
  const pathFile = path.join(dataDir, file);
  if (!fs.existsSync(pathFile)) return console.log('No user badges to migrate');
  const ubadges = loadJSON('homely_user_badges.json');
  for (const ub of ubadges) {
    const row = {
      user_id:
        ub.userId && map.users && map.users[ub.userId]
          ? map.users[ub.userId]
          : ub.userId || ub.user_id || null,
      badge_id:
        ub.badgeId && map.badges && map.badges[ub.badgeId]
          ? map.badges[ub.badgeId]
          : ub.badgeId || ub.badge_id || null,
      awarded_at: ub.awardedAt || ub.awarded_at || new Date().toISOString(),
    };
    const { data, error } = await supabase.from('user_badges').insert([row]).select();
    if (error) throw error;
    const created = data?.[0];
    if (created) {
      map.user_badges = map.user_badges || {};
      map.user_badges[ub.id] = created.id;
    }
  }
  console.log('User badges migrated:', Object.keys(map.user_badges || {}).length);
}

async function migrateHomeConfig(map) {
  const file = 'homely_home_config.json';
  const pathFile = path.join(dataDir, file);
  if (!fs.existsSync(pathFile)) return console.log('No home config to migrate');
  const configs = loadJSON('homely_home_config.json');
  const configsArray = Array.isArray(configs) ? configs : [configs];
  for (const c of configsArray) {
    const row = {
      name: c.name || null,
      welcome_message: c.welcomeMessage || c.welcome_message || null,
      created_at: c.createdAt || new Date().toISOString(),
    };
    const { data, error } = await supabase.from('home_config').insert([row]).select();
    if (error) throw error;
    const created = data?.[0];
    if (created) {
      map.home_config = map.home_config || {};
      map.home_config[c.id] = created.id;
    }
  }
  console.log('Home config migrated:', Object.keys(map.home_config || {}).length);
}
