#!/usr/bin/env node
/*
  Plantilla de migración: exportar los JSON desde localStorage (devtools)
  y colocarlos en /data/*.json antes de ejecutar este script.

  Uso:
    SUPABASE_URL=https://... SUPABASE_SERVICE_ROLE_KEY=... node scripts/migrate/all-migrate.js

*/
import fs from 'fs'
import path from 'path'
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.SUPABASE_URL
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

const dataDir = path.join(process.cwd(), 'data')
const loadJSON = (file) => JSON.parse(fs.readFileSync(path.join(dataDir, file), 'utf8'))

async function migrateUsers() {
  const members = loadJSON('homely_members.json')
  const rows = members.map(m => ({
    id: m.id,
    name: m.name,
    avatar: m.avatar,
    points: m.points || 0,
    monthly_points: m.monthlyPoints || 0,
    last_month_reset: m.lastMonthReset || null,
    level: m.level || 1,
    experience: m.experience || 0,
    created_at: m.createdAt || new Date().toISOString()
  }))
  const { error } = await supabase.from('users').insert(rows)
  if (error) throw error
  console.log('Users migrated:', rows.length)
}

async function migrateTasks() {
  const tasks = loadJSON('homely_tasks.json')
  const rows = tasks.map(t => ({
    id: t.id,
    title: t.title,
    description: t.description,
    assigned_to: t.assignedTo || null,
    due_date: t.dueDate || null,
    status: t.status,
    points: t.points || 0,
    category: t.category || null,
    created_at: t.createdAt || new Date().toISOString(),
    urgency: t.urgency || null,
    type: t.type || null,
    recurrence: t.recurrence || null,
    next_recurrence_date: t.nextRecurrenceDate || null
  }))
  const { error } = await supabase.from('tasks').insert(rows)
  if (error) throw error
  console.log('Tasks migrated:', rows.length)
}

async function migrateAll() {
  try {
    console.log('Starting migration...')
    await migrateUsers()
    await migrateTasks()
    await migrateRewards()
    await migrateRedemptions()
    await migrateNotifications()
    await migrateActivities()
    await migrateTaskTemplates()
    await migrateBadges()
    await migrateUserBadges()
    await migrateHomeConfig()
    console.log('Migration finished')
  } catch (err) {
    console.error('Migration failed', err)
    process.exit(1)
  }
}

migrateAll()

async function migrateRewards() {
  const file = 'homely_rewards.json'
  const pathFile = path.join(dataDir, file)
  if (!fs.existsSync(pathFile)) return console.log('No rewards to migrate')
  const rewards = loadJSON('homely_rewards.json')
  const rows = rewards.map(r => ({
    id: r.id,
    title: r.title,
    description: r.description,
    points_cost: r.pointsCost || r.points_cost || 0,
    icon: r.icon || null,
    created_at: r.createdAt || new Date().toISOString()
  }))
  const { error } = await supabase.from('rewards').insert(rows)
  if (error) throw error
  console.log('Rewards migrated:', rows.length)
}

async function migrateRedemptions() {
  const file = 'homely_redemptions.json'
  const pathFile = path.join(dataDir, file)
  if (!fs.existsSync(pathFile)) return console.log('No redemptions to migrate')
  const redemptions = loadJSON('homely_redemptions.json')
  const rows = redemptions.map(r => ({
    id: r.id,
    reward_id: r.rewardId || r.reward_id || null,
    user_id: r.userId || r.user_id || null,
    points_spent: r.pointsSpent || r.points_spent || 0,
    redeemed_at: r.redeemedAt || r.redeemed_at || new Date().toISOString(),
    status: r.status || 'completed'
  }))
  const { error } = await supabase.from('reward_redemptions').insert(rows)
  if (error) throw error
  console.log('Redemptions migrated:', rows.length)
}

async function migrateNotifications() {
  const file = 'homely_notifications.json'
  const pathFile = path.join(dataDir, file)
  if (!fs.existsSync(pathFile)) return console.log('No notifications to migrate')
  const notifications = loadJSON('homely_notifications.json')
  const rows = notifications.map(n => ({
    id: n.id,
    user_id: n.userId || n.user_id || null,
    type: n.type || null,
    message: n.message || null,
    data: n.data || null,
    read: !!n.read,
    created_at: n.createdAt || n.created_at || new Date().toISOString()
  }))
  const { error } = await supabase.from('notifications').insert(rows)
  if (error) throw error
  console.log('Notifications migrated:', rows.length)
}

async function migrateActivities() {
  const file = 'homely_activities.json'
  const pathFile = path.join(dataDir, file)
  if (!fs.existsSync(pathFile)) return console.log('No activities to migrate')
  const activities = loadJSON('homely_activities.json')
  const rows = activities.map(a => ({
    id: a.id,
    user_id: a.userId || a.user_id || null,
    type: a.type || null,
    message: a.message || null,
    data: a.data || null,
    timestamp: a.timestamp || a.createdAt || new Date().toISOString()
  }))
  const { error } = await supabase.from('activities').insert(rows)
  if (error) throw error
  console.log('Activities migrated:', rows.length)
}

async function migrateTaskTemplates() {
  const file = 'homely_custom_routines.json'
  const pathFile = path.join(dataDir, file)
  if (!fs.existsSync(pathFile)) return console.log('No task templates to migrate')
  const templates = loadJSON('homely_custom_routines.json')
  const rows = templates.map(t => ({
    id: t.id,
    name: t.name || t.title || null,
    description: t.description || null,
    metadata: t.metadata || null,
    created_at: t.createdAt || new Date().toISOString()
  }))
  const { error } = await supabase.from('task_templates').insert(rows)
  if (error) throw error
  console.log('Task templates migrated:', rows.length)
}

async function migrateBadges() {
  const file = 'homely_badges.json'
  const pathFile = path.join(dataDir, file)
  if (!fs.existsSync(pathFile)) return console.log('No badges to migrate')
  const badges = loadJSON('homely_badges.json')
  const rows = badges.map(b => ({
    id: b.id,
    name: b.name,
    description: b.description || null,
    icon: b.icon || null,
    rarity: b.rarity || null
  }))
  const { error } = await supabase.from('badges').insert(rows)
  if (error) throw error
  console.log('Badges migrated:', rows.length)
}

async function migrateUserBadges() {
  const file = 'homely_user_badges.json'
  const pathFile = path.join(dataDir, file)
  if (!fs.existsSync(pathFile)) return console.log('No user badges to migrate')
  const ubadges = loadJSON('homely_user_badges.json')
  const rows = ubadges.map(ub => ({
    id: ub.id,
    user_id: ub.userId || ub.user_id || null,
    badge_id: ub.badgeId || ub.badge_id || null,
    awarded_at: ub.awardedAt || ub.awarded_at || new Date().toISOString()
  }))
  const { error } = await supabase.from('user_badges').insert(rows)
  if (error) throw error
  console.log('User badges migrated:', rows.length)
}

async function migrateHomeConfig() {
  const file = 'homely_home_config.json'
  const pathFile = path.join(dataDir, file)
  if (!fs.existsSync(pathFile)) return console.log('No home config to migrate')
  const configs = loadJSON('homely_home_config.json')
  const rows = configs.map(c => ({
    id: c.id,
    name: c.name || null,
    welcome_message: c.welcomeMessage || c.welcome_message || null,
    created_at: c.createdAt || new Date().toISOString()
  }))
  const { error } = await supabase.from('home_config').insert(rows)
  if (error) throw error
  console.log('Home config migrated:', rows.length)
}
