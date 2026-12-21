/* BELLA | All date boundaries are Shanghai local service nights. Minutes past
   24:00 stay on the SAME visit. Reference spend ranges are not admission fees. */
const Bella = (() => {
  'use strict';
  const data = typeof City !== 'undefined' ? City : require('./venues.js');
  const tracks = typeof Tracks !== 'undefined' ? Tracks : require('./tracks.js');
  const version = data.asOf + '-music.1',
    pass = { limit: 2 };
  const defaults = { start: 1290, end: 1560, walk: 15, budget: 60000, buffer: 8 };
  const dims = ['music', 'visual', 'intent', 'join'],
    weights = [40, 30, 20, 10];
  const tags = {
    dim: ['低照度', 'Low light'],
    warm: ['暖光', 'Warm'],
    open: ['宽舞池', 'Open floor'],
    neon: ['霓虹', 'Neon'],
    dance: ['起舞', 'Dance'],
    live: ['听音乐', 'Listen'],
    talk: ['聊天', 'Chat'],
    dj: ['DJ 现场', 'DJ set'],
    stage: ['乐队 / 驻唱', 'Live music'],
    vinyl: ['黑胶', 'Vinyl'],
    club: ['夜店', 'Club'],
    bar: ['酒吧', 'Bar'],
    musicBar: ['现场音乐', 'Live bar'],
    hp: ['黄浦区', 'Huangpu'],
    ja: ['静安区', 'Jing’an'],
    xh: ['徐汇区', 'Xuhui'],
  };
  const vocab = {
    music: [
      'Hip-Hop',
      'Trap',
      'EDM',
      'House',
      'Techno',
      'Jazz',
      'Pop',
      'R&B',
      'K-Pop',
      'Disco',
      'Latin',
      'Blues',
      'Rock',
    ],
    offer: ['club', 'bar', 'musicBar'],
    area: ['hp', 'ja', 'xh'],
    visual: ['dim', 'neon', 'warm', 'open'],
    intent: ['dance', 'live', 'talk'],
    join: ['dj', 'stage', 'vinyl'],
  };
  const clock = Date.now() + 8 * 3600000;
  const dates = Array.from({ length: 30 }, (_, i) =>
    new Date(clock + i * 86400000).toISOString().slice(0, 10)
  );
  const weekday = (d) => new Date(d + 'T00:00:00Z').getUTCDay();
  const first = dates.find((d) => weekday(d) === 5);
  const ids = Object.fromEntries(data.rows.map((o) => [o.num, o]));
  function catalog(set = 'X', date = first) {
    return data.rows.map((v, rank) => {
      const id = [set, date, v.num].join('.');
      const range = v.hours.find((h) => h.days.includes(weekday(date)));
      const state = !v.hours.length ? 'paused' : !range ? 'closed' : 'active';
      const start = range?.open ?? null;
      const end = range ? range.close + (range.close <= start ? 1440 : 0) : null;
      return {
        ...v,
        id,
        set,
        date,
        rank,
        event: String(v.num),
        venue: String(v.num),
        art: rank,
        offer: [v.kind],
        area: [v.district],
        open: start,
        close: end,
        state,
        low: v.price?.[0] != null ? v.price[0] * 100 : null,
        high: v.price?.[1] != null ? v.price[1] * 100 : null,
      };
    });
  }
  const all = {};
  function prepare(date) {
    if (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date))) return;
    for (const s of ['X', 'Y']) for (const item of catalog(s, date)) all[item.id] = item;
  }
  dates.forEach(prepare);
  const matrix = data.directions;
  function legData(a, b) {
    const from = ids[a]?.anchor,
      to = ids[b]?.anchor;
    const i = matrix.keys.indexOf(from),
      j = matrix.keys.indexOf(to);
    if (i < 0 || j < 0 || matrix.seconds[i][j] == null) return null;
    return {
      inside: i === j,
      meters: Math.round(matrix.meters[i][j]),
      minutes: Math.ceil(matrix.seconds[i][j] / 60),
    };
  }
  const walk = (a, b) => legData(a, b)?.minutes ?? null;
  function score(o, p) {
    let sum = 0,
      den = 0;
    dims.forEach((dim, i) => {
      const picks = p[dim] || [];
      if (picks.length) {
        sum += (weights[i] * picks.filter((v) => o[dim].includes(v)).length) / picks.length;
        den += weights[i];
      }
    });
    return den ? (sum * 100) / den : 0;
  }
  function eligibility(o, day, set) {
    if (!o || o.date !== day || o.set !== set || !dates.includes(day)) return 'stale';
    if (o.state !== 'active') return o.state;
    return null;
  }
  function single(o, cfg, day, set) {
    const code = eligibility(o, day, set);
    if (code) return { code };
    if (Math.max(cfg.start, o.open) + 20 > Math.min(o.close, cfg.end)) return { code: 'time' };
    if (cfg.budget != null && o.low != null && o.low > cfg.budget)
      return { code: 'over', amount: o.low, delta: o.low - cfg.budget };
    return null;
  }
  function route(stops, cfg, day, set) {
    const problems = [],
      rows = [],
      seen = new Set();
    let at = cfg.start,
      transfer = null,
      wait = 0,
      low = 0,
      high = 0,
      openLow = false,
      openHigh = false;
    const fail = (code, i, extra = {}) => problems.push({ code, i, ...extra });
    for (let i = 0; i < stops.length; i++) {
      const { o, stay } = stops[i],
        err = eligibility(o, day, set);
      if (err) fail(err, i);
      if (!o) {
        at = null;
        break;
      }
      if (seen.has(o.venue) || i >= 2) fail('repeat', i);
      if (!Number.isInteger(stay) || stay < 20 || stay > 120 || stay % 5) fail('duration', i);
      seen.add(o.venue);
      if (o.low === null) openLow = true;
      else low += o.low;
      if (o.high === null) openHigh = true;
      else high += o.high;
      if (i > 0) {
        transfer = legData(stops[i - 1].o.venue, o.venue);
        if (!transfer) fail('path', i);
        else if (transfer.minutes > cfg.walk)
          fail('walk', i, { leg: transfer.minutes, limit: cfg.walk, delta: transfer.minutes - cfg.walk });
        at = transfer && at != null ? at + transfer.minutes + cfg.buffer : null;
      }
      const arrive = at,
        start = at == null || o.open == null ? null : Math.max(at, o.open),
        leave = start == null ? null : start + stay;
      const hold = start == null ? null : start - arrive,
        deadline = Math.min(o.close, cfg.end);
      if (!err && leave != null && leave > deadline)
        fail('end', i, { deadline, delta: leave - deadline, leave });
      rows.push({ o, stay, arrive, start, hold, leave, spare: leave == null ? null : deadline - leave });
      at = leave;
      wait += hold || 0;
    }
    if (cfg.budget != null && low > cfg.budget) fail('over', -1, { amount: low, delta: low - cfg.budget });
    const risk = cfg.budget != null && (openHigh || high > cfg.budget);
    const complete = stops.length === 2;
    return {
      complete,
      ok: complete && !problems.length,
      problems,
      wait,
      end: at,
      rows,
      amount: low,
      high,
      openHigh,
      openLow,
      risk,
      leg: transfer?.minutes ?? null,
      transfer,
    };
  }
  const norm = (v) =>
    String(v ?? '')
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[\s'’·\-]/g, '')
      .trim();
  const lexicon = [
    ['表演', 'live'],
    ['演出', 'stage'],
    ['现场', 'stage'],
    ['show', 'stage'],
    ['爵士', 'Jazz'],
    ['说唱', 'Hip-Hop'],
    ['嘻哈', 'Hip-Hop'],
    ['电音', 'EDM'],
    ['电子舞曲', 'EDM'],
    ['蓝调', 'Blues'],
    ['迪斯科', 'Disco'],
    ['浩室', 'House'],
    ['流行', 'Pop'],
    ['摇滚', 'Rock'],
    ['拉丁', 'Latin'],
    ['跳舞', 'dance'],
    ['暗光', 'dim'],
    ['韩国流行', 'K-Pop'],
    ['techno', 'Techno'],
    ['dj', 'dj'],
    ['夜总会', 'club'],
    ['黄浦', 'hp'],
    ['静安', 'ja'],
    ['徐汇', 'xh'],
    ...Object.keys(vocab).flatMap((k) => vocab[k].flatMap((v) => (tags[v] || [v]).map((s) => [norm(s), v]))),
  ].sort((a, b) => b[0].length - a[0].length);
  function parse(raw) {
    let q = String(raw).normalize('NFKC').toLowerCase().trim();
    const n = {};
    const date = q.match(
      /(?:星期|周)[一二三四五六日天]|20\d\d-\d\d-\d\d|今天|今晚|明天|明晚|tonight|tomorrow|(?:mon|tues|wednes|thurs|fri|satur|sun)day/
    );
    if (date) {
      let val = date[0],
        idx = /[\u4e00-\u9fff]/.test(val)
          ? '日一二三四五六'.indexOf(val.at(-1))
          : ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'].indexOf(val);
      if (val === '周天' || val === '星期天') idx = 0;
      const d = dates.includes(val)
        ? val
        : idx >= 0
          ? dates.find((d) => weekday(d) === idx)
          : /^(明|tomorrow)/.test(val)
            ? dates[1]
            : /^(今|tonight)/.test(val)
              ? dates[0]
              : null;
      if (d) {
        n.day = d;
        q = q.replace(date[0], '');
      }
    }
    const amt =
      q.match(/(?:[¥￥]|预算)?\s*(\d{1,5}(?:\.\d{1,2})?)\s*(?:元(?:以内|以下)?|以内|以下)/) ||
      q.match(/(?:¥|预算|under)\s*(\d{1,5}(?:\.\d{1,2})?)/);
    if (amt) {
      n.budget = Math.round(Number(amt[1]) * 100);
      q = q.replace(amt[0], '');
    }
    const words = [],
      picked = [];
    for (const part of q
      .split(/[+，,、]/)
      .map((p) => p.trim())
      .filter(Boolean)) {
      let s = norm(part).replace(/^(想要|想去|想|我想|听|看)+/, '');
      const vals = [];
      while (s) {
        const found = lexicon.find(([term]) => s.startsWith(term));
        if (!found) break;
        vals.push(found[1]);
        s = s.slice(found[0].length);
      }
      if (!s && vals.length) picked.push(...vals);
      else words.push(part);
    }
    return { words, picked: [...new Set(picked)], ...n };
  }
  function find(list, q, filters, pref, order, cfg, day, set, hidden = []) {
    const result = [];
    for (const o of list) {
      if (hidden.includes(o.id)) continue;
      const keys = [
        o.name,
        o.cn,
        ...o.aliases,
        ...o.road,
        ...o.music,
        ...tags[o.district],
        tracks[o.num].artist,
        tracks[o.num].title,
        tracks[o.num].style,
      ].map(norm);
      let tier = 0;
      for (const w of q.words.map(norm))
        tier = Math.max(
          tier,
          keys.includes(w)
            ? 0
            : keys.some((k) => k.startsWith(w))
              ? 1
              : keys.some((k) => k.includes(w))
                ? 2
                : 3
        );
      if (tier === 3) continue;
      const matches = Object.keys(vocab).every((k) => {
        const vals = [...(filters[k] || []), ...q.picked.filter((t) => vocab[k].includes(t))];
        return !vals.length || vals.some((v) => o[k].includes(v));
      });
      if (!matches && !(tier === 0 && q.words.length)) continue;
      const issue = single(o, cfg, day, set) || (!matches ? { code: 'filter' } : null);
      result.push({ o, tier, issue, score: issue ? 0 : score(o, pref) });
    }
    return result.sort(
      (a, b) =>
        a.tier - b.tier ||
        (order === 'cost'
          ? (a.o.low ?? a.o.high ?? Infinity) - (b.o.low ?? b.o.high ?? Infinity)
          : order === 'pref'
            ? b.score - a.score
            : 0) ||
        a.o.rank - b.o.rank
    );
  }
  return {
    version,
    dates,
    first,
    weekday,
    pass,
    defaults,
    dims,
    vocab,
    tags,
    catalog,
    all,
    prepare,
    walk,
    legData,
    score,
    eligibility,
    single,
    route,
    norm,
    parse,
    find,
    geo: matrix.geo,
  };
})();
if (typeof module !== 'undefined') module.exports = Bella;
