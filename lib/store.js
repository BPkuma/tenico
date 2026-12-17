/* ============================================================
   データの保存先（Supabase）との同期
   - 画面の操作はすぐに端末へ反映し、送信は「送信待ちの列」に積んで順番に送る
   - 電波がないときは列に残し、戻ったら自動で送る（オフラインでも入力を止めない）
   ============================================================ */

const RETRY_MS = 15000;

/* --- 端末の形 → テーブルの行 --- */
const nz = (v) => (v === '' || v === undefined ? null : v);
const playerRow = (p) => ({
  id: p.id,
  name: p.name,
  gender: nz(p.gender),
  affiliation: nz(p.affiliation),
  hand: nz(p.hand),
  is_tracked: !!p.tracked,
  archived_at: p.archived ? p.archived_at || new Date().toISOString() : null,
});
const eventRow = (e) => ({
  id: e.id,
  kind: e.kind,
  name: e.name,
  venue: nz(e.venue),
  surface: nz(e.surface),
  start_date: e.start_date,
  end_date: e.end_date,
});
const finalSet = (f) => (f === 'match_tiebreak' ? 'mtb10' : f || 'normal');
const matchRow = (m) => ({
  id: m.id,
  event_id: m.event_id,
  player_id: m.player_id,
  opponent_id: m.opponent_id,
  stage: m.kind === 'official' ? nz(m.stage) : null,
  round: m.kind === 'official' ? nz(m.round) : null,
  best_of: m.best_of,
  games_per_set: m.games_per_set,
  tb_at: m.tb_at || 'n',
  deuce: m.deuce || (m.no_ad ? 'noad' : 'ad'),
  final_set: m.best_of > 1 ? finalSet(m.final_set) : 'normal',
  self_served_first: !!m.self_served_first,
  weather: nz(m.weather),
  wind: m.weather === 'indoor' ? null : nz(m.wind),
  status: m.status,
  won: m.status === 'completed' ? !!m.won : null,
  input_mode: m.input_mode || 'live',
  started_at: m.started_at,
  ended_at: nz(m.ended_at),
  played_on: nz(m.played_on),
});
const POINT_COLS = ['id', 'match_id', 'match_seq', 'set_number', 'game_number', 'point_number', 'is_tiebreak', 'self_serving', 'self_score', 'opp_score', 'first_serve_in', 'first_fault_type', 'second_serve_in', 'second_fault_type', 'serve_direction', 'won', 'end_type', 'ended_by_self', 'ending_shot_side', 'ending_shot_kind', 'error_type', 'self_zone', 'rally_bucket', 'point_type', 'recorded_at', 'first_serve_x', 'first_serve_y', 'second_serve_x', 'second_serve_y', 'opp_land_x', 'opp_land_y'];
const pointRow = (p) => Object.fromEntries(POINT_COLS.map((k) => [k, nz(p[k])]));
const shotRow = (s) => ({ id: s.id, point_id: s.point_id, shot_seq: s.shot_seq, hit_zone: s.hit_zone, side: nz(s.side), kind: s.kind, direction: s.direction, hit_x: s.hit_x ?? null, hit_y: s.hit_y ?? null, dir_deg: s.dir_deg ?? null, land_x: s.land_x ?? null, land_y: s.land_y ?? null });

/* --- テーブルの行 → 端末の形 --- */
function toLocal(players, events, matches) {
  const PE = players.map((p) => ({
    id: p.id, name: p.name, gender: p.gender || '', affiliation: p.affiliation || '', hand: p.hand || '',
    tracked: p.is_tracked, archived: !!p.archived_at, archived_at: p.archived_at,
  }));
  const EV = events.map((e) => ({ id: e.id, kind: e.kind, name: e.name, venue: e.venue || '', surface: e.surface || '', start_date: e.start_date, end_date: e.end_date }));
  const pById = Object.fromEntries(PE.map((p) => [p.id, p]));
  const eById = Object.fromEntries(EV.map((e) => [e.id, e]));
  const all = matches.map((r) => {
    const e = eById[r.event_id] || {};
    const match = {
      id: r.id, player_id: r.player_id, player_name: (pById[r.player_id] || {}).name || '選手',
      opponent_id: r.opponent_id, opponent: (pById[r.opponent_id] || {}).name || '相手',
      best_of: r.best_of, games_per_set: r.games_per_set, final_set: r.final_set, deuce: r.deuce, no_ad: r.deuce === 'noad', tb_at: r.tb_at,
      self_served_first: r.self_served_first, event_id: r.event_id, kind: e.kind || 'practice',
      tournament_name: e.kind === 'official' ? e.name : '', stage: r.stage, round: r.round,
      venue: e.venue || '', surface: e.surface || '', weather: r.weather || '', wind: r.wind || '',
      input_mode: r.input_mode, status: r.status, won: r.won, started_at: r.started_at, ended_at: r.ended_at, played_on: r.played_on,
    };
    const points = (r.points || [])
      .sort((a, b) => a.match_seq - b.match_seq)
      .map(({ owner_id, shots, ...p }) => ({
        ...p,
        shots: (shots || []).sort((a, b) => a.shot_seq - b.shot_seq).map(({ owner_id: _o, ...s }) => s),
      }));
    return { match, points };
  });
  const H = all.filter((x) => x.match.status === 'completed');
  const cur = all.filter((x) => x.match.status === 'in_progress').sort((a, b) => (b.match.started_at || '').localeCompare(a.match.started_at || ''))[0] || null;
  return { PE, EV, H, cur };
}

export function createStore(supabase, userId, onStatus) {
  const K = (name) => `tenico-${name}-${userId}`;
  const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(K(k)) || 'null'); return v ?? d; } catch { return d; } };
  const write = (k, v) => { try { localStorage.setItem(K(k), JSON.stringify(v)); } catch { /* 容量オーバーなどは無視 */ } };

  let queue = read('queue', []);
  let failed = read('failed', []);
  let flushing = false;
  let timer = null;

  const status = () => onStatus && onStatus({ pending: queue.length, failed: failed.length, online: navigator.onLine });
  const persist = () => { write('queue', queue); write('failed', failed); status(); };
  const schedule = () => { clearTimeout(timer); timer = setTimeout(flush, RETRY_MS); };
  /* 通信できなかっただけのエラーは「あとで再送」、それ以外（データの不整合など）は失敗として取り分ける */
  const retryable = (err) => !navigator.onLine || err?.status === 0 || err?.status === 401 || (err?.status >= 500) || /fetch|network|load failed|timeout/i.test(err?.message || '');

  async function send(op) {
    const q = supabase.from(op.t);
    /* 保存し直し（op.keep）のときは、サーバーにすでにある行は書き換えない（あとで直した内容を古い内容で戻さないため） */
    const { error, status: st } = op.k === 'up' ? await q.upsert(op.rows, op.keep ? { ignoreDuplicates: true } : undefined) : await q.delete().eq('id', op.id);
    if (error) error.status = error.status ?? st;
    return error;
  }

  async function flush() {
    if (flushing || !queue.length) return;
    flushing = true;
    try {
      while (queue.length) {
        let err;
        try { err = await send(queue[0]); } catch (e) { err = { message: String(e), status: 0 }; }
        if (err) {
          if (retryable(err)) { schedule(); break; }
          console.error('同期に失敗しました', queue[0], err);
          failed.push({ op: queue[0], message: err.message, code: err.code || null, status: err.status ?? null, at: new Date().toISOString() });
        }
        queue.shift();
        persist();
      }
    } finally {
      flushing = false;
      status();
    }
  }

  const enqueue = (op) => { queue.push(op); persist(); flush(); };

  window.addEventListener('online', () => { status(); flush(); });
  window.addEventListener('offline', status);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') flush(); });

  return {
    putPlayers: (PE) => enqueue({ k: 'up', t: 'players', rows: PE.map(playerRow) }),
    putEvents: (EV) => enqueue({ k: 'up', t: 'events', rows: EV.map(eventRow) }),
    putMatch: (m) => { if (m.event_id && m.player_id && m.opponent_id) enqueue({ k: 'up', t: 'matches', rows: [matchRow(m)] }); },
    delMatch: (id) => enqueue({ k: 'del', t: 'matches', id }),
    addPoint: (p) => {
      enqueue({ k: 'up', t: 'points', rows: [pointRow(p)] });
      if (p.shots && p.shots.length) enqueue({ k: 'up', t: 'shots', rows: p.shots.map(shotRow) });
    },
    delPoint: (id) => enqueue({ k: 'del', t: 'points', id }),
    putShot: (sh) => enqueue({ k: 'up', t: 'shots', rows: [shotRow(sh)] }),
    status: () => ({ pending: queue.length, failed: failed.length, online: navigator.onLine }),
    flush,
    /* 保存できなかったデータ：中身の確認・保存し直し・破棄 */
    failedSummary: () => {
      const by = {};
      failed.forEach((f) => {
        const key = `${f.op.t}|${f.op.k}`;
        const g = by[key] || (by[key] = { t: f.op.t, k: f.op.k, n: 0, messages: {}, first: f.at, last: f.at });
        g.n += f.op.k === 'up' ? f.op.rows.length : 1;
        if (f.message) g.messages[f.message] = (g.messages[f.message] || 0) + 1;
        if (f.at < g.first) g.first = f.at;
        if (f.at > g.last) g.last = f.at;
      });
      return Object.values(by);
    },
    retryFailed: () => {
      if (!failed.length) return;
      const ops = failed.map((f) => ({ ...f.op, keep: true }));
      failed = [];
      queue = [...ops, ...queue];
      persist();
      flush();
    },
    clearFailed: () => { failed = []; persist(); },

    /* 端末への一時保存（電波がないときに開いても続きから使えるように） */
    saveBase: (base) => write('base', base),
    saveCur: (S) => write('cur', S),
    loadCache: () => {
      const base = read('base', null), S = read('cur', null);
      return base ? { ...base, S } : null;
    },

    /* サーバーから読み込む。送信待ちが残っているときは、端末の内容を優先する */
    async loadRemote() {
      await flush();
      if (queue.length) throw new Error('pending');
      const [pl, ev, ma] = await Promise.all([
        supabase.from('players').select('*'),
        supabase.from('events').select('*'),
        supabase.from('matches').select('*, points(*, shots(*))'),
      ]);
      const err = pl.error || ev.error || ma.error;
      if (err) throw err;
      return toLocal(pl.data, ev.data, ma.data);
    },
  };
}
