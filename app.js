/* ==========================================================================
   Limitless Senshi — Core PWA Application Engine
   - Offline-first localStorage state & Google Sheets Apps Script sync queue
   - Adaptive 4-tier RPE progression engine (never mutates tiers silently)
   - Monster of the Week dynamic boss HP scaler (clamped [0.70, 1.60])
   - SparkyFitness-inspired Nutrition Diary, Saved Presets & Offline Recipe Importer
   - Unread-style numeric red tab badges (zero persistent progress bars)
   ========================================================================== */

(function () {
  'use strict';

  const DATA = window.LIMITLESS_DATA;
  const STORAGE_KEY = 'limitless_senshi_state_v1';
  const QUEUE_KEY = 'limitless_senshi_sync_queue_v1';
  const SETTINGS_KEY = 'limitless_senshi_settings_v1';

  /* ==================== DATE & FORMAT HELPERS ==================== */
  function toISODate(dateObj = new Date()) {
    const d = new Date(dateObj);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getMondayISO(dateObj = new Date()) {
    const d = new Date(dateObj);
    d.setHours(12, 0, 0, 0);
    const day = d.getDay(); // 0 Sun .. 6 Sat
    const diff = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + diff);
    return toISODate(d);
  }

  function getPastDates(count = 7, anchor = new Date()) {
    const out = [];
    const base = new Date(anchor);
    base.setHours(12, 0, 0, 0);
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(base);
      d.setDate(base.getDate() - i);
      out.push(toISODate(d));
    }
    return out;
  }

  function shortDayLabel(isoDate) {
    const [y, m, d] = isoDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2);
  }

  function prettyDate(isoDate) {
    const today = toISODate();
    if (isoDate === today) return 'Today';
    const [y, m, d] = isoDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  function shiftISODate(isoDate, deltaDays) {
    const [y, m, d] = isoDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d, 12, 0, 0);
    dt.setDate(dt.getDate() + deltaDays);
    return toISODate(dt);
  }

  function clamp(num, min, max) {
    return Math.max(min, Math.min(max, num));
  }

  function round1(num) {
    return Math.round((Number(num) || 0) * 10) / 10;
  }

  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ==================== DEFAULT STATE & STORAGE ==================== */
  function buildDefaultAdaptiveRules() {
    const rules = {};
    const now = new Date().toISOString();
    DATA.WORKOUT_TEMPLATES.forEach((ex) => {
      rules[ex.exercise_id] = {
        exercise_id: ex.exercise_id,
        current_tier: 1,
        last_rpe: '',
        prev_rpe: '',
        last_top_range: false,
        prev_top_range: false,
        consecutive_brutal: 0,
        pending_tier_delta: 0,
        updated_at: now
      };
    });
    return rules;
  }

  function createInitialState() {
    const today = toISODate();
    const monday = getMondayISO();
    return {
      profile: {
        name: 'Senshi',
        xp: 0,
        yen: 150,
        stats: { STR: 10, GRACE: 10, STAM: 10, INT: 10 },
        targets: {
          calories: 1850,
          protein: 135,
          carbs: 185,
          fat: 60,
          fiber: 28,
          hydration: 8
        },
        weightUnit: 'lbs',
        boss_base_hp: 1000,
        boss_multiplier: 1.0,
        boss_max_hp: 1000,
        boss_current_hp: 1000,
        boss_index: 0,
        boss_week_start: monday,
        last_week_completion_pct: null,
        active_energy_mode: 'Normal'
      },
      adaptiveRules: buildDefaultAdaptiveRules(),
      workoutsLog: [],
      mealPresets: JSON.parse(JSON.stringify(DATA.DEFAULT_MEAL_PRESETS)),
      mealLog: [],
      checkins: {},
      rewards: JSON.parse(JSON.stringify(DATA.DEFAULT_REWARDS)),
      redemptions: [],
      bossHistory: [],
      ui: {
        activeTab: 'hq',
        selectedDay: 1,
        selectedFuelDate: today,
        fuelSubTab: 'diary',
        jpCardOffset: 0,
        acknowledged: {
          fuelDiaryDate: '',
          fuelProteinDate: '',
          shopAckYen: 0,
          rolloverDismissedWeek: ''
        }
      }
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw);
      const base = createInitialState();
      const merged = {
        ...base,
        ...parsed,
        profile: {
          ...base.profile,
          ...(parsed.profile || {}),
          stats: { ...base.profile.stats, ...((parsed.profile && parsed.profile.stats) || {}) },
          targets: { ...base.profile.targets, ...((parsed.profile && parsed.profile.targets) || {}) }
        },
        adaptiveRules: { ...base.adaptiveRules, ...(parsed.adaptiveRules || {}) },
        ui: {
          ...base.ui,
          ...(parsed.ui || {}),
          acknowledged: { ...base.ui.acknowledged, ...((parsed.ui && parsed.ui.acknowledged) || {}) }
        }
      };
      // Ensure every template exercise has an adaptive rule entry
      DATA.WORKOUT_TEMPLATES.forEach((ex) => {
        if (!merged.adaptiveRules[ex.exercise_id]) {
          merged.adaptiveRules[ex.exercise_id] = base.adaptiveRules[ex.exercise_id];
        }
      });
      return merged;
    } catch (err) {
      console.error('State load failed, resetting:', err);
      return createInitialState();
    }
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      return raw ? JSON.parse(raw) : { webAppUrl: '', apiSecret: '', lastSyncAt: '', lastSyncStatus: 'local' };
    } catch (_) {
      return { webAppUrl: '', apiSecret: '', lastSyncAt: '', lastSyncStatus: 'local' };
    }
  }

  function loadQueue() {
    try {
      const raw = localStorage.getItem(QUEUE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  let state = loadState();
  let settings = loadSettings();
  let syncQueue = loadQueue();

  // Ephemeral UI draft state (not persisted)
  const exerciseDrafts = {}; // exercise_id -> { rpe, sets, reps, hitTop }
  const importerDraft = {
    name: '',
    rawText: '',
    ingredients: [],
    yieldWeightOverride: '',
    portionMode: 'grams', // 'grams' | 'fraction'
    gramsEaten: 250,
    servingsTotal: 2,
    servingsEaten: 1
  };

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Failed saving state:', err);
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (_) {}
  }

  function saveQueue() {
    try {
      localStorage.setItem(QUEUE_KEY, JSON.stringify(syncQueue));
    } catch (_) {}
    updateSyncDot();
  }

  /* ==================== SYNC QUEUE & GOOGLE SHEETS API ==================== */
  function enqueueSync(action, sheet, payload) {
    syncQueue.push({
      id: uid('q'),
      action,
      sheet,
      payload,
      ts: new Date().toISOString()
    });
    if (syncQueue.length > 250) syncQueue = syncQueue.slice(-250);
    saveQueue();
    if (settings.webAppUrl && navigator.onLine) {
      flushSyncQueue({ silent: true });
    }
  }

  function enqueueProfileSync() {
    const p = state.profile;
    const rows = [
      { key: 'xp', value: String(p.xp) },
      { key: 'yen', value: String(p.yen) },
      { key: 'level', value: String(getLevelInfo(p.xp).level) },
      { key: 'stats_json', value: JSON.stringify(p.stats) },
      { key: 'targets_json', value: JSON.stringify(p.targets) },
      { key: 'weight_unit', value: p.weightUnit },
      { key: 'boss_base_hp', value: String(p.boss_base_hp) },
      { key: 'boss_multiplier', value: String(p.boss_multiplier) },
      { key: 'boss_max_hp', value: String(p.boss_max_hp) },
      { key: 'boss_current_hp', value: String(p.boss_current_hp) },
      { key: 'boss_index', value: String(p.boss_index) },
      { key: 'boss_week_start', value: String(p.boss_week_start) },
      { key: 'last_week_completion_pct', value: p.last_week_completion_pct == null ? '' : String(p.last_week_completion_pct) },
      { key: 'active_energy_mode', value: p.active_energy_mode }
    ];
    enqueueSync('upsert_profile', 'Profile_Stats', rows);
  }

  async function flushSyncQueue({ silent = false } = {}) {
    if (!settings.webAppUrl) {
      if (!silent) showToast('Add your Google Apps Script URL in Settings first.');
      return { ok: false, reason: 'no_url' };
    }
    if (!navigator.onLine) {
      if (!silent) showToast('Offline — changes stay safely queued locally.');
      return { ok: false, reason: 'offline' };
    }
    if (syncQueue.length === 0) {
      settings.lastSyncStatus = 'synced';
      saveSettings();
      updateSyncDot();
      if (!silent) showToast('Cloud sheet is already up to date.');
      return { ok: true, count: 0 };
    }

    const batch = syncQueue.slice();
    try {
      const res = await fetch(settings.webAppUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'sync_batch',
          secret: settings.apiSecret || '',
          operations: batch
        })
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Sync rejected');

      // Remove synced items
      const syncedIds = new Set(batch.map((b) => b.id));
      syncQueue = syncQueue.filter((item) => !syncedIds.has(item.id));
      settings.lastSyncAt = new Date().toISOString();
      settings.lastSyncStatus = 'synced';
      saveQueue();
      saveSettings();
      updateSyncDot();
      if (!silent) showToast(`Synced ${batch.length} update${batch.length === 1 ? '' : 's'} to Google Sheets!`);
      return { ok: true, count: batch.length };
    } catch (err) {
      console.warn('Cloud sync failed:', err);
      settings.lastSyncStatus = 'error';
      saveSettings();
      updateSyncDot();
      if (!silent) showToast(`Sync failed: ${err.message}`);
      return { ok: false, error: err.message };
    }
  }

  async function pushFullSnapshot() {
    if (!settings.webAppUrl) return showToast('Configure your Google Apps Script URL first.');
    if (!navigator.onLine) return showToast('You are currently offline.');

    try {
      const p = state.profile;
      const profileRows = [
        { key: 'xp', value: String(p.xp) },
        { key: 'yen', value: String(p.yen) },
        { key: 'level', value: String(getLevelInfo(p.xp).level) },
        { key: 'stats_json', value: JSON.stringify(p.stats) },
        { key: 'targets_json', value: JSON.stringify(p.targets) },
        { key: 'weight_unit', value: p.weightUnit },
        { key: 'boss_base_hp', value: String(p.boss_base_hp) },
        { key: 'boss_multiplier', value: String(p.boss_multiplier) },
        { key: 'boss_max_hp', value: String(p.boss_max_hp) },
        { key: 'boss_current_hp', value: String(p.boss_current_hp) },
        { key: 'boss_index', value: String(p.boss_index) },
        { key: 'boss_week_start', value: String(p.boss_week_start) },
        { key: 'last_week_completion_pct', value: p.last_week_completion_pct == null ? '' : String(p.last_week_completion_pct) },
        { key: 'active_energy_mode', value: p.active_energy_mode }
      ];
      const payload = {
        action: 'push_snapshot',
        secret: settings.apiSecret || '',
        snapshot: {
          Profile_Stats: profileRows,
          Workout_Templates: DATA.WORKOUT_TEMPLATES.map((t) => ({
            exercise_id: t.exercise_id,
            day: t.day,
            name: t.name,
            stat_key: t.stat_key,
            video_url: t.video_url,
            tiers_json: JSON.stringify(t.tiers)
          })),
          Workouts_Log: state.workoutsLog,
          Adaptive_Rules: Object.values(state.adaptiveRules),
          Meal_Presets: state.mealPresets,
          Meal_Log: state.mealLog,
          Checkins_Rewards: Object.values(state.checkins)
        }
      };

      const res = await fetch(settings.webAppUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Snapshot push failed');
      syncQueue = [];
      settings.lastSyncAt = new Date().toISOString();
      settings.lastSyncStatus = 'synced';
      saveQueue();
      saveSettings();
      showToast('Full snapshot pushed to Google Sheets!');
    } catch (err) {
      settings.lastSyncStatus = 'error';
      saveSettings();
      updateSyncDot();
      showToast(`Push failed: ${err.message}`);
    }
  }

  async function pullFromCloud() {
    if (!settings.webAppUrl) return showToast('Configure your Google Apps Script URL first.');
    if (!navigator.onLine) return showToast('You are currently offline.');

    try {
      const sep = settings.webAppUrl.includes('?') ? '&' : '?';
      const url = `${settings.webAppUrl}${sep}action=pull&secret=${encodeURIComponent(settings.apiSecret || '')}`;
      const res = await fetch(url);
      const data = await res.json();
      if (!data.ok || !data.sheets) throw new Error(data.error || 'Invalid pull response');

      const s = data.sheets;
      if (Array.isArray(s.Profile_Stats) && s.Profile_Stats.length) {
        const kv = {};
        s.Profile_Stats.forEach((r) => { kv[r.key] = r.value; });
        if (kv.xp != null && kv.xp !== '') state.profile.xp = Number(kv.xp) || 0;
        if (kv.yen != null && kv.yen !== '') state.profile.yen = Number(kv.yen) || 0;
        if (kv.stats_json) state.profile.stats = { ...state.profile.stats, ...JSON.parse(kv.stats_json) };
        if (kv.targets_json) state.profile.targets = { ...state.profile.targets, ...JSON.parse(kv.targets_json) };
        if (kv.weight_unit) state.profile.weightUnit = kv.weight_unit;
        if (kv.boss_base_hp) state.profile.boss_base_hp = Number(kv.boss_base_hp) || 1000;
        if (kv.boss_multiplier) state.profile.boss_multiplier = Number(kv.boss_multiplier) || 1.0;
        if (kv.boss_max_hp) state.profile.boss_max_hp = Number(kv.boss_max_hp) || 1000;
        if (kv.boss_current_hp != null && kv.boss_current_hp !== '') state.profile.boss_current_hp = Number(kv.boss_current_hp);
        if (kv.boss_index != null && kv.boss_index !== '') state.profile.boss_index = Number(kv.boss_index) || 0;
        if (kv.boss_week_start) state.profile.boss_week_start = kv.boss_week_start;
        if (kv.last_week_completion_pct !== '' && kv.last_week_completion_pct != null) {
          state.profile.last_week_completion_pct = Number(kv.last_week_completion_pct);
        }
        if (kv.active_energy_mode) state.profile.active_energy_mode = kv.active_energy_mode;
      }

      if (Array.isArray(s.Adaptive_Rules) && s.Adaptive_Rules.length) {
        s.Adaptive_Rules.forEach((r) => {
          if (r.exercise_id && state.adaptiveRules[r.exercise_id]) {
            state.adaptiveRules[r.exercise_id] = {
              ...state.adaptiveRules[r.exercise_id],
              current_tier: clamp(Number(r.current_tier) || 1, 1, 4),
              last_rpe: r.last_rpe || '',
              prev_rpe: r.prev_rpe || '',
              consecutive_brutal: Number(r.consecutive_brutal) || 0,
              pending_tier_delta: Number(r.pending_tier_delta) || 0,
              updated_at: r.updated_at || new Date().toISOString()
            };
          }
        });
      }

      if (Array.isArray(s.Workouts_Log) && s.Workouts_Log.length) {
        state.workoutsLog = s.Workouts_Log.map((r) => ({
          id: r.id || uid('w'),
          timestamp: r.timestamp,
          date: (r.timestamp || '').slice(0, 10) || toISODate(),
          day: Number(r.day) || 1,
          exercise_id: r.exercise_id,
          exercise_name: r.exercise_name,
          tier: Number(r.tier) || 1,
          sets: Number(r.sets) || 3,
          reps: String(r.reps || ''),
          rpe: r.rpe || 'Good',
          energy_mode: r.energy_mode || 'Normal',
          xp_earned: Number(r.xp_earned) || 0,
          yen_earned: Number(r.yen_earned) || 0,
          boss_dmg: Number(r.boss_dmg) || 0
        }));
      }

      if (Array.isArray(s.Meal_Presets) && s.Meal_Presets.length) {
        state.mealPresets = s.Meal_Presets.map((r) => ({
          preset_id: r.preset_id || uid('pre'),
          name: r.name,
          total_weight_g: Number(r.total_weight_g) || 100,
          calories: Number(r.calories) || 0,
          protein: Number(r.protein) || 0,
          carbs: Number(r.carbs) || 0,
          fat: Number(r.fat) || 0,
          fiber: Number(r.fiber) || 0,
          ingredients_json: r.ingredients_json || '[]'
        }));
      }

      if (Array.isArray(s.Meal_Log) && s.Meal_Log.length) {
        state.mealLog = s.Meal_Log.map((r) => ({
          id: r.id || uid('m'),
          timestamp: r.timestamp,
          date: (r.timestamp || '').slice(0, 10) || toISODate(),
          meal_name: r.meal_name,
          grams: Number(r.grams) || 0,
          calories: Number(r.calories) || 0,
          protein: Number(r.protein) || 0,
          carbs: Number(r.carbs) || 0,
          fat: Number(r.fat) || 0,
          fiber: Number(r.fiber) || 0
        }));
      }

      if (Array.isArray(s.Checkins_Rewards) && s.Checkins_Rewards.length) {
        s.Checkins_Rewards.forEach((r) => {
          if (!r.date) return;
          const dateKey = String(r.date).slice(0, 10);
          state.checkins[dateKey] = {
            date: dateKey,
            weigh_in: r.weigh_in === '' || r.weigh_in == null ? '' : Number(r.weigh_in),
            mood: r.mood || 'Normal',
            hydration: Number(r.hydration) || 0,
            jp_word_done: String(r.jp_word_done) === 'true' || r.jp_word_done === true,
            protein_hit: String(r.protein_hit) === 'true' || r.protein_hit === true,
            boss_damage: Number(r.boss_damage) || 0,
            yen_earned: Number(r.yen_earned) || 0,
            notes: r.notes || '',
            completed: true
          };
        });
      }

      settings.lastSyncAt = new Date().toISOString();
      settings.lastSyncStatus = 'synced';
      saveState();
      saveSettings();
      renderAll();
      showToast('Pulled latest data from Google Sheets!');
    } catch (err) {
      settings.lastSyncStatus = 'error';
      saveSettings();
      updateSyncDot();
      showToast(`Pull failed: ${err.message}`);
    }
  }

  function updateSyncDot() {
    const dot = document.getElementById('sync-status-dot');
    if (!dot) return;
    if (!settings.webAppUrl) {
      dot.dataset.state = 'local';
    } else if (settings.lastSyncStatus === 'error') {
      dot.dataset.state = 'error';
    } else if (syncQueue.length > 0) {
      dot.dataset.state = 'queued';
    } else {
      dot.dataset.state = 'synced';
    }
  }

  /* ==================== GAMIFICATION & LEVELING ==================== */
  function getLevelInfo(xp) {
    const level = Math.floor(Math.sqrt((xp || 0) / 80)) + 1;
    const ranks = [
      'Grade 4 Senshi',
      'Grade 3 Starlight Initiate',
      'Grade 2 Moon Guardian',
      'Grade 1 Cursed-Energy Ace',
      'Semi-Special Grade',
      'Special Grade Limitless Senshi'
    ];
    const rankIdx = Math.min(ranks.length - 1, Math.floor((level - 1) / 3));
    const nextLevelXp = Math.pow(level, 2) * 80;
    return { level, rank: ranks[rankIdx], nextLevelXp };
  }

  function grantRewards({ xp = 0, yen = 0, stat = null, statAmt = 1, bossDmg = 0 }) {
    state.profile.xp += Math.round(xp);
    state.profile.yen += Math.round(yen);
    if (stat && state.profile.stats[stat] != null) {
      state.profile.stats[stat] += statAmt;
    }
    if (bossDmg > 0) {
      state.profile.boss_current_hp = Math.max(0, Math.round(state.profile.boss_current_hp - bossDmg));
    }
    enqueueProfileSync();
  }

  function getTodayCheckin() {
    const today = toISODate();
    if (!state.checkins[today]) {
      return {
        date: today,
        weigh_in: '',
        mood: state.profile.active_energy_mode || 'Normal',
        hydration: 0,
        jp_word_done: false,
        protein_hit: false,
        boss_damage: 0,
        yen_earned: 0,
        notes: '',
        completed: false
      };
    }
    return state.checkins[today];
  }

  function getDailyVocabCard(offset = 0) {
    const today = toISODate();
    const parts = today.split('-').map(Number);
    const daySeed = Math.floor(Date.UTC(parts[0], parts[1] - 1, parts[2]) / 86400000);
    // Start on index 0 ("姿勢 shisei — posture") for first day or cycle smoothly
    const idx = ((daySeed + offset) % DATA.JP_VOCAB_DECK.length + DATA.JP_VOCAB_DECK.length) % DATA.JP_VOCAB_DECK.length;
    return DATA.JP_VOCAB_DECK[idx];
  }

  function getDailyMentorQuip() {
    const dayNum = new Date().getDate();
    return DATA.MENTOR_QUIPS[dayNum % DATA.MENTOR_QUIPS.length];
  }

  /* ==================== MONSTER OF THE WEEK (DYNAMIC BOSS SCALER) ==================== */
  function getWeeklyProgress() {
    const weekStart = state.profile.boss_week_start || getMondayISO();
    const weekEnd = shiftISODate(weekStart, 6);

    const workoutDays = new Set();
    state.workoutsLog.forEach((w) => {
      const d = (w.date || (w.timestamp || '').slice(0, 10));
      if (d >= weekStart && d <= weekEnd) {
        workoutDays.add(d);
      }
    });

    let checkinDays = 0;
    Object.values(state.checkins).forEach((c) => {
      if (c.date >= weekStart && c.date <= weekEnd && c.completed) {
        checkinDays += 1;
      }
    });

    const wCount = Math.min(3, workoutDays.size);
    const cCount = Math.min(7, checkinDays);
    const milestones = wCount + cCount;
    const completionPct = Math.round((milestones / 10) * 100);
    const currentMonday = getMondayISO();
    const rolloverDue = currentMonday > weekStart;

    return {
      weekStart,
      weekEnd,
      workoutsDone: workoutDays.size,
      workoutsCapped: wCount,
      checkinsDone: checkinDays,
      checkinsCapped: cCount,
      milestones,
      completionPct,
      rolloverDue
    };
  }

  function previewNextBossScale(completionPct) {
    const baseHp = state.profile.boss_base_hp || 1000;
    const prevMult = state.profile.boss_multiplier || 1.0;
    let factor = 1.0;
    let band = 'Steady (60–89%)';
    if (completionPct >= 90) {
      factor = 1.12;
      band = 'Special Grade (≥90%)';
    } else if (completionPct < 60) {
      factor = 0.85;
      band = 'Recovery Scale (<60%)';
    }
    const nextMult = Math.round(clamp(prevMult * factor, 0.70, 1.60) * 100) / 100;
    const nextMaxHp = Math.round(baseHp * nextMult);
    return { prevMult, nextMult, nextMaxHp, band };
  }

  function rolloverWeeklyBoss() {
    const prog = getWeeklyProgress();
    const boss = DATA.WEEKLY_BOSSES[state.profile.boss_index % DATA.WEEKLY_BOSSES.length];
    const scaled = previewNextBossScale(prog.completionPct);
    const defeated = state.profile.boss_current_hp <= 0;

    state.bossHistory.unshift({
      id: uid('bh'),
      weekStart: prog.weekStart,
      bossName: boss.name,
      completionPct: prog.completionPct,
      prevMult: scaled.prevMult,
      nextMult: scaled.nextMult,
      maxHp: state.profile.boss_max_hp,
      defeated
    });
    if (state.bossHistory.length > 26) state.bossHistory = state.bossHistory.slice(0, 26);

    // Bonus Yen if boss was defeated
    let bonusMsg = '';
    if (defeated) {
      state.profile.yen += 120;
      state.profile.xp += 100;
      bonusMsg = ' (+¥120 Victory Bounty!)';
    }

    state.profile.last_week_completion_pct = prog.completionPct;
    state.profile.boss_multiplier = scaled.nextMult;
    state.profile.boss_max_hp = scaled.nextMaxHp;
    state.profile.boss_current_hp = scaled.nextMaxHp;
    state.profile.boss_index = (state.profile.boss_index + 1) % DATA.WEEKLY_BOSSES.length;
    state.profile.boss_week_start = getMondayISO();
    state.ui.acknowledged.rolloverDismissedWeek = '';

    saveState();
    enqueueProfileSync();
    renderAll();
    const nextBoss = DATA.WEEKLY_BOSSES[state.profile.boss_index];
    showToast(`New Boss: ${nextBoss.name} (${scaled.nextMaxHp} HP · ×${scaled.nextMult.toFixed(2)})${bonusMsg}`);
  }

  /* ==================== UNREAD BADGE ENGINE ==================== */
  function getPendingAdaptiveExercises() {
    return Object.values(state.adaptiveRules).filter((r) => r.pending_tier_delta !== 0);
  }

  function getDayMacros(isoDate) {
    const meals = state.mealLog.filter((m) => (m.date || (m.timestamp || '').slice(0, 10)) === isoDate);
    return meals.reduce(
      (acc, m) => {
        acc.calories += Number(m.calories) || 0;
        acc.protein += Number(m.protein) || 0;
        acc.carbs += Number(m.carbs) || 0;
        acc.fat += Number(m.fat) || 0;
        acc.fiber += Number(m.fiber) || 0;
        acc.count += 1;
        return acc;
      },
      { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, count: 0 }
    );
  }

  function computeUnreadBadges() {
    const today = toISODate();
    const checkin = getTodayCheckin();
    const prog = getWeeklyProgress();
    const todayMacros = getDayMacros(today);

    // HQ unread count: check-in + JP vocab + Monday boss rollover
    let hq = 0;
    if (!checkin.completed) hq += 1;
    if (!checkin.jp_word_done) hq += 1;
    if (prog.rolloverDue && state.ui.acknowledged.rolloverDismissedWeek !== getMondayISO()) hq += 1;

    // Train unread count: pending adaptive tier approvals (exact spec!)
    const train = getPendingAdaptiveExercises().length;

    // Fuel unread count: meals not yet logged today + protein target not yet hit/acknowledged
    let fuel = 0;
    if (todayMacros.count === 0 && state.ui.acknowledged.fuelDiaryDate !== today) fuel += 1;
    const proteinMet = checkin.protein_hit || todayMacros.protein >= state.profile.targets.protein;
    if (!proteinMet && state.ui.acknowledged.fuelProteinDate !== today) fuel += 1;

    // Shop unread count: 1 if user can afford a reward and hasn't acknowledged at current yen level
    let shop = 0;
    const minCost = state.rewards.length ? Math.min(...state.rewards.map((r) => Number(r.cost) || Infinity)) : Infinity;
    if (state.profile.yen >= minCost && state.ui.acknowledged.shopAckYen < state.profile.yen) {
      shop = 1;
    }

    return { hq, train, fuel, shop };
  }

  function renderHeaderAndBadges() {
    const lvl = getLevelInfo(state.profile.xp);
    const rankEl = document.getElementById('header-rank');
    const yenEl = document.getElementById('header-yen');
    if (rankEl) rankEl.textContent = `Lv. ${lvl.level} · ${lvl.rank}`;
    if (yenEl) yenEl.textContent = state.profile.yen.toLocaleString();

    const badges = computeUnreadBadges();
    ['hq', 'train', 'fuel', 'shop'].forEach((key) => {
      const el = document.getElementById(`badge-${key}`);
      if (!el) return;
      const val = badges[key] || 0;
      if (val > 0) {
        el.textContent = val > 9 ? '9+' : String(val);
        el.classList.remove('hidden');
      } else {
        el.classList.add('hidden');
      }
    });
    updateSyncDot();
  }

  /* ==================== ADAPTIVE WORKOUT LOGIC ==================== */
  function getPrescribedSets(tierObj) {
    const mode = state.profile.active_energy_mode || 'Normal';
    if (mode === 'Low') return Math.max(1, tierObj.sets - 1);
    return tierObj.sets;
  }

  function getDraftForExercise(ex, tierObj) {
    if (!exerciseDrafts[ex.exercise_id]) {
      exerciseDrafts[ex.exercise_id] = {
        rpe: 'Good',
        sets: getPrescribedSets(tierObj),
        reps: tierObj.reps,
        hitTop: true
      };
    }
    return exerciseDrafts[ex.exercise_id];
  }

  function logExercise(exerciseId) {
    const ex = DATA.WORKOUT_TEMPLATES.find((e) => e.exercise_id === exerciseId);
    if (!ex) return;

    const rule = state.adaptiveRules[exerciseId];
    const tierObj = ex.tiers[clamp(rule.current_tier, 1, 4) - 1];
    const draft = getDraftForExercise(ex, tierObj);
    const energy = state.profile.active_energy_mode || 'Normal';
    const sets = Number(draft.sets) || getPrescribedSets(tierObj);
    const reps = (draft.reps || tierObj.reps).trim();
    const rpe = draft.rpe || 'Good';
    const hitTop = Boolean(draft.hitTop);

    const energyMult = energy === 'Limitless' ? 1.25 : energy === 'Low' ? 0.85 : 1.0;
    const xpEarned = Math.round((25 + sets * 8) * energyMult);
    const yenEarned = Math.round((20 + sets * 6) * energyMult);
    const bossDmg = Math.round((45 + sets * 6) * energyMult);

    const now = new Date().toISOString();
    const entry = {
      id: uid('w'),
      timestamp: now,
      date: toISODate(),
      day: ex.day,
      exercise_id: ex.exercise_id,
      exercise_name: ex.name,
      tier: rule.current_tier,
      sets,
      reps,
      rpe,
      energy_mode: energy,
      xp_earned: xpEarned,
      yen_earned: yenEarned,
      boss_dmg: bossDmg
    };

    state.workoutsLog.unshift(entry);
    grantRewards({ xp: xpEarned, yen: yenEarned, stat: ex.stat_key, statAmt: 1, bossDmg });

    // Adaptive progression evaluation — NEVER mutates current_tier silently!
    const prevRpe = rule.last_rpe;
    const prevTop = Boolean(rule.last_top_range);
    rule.prev_rpe = prevRpe;
    rule.prev_top_range = prevTop;
    rule.last_rpe = rpe;
    rule.last_top_range = hitTop;
    rule.consecutive_brutal = rpe === 'Brutal' ? (rule.consecutive_brutal || 0) + 1 : 0;
    rule.updated_at = now;

    let adaptiveNote = '';
    if (rpe === 'Easy' && prevRpe === 'Easy' && hitTop && prevTop && rule.current_tier < 4) {
      rule.pending_tier_delta = 1;
      adaptiveNote = ' · Tier Up ready for approval!';
    } else if (rule.consecutive_brutal >= 2) {
      rule.pending_tier_delta = -1;
      adaptiveNote = ' · Step-down / trim option flagged.';
    }

    saveState();
    enqueueSync('append_row', 'Workouts_Log', entry);
    enqueueSync('upsert_row', 'Adaptive_Rules', {
      exercise_id: rule.exercise_id,
      current_tier: rule.current_tier,
      last_rpe: rule.last_rpe,
      prev_rpe: rule.prev_rpe,
      consecutive_brutal: rule.consecutive_brutal,
      pending_tier_delta: rule.pending_tier_delta,
      updated_at: rule.updated_at
    });

    // Clear draft so next log resets cleanly
    delete exerciseDrafts[exerciseId];
    renderAll();
    showToast(`Logged ${ex.name} · +${xpEarned} XP · +¥${yenEarned} · -${bossDmg} Boss HP${adaptiveNote}`);
  }

  function resolvePendingTier(exerciseId, accept) {
    const rule = state.adaptiveRules[exerciseId];
    const ex = DATA.WORKOUT_TEMPLATES.find((e) => e.exercise_id === exerciseId);
    if (!rule || !ex || rule.pending_tier_delta === 0) return;

    const delta = rule.pending_tier_delta;
    let msg = '';

    if (accept && delta > 0) {
      rule.current_tier = clamp(rule.current_tier + 1, 1, 4);
      grantRewards({ xp: 40, yen: 35, stat: ex.stat_key, statAmt: 1 });
      msg = `Tier Up! ${ex.name} is now Tier ${rule.current_tier} (+¥35)`;
    } else if (accept && delta < 0) {
      if (rule.current_tier > 1) {
        rule.current_tier -= 1;
        msg = `Stepped ${ex.name} down to Tier ${rule.current_tier} for crisp form.`;
      } else {
        state.profile.active_energy_mode = 'Low';
        msg = `Switched to Low-Energy mode (-1 set) to protect recovery.`;
      }
    } else {
      msg = `Kept ${ex.name} at Tier ${rule.current_tier}.`;
    }

    rule.pending_tier_delta = 0;
    rule.consecutive_brutal = 0;
    rule.last_rpe = '';
    rule.prev_rpe = '';
    rule.last_top_range = false;
    rule.prev_top_range = false;
    rule.updated_at = new Date().toISOString();

    delete exerciseDrafts[exerciseId];
    saveState();
    enqueueSync('upsert_row', 'Adaptive_Rules', {
      exercise_id: rule.exercise_id,
      current_tier: rule.current_tier,
      last_rpe: rule.last_rpe,
      prev_rpe: rule.prev_rpe,
      consecutive_brutal: rule.consecutive_brutal,
      pending_tier_delta: rule.pending_tier_delta,
      updated_at: rule.updated_at
    });
    renderAll();
    showToast(msg);
  }

  /* ==================== OFFLINE RECIPE & PORTION IMPORTER ==================== */
  function parseFractionOrNumber(str) {
    if (!str) return null;
    const cleaned = str.trim().replace(',', '.');
    // Mixed number e.g. "1 1/2"
    const mixed = cleaned.match(/^(\d+)\s+(\d+)\/(\d+)$/);
    if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
    // Fraction e.g. "1/2"
    const frac = cleaned.match(/^(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/);
    if (frac && Number(frac[2]) !== 0) return Number(frac[1]) / Number(frac[2]);
    const val = Number(cleaned);
    return Number.isFinite(val) ? val : null;
  }

  function findBestFoodMatch(text) {
    const lower = text.toLowerCase();
    let best = null;
    let bestLen = 0;
    for (const food of DATA.FOODS_DB) {
      for (const k of food.keys) {
        if (lower.includes(k) && k.length > bestLen) {
          best = food;
          bestLen = k.length;
        }
      }
    }
    return best;
  }

  function parseRecipeText(rawText) {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.replace(/^[-•*]\s*/, '').trim())
      .filter(Boolean);

    const UNIT_DEFAULT_G = {
      g: 1, gram: 1, grams: 1,
      kg: 1000,
      oz: 28.35, ounce: 28.35, ounces: 28.35,
      lb: 453.6, lbs: 453.6, pound: 453.6, pounds: 453.6,
      ml: 1, l: 1000, liter: 1000,
      cup: 180, cups: 180,
      tbsp: 15, tablespoon: 15, tablespoons: 15,
      tsp: 5, teaspoon: 5, teaspoons: 5,
      scoop: 32, scoops: 32,
      slice: 35, slices: 35,
      egg: 50, eggs: 50,
      piece: 100, pieces: 100,
      block: 350, can: 150, fillet: 150, clove: 3, cloves: 3,
      handful: 30, pack: 200, bowl: 180, wrap: 50, breast: 170, half: 75, large: 50
    };

    return lines.map((line) => {
      // Optional explicit macro override in parentheses: e.g. "(210 kcal, 20p, 22c, 7f, 8fi)"
      let explicit = null;
      const parenMatch = line.match(/\(([^)]+)\)\s*$/);
      let working = line;
      if (parenMatch) {
        const inside = parenMatch[1].toLowerCase();
        const calM = inside.match(/(\d+(?:\.\d+)?)\s*(?:kcal|cal)/);
        const pM = inside.match(/(\d+(?:\.\d+)?)\s*(?:g\s*)?(?:p\b|pro|protein)/);
        const cM = inside.match(/(\d+(?:\.\d+)?)\s*(?:g\s*)?(?:c\b|carb|carbs)/);
        const fM = inside.match(/(\d+(?:\.\d+)?)\s*(?:g\s*)?(?:f\b|fat)/);
        const fiM = inside.match(/(\d+(?:\.\d+)?)\s*(?:g\s*)?(?:fi\b|fib|fiber)/);
        if (calM || pM) {
          explicit = {
            calories: calM ? Number(calM[1]) : 0,
            protein: pM ? Number(pM[1]) : 0,
            carbs: cM ? Number(cM[1]) : 0,
            fat: fM ? Number(fM[1]) : 0,
            fiber: fiM ? Number(fiM[1]) : 0
          };
          working = line.slice(0, parenMatch.index).trim();
        }
      }

      // Extract leading quantity + optional unit
      const qtyUnitRe = /^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?)\s*(kg|grams?|g|ounces?|oz|pounds?|lbs?|ml|liters?|l|cups?|tablespoons?|tbsp|teaspoons?|tsp|scoops?|slices?|eggs?|pieces?|blocks?|cans?|fillets?|cloves?|handfuls?|packs?|bowls?|wraps?|breasts?|half|large)?\b\s*(?:of\s+)?(.*)$/i;
      const match = working.match(qtyUnitRe);

      let qty = 1;
      let unit = '';
      let desc = working;

      if (match) {
        qty = parseFractionOrNumber(match[1]) || 1;
        unit = (match[2] || '').toLowerCase();
        desc = (match[3] || '').trim() || working;
      }

      // Normalize plural unit for lookup
      const singularUnit = unit.replace(/s$/, '');
      const food = findBestFoodMatch(desc + ' ' + unit);

      let grams = 100;
      if (unit && (unit === 'g' || singularUnit === 'gram')) {
        grams = qty;
      } else if (food && food.unitGrams) {
        if (unit && food.unitGrams[unit]) {
          grams = qty * food.unitGrams[unit];
        } else if (unit && food.unitGrams[singularUnit]) {
          grams = qty * food.unitGrams[singularUnit];
        } else if (!unit && food.unitGrams.piece) {
          grams = qty * food.unitGrams.piece;
        } else if (!unit && food.unitGrams.egg) {
          grams = qty * food.unitGrams.egg;
        } else if (unit && UNIT_DEFAULT_G[unit]) {
          grams = qty * UNIT_DEFAULT_G[unit];
        } else {
          grams = qty * 100;
        }
      } else if (unit && UNIT_DEFAULT_G[unit]) {
        grams = qty * UNIT_DEFAULT_G[unit];
      } else {
        grams = qty > 15 ? qty : qty * 100;
      }

      grams = Math.max(1, Math.round(grams));

      if (explicit) {
        return {
          id: uid('ing'),
          raw: line,
          name: desc,
          grams,
          calories: round1(explicit.calories),
          protein: round1(explicit.protein),
          carbs: round1(explicit.carbs),
          fat: round1(explicit.fat),
          fiber: round1(explicit.fiber),
          matched: true
        };
      }

      if (food) {
        const ratio = grams / 100;
        return {
          id: uid('ing'),
          raw: line,
          name: food.name,
          grams,
          calories: Math.round(food.cal * ratio),
          protein: round1(food.p * ratio),
          carbs: round1(food.c * ratio),
          fat: round1(food.f * ratio),
          fiber: round1(food.fi * ratio),
          matched: true
        };
      }

      // Fallback unmatched row (editable by user)
      return {
        id: uid('ing'),
        raw: line,
        name: desc || 'Custom Ingredient',
        grams,
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0,
        fiber: 0,
        matched: false
      };
    });
  }

  function getImporterTotals() {
    const sums = importerDraft.ingredients.reduce(
      (acc, it) => {
        acc.weight += Number(it.grams) || 0;
        acc.calories += Number(it.calories) || 0;
        acc.protein += Number(it.protein) || 0;
        acc.carbs += Number(it.carbs) || 0;
        acc.fat += Number(it.fat) || 0;
        acc.fiber += Number(it.fiber) || 0;
        return acc;
      },
      { weight: 0, calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
    );
    const yieldWeight = Number(importerDraft.yieldWeightOverride) > 0
      ? Number(importerDraft.yieldWeightOverride)
      : Math.max(1, Math.round(sums.weight));

    let portionRatio = 1;
    let portionGrams = yieldWeight;
    if (importerDraft.portionMode === 'grams') {
      portionGrams = Math.max(1, Number(importerDraft.gramsEaten) || 0);
      portionRatio = yieldWeight > 0 ? portionGrams / yieldWeight : 0;
    } else {
      const totalServ = Math.max(0.1, Number(importerDraft.servingsTotal) || 1);
      const eatenServ = Math.max(0.05, Number(importerDraft.servingsEaten) || 1);
      portionRatio = eatenServ / totalServ;
      portionGrams = Math.round(yieldWeight * portionRatio);
    }

    return {
      total: {
        weight: yieldWeight,
        calories: Math.round(sums.calories),
        protein: round1(sums.protein),
        carbs: round1(sums.carbs),
        fat: round1(sums.fat),
        fiber: round1(sums.fiber)
      },
      portion: {
        grams: portionGrams,
        ratio: portionRatio,
        calories: Math.round(sums.calories * portionRatio),
        protein: round1(sums.protein * portionRatio),
        carbs: round1(sums.carbs * portionRatio),
        fat: round1(sums.fat * portionRatio),
        fiber: round1(sums.fiber * portionRatio)
      }
    };
  }

  /* ==================== MEAL LOGGING & PRESETS ==================== */
  function logMealEntry({ meal_name, grams, calories, protein, carbs, fat, fiber, date = state.ui.selectedFuelDate, rewardCooking = false }) {
    const now = new Date().toISOString();
    const entry = {
      id: uid('m'),
      timestamp: date === toISODate() ? now : `${date}T12:00:00.000Z`,
      date,
      meal_name: meal_name.trim() || 'Logged Meal',
      grams: Math.round(Number(grams) || 0),
      calories: Math.round(Number(calories) || 0),
      protein: round1(protein),
      carbs: round1(carbs),
      fat: round1(fat),
      fiber: round1(fiber)
    };
    state.mealLog.unshift(entry);

    // Auto-check protein hit if today's protein now meets target
    if (date === toISODate()) {
      const totals = getDayMacros(date);
      if (totals.protein >= state.profile.targets.protein) {
        const c = getTodayCheckin();
        if (!c.protein_hit) {
          c.protein_hit = true;
          state.checkins[date] = c;
          grantRewards({ xp: 25, yen: 25, stat: 'STAM', statAmt: 1 });
        }
      }
    }

    if (rewardCooking) {
      grantRewards({ xp: 30, yen: 30, stat: 'INT', statAmt: 1 });
    }

    saveState();
    enqueueSync('append_row', 'Meal_Log', entry);
    renderAll();
    showToast(`Logged ${entry.meal_name} (${entry.calories} kcal · ${entry.protein}g P)${rewardCooking ? ' · +INT +¥30' : ''}`);
  }

  /* ==================== VIEW 1: HQ DASHBOARD ==================== */
  function renderHQ() {
    const container = document.getElementById('view-hq');
    const today = toISODate();
    const p = state.profile;
    const lvl = getLevelInfo(p.xp);
    const checkin = getTodayCheckin();
    const prog = getWeeklyProgress();
    const boss = DATA.WEEKLY_BOSSES[p.boss_index % DATA.WEEKLY_BOSSES.length];
    const scaledPreview = previewNextBossScale(prog.completionPct);
    const jpCard = getDailyVocabCard(state.ui.jpCardOffset);
    const todayMacros = getDayMacros(today);
    const pendingTierCount = getPendingAdaptiveExercises().length;
    const bossDefeated = p.boss_current_hp <= 0;

    // Build 10 milestone star pips (3 workouts cyan + 7 check-ins gold)
    let workoutPips = '';
    for (let i = 0; i < 3; i++) {
      workoutPips += `<span class="star-pip ${i < prog.workoutsCapped ? 'hit' : ''}" title="Workout ${i + 1}/3">⚡</span>`;
    }
    let checkinPips = '';
    for (let i = 0; i < 7; i++) {
      checkinPips += `<span class="star-pip ${i < prog.checkinsCapped ? 'hit-gold' : ''}" title="Check-in ${i + 1}/7">★</span>`;
    }

    const rolloverAlertHtml = prog.rolloverDue && state.ui.acknowledged.rolloverDismissedWeek !== getMondayISO()
      ? `
      <article class="card card-alert">
        <div class="card-header">
          <div>
            <span class="card-eyebrow">✦ Monday Rollover Ready</span>
            <h2 class="card-title">Scale Next Week’s Monster</h2>
            <p class="card-subtitle">Last week finished at <strong>${prog.completionPct}%</strong> (${prog.milestones}/10 milestones) → next boss scales to <strong>${scaledPreview.nextMaxHp} HP</strong> (×${scaledPreview.nextMult.toFixed(2)}).</p>
          </div>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-primary btn-sm" data-action="rollover-boss">Roll Over Week</button>
          <button type="button" class="btn btn-ghost btn-sm" data-action="dismiss-rollover">Later</button>
        </div>
      </article>`
      : '';

    container.innerHTML = `
      ${rolloverAlertHtml}

      <!-- Hero Status & Real-Life Stats -->
      <article class="card card-hero">
        <div class="card-header">
          <div>
            <span class="card-eyebrow">✦ Special Grade HQ</span>
            <h1 class="card-title">Lv. ${lvl.level} ${escapeHtml(lvl.rank)}</h1>
            <p class="card-subtitle mono">${p.xp.toLocaleString()} XP · Next Lv. at ${lvl.nextLevelXp.toLocaleString()} XP</p>
          </div>
          <span class="chip cyan">${escapeHtml(p.active_energy_mode)} Mode</span>
        </div>

        <div class="stat-grid-4">
          <div class="stat-tile str"><span class="stat-key">STR</span><span class="stat-val">${p.stats.STR}</span></div>
          <div class="stat-tile grace"><span class="stat-key">GRACE</span><span class="stat-val">${p.stats.GRACE}</span></div>
          <div class="stat-tile stam"><span class="stat-key">STAM</span><span class="stat-val">${p.stats.STAM}</span></div>
          <div class="stat-tile int"><span class="stat-key">INT</span><span class="stat-val">${p.stats.INT}</span></div>
        </div>

        <p class="mentor-quote">${escapeHtml(getDailyMentorQuip())}</p>

        <div class="btn-row mt-12">
          <button type="button" class="btn btn-primary btn-sm" data-action="go-tab" data-tab="train">
            ⚡ Train${pendingTierCount ? ` (${pendingTierCount})` : ''}
          </button>
          <button type="button" class="btn btn-outline-cyan btn-sm" data-action="go-tab" data-tab="fuel">
            ✦ Fuel (${Math.round(todayMacros.protein)}/${p.targets.protein}g P)
          </button>
        </div>
      </article>

      <!-- Monster of the Week (Numeric HP + Star Milestone Pips — Zero Progress Bars) -->
      <article class="card card-boss">
        <div class="boss-top">
          <div class="boss-emblem" aria-hidden="true">
            <svg viewBox="0 0 48 48" width="38" height="38">
              <circle cx="24" cy="24" r="19" fill="none" stroke="${bossDefeated ? '#34D399' : '#8B5CF6'}" stroke-width="2.2" stroke-dasharray="5 4"/>
              <path d="M24 8 L29 19 L40 24 L29 29 L24 40 L19 29 L8 24 L19 19 Z" fill="${bossDefeated ? 'rgba(52,211,153,0.28)' : 'rgba(255,59,92,0.28)'}" stroke="${bossDefeated ? '#34D399' : '#00D4FF'}" stroke-width="2"/>
              <circle cx="24" cy="24" r="5" fill="#FFD166"/>
            </svg>
          </div>
          <div style="min-width:0;flex:1;">
            <span class="card-eyebrow violet">Monster of the Week · ×${p.boss_multiplier.toFixed(2)}</span>
            <h2 class="card-title">${escapeHtml(boss.name)}</h2>
            <p class="card-subtitle">${escapeHtml(boss.title)}</p>
          </div>
        </div>

        <div class="boss-hp-readout">
          <div>
            <span class="small muted">BOSS HP</span>
            <div class="boss-hp-number ${bossDefeated ? 'defeated' : ''}">
              ${bossDefeated ? 'EXORCISED ✦' : `${p.boss_current_hp.toLocaleString()} / ${p.boss_max_hp.toLocaleString()}`}
            </div>
          </div>
          <div style="text-align:right;">
            <span class="chip ${prog.completionPct >= 90 ? 'mint' : prog.completionPct >= 60 ? 'cyan' : 'gold'}">
              ${prog.completionPct}% Week (${prog.milestones}/10)
            </span>
            <div class="small muted mt-8" style="margin-top:4px;">Next scale: ×${scaledPreview.nextMult.toFixed(2)} (${scaledPreview.nextMaxHp} HP)</div>
          </div>
        </div>

        <div class="milestone-pips">
          <div>
            <div class="small muted mb-8" style="margin-bottom:4px;">Workouts (${prog.workoutsCapped}/3)</div>
            <div class="pip-group">${workoutPips}</div>
          </div>
          <div style="text-align:right;">
            <div class="small muted mb-8" style="margin-bottom:4px;">Daily Check-Ins (${prog.checkinsCapped}/7)</div>
            <div class="pip-group" style="justify-content:flex-end;">${checkinPips}</div>
          </div>
        </div>

        <p class="card-subtitle mt-12">${escapeHtml(bossDefeated ? boss.defeatLine : boss.taunt)}</p>

        <div class="btn-row mt-12">
          <button type="button" class="btn btn-outline-violet btn-sm" data-action="rollover-boss">
            ↻ Roll Over Week
          </button>
          <button type="button" class="btn btn-ghost btn-sm" data-action="open-boss-info">
            Scaler Rules
          </button>
        </div>
      </article>

      <!-- Daily Micro-JP Vocab Card -->
      <article class="card card-gold">
        <div class="card-header">
          <div>
            <span class="card-eyebrow gold">✦ Daily Micro-JP Card</span>
            <h2 class="card-title">Senshi Vocabulary</h2>
          </div>
          <span class="chip ${checkin.jp_word_done ? 'mint' : 'gold'}">
            ${checkin.jp_word_done ? 'Claimed ✓' : '+1 INT · +¥25'}
          </span>
        </div>

        <div class="jp-card-main">
          <div>
            <div class="jp-kanji">${escapeHtml(jpCard.jp)}</div>
            <div class="jp-reading">${escapeHtml(jpCard.reading)} · ${escapeHtml(jpCard.romaji)}</div>
            <div class="jp-meaning">${escapeHtml(jpCard.meaning)}</div>
            <div class="jp-example">${escapeHtml(jpCard.example)}</div>
          </div>
          <span class="chip violet">${escapeHtml(jpCard.tag)}</span>
        </div>

        <div class="btn-row mt-12">
          <button type="button" class="btn ${checkin.jp_word_done ? 'btn-ghost' : 'btn-gold'} btn-sm" data-action="claim-jp-vocab">
            ${checkin.jp_word_done ? 'Completed Today ✓' : 'Mark Studied (+INT & ¥25)'}
          </button>
          <button type="button" class="btn btn-ghost btn-sm" data-action="next-jp-card" style="flex:0 0 auto;">
            Shuffle ↻
          </button>
        </div>
      </article>

      <!-- Daily Check-In Minimum -->
      <article class="card">
        <div class="card-header">
          <div>
            <span class="card-eyebrow">✦ Daily Check-In (${prettyDate(today)})</span>
            <h2 class="card-title">Minimum Viable Ritual</h2>
            <p class="card-subtitle">Deals 35 Boss DMG & earns +¥30 +STAM once logged.</p>
          </div>
          <span class="chip ${checkin.completed ? 'mint' : 'crimson'}">
            ${checkin.completed ? 'Logged ✓' : 'Unread'}
          </span>
        </div>

        <form id="daily-checkin-form">
          <div class="field-row">
            <div class="field">
              <label for="ci-weight">Weigh-In (${escapeHtml(p.weightUnit)})</label>
              <input id="ci-weight" name="weigh_in" class="input" type="number" step="0.1" inputmode="decimal" placeholder="Optional" value="${checkin.weigh_in === '' ? '' : escapeHtml(checkin.weigh_in)}" />
            </div>
            <div class="field">
              <label for="ci-mood">Mood / Energy</label>
              <select id="ci-mood" name="mood" class="select">
                ${['Low', 'Normal', 'Limitless', 'Cozy', 'Focused'].map((m) => `<option value="${m}" ${checkin.mood === m ? 'selected' : ''}>${m}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="field">
            <label>Hydration (${checkin.hydration || 0} / ${p.targets.hydration} glasses)</label>
            <div class="btn-row">
              <button type="button" class="btn btn-outline-cyan btn-sm" data-action="hydration-step" data-delta="1">💧 +1 Glass</button>
              <button type="button" class="btn btn-ghost btn-sm" data-action="hydration-step" data-delta="-1" style="flex:0 0 auto;">−1</button>
            </div>
          </div>

          <div class="toggle-chip-row mb-12">
            <button type="button" class="toggle-chip ${checkin.protein_hit ? 'active' : ''}" data-action="toggle-ci-protein">
              <span>Protein Hit</span>
              <span>${checkin.protein_hit ? '✓' : '○'}</span>
            </button>
            <button type="button" class="toggle-chip ${checkin.jp_word_done ? 'active' : ''}" data-action="claim-jp-vocab">
              <span>JP Vocab</span>
              <span>${checkin.jp_word_done ? '✓' : '○'}</span>
            </button>
          </div>

          <div class="field">
            <label for="ci-notes">Quick Note</label>
            <input id="ci-notes" name="notes" class="input" type="text" placeholder="Sleep, posture win, sparkle check..." value="${escapeHtml(checkin.notes || '')}" />
          </div>

          <button type="submit" class="btn btn-primary btn-block">
            ${checkin.completed ? 'Update Today’s Check-In' : 'Complete Check-In (-35 Boss HP · +¥30)'}
          </button>
        </form>
      </article>
    `;
  }

  /* ==================== VIEW 2: TRAIN (STANDING 3-DAY SPLIT + ADAPTIVE LADDER) ==================== */
  function renderTrain() {
    const container = document.getElementById('view-train');
    const selectedDay = state.ui.selectedDay || 1;
    const dayMeta = DATA.WORKOUT_DAYS.find((d) => d.day === selectedDay) || DATA.WORKOUT_DAYS[0];
    const exercises = DATA.WORKOUT_TEMPLATES.filter((e) => e.day === selectedDay);
    const energy = state.profile.active_energy_mode || 'Normal';
    const today = toISODate();
    const pendingList = getPendingAdaptiveExercises();

    const pendingCardsHtml = pendingList.length
      ? pendingList
          .map((rule) => {
            const ex = DATA.WORKOUT_TEMPLATES.find((e) => e.exercise_id === rule.exercise_id);
            if (!ex) return '';
            const isUp = rule.pending_tier_delta > 0;
            const targetTier = isUp ? Math.min(4, rule.current_tier + 1) : Math.max(1, rule.current_tier - 1);
            return `
            <article class="card card-alert ${isUp ? '' : 'step-down'}">
              <div class="card-header">
                <div>
                  <span class="card-eyebrow ${isUp ? '' : 'crimson'}">
                    ${isUp ? '✦ Adaptive Tier Up Ready' : '✦ Recovery Adjustment Suggested'}
                  </span>
                  <h3 class="card-title">${escapeHtml(ex.name)}</h3>
                  <p class="card-subtitle">
                    ${
                      isUp
                        ? `Two consecutive Easy logs at top of range! Approve advancing from Tier ${rule.current_tier} → Tier ${targetTier}?`
                        : rule.current_tier > 1
                          ? `Two consecutive Brutal logs detected. Step down Tier ${rule.current_tier} → Tier ${targetTier} for cleaner control?`
                          : `Two consecutive Brutal logs at Tier 1. Switch to Low-Energy mode (-1 working set) to protect form?`
                    }
                  </p>
                </div>
              </div>
              <div class="btn-row">
                <button type="button" class="btn ${isUp ? 'btn-primary' : 'btn-danger'} btn-sm" data-action="resolve-tier" data-ex="${ex.exercise_id}" data-accept="true">
                  ${isUp ? `Accept Tier ${targetTier}` : rule.current_tier > 1 ? `Accept Tier ${targetTier}` : 'Apply Volume Trim'}
                </button>
                <button type="button" class="btn btn-ghost btn-sm" data-action="resolve-tier" data-ex="${ex.exercise_id}" data-accept="false">
                  Keep Current
                </button>
              </div>
            </article>`;
          })
          .join('')
      : '';

    const exerciseCardsHtml = exercises
      .map((ex) => {
        const rule = state.adaptiveRules[ex.exercise_id];
        const tierObj = ex.tiers[clamp(rule.current_tier, 1, 4) - 1];
        const prescribedSets = getPrescribedSets(tierObj);
        const draft = getDraftForExercise(ex, tierObj);
        // Sync draft sets when energy mode changed and user hasn't customized
        const loggedToday = state.workoutsLog.some((w) => w.exercise_id === ex.exercise_id && w.date === today);

        const rpeHistory = rule.last_rpe
          ? `Last: ${rule.last_rpe}${rule.prev_rpe ? ` · Prev: ${rule.prev_rpe}` : ''}`
          : 'No logs yet';

        return `
        <article class="card exercise-card ${loggedToday ? 'logged-today' : ''}">
          <div class="card-header" style="margin-bottom:0;">
            <div style="min-width:0;flex:1;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
                <span class="chip cyan">Tier ${rule.current_tier}/4</span>
                <span class="chip violet">+${ex.stat_key}</span>
                ${loggedToday ? '<span class="chip mint">Done Today ✓</span>' : ''}
                ${rule.pending_tier_delta > 0 ? '<span class="chip gold">Tier Up Pending</span>' : ''}
                ${rule.pending_tier_delta < 0 ? '<span class="chip crimson">Trim Pending</span>' : ''}
              </div>
              <h3 class="card-title">${escapeHtml(ex.name)}</h3>
              <p class="card-subtitle">${escapeHtml(ex.target_muscles)}</p>
            </div>
          </div>

          <div class="tier-banner">
            <div class="tier-meta">
              <span class="tier-prescription">
                ${prescribedSets} sets × ${escapeHtml(tierObj.reps)}
                ${energy === 'Low' ? '<span class="small muted">(Low: -1 set)</span>' : ''}
              </span>
              <span class="small mono muted">Tempo ${escapeHtml(tierObj.tempo)}</span>
            </div>
            <p class="tier-cue">${escapeHtml(tierObj.cue)}</p>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <a class="video-link" href="${escapeHtml(ex.video_url)}" target="_blank" rel="noopener noreferrer">
              ▶ ${escapeHtml(ex.video_label || 'Form Video')}
            </a>
            <button type="button" class="btn btn-ghost btn-sm" data-action="view-ladder" data-ex="${ex.exercise_id}">
              4-Tier Ladder
            </button>
          </div>

          <div class="field-row" style="margin-top:2px;">
            <div class="field" style="margin-bottom:0;">
              <label>Sets Completed</label>
              <input type="number" min="1" max="8" class="input" data-draft-field="sets" data-ex="${ex.exercise_id}" value="${escapeHtml(draft.sets)}" />
            </div>
            <div class="field" style="margin-bottom:0;">
              <label>Reps / Hold</label>
              <input type="text" class="input" data-draft-field="reps" data-ex="${ex.exercise_id}" value="${escapeHtml(draft.reps)}" />
            </div>
          </div>

          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
              <span class="small muted">Final Working Set Effort (RPE)</span>
              <span class="small muted mono">${escapeHtml(rpeHistory)}</span>
            </div>
            <div class="rpe-selector">
              <button type="button" class="rpe-btn ${draft.rpe === 'Easy' ? 'selected-easy' : ''}" data-action="set-draft-rpe" data-ex="${ex.exercise_id}" data-rpe="Easy">
                <strong>Easy</strong>
                <span>RPE 5–6</span>
              </button>
              <button type="button" class="rpe-btn ${draft.rpe === 'Good' ? 'selected-good' : ''}" data-action="set-draft-rpe" data-ex="${ex.exercise_id}" data-rpe="Good">
                <strong>Good</strong>
                <span>RPE 7–8</span>
              </button>
              <button type="button" class="rpe-btn ${draft.rpe === 'Brutal' ? 'selected-brutal' : ''}" data-action="set-draft-rpe" data-ex="${ex.exercise_id}" data-rpe="Brutal">
                <strong>Brutal</strong>
                <span>RPE 9–10</span>
              </button>
            </div>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
            <label style="display:inline-flex;align-items:center;gap:7px;font-size:12.5px;color:var(--text-muted);cursor:pointer;">
              <input type="checkbox" data-draft-field="hitTop" data-ex="${ex.exercise_id}" ${draft.hitTop ? 'checked' : ''} />
              Hit top of rep range (${tierObj.topReps})
            </label>
            <button type="button" class="btn btn-primary btn-sm" data-action="log-exercise" data-ex="${ex.exercise_id}">
              ✦ Log Exercise
            </button>
          </div>
        </article>`;
      })
      .join('');

    container.innerHTML = `
      ${pendingCardsHtml}

      <!-- Energy Selector & Standing Split Header -->
      <article class="card card-hero">
        <div class="card-header">
          <div>
            <span class="card-eyebrow">✦ Strictly Standing · Zero Equipment</span>
            <h2 class="card-title">Pre-Workout Energy Aura</h2>
            <p class="card-subtitle">
              ${
                energy === 'Low'
                  ? 'Low Energy active: trims 1 working set per movement without touching your stored Tier.'
                  : energy === 'Limitless'
                    ? 'Limitless active: full volume + 1.25× XP/Yen & Boss DMG bonus.'
                    : 'Normal active: standard Special Grade sets & crisp tempo control.'
              }
            </p>
          </div>
        </div>
        <div class="segmented">
          <button type="button" class="seg-btn energy-low ${energy === 'Low' ? 'active' : ''}" data-action="set-energy" data-mode="Low">Low (−1 set)</button>
          <button type="button" class="seg-btn ${energy === 'Normal' ? 'active' : ''}" data-action="set-energy" data-mode="Normal">Normal</button>
          <button type="button" class="seg-btn energy-limitless ${energy === 'Limitless' ? 'active' : ''}" data-action="set-energy" data-mode="Limitless">Limitless ✦</button>
        </div>
      </article>

      <!-- 3-Day Split Selector -->
      <div class="segmented">
        ${DATA.WORKOUT_DAYS.map(
          (d) => `<button type="button" class="seg-btn ${selectedDay === d.day ? 'active' : ''}" data-action="select-day" data-day="${d.day}">${d.code}</button>`
        ).join('')}
      </div>

      <article class="card">
        <span class="card-eyebrow violet">${dayMeta.code} · Focus +${dayMeta.focusStat}</span>
        <h2 class="card-title">${escapeHtml(dayMeta.title)}</h2>
        <p class="card-subtitle">${escapeHtml(dayMeta.subtitle)}</p>
        <p class="mentor-quote">${escapeHtml(dayMeta.mentorIntro)}</p>
      </article>

      ${exerciseCardsHtml}

      <!-- Optional Post-Workout Stretching -->
      <details class="stretch-drawer">
        <summary>
          <span>🌙 Optional Post-Workout Cool-Down Stretch</span>
          <span class="small muted">Tap to expand</span>
        </summary>
        <ul>
          ${dayMeta.optionalStretch.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
        </ul>
      </details>
    `;
  }

  /* ==================== VIEW 3: FUEL (DIARY, PRESETS & OFFLINE RECIPE IMPORTER) ==================== */
  function renderFuel() {
    const container = document.getElementById('view-fuel');
    const fuelDate = state.ui.selectedFuelDate || toISODate();
    const today = toISODate();
    const subTab = state.ui.fuelSubTab || 'diary';
    const targets = state.profile.targets;
    const macros = getDayMacros(fuelDate);
    const dayMeals = state.mealLog.filter((m) => (m.date || (m.timestamp || '').slice(0, 10)) === fuelDate);
    const fuelBadges = computeUnreadBadges().fuel;

    let subViewHtml = '';

    if (subTab === 'diary') {
      subViewHtml = `
        <article class="card">
          <div class="card-header">
            <div>
              <span class="card-eyebrow">✦ Meal Diary</span>
              <h3 class="card-title">${prettyDate(fuelDate)} Logs</h3>
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-action="open-quick-meal">+ Quick Log</button>
          </div>
          ${
            dayMeals.length
              ? `<div class="list-stack">
                  ${dayMeals
                    .map(
                      (m) => `
                    <div class="list-item">
                      <div class="list-item-main">
                        <p class="list-item-title">${escapeHtml(m.meal_name)} ${m.grams ? `<span class="small muted">(${m.grams}g)</span>` : ''}</p>
                        <p class="list-item-sub">${m.calories} kcal · P ${m.protein}g · C ${m.carbs}g · F ${m.fat}g · Fi ${m.fiber}g</p>
                      </div>
                      <button type="button" class="icon-btn" data-action="delete-meal" data-id="${m.id}" aria-label="Delete meal">✕</button>
                    </div>`
                    )
                    .join('')}
                </div>`
              : `<div class="empty-state">No meals logged for ${prettyDate(fuelDate)} yet. Tap <strong>+ Quick Log</strong>, grab a <strong>Saved Preset</strong>, or paste into the <strong>Recipe Importer</strong>.</div>`
          }
        </article>`;
    } else if (subTab === 'presets') {
      subViewHtml = `
        <article class="card">
          <div class="card-header">
            <div>
              <span class="card-eyebrow violet">✦ 1-Tap Meal Presets</span>
              <h3 class="card-title">Saved Meals (${state.mealPresets.length})</h3>
              <p class="card-subtitle">Tap Log for full portion or Portion to scale exact grams.</p>
            </div>
            <button type="button" class="btn btn-outline-cyan btn-sm" data-action="open-new-preset">+ New</button>
          </div>
          ${
            state.mealPresets.length
              ? `<div class="list-stack">
                  ${state.mealPresets
                    .map(
                      (pre) => `
                    <div class="list-item" style="flex-direction:column;align-items:stretch;gap:8px;">
                      <div style="display:flex;justify-content:space-between;gap:8px;">
                        <div class="list-item-main">
                          <p class="list-item-title">${escapeHtml(pre.name)}</p>
                          <p class="list-item-sub">${pre.total_weight_g}g yield · ${pre.calories} kcal · P ${pre.protein}g · C ${pre.carbs}g · F ${pre.fat}g · Fi ${pre.fiber}g</p>
                        </div>
                        <button type="button" class="icon-btn" data-action="delete-preset" data-id="${pre.preset_id}" aria-label="Delete preset">✕</button>
                      </div>
                      <div class="btn-row">
                        <button type="button" class="btn btn-primary btn-sm" data-action="log-preset-full" data-id="${pre.preset_id}">1-Tap Log Full</button>
                        <button type="button" class="btn btn-outline-violet btn-sm" data-action="open-preset-portion" data-id="${pre.preset_id}">Scale Grams</button>
                      </div>
                    </div>`
                    )
                    .join('')}
                </div>`
              : `<div class="empty-state">No saved presets yet. Save a recipe from the Importer or add a preset above.</div>`
          }
        </article>`;
    } else {
      // Offline Recipe & Portion Importer
      const totals = getImporterTotals();
      subViewHtml = `
        <article class="card">
          <div class="card-header">
            <div>
              <span class="card-eyebrow gold">✦ Offline Recipe & Portion Importer</span>
              <h3 class="card-title">Paste Ingredients → Scale Grams</h3>
              <p class="card-subtitle">100% offline parser. Supports g, oz, cup, tbsp, eggs, or custom macros like <code>(210 kcal, 20p, 15c, 6f)</code>.</p>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-action="load-sample-recipe">Sample</button>
          </div>

          <div class="field">
            <label for="imp-name">Recipe Name</label>
            <input id="imp-name" class="input" type="text" placeholder="e.g., Special Grade Salmon & Edamame Bowl" value="${escapeHtml(importerDraft.name)}" />
          </div>

          <div class="field">
            <label for="imp-raw">Paste Ingredients (one per line)</label>
            <textarea id="imp-raw" class="textarea" placeholder="200g chicken breast&#10;150g cooked rice&#10;100g broccoli&#10;1 tbsp olive oil&#10;1 tbsp miso paste">${escapeHtml(importerDraft.rawText)}</textarea>
          </div>

          <div class="btn-row mb-12">
            <button type="button" class="btn btn-primary btn-sm" data-action="parse-recipe">✦ Calculate Recipe Yield</button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="clear-recipe" style="flex:0 0 auto;">Clear</button>
          </div>

          ${
            importerDraft.ingredients.length
              ? `
              <div class="divider"></div>
              <div class="card-header" style="margin-bottom:8px;">
                <div>
                  <span class="card-eyebrow">Parsed Ingredients (${importerDraft.ingredients.length})</span>
                  <div class="small muted">Total Yield: <strong>${totals.total.weight}g</strong> · ${totals.total.calories} kcal · P ${totals.total.protein}g · C ${totals.total.carbs}g · F ${totals.total.fat}g · Fi ${totals.total.fiber}g</div>
                </div>
              </div>

              <div class="list-stack mb-12">
                ${importerDraft.ingredients
                  .map(
                    (it, idx) => `
                  <div class="ingredient-row ${it.matched ? '' : 'unmatched'}">
                    <div>
                      <strong>${escapeHtml(it.name)}</strong> <span class="muted">(${it.grams}g)</span>
                      <div class="small mono muted">${it.calories} kcal · P ${it.protein}g · C ${it.carbs}g · F ${it.fat}g · Fi ${it.fiber}g ${it.matched ? '' : '· ⚠ Unmatched (tap Edit)'}</div>
                    </div>
                    <button type="button" class="btn btn-ghost btn-sm" data-action="edit-ing" data-idx="${idx}">Edit</button>
                  </div>`
                  )
                  .join('')}
              </div>

              <div class="field">
                <label for="imp-yield">Cooked Total Yield Weight (g) — optional override</label>
                <input id="imp-yield" class="input" type="number" inputmode="numeric" placeholder="Auto: ${totals.total.weight}g" value="${escapeHtml(importerDraft.yieldWeightOverride)}" />
              </div>

              <div class="segmented mb-12">
                <button type="button" class="seg-btn ${importerDraft.portionMode === 'grams' ? 'active' : ''}" data-action="set-portion-mode" data-mode="grams">Exact Grams Eaten</button>
                <button type="button" class="seg-btn ${importerDraft.portionMode === 'fraction' ? 'active' : ''}" data-action="set-portion-mode" data-mode="fraction">Servings / Fraction</button>
              </div>

              ${
                importerDraft.portionMode === 'grams'
                  ? `
                  <div class="field">
                    <label for="imp-grams-eaten">Grams Eaten (out of ${totals.total.weight}g total yield)</label>
                    <input id="imp-grams-eaten" class="input" type="number" inputmode="numeric" value="${escapeHtml(importerDraft.gramsEaten)}" />
                  </div>`
                  : `
                  <div class="field-row">
                    <div class="field">
                      <label for="imp-serv-eaten">Servings Eaten</label>
                      <input id="imp-serv-eaten" class="input" type="number" step="0.25" inputmode="decimal" value="${escapeHtml(importerDraft.servingsEaten)}" />
                    </div>
                    <div class="field">
                      <label for="imp-serv-total">Total Servings</label>
                      <input id="imp-serv-total" class="input" type="number" step="0.5" inputmode="decimal" value="${escapeHtml(importerDraft.servingsTotal)}" />
                    </div>
                  </div>`
              }

              <div class="tier-banner mb-12" id="imp-portion-readout">
                <div class="tier-meta">
                  <span class="chip cyan">Your Portion: ${totals.portion.grams}g (${Math.round(totals.portion.ratio * 100)}%)</span>
                  <span class="mono" style="color:var(--gold);font-weight:800;">${totals.portion.calories} kcal</span>
                </div>
                <div class="small mono" style="color:var(--text);">
                  Protein ${totals.portion.protein}g · Carbs ${totals.portion.carbs}g · Fat ${totals.portion.fat}g · Fiber ${totals.portion.fiber}g
                </div>
              </div>

              <div class="btn-row">
                <button type="button" class="btn btn-primary btn-sm" data-action="log-imported-portion">Log Portion (+INT & ¥30)</button>
                <button type="button" class="btn btn-gold btn-sm" data-action="save-imported-preset">Save to Presets</button>
              </div>`
              : ''
          }
        </article>`;
    }

    container.innerHTML = `
      <!-- Daily Macro Summary (Numeric Readout Cards — Zero Progress Bars) -->
      <article class="card card-hero">
        <div class="card-header">
          <div>
            <span class="card-eyebrow">✦ Starlight Fuel · ${prettyDate(fuelDate)}</span>
            <h2 class="card-title">Calories & Macros</h2>
          </div>
          <div style="display:flex;gap:6px;">
            <button type="button" class="icon-btn" data-action="shift-fuel-date" data-delta="-1" aria-label="Previous day">‹</button>
            <button type="button" class="icon-btn" data-action="shift-fuel-date" data-delta="1" aria-label="Next day" ${fuelDate >= today ? 'disabled' : ''}>›</button>
            <button type="button" class="icon-btn" data-action="open-macro-targets" aria-label="Edit Macro Targets" title="Edit Targets">✎</button>
          </div>
        </div>

        <div class="macro-grid">
          <div class="macro-cell cal ${macros.calories >= targets.calories * 0.85 && macros.calories <= targets.calories * 1.1 ? 'hit' : ''}">
            <span class="m-label">Kcal</span>
            <span class="m-val">${Math.round(macros.calories)}</span>
            <span class="m-target">/${targets.calories}</span>
          </div>
          <div class="macro-cell pro ${macros.protein >= targets.protein ? 'hit' : ''}">
            <span class="m-label">Prot</span>
            <span class="m-val">${Math.round(macros.protein)}g</span>
            <span class="m-target">/${targets.protein}g</span>
          </div>
          <div class="macro-cell">
            <span class="m-label">Carb</span>
            <span class="m-val">${Math.round(macros.carbs)}g</span>
            <span class="m-target">/${targets.carbs}g</span>
          </div>
          <div class="macro-cell">
            <span class="m-label">Fat</span>
            <span class="m-val">${Math.round(macros.fat)}g</span>
            <span class="m-target">/${targets.fat}g</span>
          </div>
          <div class="macro-cell ${macros.fiber >= targets.fiber ? 'hit' : ''}">
            <span class="m-label">Fiber</span>
            <span class="m-val">${Math.round(macros.fiber)}g</span>
            <span class="m-target">/${targets.fiber}g</span>
          </div>
        </div>

        ${
          fuelBadges > 0 && fuelDate === today
            ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;">
                <span class="small muted">Remaining: <strong>${Math.max(0, Math.round(targets.protein - macros.protein))}g protein</strong> · ${Math.max(0, Math.round(targets.calories - macros.calories))} kcal</span>
                <button type="button" class="btn btn-ghost btn-sm" data-action="ack-fuel-badges">Clear Badge</button>
              </div>`
            : ''
        }
      </article>

      <!-- Sub-Navigation -->
      <div class="segmented">
        <button type="button" class="seg-btn ${subTab === 'diary' ? 'active' : ''}" data-action="set-fuel-tab" data-sub="diary">Diary</button>
        <button type="button" class="seg-btn ${subTab === 'presets' ? 'active' : ''}" data-action="set-fuel-tab" data-sub="presets">Presets (${state.mealPresets.length})</button>
        <button type="button" class="seg-btn ${subTab === 'importer' ? 'active' : ''}" data-action="set-fuel-tab" data-sub="importer">Importer ✦</button>
      </div>

      ${subViewHtml}
    `;
  }

  /* ==================== VIEW 4: TRENDS & PROGRESS ==================== */
  function buildWeightSparklineSvg(points, unit) {
    if (!points.length) {
      return `<div class="empty-state">Log a weigh-in on HQ to unlock your weight trend curve.</div>`;
    }
    const W = 320;
    const H = 120;
    const padX = 24;
    const padY = 18;
    const vals = points.map((p) => p.val);
    const minV = Math.min(...vals);
    const maxV = Math.max(...vals);
    const span = maxV - minV || 2;

    const coords = points.map((pt, i) => {
      const x = points.length === 1 ? W / 2 : padX + (i / (points.length - 1)) * (W - padX * 2);
      const y = padY + (1 - (pt.val - minV) / span) * (H - padY * 2);
      return { x, y, ...pt };
    });

    const pathD = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
    const areaD = `${pathD} L ${coords[coords.length - 1].x.toFixed(1)} ${H - 6} L ${coords[0].x.toFixed(1)} ${H - 6} Z`;

    const first = points[0].val;
    const latest = points[points.length - 1].val;
    const delta = round1(latest - first);
    const deltaSign = delta > 0 ? '+' : '';

    return `
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px;">
        <div>
          <span class="small muted">Latest:</span>
          <strong class="mono" style="font-size:18px;color:var(--cyan);margin-left:4px;">${latest} ${escapeHtml(unit)}</strong>
        </div>
        <span class="chip ${delta <= 0 ? 'mint' : 'violet'}">${deltaSign}${delta} ${escapeHtml(unit)} (${points.length} logs)</span>
      </div>
      <div class="chart-box">
        <svg viewBox="0 0 ${W} ${H}" width="100%" height="120" role="img" aria-label="Weight trend chart">
          <defs>
            <linearGradient id="wtArea" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#00D4FF" stop-opacity="0.32"/>
              <stop offset="100%" stop-color="#00D4FF" stop-opacity="0"/>
            </linearGradient>
          </defs>
          <path d="${areaD}" fill="url(#wtArea)" />
          <path d="${pathD}" fill="none" stroke="#00D4FF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
          ${coords
            .map(
              (c) => `
            <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="3.6" fill="#0B0D1F" stroke="#FFD166" stroke-width="2"/>
            <title>${c.date}: ${c.val} ${unit}</title>`
            )
            .join('')}
          <text x="6" y="14" fill="#7380AA" font-size="10" font-family="monospace">${maxV}</text>
          <text x="6" y="${H - 6}" fill="#7380AA" font-size="10" font-family="monospace">${minV}</text>
        </svg>
      </div>`;
  }

  function renderTrends() {
    const container = document.getElementById('view-trends');
    const last7 = getPastDates(7);
    const today = toISODate();

    // Weight points (last 14 weigh-ins)
    const weightPoints = Object.values(state.checkins)
      .filter((c) => c.weigh_in !== '' && c.weigh_in != null && Number.isFinite(Number(c.weigh_in)))
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14)
      .map((c) => ({ date: c.date, val: Number(c.weigh_in) }));

    // 7-day consistency columns
    const matrixHtml = last7
      .map((d) => {
        const trained = state.workoutsLog.some((w) => w.date === d);
        const ci = state.checkins[d];
        const m = getDayMacros(d);
        const proteinHit = (ci && ci.protein_hit) || m.protein >= state.profile.targets.protein;
        const checkedIn = Boolean(ci && ci.completed);
        const jpDone = Boolean(ci && ci.jp_word_done);
        return `
        <div class="day-col ${d === today ? 'is-today' : ''}">
          <span class="day-col-lbl">${shortDayLabel(d)}</span>
          <div class="dot-stack">
            <span class="mini-dot ${trained ? 'on-train' : ''}" title="Trained"></span>
            <span class="mini-dot ${proteinHit ? 'on-protein' : ''}" title="Protein"></span>
            <span class="mini-dot ${checkedIn ? 'on-checkin' : ''}" title="Check-In"></span>
            <span class="mini-dot ${jpDone ? 'on-jp' : ''}" title="JP Vocab"></span>
          </div>
        </div>`;
      })
      .join('');

    // 7-day nutrition table
    const fuelRowsHtml = last7
      .slice()
      .reverse()
      .map((d) => {
        const m = getDayMacros(d);
        return `
        <div class="list-item">
          <div class="list-item-main">
            <p class="list-item-title">${prettyDate(d)} <span class="small muted mono">${d}</span></p>
            <p class="list-item-sub">${Math.round(m.calories)} kcal · P ${Math.round(m.protein)}g · C ${Math.round(m.carbs)}g · F ${Math.round(m.fat)}g · Fi ${Math.round(m.fiber)}g</p>
          </div>
          <span class="chip ${m.protein >= state.profile.targets.protein ? 'mint' : 'violet'}">${m.count} logs</span>
        </div>`;
      })
      .join('');

    const recentWorkoutsHtml = state.workoutsLog.slice(0, 8).length
      ? state.workoutsLog
          .slice(0, 8)
          .map(
            (w) => `
          <div class="list-item">
            <div class="list-item-main">
              <p class="list-item-title">${escapeHtml(w.exercise_name)}</p>
              <p class="list-item-sub">${prettyDate(w.date)} · T${w.tier} · ${w.sets}×${escapeHtml(w.reps)} · ${escapeHtml(w.rpe)} (${escapeHtml(w.energy_mode)})</p>
            </div>
            <span class="chip gold">+¥${w.yen_earned}</span>
          </div>`
          )
          .join('')
      : `<div class="empty-state">No workout exercises logged yet. Head to <strong>Train</strong> to strike the weekly boss!</div>`;

    const bossArchiveHtml = state.bossHistory.length
      ? state.bossHistory
          .slice(0, 6)
          .map(
            (b) => `
          <div class="list-item">
            <div class="list-item-main">
              <p class="list-item-title">${escapeHtml(b.bossName)}</p>
              <p class="list-item-sub">Week ${b.weekStart} · ${b.completionPct}% · ×${b.prevMult.toFixed(2)} → ×${b.nextMult.toFixed(2)}</p>
            </div>
            <span class="chip ${b.defeated ? 'mint' : 'crimson'}">${b.defeated ? 'Exorcised' : 'Survived'}</span>
          </div>`
          )
          .join('')
      : `<div class="empty-state">Completed weekly boss battles will appear here after your first rollover.</div>`;

    container.innerHTML = `
      <article class="card">
        <div class="card-header">
          <div>
            <span class="card-eyebrow">✦ 7-Day Consistency</span>
            <h2 class="card-title">Constellation Matrix</h2>
          </div>
        </div>
        <div class="week-matrix">${matrixHtml}</div>
        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:10px;" class="small muted">
          <span><span class="mini-dot on-train" style="display:inline-block;margin-right:4px;"></span>Train</span>
          <span><span class="mini-dot on-protein" style="display:inline-block;margin-right:4px;"></span>Protein</span>
          <span><span class="mini-dot on-checkin" style="display:inline-block;margin-right:4px;"></span>Check-In</span>
          <span><span class="mini-dot on-jp" style="display:inline-block;margin-right:4px;"></span>JP Vocab</span>
        </div>
      </article>

      <article class="card">
        <div class="card-header">
          <div>
            <span class="card-eyebrow cyan">✦ Body Weight Trend</span>
            <h2 class="card-title">Check-In Curve</h2>
          </div>
        </div>
        ${buildWeightSparklineSvg(weightPoints, state.profile.weightUnit)}
      </article>

      <article class="card">
        <div class="card-header">
          <div>
            <span class="card-eyebrow violet">✦ 7-Day Fuel Snapshot</span>
            <h2 class="card-title">Daily Macro Totals</h2>
          </div>
        </div>
        <div class="list-stack">${fuelRowsHtml}</div>
      </article>

      <article class="card">
        <div class="card-header">
          <div>
            <span class="card-eyebrow gold">✦ Recent Training</span>
            <h2 class="card-title">Workout History</h2>
          </div>
        </div>
        <div class="list-stack">${recentWorkoutsHtml}</div>
      </article>

      <article class="card">
        <div class="card-header">
          <div>
            <span class="card-eyebrow violet">✦ Boss Log</span>
            <h2 class="card-title">Monster Archive</h2>
          </div>
        </div>
        <div class="list-stack">${bossArchiveHtml}</div>
      </article>
    `;
  }

  /* ==================== VIEW 5: REWARD SHOP ==================== */
  function renderShop() {
    const container = document.getElementById('view-shop');
    const yen = state.profile.yen;

    const rewardsHtml = state.rewards.length
      ? state.rewards
          .map((r) => {
            const canAfford = yen >= r.cost;
            return `
            <div class="reward-card">
              <div class="reward-icon">${escapeHtml(r.icon || '✨')}</div>
              <div style="min-width:0;flex:1;">
                <p class="list-item-title">${escapeHtml(r.name)}</p>
                <p class="small muted" style="margin:2px 0 0;">${escapeHtml(r.note || 'Guilt-free real-life reward')}</p>
              </div>
              <div style="display:flex;flex-direction:column;gap:5px;align-items:flex-end;">
                <button type="button" class="btn ${canAfford ? 'btn-gold' : 'btn-ghost'} btn-sm" data-action="redeem-reward" data-id="${r.id}" ${canAfford ? '' : 'disabled'}>
                  ¥${Number(r.cost).toLocaleString()}
                </button>
                <button type="button" class="small muted" style="background:none;border:none;cursor:pointer;padding:0;" data-action="delete-reward" data-id="${r.id}">Remove</button>
              </div>
            </div>`;
          })
          .join('')
      : `<div class="empty-state">Add your favorite real-life treats and unlocks!</div>`;

    const historyHtml = state.redemptions.length
      ? state.redemptions
          .slice(0, 8)
          .map(
            (h) => `
          <div class="list-item">
            <div class="list-item-main">
              <p class="list-item-title">${escapeHtml(h.reward_name)}</p>
              <p class="list-item-sub">${prettyDate(h.timestamp.slice(0, 10))}</p>
            </div>
            <span class="chip gold">−¥${h.cost}</span>
          </div>`
          )
          .join('')
      : `<div class="empty-state">No treats redeemed yet. Earn Yen from sets, check-ins, cooking, and JP vocab!</div>`;

    container.innerHTML = `
      <article class="card card-gold">
        <div class="card-header">
          <div>
            <span class="card-eyebrow gold">✦ Guilt-Free Treats & Unlocks</span>
            <h2 class="card-title">Starlight Reward Shop</h2>
            <p class="card-subtitle">You earned it. Cash in Yen for real-life joy with zero guilt.</p>
          </div>
          <span class="chip gold mono" style="font-size:15px;">¥${yen.toLocaleString()}</span>
        </div>
        <button type="button" class="btn btn-primary btn-sm btn-block" data-action="open-add-reward">+ Add Custom Reward</button>
      </article>

      <div class="list-stack">${rewardsHtml}</div>

      <article class="card">
        <div class="card-header">
          <div>
            <span class="card-eyebrow violet">✦ Redemption Log</span>
            <h2 class="card-title">Unlocked Treats</h2>
          </div>
        </div>
        <div class="list-stack">${historyHtml}</div>
      </article>
    `;
  }

  /* ==================== MODALS (SETTINGS, QUICK MEAL, TARGETS, LADDER, PORTION) ==================== */
  function openModal(title, bodyHtml) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    document.getElementById('modal-backdrop').classList.remove('hidden');
  }

  function closeModal() {
    document.getElementById('modal-backdrop').classList.add('hidden');
  }

  function openSettingsModal() {
    const lastSync = settings.lastSyncAt ? new Date(settings.lastSyncAt).toLocaleString() : 'Never';
    openModal(
      'Settings, Cloud Sync & Export',
      `
      <div class="field">
        <label for="set-webapp-url">Google Apps Script Web App URL (<code>/exec</code>)</label>
        <input id="set-webapp-url" class="input" type="url" placeholder="https://script.google.com/macros/s/.../exec" value="${escapeHtml(settings.webAppUrl || '')}" />
      </div>
      <div class="field">
        <label for="set-secret">Optional Sync Secret Token (matches <code>Code.gs</code>)</label>
        <input id="set-secret" class="input" type="password" placeholder="Leave blank if unset" value="${escapeHtml(settings.apiSecret || '')}" />
      </div>
      <div class="btn-row mb-12">
        <button type="button" class="btn btn-primary btn-sm" data-action="save-sync-settings">Save URL</button>
        <button type="button" class="btn btn-outline-cyan btn-sm" data-action="flush-sync">Sync Queue (${syncQueue.length})</button>
      </div>
      <div class="btn-row mb-12">
        <button type="button" class="btn btn-outline-violet btn-sm" data-action="push-snapshot">Push All to Sheets</button>
        <button type="button" class="btn btn-ghost btn-sm" data-action="pull-cloud">Pull From Sheets</button>
      </div>
      <p class="small muted mb-12">Last cloud sync: <span class="mono">${escapeHtml(lastSync)}</span></p>

      <div class="divider"></div>
      <span class="card-eyebrow gold">100% Portable Data Backup</span>
      <div class="btn-row mt-8 mb-8">
        <button type="button" class="btn btn-gold btn-sm" data-action="export-json">Export JSON</button>
        <label class="btn btn-ghost btn-sm" style="cursor:pointer;">
          Import JSON
          <input type="file" id="import-json-file" accept="application/json" style="display:none;" />
        </label>
      </div>
      <div class="btn-row mb-12">
        <button type="button" class="btn btn-ghost btn-sm" data-action="export-csv" data-sheet="workouts">Workouts CSV</button>
        <button type="button" class="btn btn-ghost btn-sm" data-action="export-csv" data-sheet="meals">Meals CSV</button>
        <button type="button" class="btn btn-ghost btn-sm" data-action="export-csv" data-sheet="checkins">Check-Ins CSV</button>
      </div>

      <div class="divider"></div>
      <div class="btn-row">
        <button type="button" class="btn btn-outline-cyan btn-sm" data-action="open-macro-targets">Edit Targets & Unit</button>
        <button type="button" class="btn btn-danger btn-sm" data-action="reset-local-data">Reset Local Data</button>
      </div>
    `
    );
  }

  function openMacroTargetsModal() {
    const t = state.profile.targets;
    openModal(
      'Daily Nutrition & Unit Targets',
      `
      <form id="macro-targets-form">
        <div class="field-row">
          <div class="field">
            <label>Calories (kcal)</label>
            <input name="calories" class="input" type="number" value="${t.calories}" required />
          </div>
          <div class="field">
            <label>Protein (g)</label>
            <input name="protein" class="input" type="number" value="${t.protein}" required />
          </div>
        </div>
        <div class="field-row-3">
          <div class="field">
            <label>Carbs (g)</label>
            <input name="carbs" class="input" type="number" value="${t.carbs}" required />
          </div>
          <div class="field">
            <label>Fat (g)</label>
            <input name="fat" class="input" type="number" value="${t.fat}" required />
          </div>
          <div class="field">
            <label>Fiber (g)</label>
            <input name="fiber" class="input" type="number" value="${t.fiber}" required />
          </div>
        </div>
        <div class="field-row">
          <div class="field">
            <label>Hydration Goal (glasses)</label>
            <input name="hydration" class="input" type="number" value="${t.hydration}" required />
          </div>
          <div class="field">
            <label>Weigh-In Unit</label>
            <select name="weightUnit" class="select">
              <option value="lbs" ${state.profile.weightUnit === 'lbs' ? 'selected' : ''}>lbs</option>
              <option value="kg" ${state.profile.weightUnit === 'kg' ? 'selected' : ''}>kg</option>
            </select>
          </div>
        </div>
        <button type="submit" class="btn btn-primary btn-block">Save Targets</button>
      </form>`
    );
  }

  function openQuickMealModal() {
    openModal(
      'Quick Log Meal',
      `
      <form id="quick-meal-form">
        <div class="field">
          <label>Meal Name</label>
          <input name="meal_name" class="input" type="text" placeholder="e.g., Iced Matcha & Egg Toast" required />
        </div>
        <div class="field-row">
          <div class="field">
            <label>Weight (g)</label>
            <input name="grams" class="input" type="number" inputmode="numeric" value="250" />
          </div>
          <div class="field">
            <label>Calories (kcal)</label>
            <input name="calories" class="input" type="number" inputmode="numeric" required />
          </div>
        </div>
        <div class="field-row-4">
          <div class="field"><label>Prot (g)</label><input name="protein" class="input" type="number" step="0.1" inputmode="decimal" value="0" /></div>
          <div class="field"><label>Carb (g)</label><input name="carbs" class="input" type="number" step="0.1" inputmode="decimal" value="0" /></div>
          <div class="field"><label>Fat (g)</label><input name="fat" class="input" type="number" step="0.1" inputmode="decimal" value="0" /></div>
          <div class="field"><label>Fiber (g)</label><input name="fiber" class="input" type="number" step="0.1" inputmode="decimal" value="0" /></div>
        </div>
        <button type="submit" class="btn btn-primary btn-block">Log to ${prettyDate(state.ui.selectedFuelDate)}</button>
      </form>`
    );
  }

  function openNewPresetModal() {
    openModal(
      'Create Saved Meal Preset',
      `
      <form id="new-preset-form">
        <div class="field">
          <label>Preset Name</label>
          <input name="name" class="input" type="text" placeholder="e.g., Salmon Onigiri + Edamame" required />
        </div>
        <div class="field-row">
          <div class="field"><label>Total Weight (g)</label><input name="total_weight_g" class="input" type="number" value="300" required /></div>
          <div class="field"><label>Calories (kcal)</label><input name="calories" class="input" type="number" required /></div>
        </div>
        <div class="field-row-4">
          <div class="field"><label>Prot (g)</label><input name="protein" class="input" type="number" step="0.1" value="0" /></div>
          <div class="field"><label>Carb (g)</label><input name="carbs" class="input" type="number" step="0.1" value="0" /></div>
          <div class="field"><label>Fat (g)</label><input name="fat" class="input" type="number" step="0.1" value="0" /></div>
          <div class="field"><label>Fiber (g)</label><input name="fiber" class="input" type="number" step="0.1" value="0" /></div>
        </div>
        <button type="submit" class="btn btn-gold btn-block">Save Preset</button>
      </form>`
    );
  }

  function openPresetPortionModal(presetId) {
    const pre = state.mealPresets.find((p) => p.preset_id === presetId);
    if (!pre) return;
    openModal(
      `Scale Portion · ${pre.name}`,
      `
      <form id="preset-portion-form" data-preset-id="${pre.preset_id}">
        <p class="small muted mb-12">Full preset yield: <strong>${pre.total_weight_g}g</strong> (${pre.calories} kcal · P ${pre.protein}g · C ${pre.carbs}g · F ${pre.fat}g · Fi ${pre.fiber}g)</p>
        <div class="field">
          <label for="pp-grams">Grams Eaten</label>
          <input id="pp-grams" name="grams" class="input" type="number" inputmode="numeric" value="${Math.round(pre.total_weight_g / 2)}" required />
        </div>
        <div class="tier-banner mb-12" id="pp-preview"></div>
        <button type="submit" class="btn btn-primary btn-block">Log Scaled Portion</button>
      </form>`
    );

    const updatePreview = () => {
      const g = Math.max(1, Number(document.getElementById('pp-grams').value) || 0);
      const r = pre.total_weight_g > 0 ? g / pre.total_weight_g : 1;
      document.getElementById('pp-preview').innerHTML = `
        <div class="mono" style="color:var(--gold);font-weight:800;">${Math.round(pre.calories * r)} kcal (${Math.round(r * 100)}% of yield)</div>
        <div class="small mono muted mt-8" style="margin-top:4px;">P ${round1(pre.protein * r)}g · C ${round1(pre.carbs * r)}g · F ${round1(pre.fat * r)}g · Fi ${round1(pre.fiber * r)}g</div>
      `;
    };
    updatePreview();
    document.getElementById('pp-grams').addEventListener('input', updatePreview);
  }

  function openEditIngredientModal(idx) {
    const it = importerDraft.ingredients[idx];
    if (!it) return;
    openModal(
      'Edit Parsed Ingredient',
      `
      <form id="edit-ing-form" data-idx="${idx}">
        <div class="field"><label>Ingredient Name</label><input name="name" class="input" value="${escapeHtml(it.name)}" required /></div>
        <div class="field-row">
          <div class="field"><label>Weight (g)</label><input name="grams" class="input" type="number" value="${it.grams}" required /></div>
          <div class="field"><label>Calories (kcal)</label><input name="calories" class="input" type="number" value="${it.calories}" required /></div>
        </div>
        <div class="field-row-4">
          <div class="field"><label>Prot</label><input name="protein" class="input" type="number" step="0.1" value="${it.protein}" /></div>
          <div class="field"><label>Carb</label><input name="carbs" class="input" type="number" step="0.1" value="${it.carbs}" /></div>
          <div class="field"><label>Fat</label><input name="fat" class="input" type="number" step="0.1" value="${it.fat}" /></div>
          <div class="field"><label>Fiber</label><input name="fiber" class="input" type="number" step="0.1" value="${it.fiber}" /></div>
        </div>
        <div class="btn-row">
          <button type="submit" class="btn btn-primary btn-sm">Update</button>
          <button type="button" class="btn btn-danger btn-sm" data-action="remove-ing" data-idx="${idx}">Remove</button>
        </div>
      </form>`
    );
  }

  function openLadderModal(exerciseId) {
    const ex = DATA.WORKOUT_TEMPLATES.find((e) => e.exercise_id === exerciseId);
    const rule = state.adaptiveRules[exerciseId];
    if (!ex || !rule) return;

    openModal(
      ex.name,
      `
      <p class="small muted mb-12">Progression advances via <strong>reps → tempo/pauses → leverage/balance → holds</strong>. Tiers never mutate silently—two consecutive Easy logs at top range unlock a Tier-Up prompt.</p>
      <div class="list-stack mb-12">
        ${ex.tiers
          .map(
            (t) => `
          <div class="tier-banner" style="${t.tier === rule.current_tier ? 'border-color:var(--cyan);background:rgba(0,212,255,0.09);' : ''}">
            <div class="tier-meta">
              <strong>${escapeHtml(t.label)}</strong>
              ${t.tier === rule.current_tier ? '<span class="chip cyan">Current</span>' : `<button type="button" class="btn btn-ghost btn-sm" data-action="manual-set-tier" data-ex="${ex.exercise_id}" data-tier="${t.tier}">Set Tier ${t.tier}</button>`}
            </div>
            <div class="small mono" style="color:var(--gold);margin-bottom:4px;">${t.sets} sets × ${escapeHtml(t.reps)} · Tempo ${escapeHtml(t.tempo)}</div>
            <p class="tier-cue">${escapeHtml(t.cue)}</p>
          </div>`
          )
          .join('')}
      </div>
      <a class="btn btn-outline-cyan btn-block btn-sm" href="${escapeHtml(ex.video_url)}" target="_blank" rel="noopener noreferrer">▶ Open ${escapeHtml(ex.video_label || 'Form Reference')}</a>
    `
    );
  }

  function openAddRewardModal() {
    openModal(
      'Add Custom Reward',
      `
      <form id="add-reward-form">
        <div class="field-row">
          <div class="field" style="grid-column:span 2;">
            <label>Reward Name</label>
            <input name="name" class="input" type="text" placeholder="e.g., Sunset Boba & Manga Shopping" required />
          </div>
        </div>
        <div class="field-row">
          <div class="field"><label>Cost (¥ Yen)</label><input name="cost" class="input" type="number" min="25" step="25" value="300" required /></div>
          <div class="field"><label>Emoji Icon</label><input name="icon" class="input" type="text" value="🌙" maxlength="4" /></div>
        </div>
        <div class="field"><label>Note</label><input name="note" class="input" type="text" placeholder="Why this treat sparks joy" /></div>
        <button type="submit" class="btn btn-gold btn-block">Add to Shop</button>
      </form>`
    );
  }

  function openBossRulesModal() {
    openModal(
      'Dynamic Boss HP Scaler',
      `
      <p class="small muted mb-12">Every week’s Monster of the Week scales smoothly to match your real-life momentum—challenging when you’re thriving, forgiving when life gets hectic.</p>
      <div class="list-stack">
        <div class="list-item"><div class="list-item-main"><p class="list-item-title">Base HP</p><p class="list-item-sub">1,000 HP · 10 weekly milestones (3 workouts + 7 check-ins)</p></div></div>
        <div class="list-item"><div class="list-item-main"><p class="list-item-title">Completion ≥ 90%</p><p class="list-item-sub">Next multiplier = prevMult × 1.12</p></div><span class="chip mint">Power Up</span></div>
        <div class="list-item"><div class="list-item-main"><p class="list-item-title">Completion 60–89%</p><p class="list-item-sub">Next multiplier = prevMult × 1.00</p></div><span class="chip cyan">Hold Steady</span></div>
        <div class="list-item"><div class="list-item-main"><p class="list-item-title">Completion &lt; 60%</p><p class="list-item-sub">Next multiplier = prevMult × 0.85</p></div><span class="chip gold">Recovery Scale</span></div>
        <div class="list-item"><div class="list-item-main"><p class="list-item-title">Clamp Bounds</p><p class="list-item-sub">Always clamped cleanly inside [0.70, 1.60]</p></div><span class="chip violet">700–1600 HP</span></div>
      </div>`
    );
  }

  /* ==================== EXPORT / IMPORT HELPERS ==================== */
  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function arrayToCsv(rows, columns) {
    const esc = (v) => {
      const s = v == null ? '' : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const header = columns.join(',');
    const body = rows.map((r) => columns.map((c) => esc(r[c])).join(',')).join('\n');
    return `${header}\n${body}`;
  }

  function exportCsvSheet(which) {
    const stamp = toISODate();
    if (which === 'workouts') {
      const cols = ['timestamp', 'day', 'exercise_id', 'exercise_name', 'tier', 'sets', 'reps', 'rpe', 'energy_mode', 'xp_earned', 'yen_earned', 'boss_dmg'];
      downloadFile(`limitless-workouts-${stamp}.csv`, arrayToCsv(state.workoutsLog, cols), 'text/csv;charset=utf-8');
    } else if (which === 'meals') {
      const cols = ['timestamp', 'meal_name', 'grams', 'calories', 'protein', 'carbs', 'fat', 'fiber'];
      downloadFile(`limitless-meals-${stamp}.csv`, arrayToCsv(state.mealLog, cols), 'text/csv;charset=utf-8');
    } else {
      const cols = ['date', 'weigh_in', 'jp_word_done', 'protein_hit', 'boss_damage', 'yen_earned', 'notes'];
      downloadFile(`limitless-checkins-${stamp}.csv`, arrayToCsv(Object.values(state.checkins), cols), 'text/csv;charset=utf-8');
    }
    showToast(`Exported ${which} CSV!`);
  }

  /* ==================== TOAST & NAVIGATION ==================== */
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2700);
  }

  function switchTab(tabName) {
    state.ui.activeTab = tabName;
    if (tabName === 'shop') {
      // Visiting Shop clears the unread reward badge immediately
      state.ui.acknowledged.shopAckYen = state.profile.yen;
    }
    saveState();

    document.querySelectorAll('.view').forEach((v) => {
      v.classList.toggle('active', v.dataset.view === tabName);
    });
    document.querySelectorAll('.nav-item').forEach((btn) => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-current', active ? 'page' : 'false');
    });

    renderActiveView();
    renderHeaderAndBadges();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function renderActiveView() {
    const tab = state.ui.activeTab || 'hq';
    if (tab === 'hq') renderHQ();
    else if (tab === 'train') renderTrain();
    else if (tab === 'fuel') renderFuel();
    else if (tab === 'trends') renderTrends();
    else if (tab === 'shop') renderShop();
  }

  function renderAll() {
    renderHeaderAndBadges();
    renderActiveView();
  }

  /* ==================== EVENT DELEGATION ==================== */
  document.addEventListener('click', (e) => {
    const navBtn = e.target.closest('.nav-item[data-tab]');
    if (navBtn) {
      switchTab(navBtn.dataset.tab);
      return;
    }

    if (e.target.closest('#header-yen-btn')) {
      switchTab('shop');
      return;
    }
    if (e.target.closest('#header-sync-btn')) {
      openSettingsModal();
      return;
    }
    if (e.target.closest('#modal-close-btn') || e.target.id === 'modal-backdrop') {
      closeModal();
      return;
    }

    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    const action = actionEl.dataset.action;

    switch (action) {
      case 'go-tab':
        switchTab(actionEl.dataset.tab);
        break;

      case 'rollover-boss':
        rolloverWeeklyBoss();
        break;

      case 'dismiss-rollover':
        state.ui.acknowledged.rolloverDismissedWeek = getMondayISO();
        saveState();
        renderAll();
        break;

      case 'open-boss-info':
        openBossRulesModal();
        break;

      case 'claim-jp-vocab': {
        const today = toISODate();
        const ci = getTodayCheckin();
        if (!ci.jp_word_done) {
          ci.jp_word_done = true;
          ci.yen_earned = (ci.yen_earned || 0) + 25;
          state.checkins[today] = ci;
          grantRewards({ xp: 20, yen: 25, stat: 'INT', statAmt: 1 });
          saveState();
          enqueueSync('upsert_row', 'Checkins_Rewards', ci);
          renderAll();
          showToast('JP Vocab studied! +1 INT · +¥25 · +20 XP');
        } else {
          showToast('Today’s JP Vocab is already claimed! Tap Shuffle to browse more.');
        }
        break;
      }

      case 'next-jp-card':
        state.ui.jpCardOffset = (state.ui.jpCardOffset || 0) + 1;
        saveState();
        renderHQ();
        break;

      case 'hydration-step': {
        const today = toISODate();
        const ci = getTodayCheckin();
        const delta = Number(actionEl.dataset.delta) || 1;
        ci.hydration = Math.max(0, (ci.hydration || 0) + delta);
        state.checkins[today] = ci;
        saveState();
        renderHQ();
        break;
      }

      case 'toggle-ci-protein': {
        const today = toISODate();
        const ci = getTodayCheckin();
        ci.protein_hit = !ci.protein_hit;
        state.checkins[today] = ci;
        if (ci.protein_hit) {
          grantRewards({ xp: 20, yen: 20, stat: 'STAM', statAmt: 1 });
          showToast('Protein hit marked! +1 STAM · +¥20');
        }
        saveState();
        enqueueSync('upsert_row', 'Checkins_Rewards', ci);
        renderAll();
        break;
      }

      case 'set-energy': {
        state.profile.active_energy_mode = actionEl.dataset.mode;
        // Refresh default set counts in unedited drafts
        Object.keys(exerciseDrafts).forEach((id) => delete exerciseDrafts[id]);
        saveState();
        enqueueProfileSync();
        renderAll();
        showToast(`Energy mode set to ${actionEl.dataset.mode}.`);
        break;
      }

      case 'select-day':
        state.ui.selectedDay = Number(actionEl.dataset.day) || 1;
        saveState();
        renderTrain();
        break;

      case 'set-draft-rpe': {
        const exId = actionEl.dataset.ex;
        const ex = DATA.WORKOUT_TEMPLATES.find((x) => x.exercise_id === exId);
        const tierObj = ex.tiers[clamp(state.adaptiveRules[exId].current_tier, 1, 4) - 1];
        const draft = getDraftForExercise(ex, tierObj);
        draft.rpe = actionEl.dataset.rpe;
        renderTrain();
        break;
      }

      case 'log-exercise':
        logExercise(actionEl.dataset.ex);
        break;

      case 'resolve-tier':
        resolvePendingTier(actionEl.dataset.ex, actionEl.dataset.accept === 'true');
        break;

      case 'view-ladder':
        openLadderModal(actionEl.dataset.ex);
        break;

      case 'manual-set-tier': {
        const exId = actionEl.dataset.ex;
        const tier = clamp(Number(actionEl.dataset.tier) || 1, 1, 4);
        const rule = state.adaptiveRules[exId];
        if (rule) {
          rule.current_tier = tier;
          rule.pending_tier_delta = 0;
          rule.consecutive_brutal = 0;
          rule.updated_at = new Date().toISOString();
          delete exerciseDrafts[exId];
          saveState();
          enqueueSync('upsert_row', 'Adaptive_Rules', rule);
          closeModal();
          renderAll();
          showToast(`Updated to Tier ${tier}.`);
        }
        break;
      }

      case 'set-fuel-tab':
        state.ui.fuelSubTab = actionEl.dataset.sub;
        saveState();
        renderFuel();
        break;

      case 'shift-fuel-date': {
        const nextDate = shiftISODate(state.ui.selectedFuelDate || toISODate(), Number(actionEl.dataset.delta) || 0);
        if (nextDate <= toISODate()) {
          state.ui.selectedFuelDate = nextDate;
          saveState();
          renderFuel();
        }
        break;
      }

      case 'ack-fuel-badges': {
        const today = toISODate();
        state.ui.acknowledged.fuelDiaryDate = today;
        state.ui.acknowledged.fuelProteinDate = today;
        saveState();
        renderAll();
        showToast('Fuel badges cleared for today.');
        break;
      }

      case 'open-macro-targets':
        openMacroTargetsModal();
        break;

      case 'open-quick-meal':
        openQuickMealModal();
        break;

      case 'delete-meal': {
        const id = actionEl.dataset.id;
        const targetMeal = state.mealLog.find((m) => m.id === id);
        state.mealLog = state.mealLog.filter((m) => m.id !== id);
        saveState();
        enqueueSync('delete_row', 'Meal_Log', { id, timestamp: targetMeal ? targetMeal.timestamp : '' });
        renderAll();
        showToast('Meal entry removed.');
        break;
      }

      case 'open-new-preset':
        openNewPresetModal();
        break;

      case 'log-preset-full': {
        const pre = state.mealPresets.find((p) => p.preset_id === actionEl.dataset.id);
        if (pre) {
          logMealEntry({
            meal_name: pre.name,
            grams: pre.total_weight_g,
            calories: pre.calories,
            protein: pre.protein,
            carbs: pre.carbs,
            fat: pre.fat,
            fiber: pre.fiber
          });
        }
        break;
      }

      case 'open-preset-portion':
        openPresetPortionModal(actionEl.dataset.id);
        break;

      case 'delete-preset': {
        const pid = actionEl.dataset.id;
        state.mealPresets = state.mealPresets.filter((p) => p.preset_id !== pid);
        saveState();
        enqueueSync('delete_row', 'Meal_Presets', { preset_id: pid });
        renderFuel();
        showToast('Preset deleted.');
        break;
      }

      case 'load-sample-recipe':
        importerDraft.name = 'Special Grade Miso Salmon & Rice Bowl';
        importerDraft.rawText = '150g salmon\n160g cooked white rice\n100g broccoli\n60g edamame\n1 tbsp miso paste\n1 tsp sesame oil';
        importerDraft.ingredients = parseRecipeText(importerDraft.rawText);
        importerDraft.yieldWeightOverride = '';
        importerDraft.gramsEaten = Math.round(getImporterTotals().total.weight);
        renderFuel();
        break;

      case 'parse-recipe': {
        const nameEl = document.getElementById('imp-name');
        const rawEl = document.getElementById('imp-raw');
        importerDraft.name = nameEl ? nameEl.value.trim() : importerDraft.name;
        importerDraft.rawText = rawEl ? rawEl.value : importerDraft.rawText;
        importerDraft.ingredients = parseRecipeText(importerDraft.rawText);
        importerDraft.yieldWeightOverride = '';
        const t = getImporterTotals();
        importerDraft.gramsEaten = Math.round(t.total.weight / 2) || t.total.weight;
        renderFuel();
        showToast(`Parsed ${importerDraft.ingredients.length} ingredients (${t.total.weight}g yield).`);
        break;
      }

      case 'clear-recipe':
        importerDraft.name = '';
        importerDraft.rawText = '';
        importerDraft.ingredients = [];
        importerDraft.yieldWeightOverride = '';
        renderFuel();
        break;

      case 'edit-ing':
        openEditIngredientModal(Number(actionEl.dataset.idx));
        break;

      case 'remove-ing': {
        const idx = Number(actionEl.dataset.idx);
        importerDraft.ingredients.splice(idx, 1);
        closeModal();
        renderFuel();
        break;
      }

      case 'set-portion-mode':
        importerDraft.portionMode = actionEl.dataset.mode;
        renderFuel();
        break;

      case 'log-imported-portion': {
        const totals = getImporterTotals();
        const name = (importerDraft.name || 'Home-Cooked Recipe').trim();
        logMealEntry({
          meal_name: name,
          grams: totals.portion.grams,
          calories: totals.portion.calories,
          protein: totals.portion.protein,
          carbs: totals.portion.carbs,
          fat: totals.portion.fat,
          fiber: totals.portion.fiber,
          rewardCooking: true
        });
        state.ui.fuelSubTab = 'diary';
        saveState();
        renderAll();
        break;
      }

      case 'save-imported-preset': {
        const totals = getImporterTotals();
        const preset = {
          preset_id: uid('pre'),
          name: (importerDraft.name || 'Imported Recipe').trim(),
          total_weight_g: totals.total.weight,
          calories: totals.total.calories,
          protein: totals.total.protein,
          carbs: totals.total.carbs,
          fat: totals.total.fat,
          fiber: totals.total.fiber,
          ingredients_json: JSON.stringify(importerDraft.ingredients)
        };
        state.mealPresets.unshift(preset);
        grantRewards({ xp: 20, yen: 20, stat: 'INT', statAmt: 1 });
        saveState();
        enqueueSync('upsert_row', 'Meal_Presets', preset);
        renderAll();
        showToast(`Saved "${preset.name}" to Meal Presets! (+1 INT · +¥20)`);
        break;
      }

      case 'open-add-reward':
        openAddRewardModal();
        break;

      case 'redeem-reward': {
        const reward = state.rewards.find((r) => r.id === actionEl.dataset.id);
        if (!reward) return;
        if (state.profile.yen < reward.cost) return showToast('Not enough Yen yet—go crush a set!');
        state.profile.yen -= reward.cost;
        state.ui.acknowledged.shopAckYen = state.profile.yen;
        state.redemptions.unshift({
          id: uid('red'),
          timestamp: new Date().toISOString(),
          reward_name: reward.name,
          cost: reward.cost
        });
        saveState();
        enqueueProfileSync();
        renderAll();
        showToast(`Unlocked ${reward.icon || '✨'} ${reward.name}! Enjoy guilt-free!`);
        break;
      }

      case 'delete-reward': {
        const id = actionEl.dataset.id;
        state.rewards = state.rewards.filter((r) => r.id !== id);
        saveState();
        renderAll();
        showToast('Reward removed from shop.');
        break;
      }

      case 'save-sync-settings': {
        const urlEl = document.getElementById('set-webapp-url');
        const secEl = document.getElementById('set-secret');
        settings.webAppUrl = urlEl ? urlEl.value.trim() : '';
        settings.apiSecret = secEl ? secEl.value.trim() : '';
        settings.lastSyncStatus = settings.webAppUrl ? 'queued' : 'local';
        saveSettings();
        updateSyncDot();
        showToast(settings.webAppUrl ? 'Google Sheets Web App URL saved!' : 'Switched to Local-Only mode.');
        break;
      }

      case 'flush-sync':
        flushSyncQueue({ silent: false });
        break;

      case 'push-snapshot':
        pushFullSnapshot();
        break;

      case 'pull-cloud':
        pullFromCloud();
        break;

      case 'export-json':
        downloadFile(
          `limitless-senshi-backup-${toISODate()}.json`,
          JSON.stringify({ exportedAt: new Date().toISOString(), state }, null, 2),
          'application/json'
        );
        showToast('Exported full JSON backup!');
        break;

      case 'export-csv':
        exportCsvSheet(actionEl.dataset.sheet);
        break;

      case 'reset-local-data':
        if (window.confirm('Reset all local Limitless Senshi data on this device? Export JSON first if you want a backup.')) {
          localStorage.removeItem(STORAGE_KEY);
          localStorage.removeItem(QUEUE_KEY);
          state = createInitialState();
          syncQueue = [];
          saveState();
          saveQueue();
          closeModal();
          renderAll();
          showToast('Local data reset cleanly.');
        }
        break;
    }
  });

  // Live input handlers for exercise drafts & recipe importer
  document.addEventListener('input', (e) => {
    const t = e.target;

    if (t.dataset && t.dataset.draftField && t.dataset.ex) {
      const exId = t.dataset.ex;
      const ex = DATA.WORKOUT_TEMPLATES.find((x) => x.exercise_id === exId);
      const tierObj = ex.tiers[clamp(state.adaptiveRules[exId].current_tier, 1, 4) - 1];
      const draft = getDraftForExercise(ex, tierObj);
      const field = t.dataset.draftField;
      draft[field] = t.type === 'checkbox' ? t.checked : t.value;
      return;
    }

    if (t.id === 'imp-name') {
      importerDraft.name = t.value;
    } else if (t.id === 'imp-raw') {
      importerDraft.rawText = t.value;
    } else if (t.id === 'imp-yield' || t.id === 'imp-grams-eaten' || t.id === 'imp-serv-eaten' || t.id === 'imp-serv-total') {
      if (t.id === 'imp-yield') importerDraft.yieldWeightOverride = t.value;
      if (t.id === 'imp-grams-eaten') importerDraft.gramsEaten = Number(t.value) || 0;
      if (t.id === 'imp-serv-eaten') importerDraft.servingsEaten = Number(t.value) || 0;
      if (t.id === 'imp-serv-total') importerDraft.servingsTotal = Number(t.value) || 1;
      const box = document.getElementById('imp-portion-readout');
      if (box) {
        const totals = getImporterTotals();
        box.innerHTML = `
          <div class="tier-meta">
            <span class="chip cyan">Your Portion: ${totals.portion.grams}g (${Math.round(totals.portion.ratio * 100)}%)</span>
            <span class="mono" style="color:var(--gold);font-weight:800;">${totals.portion.calories} kcal</span>
          </div>
          <div class="small mono" style="color:var(--text);">
            Protein ${totals.portion.protein}g · Carbs ${totals.portion.carbs}g · Fat ${totals.portion.fat}g · Fiber ${totals.portion.fiber}g
          </div>
        `;
      }
    }
  });

  // File input handler for JSON backup import
  document.addEventListener('change', (e) => {
    if (e.target.id === 'import-json-file') {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          const incoming = parsed.state || parsed;
          if (!incoming || !incoming.profile) throw new Error('Invalid backup format');
          localStorage.setItem(STORAGE_KEY, JSON.stringify(incoming));
          state = loadState();
          saveState();
          closeModal();
          renderAll();
          showToast('JSON backup restored!');
        } catch (err) {
          showToast(`Import failed: ${err.message}`);
        }
      };
      reader.readAsText(file);
    }
  });

  // Form submissions
  document.addEventListener('submit', (e) => {
    const form = e.target;
    e.preventDefault();

    if (form.id === 'daily-checkin-form') {
      const today = toISODate();
      const ci = getTodayCheckin();
      const firstTimeToday = !ci.completed;
      const fd = new FormData(form);
      const wtRaw = String(fd.get('weigh_in') || '').trim();
      ci.weigh_in = wtRaw === '' ? '' : Number(wtRaw);
      ci.mood = String(fd.get('mood') || 'Normal');
      ci.notes = String(fd.get('notes') || '').trim();
      ci.completed = true;

      if (firstTimeToday) {
        ci.boss_damage = (ci.boss_damage || 0) + 35;
        ci.yen_earned = (ci.yen_earned || 0) + 30;
        grantRewards({ xp: 25, yen: 30, stat: 'STAM', statAmt: 1, bossDmg: 35 });
      }
      state.checkins[today] = ci;
      saveState();
      enqueueSync('upsert_row', 'Checkins_Rewards', ci);
      renderAll();
      showToast(firstTimeToday ? 'Check-In locked! -35 Boss HP · +¥30 · +1 STAM' : 'Today’s check-in updated!');
      return;
    }

    if (form.id === 'macro-targets-form') {
      const fd = new FormData(form);
      state.profile.targets = {
        calories: Number(fd.get('calories')) || 1850,
        protein: Number(fd.get('protein')) || 135,
        carbs: Number(fd.get('carbs')) || 185,
        fat: Number(fd.get('fat')) || 60,
        fiber: Number(fd.get('fiber')) || 28,
        hydration: Number(fd.get('hydration')) || 8
      };
      state.profile.weightUnit = String(fd.get('weightUnit') || 'lbs');
      saveState();
      enqueueProfileSync();
      closeModal();
      renderAll();
      showToast('Daily targets updated!');
      return;
    }

    if (form.id === 'quick-meal-form') {
      const fd = new FormData(form);
      logMealEntry({
        meal_name: String(fd.get('meal_name') || 'Meal'),
        grams: Number(fd.get('grams')) || 0,
        calories: Number(fd.get('calories')) || 0,
        protein: Number(fd.get('protein')) || 0,
        carbs: Number(fd.get('carbs')) || 0,
        fat: Number(fd.get('fat')) || 0,
        fiber: Number(fd.get('fiber')) || 0
      });
      closeModal();
      return;
    }

    if (form.id === 'new-preset-form') {
      const fd = new FormData(form);
      const preset = {
        preset_id: uid('pre'),
        name: String(fd.get('name') || 'Saved Meal').trim(),
        total_weight_g: Number(fd.get('total_weight_g')) || 100,
        calories: Number(fd.get('calories')) || 0,
        protein: round1(fd.get('protein')),
        carbs: round1(fd.get('carbs')),
        fat: round1(fd.get('fat')),
        fiber: round1(fd.get('fiber')),
        ingredients_json: '[]'
      };
      state.mealPresets.unshift(preset);
      saveState();
      enqueueSync('upsert_row', 'Meal_Presets', preset);
      closeModal();
      renderFuel();
      showToast(`Saved preset "${preset.name}"!`);
      return;
    }

    if (form.id === 'preset-portion-form') {
      const pid = form.dataset.presetId;
      const pre = state.mealPresets.find((p) => p.preset_id === pid);
      if (!pre) return;
      const fd = new FormData(form);
      const grams = Math.max(1, Number(fd.get('grams')) || 0);
      const ratio = pre.total_weight_g > 0 ? grams / pre.total_weight_g : 1;
      logMealEntry({
        meal_name: pre.name,
        grams,
        calories: Math.round(pre.calories * ratio),
        protein: round1(pre.protein * ratio),
        carbs: round1(pre.carbs * ratio),
        fat: round1(pre.fat * ratio),
        fiber: round1(pre.fiber * ratio)
      });
      closeModal();
      return;
    }

    if (form.id === 'edit-ing-form') {
      const idx = Number(form.dataset.idx);
      const fd = new FormData(form);
      const cur = importerDraft.ingredients[idx];
      if (cur) {
        importerDraft.ingredients[idx] = {
          ...cur,
          name: String(fd.get('name') || cur.name).trim(),
          grams: Number(fd.get('grams')) || 0,
          calories: Number(fd.get('calories')) || 0,
          protein: round1(fd.get('protein')),
          carbs: round1(fd.get('carbs')),
          fat: round1(fd.get('fat')),
          fiber: round1(fd.get('fiber')),
          matched: true
        };
      }
      closeModal();
      renderFuel();
      return;
    }

    if (form.id === 'add-reward-form') {
      const fd = new FormData(form);
      state.rewards.push({
        id: uid('rew'),
        name: String(fd.get('name') || 'Custom Treat').trim(),
        cost: Math.max(25, Number(fd.get('cost')) || 200),
        icon: String(fd.get('icon') || '✨').trim() || '✨',
        note: String(fd.get('note') || '').trim()
      });
      saveState();
      closeModal();
      renderAll();
      showToast('Custom reward added to shop!');
    }
  });

  // Auto-flush sync queue when returning online
  window.addEventListener('online', () => {
    if (settings.webAppUrl && syncQueue.length > 0) {
      flushSyncQueue({ silent: true });
    }
  });

  /* ==================== PWA SERVICE WORKER REGISTRATION & INIT ==================== */
  function init() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.warn('Service worker registration skipped:', err);
      });
    }
    switchTab(state.ui.activeTab || 'hq');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
