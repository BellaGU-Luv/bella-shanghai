/* BELLA Shanghai • Interaction layer. Data stays in this browser. */
(() => {
  'use strict';
  const B = Bella,
    $ = (s) => document.querySelector(s),
    sheet = $('#sheet');
  const memoryKey = 'bella.shanghai.plans.v2',
    sessionKey = 'bella.shanghai.session.v2';
  const now = () => Date.now();
  const lifetime = 30 * 86400000;
  const fresh = (t) => Number.isFinite(t) && now() - t < lifetime;
  let temporary = false;
  function read(key, storage) {
    try {
      return JSON.parse(window[storage].getItem(key)) || {};
    } catch {
      temporary = true;
      return {};
    }
  }
  function write(key, val, storage) {
    try {
      window[storage].setItem(key, JSON.stringify(val));
    } catch {
      temporary = true;
    }
  }
  const db = read(memoryKey, 'localStorage'),
    ss = read(sessionKey, 'sessionStorage');
  for (const item of [...(db.stops || []), ...(db.saved || [])])
    if (item.id) B.prepare(item.id.split('.')[1]);
  const choice = new URLSearchParams(location.search);
  let lang = (choice.get('lang') || db.lang) === 'en' ? 'en' : 'zh';
  const set = 'X';
  let day = B.dates.includes(db.day) ? db.day : B.first;
  const migrate = (list) => (list || []).map((x) => ({ ...x, id: x.id?.replace(/^Y\./, 'X.') }));
  let cfg = { ...B.defaults, ...(fresh(db.updated) ? db.cfg : {}) };
  let stops = (fresh(db.updated) ? migrate(db.stops) : []).filter((s) => B.all[s.id]).slice(0, 2);
  let saved = migrate(db.saved).filter(
    (s, i, list) => fresh(s.at) && B.all[s.id] && i === list.findIndex((x) => x.id === s.id)
  );
  let updated = db.updated || now(),
    last = ss.last || 0;
  const emptyPref = () => ({ music: [], visual: [], intent: [], join: [] });
  const prefsValid = now() - last < 1800000;
  let pref = prefsValid ? ss.pref || emptyPref() : emptyPref();
  let hidden = prefsValid ? ss.hidden || [] : [];
  const pickCount = (p = pref) => Object.values(p).flat().length;
  let order = pickCount() ? 'pref' : 'default';
  let previousBudget = cfg.budget ?? B.defaults.budget;
  let view = 'explore',
    filters = {},
    draft = '',
    query = '',
    parsed = B.parse(''),
    isTyping = false,
    offline = !navigator.onLine;
  let timer,
    toastTimer,
    pendingSwap = null,
    dialogs = [],
    preferenceDraft;
  let lastChange = { at: 0, id: '' };
  const t = (zh, en) => (lang === 'en' ? en : zh);
  const tr = (key) => (Object.hasOwn(B.tags, key) ? t(...B.tags[key]) : key);
  const label = (v) => t(...v);
  const compact = (v) => String(v).padStart(2, '0');
  const hm = (min) => compact(Math.floor(min / 60) % 24) + ':' + compact(min % 60);
  const time = (min) => (min == null ? '—' : (min >= 1440 ? t('次日 ', '+1d ') : '') + hm(min));
  const yuan = (n) =>
    n == null ? t('待核实', 'TBC') : '¥' + (n / 100).toLocaleString('en', { maximumFractionDigits: 2 });
  const minutes = (n) => n + t(' 分钟', ' min');

  const week = (d) =>
    t('周' + '日一二三四五六'[B.weekday(d)], ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][B.weekday(d)]);
  function dateText(d = day, long = false) {
    const [y, m, n] = d.split('-').map(Number);
    return (
      (long ? y + ' · ' : '') +
      t(
        m + '月' + n + '日 ' + week(d),
        week(d) +
          ', ' +
          ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1] +
          ' ' +
          n
      )
    );
  }
  const street = (o) => label(o.road);
  const locationText = (o) =>
    t('上海市' + tr(o.district) + street(o), street(o) + ', ' + tr(o.district) + ', Shanghai');
  const rangeText = (lo, hi) =>
    lo == null && hi == null
      ? t('待确认', 'Check first')
      : lo == null
        ? '<' + yuan(hi)
        : hi == null
          ? yuan(lo) + '+'
          : lo === hi
            ? yuan(lo)
            : yuan(lo) + '–' + String(hi / 100);
  const cover = (o) => rangeText(o.low, o.high);
  const benefit = (o) => tr(o.kind);
  const estimate = (r) =>
    !r.rows.length
      ? '—'
      : r.openHigh && r.openLow
        ? t('按实际消费', 'Varies')
        : r.openLow
          ? '<' + yuan(r.high)
          : rangeText(r.amount, r.openHigh ? null : r.high);
  const expires = (o) =>
    o.state === 'paused'
      ? t('暂停营业', 'On hold')
      : o.state === 'closed'
        ? t('当晚未列营业', 'No listed hours')
        : hm(o.open) + ' – ' + time(o.close);
  function schedule(o) {
    return (
      o.hours
        .map((h) => {
          const labelDays = {
            '0123456': t('每日', 'Daily'),
            1234560: t('每日', 'Daily'),
            134560: t('周二休息', 'Except Tue'),
            34560: t('周三至周日', 'Wed–Sun'),
            560: t('周五至周日', 'Fri–Sun'),
            1: t('周一', 'Mon'),
            234: t('周二至周四', 'Tue–Thu'),
            56: t('周五、周六', 'Fri–Sat'),
            0: t('周日', 'Sun'),
            '01234': t('周日至周四', 'Sun–Thu'),
            '034': t('周三、四、日', 'Wed, Thu, Sun'),
          };
          return line(
            labelDays[h.days] || h.days,
            hm(h.open) + ' – ' + time(h.close + (h.close <= h.open ? 1440 : 0))
          );
        })
        .join('') || small(t('恢复营业日期未公布', 'Reopening date unconfirmed'))
    );
  }
  const dateBadge = (o) => (o.date === day ? street(o) : dateText(o.date));

  const external = (href, body, cls = 'ext') =>
    '<a class="' +
    cls +
    '" href="' +
    esc(href) +
    '" target="_blank" rel="noreferrer noopener">' +
    body +
    '</a>';
  const anchor = (o) => B.geo[o.anchor].join(',');
  function gaode(o) {
    return (
      'https://uri.amap.com/marker?position=' +
      anchor(o) +
      '&name=' +
      encodeURIComponent(o.name + ' · ' + o.road[0]) +
      '&coordinate=wgs84&src=BellaShanghai&callnative=1'
    );
  }
  function walkURL(a, b) {
    if (a.anchor === b.anchor) return gaode(b);
    return (
      'https://uri.amap.com/navigation?from=' +
      anchor(a) +
      ',' +
      encodeURIComponent(a.name) +
      '&to=' +
      anchor(b) +
      ',' +
      encodeURIComponent(b.name) +
      '&mode=walk&coordinate=wgs84&src=BellaShanghai&callnative=1'
    );
  }
  const mapButton = (o) => external(gaode(o), icon('MapPin', 16) + t('高德地图', 'Amap'), 'map-link');
  function walkText(r) {
    if (!r.transfer) return t('路程待核实', 'Walk unknown');
    return (
      (r.transfer.inside ? t('同楼换场', 'Same building') : t('步行 ', 'Walk ') + minutes(r.leg)) +
      t(' + 缓冲 ', ' + buffer ') +
      minutes(cfg.buffer)
    );
  }
  const choiceData = () => City.rows.map((o) => B.all[[set, day, o.num].join('.')]);
  const stale = () => stops.some((s) => B.all[s.id].date !== day || B.all[s.id].set !== set);
  const calc = (plan = stops) =>
    B.route(
      plan.map((s) => ({ o: B.all[s.id], stay: s.stay })),
      cfg,
      day,
      set
    );
  const inPlan = (id) => stops.some((s) => s.id === id),
    inSaved = (id) => saved.some((s) => s.id === id);
  const checked = () => !offline && calc().ok;
  const esc = (s) =>
    String(s ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  const filterCount = () =>
    pickCount(filters) + Object.keys(cfg).filter((k) => cfg[k] !== B.defaults[k]).length;
  function persist() {
    last = now();
    write(memoryKey, { updated, day, lang, cfg, stops, saved }, 'localStorage');
    write(sessionKey, { pref, hidden, last }, 'sessionStorage');
  }
  const icon = (name, size = 18, extra = '') =>
    '<svg class="icon ' +
    extra +
    '" width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    icons[name] +
    '</svg>';
  const star = (size = 18) =>
    '<svg width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0C13.2 8.8 14 10.6 24 12C14.4 13 13.1 15.5 12 24C10.9 15.5 9.6 13 0 12C9.2 10.8 10.8 9.1 12 0Z"/></svg>';
  const button = (action, body, cls = '', arg = '', title = '', extra = '') =>
    '<button type="button" class="' +
    cls +
    '" data-act="' +
    action +
    '" data-arg="' +
    esc(arg) +
    '" ' +
    (title ? 'aria-label="' + esc(title) + '" title="' + esc(title) + '" ' : '') +
    extra +
    '>' +
    body +
    '</button>';
  const mini = (a, i, title, arg = '', size = 19, cls = '') =>
    button(a, icon(i, size), 'mini ' + cls, arg, title);
  const link = (a, s, arg = '') => button(a, s, 'link', arg);
  const chip = (a, s, v, on) =>
    button(a, s, 'chip' + (on ? ' on' : ''), v, '', 'aria-pressed="' + !!on + '"');
  const heading = (i, title, opt = '') =>
    '<div class="row heading"><h2>' + icon(i, 21) + title + '</h2>' + opt + '</div>';
  const divider = '<hr>';
  const note = (s, good = false) =>
    '<div class="note ' +
    (good ? 'success' : 'warning') +
    '">' +
    icon(good ? 'CircleCheck' : 'TriangleAlert', 18) +
    '<span>' +
    s +
    '</span></div>';
  const small = (s) => '<p class="muted small">' + s + '</p>';
  const split = (a, b, cls = '') =>
    '<div class="row ' + cls + '"><span>' + a + '</span><span>' + b + '</span></div>';
  const photoURL = (name) => window.BELLA_IMAGES?.[name] || './' + name;
  function art(o, cls = '') {
    return (
      '<span class="cover ' +
      cls +
      '" role="img" aria-label="' +
      esc(o.name + ' ' + t('场所照片', 'venue photo')) +
      '" style="background-image:url(' +
      photoURL(o.pics[0].file) +
      ')"></span>'
    );
  }
  function toast(msg, action = '', text = '', arg = '') {
    const n = $('#notice');
    clearTimeout(toastTimer);
    n.innerHTML = '<span>' + esc(msg) + '</span>' + (action ? link(action, text, arg) : '');
    (sheet.open ? sheet : document.body).append(n);
    n.classList.add('shown');
    toastTimer = setTimeout(() => n.classList.remove('shown'), action ? 5200 : 2400);
  }
  function reason(p) {
    const labels = {
      stale: ['安排在另一天', 'Planned for a different date'],
      repeat: ['选择两家不同的场所。', 'Choose two different venues.'],
      duration: ['每站停留 20–120 分钟', 'Stay for 20 to 120 minutes'],
      over: ['预计超出预算 ' + yuan(p.delta), 'Estimated minimum is ' + yuan(p.delta) + ' over budget'],
      paused: ['休整中', 'On hold'],
      closed: ['这晚暂无排期', 'No listing for this night'],
      path: ['步行路程待核实', 'Walking time unknown'],
      time: ['营业时段与当前计划不符', 'Outside the selected time window'],
      filter: ['与当前筛选不符', 'Outside your filters'],
      walk: [
        '步行约 ' + p.leg + ' 分钟，比计划多 ' + p.delta + ' 分钟',
        'About ' + p.leg + ' min on foot, ' + p.delta + ' min over the limit',
      ],
      end: [
        time(p.leave) + ' 离开，比 ' + time(p.deadline) + ' 的结束时间晚 ' + p.delta + ' 分钟',
        'Leave at ' + time(p.leave) + ', ' + p.delta + ' min past ' + time(p.deadline),
      ],
    };
    return p ? label(labels[p.code] || ['待确认', 'Check first']) : '';
  }
  const dockHint = () => (stops.length ? stops.map((s) => B.all[s.id].name).join(' · ') : dateText());
  const snapshot = City.asOf;
  const readonly = () => t('离线浏览', 'Offline');
  const readerMsg = () => t('临时浏览', 'Private session');
  const focusField = () => document.activeElement?.closest('button,input,select,summary');
  function restoreAction(old, root = document) {
    if (!old || old.isConnected) return;
    const f = ['act', 'arg', 'field', 'back', 'key']
      .filter((k) => old.dataset[k] != null)
      .map((k) => '[data-' + k + '="' + CSS.escape(old.dataset[k]) + '"]')
      .join('');
    if (f) root.querySelector(f)?.focus({ preventScroll: true });
  }
  function renderHeader() {
    document.body.dataset.view = view;
    document.documentElement.lang = t('zh-CN', 'en');
    document.title = 'BELLA · ' + t('上海夜游指南', 'Shanghai Nights');
    const lens = (s) => '<span class="brand">BELLA<span>' + star(s) + '</span></span>';
    const tab = (a, name, i, selected = false) =>
      button(
        a,
        icon(i, 18) + '<span>' + name + '</span>',
        'navitem ' + (selected ? 'selected' : ''),
        '',
        name,
        selected ? 'aria-current="page"' : ''
      );
    $('#header').innerHTML =
      '<div class="wrap head">' +
      button('home', lens(20), 'logo', '', 'BELLA ' + t('首页', 'Home')) +
      '<nav>' +
      tab('explore', t('探索', 'Explore'), 'Compass', view === 'explore') +
      tab('saved', t('收藏', 'Saved'), 'Heart', view === 'saved') +
      tab('plan', t('我的夜晚', 'My night'), 'MoonStar') +
      '</nav>' +
      '<div class="utilities"><span class="location">' +
      icon('MapPin', 17) +
      t('上海', 'Shanghai') +
      '</span><i></i>' +
      button(
        'lang',
        icon('Globe2', 17) + t('EN', '中文'),
        'language',
        '',
        t('Switch to English', '切换到中文')
      ) +
      mini('settings', 'Settings', t('设置', 'Settings'), '', 19) +
      '</div></div>';
    $('#status').innerHTML = offline
      ? icon('WifiOff') + readonly() + ' · ' + snapshot + link('retry', t('重试', 'Retry'))
      : temporary
        ? readerMsg()
        : '';
  }
  const dock = $('#player');
  const library = City.rows.map((v) => String(v.num));
  const groupTracks = {
    'Hip-Hop': '565',
    Trap: '567',
    EDM: '566',
    House: '24',
    Techno: '612',
    Jazz: '1210',
    Pop: '615',
    'R&B': '1163',
    Disco: '525',
    Latin: '926',
    Blues: '630',
    Rock: 'rock',
  };
  const titleFor = (id) => Tracks[id].title + ' · ' + Tracks[id].artist;
  const genreTracks = () => [...new Set(Object.values(groupTracks))];
  const playlist = (genre = 'all') => library.filter((k) => genre === 'all' || Tracks[k].group === genre);
  const soundName = (id) =>
    (Player.current === String(id) ? t('暂停', 'Pause') : t('播放', 'Play')) + ' · ' + titleFor(id);
  const wave = (id) =>
    '<span class="wave" aria-hidden="true">' +
    Tracks[id].wave
      .filter((_, i) => i % 2 === 0)
      .map((h) => '<b style="--h:' + h + 'px"></b>')
      .join('') +
    '</span>';
  const audioFace = (id) => icon(Player.current === String(id) ? 'Pause' : 'Play', 15, 'fill');
  function listen(id, style = '', group = 'list', extra = '') {
    id = String(id);
    const on = Player.current === id;
    return button(
      'sound',
      '<span class="play">' +
        audioFace(id) +
        '</span>' +
        (style === 'cover-audio' || style === 'preview' ? wave(id) : '') +
        extra,
      'audio ' + style + (on ? ' playing' : ''),
      id,
      soundName(id),
      'data-queue="' + group + '" aria-pressed="' + on + '"'
    );
  }
  function cue(o) {
    const track = Tracks[o.num];
    return button(
      'sound',
      icon('Music2', 14) + '<span>' + esc(track.title) + '</span><small>' + esc(track.artist) + '</small>',
      'cue',
      track.key,
      soundName(track.key),
      'data-queue="list" aria-pressed="' + (Player.current === track.key) + '"'
    );
  }
  function feature(o) {
    const r = Tracks[o.num];
    return (
      '<div class="feature">' +
      listen(
        r.key,
        'open-song',
        'list',
        '<span class="song-text"><strong>' +
          esc(r.title) +
          '</strong><small>' +
          esc(r.artist) +
          ' · ' +
          esc(r.style) +
          '</small></span>'
      ) +
      button('trackInfo', icon('Disc3', 20), 'mini', r.key, t('歌曲信息', 'Track credits')) +
      '</div>'
    );
  }
  function drawPlayer() {
    const r = Tracks[Player.track];
    document.body.classList.toggle('has-player', !!r);
    if (!r) {
      dock.hidden = true;
      dock.innerHTML = '';
      return;
    }
    dock.hidden = false;
    if (sheet.open && dock.parentElement !== sheet)
      sheet.insertBefore(dock, sheet.querySelector('.sheet-foot'));
    else if (!sheet.open && dock.parentElement !== document.body) document.body.append(dock);
    const o = choiceData().find((x) => x.num === Number(r.key));
    const key = r.key + lang + (Player.count > 1 ? 'q' : 's');
    if (dock.dataset.title !== key || !dock.querySelector('input')) {
      dock.dataset.title = key;
      dock.innerHTML =
        '<div class="mix-controls">' +
        button(
          'trackInfo',
          (o ? art(o) : icon('Disc3', 27)) +
            '<span class="song-text"><strong>' +
            esc(r.title) +
            '</strong><small>' +
            esc(r.artist) +
            '</small></span>',
          'now-title',
          r.key,
          t('歌曲信息', 'Track credits') + ' · ' + titleFor(r.key)
        ) +
        '<div class="transport">' +
        (Player.count > 1 ? mini('backTrack', 'SkipBack', t('上一首', 'Previous track'), '', 16) : '') +
        button('playToggle', audioFace(r.key), 'master', '', soundName(r.key)) +
        (Player.count > 1 ? mini('nextTrack', 'SkipForward', t('下一首', 'Next track'), '', 16) : '') +
        mini('dismissPlayer', 'X', t('关闭播放器', 'Close player'), '', 17) +
        '</div></div>' +
        '<div class="scrub"><span class="elapsed">0:00</span><input type="range" min="0" max="1000" step="1" value="0" aria-label="' +
        t('播放进度', 'Playback progress') +
        '"><span>0:24</span></div>';
    }
    const toggle = dock.querySelector('.master');
    toggle.innerHTML = audioFace(r.key);
    toggle.title = soundName(r.key);
    toggle.setAttribute('aria-label', toggle.title);
    tick();
  }
  function tick() {
    const el = dock.querySelector('input');
    if (!el) return;
    const pos = Math.min(1, Player.time / Player.length) || 0;
    el.value = String(Math.round(pos * 1000));
    el.style.setProperty('--value', pos * 100 + '%');
    dock.querySelector('.elapsed').textContent = '0:' + compact(Math.min(24, Math.floor(Player.time)));
    document
      .querySelectorAll('.audio.playing .wave')
      .forEach((node) =>
        Array.from(node.children).forEach((bar, i) =>
          bar.classList.toggle('played', i / node.children.length < pos)
        )
      );
  }
  function updateSound() {
    for (const el of document.querySelectorAll('[data-act=sound]')) {
      const id = el.dataset.arg,
        on = Player.current === id;
      el.classList.toggle('playing', on);
      el.setAttribute('aria-pressed', on);
      el.title = soundName(id);
      el.setAttribute('aria-label', el.title);
      const face = el.querySelector('.play');
      if (face) face.innerHTML = audioFace(id);
    }
    drawPlayer();
  }
  function sound(el) {
    const key = el.dataset.arg,
      g = el.dataset.queue;
    const queue =
      g === 'genre'
        ? genreTracks()
        : g === 'set'
          ? playlist(current()?.data?.genre || 'all')
          : g === 'route'
            ? stops.map((s) => B.all[s.id].venue)
            : library;
    Player.toggle(key, queue.includes(key) ? queue : [key]);
  }
  function musicShelf(state) {
    const active = state.genre,
      keys = playlist(active);
    const tabs = ['all', ...new Set(library.map((k) => Tracks[k].group))]
      .map((g) => chip('playlistFilter', g === 'all' ? t('全部', 'All') : esc(g), g, active === g))
      .join('');
    const rows = keys
      .map((id) => {
        const r = Tracks[id],
          o = choiceData().find((x) => String(x.num) === id);
        return (
          '<div class="record-row">' +
          listen(id, 'record-art', 'set', art(o)) +
          button(
            'sound',
            '<span class="song-text"><strong>' +
              esc(r.title) +
              '</strong><small>' +
              esc(r.artist) +
              ' · ' +
              esc(r.style) +
              '</small></span>',
            'song-pick',
            id,
            soundName(id),
            'data-queue="set" aria-pressed="' + (id === Player.current) + '"'
          ) +
          button(
            'detail',
            esc(o.name) + icon('ChevronRight', 14),
            'song-place',
            o.id,
            t('查看', 'Open') + ' ' + o.name
          ) +
          '</div>'
        );
      })
      .join('');
    return section(
      sheetHead(t('听歌选店', 'Pick a track'), 'BELLA SELECTS'),
      '<div class="markers genres">' + tabs + '</div><div class="records">' + rows + '</div>',
      link('credits', t('音乐署名', 'Credits')) + primary('prefs', t('选我的曲风', 'Pick my genres'))
    );
  }
  function creditLine(r) {
    const site = r.url.includes('teknoaxe') ? 'TeknoAXE' : 'free-stock-music.com';
    const title =
      r.key === '864'
        ? 'Motivational Slap House | PHOENIX'
        : r.key === '504'
          ? 'Rescuing the Day in 140BPM without Voice'
          : r.title;
    const fullName = ['240', 'rock'].includes(r.key) ? 'Alexander Nakarada (CreatorChords)' : r.artist;
    return (
      '<div class="source-note"><strong>' +
      external(r.url, esc(title)) +
      '</strong><br>' +
      external(r.artistUrl, esc(fullName)) +
      ' · ' +
      external(r.url, site) +
      '<br>' +
      external('https://creativecommons.org/licenses/by/' + r.license + '/', 'CC BY ' + r.license) +
      ' · ' +
      t('24 秒选段，调整响度与淡入淡出', '24s edit, leveled and faded') +
      '</div>'
    );
  }
  function songInfo(id) {
    const r = Tracks[id],
      o = choiceData().find((v) => v.venue === id);
    return section(
      sheetHead(r.title, 'BELLA SELECTS · ' + esc(r.style)),
      (o ? summaryRow(o, street(o)) : '') + creditLine(r),
      o ? primary('detail', t('查看 ', 'View ') + o.name, o.id) : primary('close', t('返回', 'Back'))
    );
  }
  function renderHero() {
    const fav = view === 'saved';
    $('#hero').classList.toggle('fav', fav);
    $('#hero').innerHTML =
      '<div class="sky"></div><div class="wrap banner">' +
      '<div class="kicker">' +
      star(15) +
      (fav ? 'SAVED VENUES' : 'SHANGHAI NIGHTS') +
      '<i></i></div>' +
      '<h1>' +
      (fav
        ? t('我的收藏', 'My collection')
        : t('今晚，我们<span>怎么玩？</span>', 'What’s the plan <span>tonight?</span>')) +
      '</h1>' +
      (fav
        ? '<p>' + t('那些想去的地方。', 'Places worth coming back to.') + '</p>'
        : '<div class="searchline"><form role="search" id="lookup">' +
          icon('Search', 22) +
          '<input type="search" id="search" autocomplete="off" enterkeyhint="search" value="' +
          esc(draft) +
          '" placeholder="' +
          t('搜场所、曲风、歌名或艺人', 'Venues, genres, songs or artists') +
          '" aria-label="' +
          t('搜场所、曲风、歌名或艺人', 'Venues, genres, songs or artists') +
          '">' +
          '<div id="searchAction"></div></form>' +
          button('shelf', icon('Headphones', 18) + t('听歌选店', 'Listen'), 'vibebtn') +
          '</div>') +
      button(
        'detail',
        '<span>LE SOIR</span><i></i>' + t('静安', 'JING’AN'),
        'hero-photo',
        choiceData().find((o) => o.num === 864).id,
        t('查看 Le Soir', 'Explore Le Soir')
      ) +
      '</div>';
    renderSearchAction();
    searchPrompt();
  }
  function searchPrompt() {
    const field = $('#search');
    if (!field) return;
    const width = field.clientWidth;
    field.placeholder =
      width < 172
        ? t('搜场所或音乐', 'Search venues')
        : width < 278
          ? t('搜场所、曲风或歌名', 'Venues, music')
          : t('搜场所、曲风、歌名或艺人', 'Venues, genres, songs or artists');
  }
  window.addEventListener('resize', searchPrompt);
  function renderSearchAction() {
    if (!$('#searchAction')) return;
    $('#searchAction').innerHTML = draft ? mini('clear', 'X', t('清空搜索', 'Clear search')) : '<kbd>/</kbd>';
  }
  function dayPicker() {
    return (
      '<label class="box datebox">' +
      icon('CalendarDays', 18) +
      '<select aria-label="' +
      t('出行日期', 'Night out') +
      '" data-field="day">' +
      B.dates
        .map(
          (d) =>
            '<option value="' + d + '" ' + (day === d ? 'selected' : '') + '>' + dateText(d) + '</option>'
        )
        .join('') +
      '</select>' +
      icon('ChevronDown', 16) +
      '</label>'
    );
  }
  function timeFields() {
    const make = (k) =>
      '<label class="box timebox" title="' +
      (k === 'start' ? t('首站到达', 'Arrive') : t('最晚结束', 'End by')) +
      '">' +
      '<input type="time" lang="en-GB" required data-field="' +
      k +
      '" value="' +
      hm(cfg[k]) +
      '" aria-label="' +
      (k === 'start' ? t('首站到达', 'Arrive') : t('最晚结束', 'End by')) +
      '">' +
      '<span>' +
      time(cfg[k]) +
      '</span></label>';
    return '<div class="times">' + make('start') + '<span>–</span>' + make('end') + '</div>';
  }
  function slider(k, title) {
    const money = k === 'budget',
      unlimited = money && cfg.budget === null,
      val = money ? (cfg.budget ?? 60000) / 100 : cfg.walk;
    const min = 0,
      max = money ? Math.max(val, 1500) : 90;
    return (
      '<div class="range">' +
      split(
        title,
        '<output data-value="' +
          k +
          '">' +
          (unlimited ? t('不限', 'Any') : money ? yuan(cfg.budget) : minutes(val)) +
          '</output>',
        'caption'
      ) +
      '<input type="range" data-field="' +
      k +
      '" min="' +
      min +
      '" max="' +
      max +
      '" value="' +
      val +
      '" style="--pct:' +
      ((val - min) * 100) / (max - min) +
      '%" aria-label="' +
      title +
      '" ' +
      (unlimited ? 'disabled' : '') +
      '>' +
      (money
        ? '<div class="scale"><span>¥0</span>' +
          button(
            'unlimited',
            t('不限预算', 'Unlimited'),
            'bare ' + (unlimited ? 'chosen' : ''),
            '',
            '',
            'aria-pressed="' + unlimited + '"'
          ) +
          '</div>'
        : '') +
      '</div>'
    );
  }
  function controls(full = false) {
    return (
      '<div class="fields"><div class="field"><div class="caption">' +
      t('出行日期', 'Date') +
      '</div>' +
      dayPicker() +
      '</div>' +
      '<div class="field"><div class="caption">' +
      t('出行时间', 'Arrive / end by') +
      '</div>' +
      timeFields() +
      '</div></div>' +
      '<div class="ranges">' +
      slider('budget', t('人均预算', 'Budget per person')) +
      slider('walk', t('步行时间', 'Walking time')) +
      '</div>' +
      ''
    );
  }
  function filterBoxes() {
    return (
      controls() +
      divider +
      ['music', 'offer', 'area', 'visual', 'intent', 'join']
        .map((k, i) => {
          const title = [
            t('音乐风格', 'Music'),
            t('场所类型', 'Venue type'),
            t('所在区域', 'District'),
            t('空间氛围', 'Space'),
            t('今晚想做什么', 'Mood'),
            t('音乐形式', 'Format'),
          ][i];
          return (
            '<div class="facet"><h3>' +
            title +
            '</h3><div class="chips">' +
            B.vocab[k].map((v) => chip('filter', tr(v), k + '.' + v, filters[k]?.includes(v))).join('') +
            '</div></div>'
          );
        })
        .join('') +
      ''
    );
  }
  function renderFilters() {
    $('#filters').innerHTML =
      heading('SlidersHorizontal', t('筛选', 'Filters'), link('reset', t('重置', 'Reset'))) + filterBoxes();
  }
  function heart(o) {
    const on = inSaved(o.id);
    return button(
      'save',
      icon('Heart', 21, on ? 'fill' : ''),
      'mini heart ' + (on ? 'loved' : ''),
      o.id,
      (on ? t('取消收藏', 'Unsave') : t('收藏', 'Save')) + ' ' + o.name,
      'aria-pressed="' + on + '" ' + (offline ? 'disabled' : '')
    );
  }
  function addButton(o, issue, large = false) {
    const on = inPlan(o.id);
    const action = on
      ? t('已加入', 'Added')
      : pendingSwap !== null
        ? t('预览替换', 'Preview')
        : t('加入行程', 'Add to plan');
    if (issue && !on) return large ? button('close', t('返回', 'Back'), 'btn secondary') : '';
    return button(
      'add',
      icon(on ? 'Check' : 'Plus', 18) + action,
      'add ' + (on ? 'added ' : '') + (large ? 'btn' : ''),
      o.id,
      action + ' · ' + o.name,
      'aria-pressed="' + on + '" ' + (offline ? 'disabled' : '')
    );
  }
  function matchLabels(o) {
    return B.dims
      .flatMap((d) => (pref[d] || []).filter((v) => o[d].includes(v)))
      .slice(0, 2)
      .map(tr);
  }
  function detailTags(o) {
    return [Tracks[o.num].group, o.visual[0], o.intent[0]]
      .map((k, i) => '<span class="tag ' + (!i ? 'genre' : '') + '">' + tr(k) + '</span>')
      .join('');
  }
  function card({ o, issue, score }, pos) {
    const savedView = view === 'saved',
      on = inPlan(o.id);
    const detail = button(
      'detail',
      o.name,
      'open-card',
      o.id,
      t('查看详情', 'View details') + ' · ' + o.name
    );
    const extra = dateBadge(o);
    return (
      '<article class="venue ' +
      (on ? 'selected' : '') +
      (issue ? ' limited' : '') +
      '" data-item="' +
      o.id +
      '" data-pos="' +
      pos +
      '">' +
      '<div class="poster">' +
      art(o) +
      listen(o.num, 'cover-audio') +
      '</div>' +
      '<div class="v-info"><h3>' +
      detail +
      '</h3><div class="v-place">' +
      icon('MapPin', 14) +
      extra +
      '<span class="v-artist"> · ' +
      (savedView ? dateText(o.date) : tr(o.district)) +
      '</span>' +
      '</div>' +
      '<div class="tags">' +
      detailTags(o) +
      '</div>' +
      cue(o) +
      '</div>' +
      heart(o) +
      '<div class="terms"><div>' +
      icon('Wallet', 16) +
      '<span>' +
      benefit(o) +
      '</span><b>·</b><span class="green">' +
      (o.price ? t('人均 ', 'Avg. ') + cover(o) : t('排期待定', 'On hold')) +
      '</span></div><div>' +
      icon('Clock3', 15) +
      expires(o) +
      '</div></div>' +
      '<div class="v-action">' +
      addButton(o, issue) +
      '</div>' +
      (issue && !['paused', 'closed'].includes(issue.code)
        ? '<div class="v-reason">' +
          icon('CircleAlert', 16) +
          reason(issue) +
          (issue.code === 'stale' ? link('inspectSaved', t('查看所选日期', 'Review new date'), o.id) : '') +
          '</div>'
        : score > 0 && order === 'pref'
          ? '<div class="matches">' +
            icon('AudioLines', 14) +
            t('符合你的偏好 · ', 'Matches · ') +
            matchLabels(o).join(' / ') +
            '</div>'
          : '') +
      '</article>'
    );
  }
  function renderHints() {
    let options = [];
    if (parsed.day) options.push(dateText(parsed.day, true));
    if (parsed.budget != null) options.push(t('每人预算 ', 'Budget per person ') + yuan(parsed.budget));
    const pending = options.length
      ? '<div class="proposal">' +
        options.join(' · ') +
        link('conditions', t('应用条件', 'Apply')) +
        link('omit', t('忽略', 'Dismiss')) +
        '</div>'
      : '';
    const tags = [...parsed.picked, ...parsed.words]
      .map((v, i) =>
        button('token', esc(tr(v)) + icon('X', 14), 'token', i, t('移除', 'Remove') + ' ' + tr(v))
      )
      .join('');
    const active = Object.values(filters)
      .flat()
      .map((v) =>
        button(
          'filter',
          tr(v) + icon('X', 14),
          'token',
          Object.keys(B.vocab).find((k) => B.vocab[k].includes(v)) + '.' + v
        )
      )
      .join('');
    const preference = pickCount()
      ? button('prefs', icon('AudioLines', 16) + t('编辑偏好', 'Edit preferences'), 'token') +
        link('unpref', t('取消偏好', 'Clear preferences'))
      : '';
    return (
      pending +
      (tags || active || preference ? '<div class="picks">' + tags + active + preference + '</div>' : '')
    );
  }

  function renderList() {
    const fav = view === 'saved';
    const list = fav
      ? saved.map((s) => {
          const o = B.all[s.id];
          return { o, issue: B.single(o, cfg, day, set) };
        })
      : B.find(choiceData(), parsed, filters, pref, order, cfg, day, set, hidden);
    const good = fav ? list : list.filter((r) => !r.issue);
    const bad = fav ? [] : list.filter((r) => r.issue);
    const limited = bad.filter((r) => r.issue.code !== 'unknown'),
      unknown = bad.filter((r) => r.issue.code === 'unknown');
    const sortOpts = [
      ['default', t('默认排序', 'Default')],
      ['cost', t('人均低优先', 'Lowest spend')],
    ];
    if (pickCount()) sortOpts.push(['pref', t('按我的偏好', 'My preferences')]);
    const sort =
      '<label class="sort">' +
      icon('ArrowDownUp', 16) +
      sortOpts.find((s) => s[0] === order)[1] +
      '<select data-field="order" aria-label="' +
      t('排序', 'Sort by') +
      '">' +
      sortOpts
        .map(
          ([k, v]) => '<option value="' + k + '" ' + (order === k ? 'selected' : '') + '>' + v + '</option>'
        )
        .join('') +
      '</select>' +
      icon('ChevronDown', 15) +
      '</label>';
    const filterBtn = button(
      'filters',
      icon('SlidersHorizontal', 17) +
        t('筛选', 'Filters') +
        (filterCount() ? ' (' + filterCount() + ')' : ''),
      'filter-toggle'
    );
    const count = '<span class="count" aria-live="polite">' + list.length + '</span>';
    const title = fav
      ? t('已收藏', 'Saved')
      : pendingSwap !== null
        ? t('选择替换场所', 'Choose replacement')
        : t('探索场所', 'Explore venues');
    const titleHtml =
      '<div class="row results-head"><h2>' +
      title +
      count +
      '</h2><div class="list-tools">' +
      (fav
        ? saved.length
          ? link('clearSaved', t('清空收藏', 'Clear saved'))
          : ''
        : button(
            'cityMap',
            icon('Map', 17) + '<span>' + t('地图', 'Map') + '</span>',
            'city-map-btn',
            '',
            t('场所地图', 'Venue map')
          ) +
          filterBtn +
          sort) +
      '</div></div>';
    const mobileInfo =
      '<div class="mobile-summary">' +
      button(
        'filters',
        icon('CalendarDays', 16) +
          dateText() +
          '<i></i>' +
          (cfg.budget === null ? t('不限预算', 'No limit') : yuan(cfg.budget) + t(' 以内', ' max')) +
          '<i></i>' +
          icon('Footprints', 15) +
          minutes(cfg.walk),
        'summary'
      ) +
      '</div>';
    const empty =
      '<div class="empty">' +
      icon(fav ? 'Heart' : 'Search', 30) +
      '<h3>' +
      (fav ? t('还没有收藏', 'Nothing saved yet') : t('没有找到合适的场所', 'No matching venues')) +
      '</h3>' +
      '<p>' +
      (fav
        ? t('点场所旁的爱心，留到下次再看。', 'Tap a heart to keep a venue here.')
        : t('换个曲风试试？', 'Try another genre?')) +
      '</p>' +
      (fav
        ? button('explore', t('探索场所', 'Explore venues'), 'btn')
        : (query ? link('clear', t('清空搜索', 'Clear search')) : '') +
          link('reset', t('重置筛选', 'Reset filters'))) +
      '</div>';
    const changes =
      pendingSwap !== null
        ? '<div class="proposal">' +
          t('替换 ', 'Replace ') +
          B.all[stops[pendingSwap].id].name +
          link('cancelSwap', t('取消替换', 'Cancel')) +
          '</div>'
        : '';
    const reset =
      !good.length && list.length
        ? '<div class="picks">' +
          (query ? link('clear', t('清空搜索', 'Clear search')) : '') +
          link('reset', t('重置筛选', 'Reset filters')) +
          '</div>'
        : '';
    const group = (s, items) =>
      items.length
        ? '<section class="unavailable"><h3>' +
          s +
          '</h3>' +
          items.map((v, i) => card(v, i + 1)).join('') +
          '</section>'
        : '';
    $('#results').innerHTML =
      titleHtml +
      (fav ? '' : mobileInfo + renderHints()) +
      changes +
      (stale()
        ? button('review', icon('TriangleAlert') + t('更新行程日期', 'Review previous itinerary'), 'review')
        : '') +
      (!fav && hidden.length
        ? link('restoreAll', t('恢复隐藏场所', 'Show hidden venues') + ' (' + hidden.length + ')')
        : '') +
      '<div class="cards">' +
      (list.length ? good.map((v, i) => card(v, i + 1)).join('') : empty) +
      '</div>' +
      group(t('其他场所', 'More places'), limited) +
      group(t('待核实', 'Needs confirmation'), unknown) +
      reset +
      '<footer>BELLA · SHANGHAI ' +
      link('credits', t('音乐署名', 'Track credits')) +
      link('settings', t('设置', 'Settings')) +
      '</footer>';
  }
  function ticket() {
    const lines = Array.from(
      { length: 23 },
      (_, i) =>
        '<ellipse cx="151" cy="46" rx="' +
        (52 + i * 2) +
        '" ry="36" transform="rotate(' +
        (i * 4 - 55) +
        ' 151 46)"/>'
    ).join('');
    return button(
      'filters',
      '<svg class="guilloche" viewBox="0 0 220 92" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width=".65">' +
        lines +
        '</g></svg>' +
        '<span class="stub-type"><b>' +
        t('上海夜游计划', 'Shanghai Nights') +
        '</b><small>' +
        dateText(day, true) +
        '</small></span>' +
        '<span class="stub-right"><strong>' +
        icon('MoonStar', 30) +
        '</strong><span>' +
        icon('Info', 15) +
        '</span></span>',
      'stub',
      '',
      t('日期与筛选', 'Date and filters')
    );
  }
  function renderNight() {
    const r = calc(),
      ready = stops.length === 2,
      err = r.problems[0],
      mark = ready && !r.ok;
    const top = heading(
      'MoonStar',
      t('我的夜晚', 'My night'),
      '<span class="n-count">' + stops.length + ' <span>/ 2</span></span>'
    );
    const cta = stale()
      ? t('更新行程', 'Review stops')
      : mark
        ? t('调整行程', 'Edit plan')
        : t('查看行程', 'View plan');
    const slots = [0, 1]
      .map((i) => {
        const row = r.rows[i],
          o = row?.o;
        const line = i === 0 && ready ? button('plan', icon('Footprints', 14) + walkText(r), 'walking') : '';
        return (
          '<div class="stop ' +
          (o ? 'filled' : '') +
          '"><span class="number">' +
          (i + 1) +
          '</span>' +
          (o
            ? button(
                'plan',
                '<strong>' +
                  o.name +
                  '</strong><span>' +
                  time(row.arrive) +
                  ' – ' +
                  time(row.leave) +
                  '</span>',
                'stop-open'
              ) + mini('remove', 'X', t('移除 ', 'Remove ') + o.name, i, 16)
            : button(
                'browse',
                icon('Plus', 17) + [t('选择第一站', 'Add first stop'), t('选择第二站', 'Add second stop')][i],
                'blank-stop',
                i
              )) +
          '</div>' +
          line
        );
      })
      .join('');
    const total = split(
      stops.length ? t('预计人均', 'Est. spend') : t('人均预算', 'Budget'),
      stops.length ? estimate(r) : cfg.budget == null ? t('不限', 'Any') : yuan(cfg.budget),
      'total'
    );
    const dockPrice = stops.length
      ? estimate(r)
      : cfg.budget == null
        ? t('不限预算', 'Any budget')
        : t('预算 ', 'Budget ') + yuan(cfg.budget);
    $('#night').innerHTML =
      '<div class="night-card">' +
      top +
      ticket() +
      '<div class="timeline">' +
      slots +
      '</div>' +
      (err || r.risk
        ? '<div class="problem">' +
          icon('CircleAlert', 16) +
          (err
            ? reason(err)
            : t(
                '预算 ' + yuan(cfg.budget) + ' · 人均 ' + estimate(r),
                'Budget ' + yuan(cfg.budget) + ' · ' + estimate(r) + ' est.'
              )) +
          '</div>'
        : '') +
      '<div class="estimate">' +
      (stops.length ? r.rows.map((row) => split(row.o.name, cover(row.o))).join('') : '') +
      total +
      '</div>' +
      button(stale() ? 'review' : 'plan', cta, 'btn primary', '', '', !ready && !stale() ? 'disabled' : '') +
      '</div>';
    $('#dock').innerHTML =
      '<div class="wrap dock-inner">' +
      button(
        'plan',
        icon('MoonStar', 21) +
          '<span>' +
          dockPrice +
          ' <em>' +
          stops.length +
          '/2</em><small>' +
          dockHint() +
          ' </small></span>',
        'dock-night',
        '',
        t('我的夜晚', 'My night') + ' · ' + dockPrice + ' · ' + stops.length + '/2'
      ) +
      button(
        stale() ? 'review' : ready ? 'plan' : stops.length ? 'browse' : 'plan',
        ready || stale() ? cta : stops.length ? t('选择第二站', 'Pick next stop') : t('我的夜晚', 'My night'),
        'btn primary'
      ) +
      '</div>';
  }
  function draw() {
    const f = focusField();
    renderHeader();
    renderHero();
    renderFilters();
    renderList();
    renderNight();
    updateSound();
    restoreAction(f);
  }
  const closeButton = () => mini('close', 'X', t('关闭', 'Close'), '', 21, 'close');
  const sheetHead = (title, caption = '') =>
    '<div class="sheet-head"><div>' +
    (caption ? '<div class="eyebrow">' + caption + '</div>' : '') +
    '<h2 id="sheet-title" tabindex="-1">' +
    title +
    '</h2></div>' +
    closeButton() +
    '</div>';
  const section = (head, body, foot = '') =>
    head +
    '<div class="sheet-body">' +
    body +
    '</div>' +
    (foot ? '<div class="sheet-foot">' + foot + '</div>' : '');
  const primary = (a, s, v = '', disabled = false) =>
    button(a, s, 'btn primary', v, '', disabled ? 'disabled' : '');
  const secondary = (a, s, v = '') => button(a, s, 'btn secondary', v);
  const line = (key, val, cls = '') => split(key, val, 'rule ' + cls);
  const summaryRow = (o, text) =>
    '<div class="choice-art">' + art(o) + '<div><h3>' + o.name + '</h3>' + small(text) + '</div></div>';

  const credits = () =>
    '<div class="credits">' +
    external('https://openfreemap.org/', 'OpenFreeMap') +
    ' · ' +
    external('https://openmaptiles.org/', 'OpenMapTiles') +
    ' · ' +
    external('https://www.openstreetmap.org/copyright', '© OpenStreetMap') +
    ' · ' +
    external('https://routing.openstreetmap.de/', 'OSRM') +
    '</div>';
  function paintStreets() {
    const base = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    base.classList.add('defs');
    base.setAttribute('aria-hidden', 'true');
    base.setAttribute('width', '0');
    base.setAttribute('height', '0');
    base.innerHTML =
      '<defs><g id="sh-streets">' +
      ['park', 'water', 'waterway', 'street', 'road', 'main']
        .map((k) => '<path d="' + Streets[k] + '" class="geo-' + k + '"/>')
        .join('') +
      '</g></defs>';
    document.body.prepend(base);
  }
  function project(key) {
    const [lon, lat] = B.geo[key];
    return [
      (((lon + 180) / 360) * 8192 - 6858) * 4096,
      ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) * 4096 - 3346) * 4096,
    ];
  }
  const mapList = () => B.find(choiceData(), parsed, filters, pref, order, cfg, day, set, hidden);
  function mapContent(list, key, miniMap = false, level = 0) {
    const sites = [...new Set(list.map(({ o }) => o.anchor))];
    const [x, y] = project(key);
    const width = miniMap ? 1500 : level ? 4200 / (level * 1.2) : 6550;
    const height = width / (miniMap ? 2.55 : 1.26);
    const center = miniMap || level ? [x, y] : [7130, 5860];
    const x0 = Math.round(center[0] - width / 2),
      y0 = Math.round(center[1] - height / 2);
    const labels = [];
    const pins = sites.map((k, i) => {
      const [a, b] = project(k);
      return { a, b, k, i, x: ((a - x0) * 100) / width, y: ((b - y0) * 100) / height };
    });
    for (const [a, b, cn, en] of Streets.labels) {
      if (a < x0 + width * 0.09 || a > x0 + width * 0.91 || b < y0 + height * 0.07 || b > y0 + height * 0.93)
        continue;
      if (pins.some((pin) => Math.abs(a - pin.a) < 0.103 * width && Math.abs(b - pin.b) < 0.079 * height))
        continue;
      if (labels.some((item) => Math.abs(a - item.a) < 0.22 * width && Math.abs(b - item.b) < 0.105 * height))
        continue;
      labels.push({ a, b, name: t(cn, en.replace(' Road', ' Rd')) });
    }
    const marks = labels
      .map(
        (l) =>
          '<text x="' +
          l.a +
          '" y="' +
          l.b +
          '" text-anchor="middle" font-size="' +
          width * (miniMap ? 0.029 : 0.026) +
          '">' +
          esc(l.name) +
          '</text>'
      )
      .join('');
    let shown = [];
    for (const p of pins.slice().sort((a, b) => Number(b.k === key) - Number(a.k === key))) {
      if (p.x < 2 || p.x > 98 || p.y < 4 || p.y > 96) continue;
      const nearby = shown.find((q) => Math.hypot(p.x - q.x, (p.y - q.y) / 1.26) < 8.6);
      if (nearby && p.k !== key) {
        p.dx = p.x > nearby.x ? 5 : -5;
        p.dy = p.y > nearby.y ? 4 : -4;
      }
      shown.push(p);
    }
    const map =
      '<svg class="cartography" viewBox="' +
      [x0, y0, width, height].join(' ') +
      '" aria-hidden="true"><use href="#sh-streets"/>' +
      marks +
      '</svg>';
    const leaders = shown
      .filter((p) => p.dx)
      .map(
        (p) =>
          '<line x1="' + p.x + '%" y1="' + p.y + '%" x2="' + (p.x + p.dx) + '%" y2="' + (p.y + p.dy) + '%"/>'
      )
      .join('');
    const overlays = shown
      .map((p) => {
        const name = list
          .filter((r) => r.o.anchor === p.k)
          .map((r) => r.o.name)
          .join(', ');
        const style =
          ' style="left:' + p.x + '%;top:' + p.y + '%;--dx:' + (p.dx || 0) + '%;--dy:' + (p.dy || 0) + '%"';
        if (miniMap) return '<span class="spot" ' + style + '>' + icon('MapPin', 25) + '</span>';
        const offset = ' style="left:' + (p.x + (p.dx || 0)) + '%;top:' + (p.y + (p.dy || 0)) + '%"';
        return (
          (p.dx ? '<i class="point" ' + style + '></i>' : '') +
          button('spot', String(p.i + 1), 'pin' + (p.k === key ? ' active' : ''), p.k, name, offset)
        );
      })
      .join('');
    return (
      '<div class="map-frame ' +
      (miniMap ? 'map-small' : '') +
      '">' +
      map +
      '<svg aria-hidden="true" class="leaders">' +
      leaders +
      '</svg>' +
      overlays +
      (miniMap
        ? ''
        : '<div class="zooms">' +
          mini('zoom', 'Plus', t('放大', 'Zoom in'), '1', 17) +
          mini('zoom', 'Minus', t('缩小', 'Zoom out'), '-1', 17) +
          '</div>') +
      '</div>'
    );
  }
  function mapScreen(data) {
    const items = mapList(),
      sites = [...new Set(items.map((r) => r.o.anchor))];
    if (!sites.length)
      return section(sheetHead(t('场所地图', 'Venue map')), small(t('试试其他曲风', 'Try another genre')));
    if (!sites.includes(data.key)) data.key = sites[0];
    const here = items.filter(({ o }) => o.anchor === data.key);
    const cityLabel = (a) =>
      a === 'ins'
        ? 'INS LAND'
        : a === 'tx'
          ? 'TX ' + t('淮海', 'Huaihai')
          : items.find((r) => r.o.anchor === a).o.name;
    const chips = sites.map((k, i) => chip('spot', i + 1 + ' · ' + cityLabel(k), k, data.key === k)).join('');
    const places = here
      .map(({ o, issue }) =>
        button('detail', summaryRow(o, street(o) + ' · ' + expires(o)) + icon('ChevronRight'), 'option', o.id)
      )
      .join('');
    return section(
      sheetHead(
        t('场所地图', 'Venue map'),
        t('上海 · ', 'Shanghai · ') + items.length + t(' 家场所', ' venues')
      ),
      mapContent(items, data.key, false, data.level) +
        credits() +
        '<div class="markers">' +
        chips +
        '</div>' +
        '<div class="row"><h3>' +
        esc(cityLabel(data.key)) +
        '</h3>' +
        mapButton(here[0].o) +
        '</div>' +
        places
    );
  }
  function gallery(o) {
    const i = current()?.img || 0,
      f = o.pics[i];
    return (
      '<figure class="photo"><img src="' +
      photoURL(f.file) +
      '" alt="' +
      esc(o.name + ' ' + t('场所实拍', 'venue photo')) +
      '">' +
      (o.pics.length > 1
        ? button(
            'nextPhoto',
            icon('LayoutGrid', 15) + (i + 1) + ' / ' + o.pics.length,
            'flip',
            o.id,
            t('切换场地实拍', 'Next venue photo')
          )
        : '') +
      '</figure>' +
      '<div class="row photo-source">' +
      external(f.source, t('照片来源 · ', 'Photo · ') + sourceName(f.source)) +
      '<span>BELLA SELECTS</span>' +
      '</div>'
    );
  }
  function sourceName(href) {
    const host = new URL(href).hostname;
    if (host.includes('shanghai.gov')) return t('上海市政府', 'City of Shanghai');
    if (host.includes('smartshanghai')) return 'SmartShanghai';
    if (host.includes('unight')) return 'Unight';
    if (host.includes('trip.com')) return 'Trip.com';
    if (host.includes('kz-shanghai')) return 'KZ Shanghai';
    if (host.includes('riink')) return 'RIINK';
    if (host.includes('shxwcb')) return t('新闻晨报', 'Shanghai Morning Post');
    if (host.includes('ra.co')) return 'Resident Advisor';
    return host;
  }
  function details(o) {
    const issue = B.single(o, cfg, day, set),
      matches = matchLabels(o);
    const main =
      gallery(o) +
      feature(o) +
      '<div class="tags all-genres">' +
      o.music.map((v) => '<span class="tag genre">' + esc(v) + '</span>').join('') +
      '<span class="tag">' +
      tr(o.kind) +
      '</span></div>' +
      '<div class="row venue-address"><span>' +
      locationText(o) +
      '</span>' +
      mapButton(o) +
      '</div>' +
      (issue && !['paused', 'closed'].includes(issue.code) ? note(reason(issue)) : '') +
      (matches.length && order === 'pref' && !issue
        ? note(t('你喜欢的 · ', 'Matches · ') + matches.join(' / '), true)
        : '') +
      '<div class="rulelist">' +
      line(dateText(o.date), expires(o), o.state === 'active' ? 'mint' : '') +
      line(t('人均消费', 'Typical spend'), cover(o)) +
      '</div>' +
      '<p>' +
      label(o.description) +
      '</p>' +
      '<details class="schedule"><summary>' +
      icon('Clock3', 18) +
      t('每周营业时间', 'Weekly hours') +
      '</summary>' +
      schedule(o) +
      '</details>' +
      '<div class="row map-title"><h3>' +
      t('场所位置', 'Location') +
      '</h3>' +
      link('copyAddress', t('复制地址', 'Copy address'), o.id) +
      '</div>' +
      external(gaode(o), mapContent([{ o }], o.anchor, true), 'address-map') +
      credits() +
      '<div class="sources">' +
      t('资料来源', 'Sources') +
      ' · ' +
      snapshot +
      '<br>' +
      o.links
        .map((v, i) =>
          external(
            v,
            sourceName(v) + (i && sourceName(v) === sourceName(o.links[i - 1]) ? t('动态', ' news') : '')
          )
        )
        .join(' · ') +
      '</div>' +
      '<div class="detail-links">' +
      link('hide', t('不感兴趣', 'Hide venue'), o.id) +
      '</div>';
    return section(
      sheetHead(o.name, tr(o.district) + ' · ' + tr(o.kind)),
      main,
      heart(o) + addButton(o, issue, true)
    );
  }
  function stopBlock(row, i, r) {
    const { o, arrive, start, leave, stay, hold, spare } = row;
    const problem = r.problems.find((p) => p.i === i);
    const stayName = t('停留', 'Stay');
    return (
      '<div class="plan-stop" data-slot="' +
      i +
      '">' +
      '<div class="row">' +
      summaryRow(o, dateText(o.date) + ' · ' + street(o)) +
      mini('remove', 'Trash2', t('移除', 'Remove') + ' ' + o.name, i, 17) +
      '</div>' +
      '<div class="stop-times">' +
      time(arrive) +
      t(' 抵达', ' arrival') +
      '<span></span>' +
      time(leave) +
      t(' 离开', ' departure') +
      '</div>' +
      (hold
        ? small(t('等候 ', 'Wait ') + minutes(hold) + ' · ' + time(start) + t(' 可进场', ' opens'))
        : '') +
      '<p>' +
      benefit(o) +
      ' · ' +
      cover(o) +
      '</p>' +
      '<div class="row plan-address">' +
      small(expires(o)) +
      mapButton(o) +
      '</div>' +
      (spare != null && spare <= 5 && spare > 0
        ? note(t('还剩 ' + spare + ' 分钟', 'With ' + spare + ' min to spare'))
        : '') +
      (problem ? note(reason(problem)) : '') +
      '<div class="row adjust"><div class="stepper">' +
      mini('stay', 'Minus', t('减少停留', 'Shorten stay') + ' ' + o.name, i + '.-5', 16) +
      '<span>' +
      stayName +
      ' ' +
      minutes(stay) +
      '</span>' +
      mini('stay', 'Plus', t('增加停留', 'Extend stay') + ' ' + o.name, i + '.5', 16) +
      '</div>' +
      link('chooseSwap', t('换站', 'Replace'), i) +
      '</div></div>'
    );
  }
  function problemList(r) {
    if (!r.problems.length) return '';
    return r.problems.map((p) => note((p.i >= 0 ? r.rows[p.i]?.o.name + ' · ' : '') + reason(p))).join('');
  }
  function costs(r) {
    return (
      '<div class="costs">' +
      r.rows.map(({ o }) => line(o.name, cover(o))).join('') +
      split(t('预计人均', 'Est. spend'), estimate(r), 'total') +
      '</div>' +
      ''
    );
  }
  function transferDetails(r) {
    if (!r.transfer) return '';
    const a = r.rows[0].o,
      b = r.rows[1].o;
    return (
      '<div class="route-note">' +
      (r.transfer.inside
        ? ''
        : small(t('步行约 ' + r.transfer.meters + ' 米', 'Walk about ' + r.transfer.meters + ' m'))) +
      external(
        walkURL(a, b),
        icon('Map', 17) +
          (r.transfer.inside
            ? t('在高德查看楼址', 'See building on Amap')
            : t('高德步行导航', 'Walk in Amap')),
        'map-link'
      ) +
      credits() +
      '</div>'
    );
  }
  function itinerary() {
    const r = calc(),
      reverse = calc([...stops].reverse());
    const leg = r.complete
      ? '<details class="leg"><summary>' +
        icon('Footprints', 18) +
        walkText(r) +
        '</summary>' +
        transferDetails(r) +
        '</details>'
      : '';
    const warning = offline
      ? note(readonly())
      : r.problems.length
        ? '<div id="firstProblem" tabindex="-1">' + problemList(r) + '</div>'
        : '';
    const reversal =
      reverse.ok && !r.ok
        ? '<div class="suggest">' +
          t('倒序可行', 'Reverse order works') +
          ' · ' +
          reverse.rows.map((d) => d.o.name + ' ' + time(d.arrive)).join(' / ') +
          link('reverse', t('查看倒序', 'Review reversal')) +
          '</div>'
        : '';
    const edit =
      '<details class="edit-conditions" ' +
      (!r.rows.length ? 'open' : '') +
      '><summary>' +
      icon('SlidersHorizontal', 17) +
      t('时间和预算', 'Edit night settings') +
      '</summary>' +
      controls(true) +
      '</details>';
    let body =
      warning +
      reversal +
      edit +
      (r.complete
        ? '<div class="row"><h3>' +
          t('两站行程', 'Your stops') +
          '</h3>' +
          button('reverse', icon('ArrowUpDown', 16) + t('调整顺序', 'Reverse'), 'link') +
          '</div>'
        : '') +
      r.rows.map((row, i) => (i ? leg : '') + stopBlock(row, i, r)).join('') +
      (r.complete
        ? ''
        : '<div class="empty compact">' +
          icon('MoonStar', 26) +
          t(
            r.rows.length ? '下一站去哪儿？' : '今晚，先去哪儿？',
            r.rows.length ? 'Pick one more stop.' : 'Choose two venues to start.'
          ) +
          '</div>') +
      (r.rows.length ? costs(r) : ticket()) +
      (r.rows.length ? link('clearPlan', t('清空行程', 'Clear itinerary')) : '');
    let foot = offline
      ? primary('retry', t('重试', 'Retry'))
      : stale()
        ? primary('review', t('更新行程', 'Review stops'))
        : !r.complete
          ? primary('browse', t('继续选店', 'Explore venues'))
          : r.ok
            ? primary(
                'pass',
                t('查看行程卡', 'View night card') + '<span class="amount-due">' + estimate(r) + '</span>'
              )
            : primary('resolve', t('调整行程', 'Edit plan'));
    return section(
      sheetHead(
        t('我的夜晚', 'My night'),
        dateText(day, true) + ' · ' + time(cfg.start) + ' – ' + time(cfg.end)
      ),
      body,
      foot
    );
  }
  function passView() {
    const r = calc();
    if (!r.ok || offline) return itinerary();
    return section(
      sheetHead(t('我的夜游卡', 'My night card'), 'BELLA · SHANGHAI'),
      '<div class="pass-art">' +
        ticket() +
        '</div>' +
        '<div class="row pass-total"><h3>' +
        dateText(day, true) +
        '</h3><strong>' +
        estimate(r) +
        '</strong></div>' +
        r.rows
          .map(
            ({ o, start, leave, arrive, hold }, i) =>
              '<section class="pass-row"><strong>' +
              time(start) +
              ' – ' +
              time(leave) +
              ' · ' +
              o.name +
              '</strong>' +
              (hold ? small(time(arrive) + t(' 抵达，需等候', ' arrival, wait ') + minutes(hold)) : '') +
              '<div class="row map-title"><span>' +
              street(o) +
              '</span>' +
              mapButton(o) +
              '</div><p class="green">' +
              expires(o) +
              ' · ' +
              cover(o) +
              '</p></section>' +
              (!i
                ? '<div class="pass-leg">' +
                  icon('Footprints', 16) +
                  walkText(r) +
                  '</div>' +
                  transferDetails(r)
                : '')
          )
          .join('') +
        costs(r) +
        '<h3 class="route-tracks">' +
        t('今夜歌单', 'Tonight’s tracks') +
        '</h3>' +
        r.rows.map(({ o }) => feature(o).replace('data-queue="list"', 'data-queue="route"')).join(''),
      primary('close', t('返回修改行程', 'Edit itinerary'))
    );
  }
  function swapScreen(o) {
    return section(
      sheetHead(t('替换哪一站？', 'Replace which stop?')),
      summaryRow(o, t('新场所', 'New venue') + ' · ' + cover(o)) +
        '<p>' +
        t('想换掉哪家？', 'Which stop would you change?') +
        '</p>' +
        stops
          .map(({ id }, i) =>
            button(
              'swapPreview',
              summaryRow(B.all[id], t('第 ' + (i + 1) + ' 站', 'Stop ' + (i + 1))) + icon('ChevronRight'),
              'option',
              i + '|' + o.id
            )
          )
          .join(''),
      secondary('close', t('取消', 'Cancel'))
    );
  }
  function previewScreen(data) {
    const r = calc(data.next),
      old = calc();
    const rows = (plan) =>
      plan.rows.map((row) => '<p>' + time(row.arrive) + ' · ' + row.o.name + '</p>').join('') +
      small(
        (plan.transfer?.inside
          ? t('同楼换场', 'Same building')
          : plan.leg == null
            ? '—'
            : t('步行 ', 'Walk ') + minutes(plan.leg)) +
          '<br>' +
          t('结束 ', 'End ') +
          time(plan.end)
      ) +
      '<b>' +
      estimate(plan) +
      '</b>';
    return section(
      sheetHead(data.reverse ? t('调整顺序', 'Reverse order') : t('替换预览', 'Preview change')),
      '<div class="comparison"><div><h3>' +
        t('原行程', 'Current') +
        '</h3>' +
        rows(old) +
        '</div><div><h3>' +
        t('新行程', 'New') +
        '</h3>' +
        rows(r) +
        '</div></div>' +
        (r.ok || (!r.complete && !r.problems.length)
          ? note(t('两站都赶得上', 'Both stops fit'), true)
          : problemList(r)),
      secondary('close', t('返回', 'Back')) +
        primary(
          'confirmSwap',
          data.reverse ? t('确认倒序', 'Reverse') : t('确认替换', 'Replace'),
          '',
          !!r.problems.length || offline
        )
    );
  }
  function reviewScreen() {
    const revised = stops.map(({ id, stay }) => {
      const prior = B.all[id];
      return { id: choiceData().find((o) => o.event === prior.event)?.id, stay };
    });
    const r = calc(revised);
    return section(
      sheetHead(t('复核原行程', 'Review original stops')),
      '<p>' +
        t('原行程仍保留在 ', 'Original stops are still saved for ') +
        dateText(B.all[stops[0].id].date) +
        '</p>' +
        '<h3>' +
        dateText() +
        '</h3>' +
        r.rows
          .map(({ o, arrive }) => summaryRow(o, time(arrive) + ' · ' + benefit(o) + ' · ' + cover(o)))
          .join('') +
        problemList(r) +
        (r.problems.length ? link('plan', t('手动调整行程', 'Edit stops manually')) : '') +
        '',
      secondary('revert', t('恢复原条件', 'Restore original')) +
        primary('confirmReview', t('确认新行程', 'Use new itinerary'), '', !!r.problems.length || offline)
    );
  }
  function vibeScreen() {
    const titles = [
      t('音乐', 'Music'),
      t('灯光与空间', 'Lighting & space'),
      t('今晚想', 'Mood'),
      t('现场', 'Format'),
    ];
    const body = B.dims
      .map((d, i) => {
        const vals = i ? B.vocab[d] : Object.keys(groupTracks);
        const list = vals
          .map((v) => {
            const on = preferenceDraft[d].includes(v);
            if (i) return chip('vibe', tr(v), d + '.' + v, on);
            const r = Tracks[groupTracks[v]];
            return (
              '<div class="sound-row ' +
              (on ? 'on' : '') +
              '">' +
              listen(r.key, 'preview', 'genre') +
              button(
                'vibe',
                '<span class="song-text"><b>' +
                  esc(v) +
                  '</b><small>' +
                  esc(r.title) +
                  '</small></span><span class="radio-dot">' +
                  (on ? icon('Check', 14) : '') +
                  '</span>',
                'pick',
                d + '.' + v,
                '',
                'aria-pressed="' + on + '"'
              ) +
              '</div>'
            );
          })
          .join('');
        return (
          '<div class="pref-group">' +
          split(
            '<h3>' + titles[i] + '</h3>',
            '<span class="choice-count">' + preferenceDraft[d].length + ' / ' + (i < 2 ? 2 : 1) + '</span>',
            'pref-name'
          ) +
          '<div class="' +
          (i ? 'chips' : 'sounds') +
          '">' +
          list +
          '</div></div>'
        );
      })
      .join('');
    return section(
      sheetHead(t('我的偏好', 'My preferences'), 'BELLA SELECTS'),
      body,
      link('skip', t('清空', 'Clear')) + primary('applyPref', t('看看去哪儿', 'Find my spots'))
    );
  }
  function settings() {
    const row = (a, i, label) =>
      button(a, icon(i, 19) + '<span>' + label + '</span>' + icon('ChevronRight', 16), 'setting-row');
    return section(
      sheetHead(t('设置', 'Settings'), 'BELLA · SHANGHAI'),
      row('prefs', 'Headphones', t('我的偏好', 'My preferences')) +
        row('shelf', 'ListMusic', t('听歌选店', 'Listen by venue')) +
        row('credits', 'Disc3', t('音乐署名', 'Music credits')) +
        row('wipe', 'Trash2', t('清除本机数据', 'Clear local data'))
    );
  }
  function modalContent({ type, data }) {
    switch (type) {
      case 'shelf':
        return musicShelf(data);
      case 'trackInfo':
        return songInfo(data);
      case 'credits':
        return section(
          sheetHead(t('音乐署名', 'Music credits'), 'BELLA SELECTS'),
          [...library, 'rock'].map((k) => creditLine(Tracks[k])).join('')
        );
      case 'cityMap':
        return mapScreen(data);
      case 'detail':
        return details(B.all[data]);
      case 'plan':
        return itinerary();
      case 'pass':
        return passView();

      case 'settings':
        return settings();
      case 'filters':
        return section(
          sheetHead(t('筛选', 'Filters')),
          filterBoxes(),
          link('reset', t('重置', 'Reset')) + primary('close', t('查看结果', 'View results'))
        );
      case 'review':
        return reviewScreen();
      case 'swap':
        return swapScreen(B.all[data]);
      case 'preview':
        return previewScreen(data);
      case 'prefs':
        return vibeScreen();

      case 'confirm':
        return section(
          sheetHead(data.title),
          '<p>' + data.info + '</p>',
          secondary('close', t('取消', 'Cancel')) + primary(data.action, t('确认', 'Confirm'))
        );
    }
  }
  const current = () => dialogs.at(-1);
  function paintModal(keep = false) {
    if (!dialogs.length) return;
    const body = sheet.querySelector('.sheet-body'),
      scroll = keep && body ? body.scrollTop : 0,
      f = focusField();
    const active = keep ? [...sheet.querySelectorAll('details')].map((el) => el.open) : [];
    const n = $('#notice');
    if (n) document.body.append(n);
    sheet.dataset.kind = current().type;
    sheet.innerHTML = modalContent(current());
    if (!sheet.open) sheet.showModal();
    updateSound();
    const area = sheet.querySelector('.sheet-body');
    sheet.querySelectorAll('details').forEach((el, i) => {
      if (active[i] !== undefined) el.open = active[i];
    });
    area.scrollTop = scroll;
    if (keep && f) restoreAction(f, sheet);
    else $('#sheet-title')?.focus({ preventScroll: true });
  }
  function openSheet(type, data) {
    if (type === 'prefs') preferenceDraft = JSON.parse(JSON.stringify(pref));
    const previous = sheet.querySelector('.sheet-body');
    if (current()) current().scroll = previous?.scrollTop;
    dialogs.push({ type, data, trigger: focusField() });
    try {
      history.pushState({ bella: dialogs.length }, '');
    } catch {}
    document.body.classList.add('locked');
    paintModal();
  }
  let pendingBack = 0;
  function popTo(depth, fromHistory = false) {
    if (depth >= dialogs.length) return;
    const n = dialogs.length - depth;
    const { trigger } = dialogs[depth];
    dialogs = dialogs.slice(0, depth);
    if (!depth) {
      const notice = $('#notice');
      if (notice) document.body.append(notice);
      sheet.close();
      sheet.innerHTML = '';
      document.body.classList.remove('locked');
      updateSound();
    } else {
      paintModal();
      sheet.querySelector('.sheet-body').scrollTop = current().scroll || 0;
    }
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    else restoreAction(trigger, depth ? sheet : document);
    if (!fromHistory && history.state?.bella) {
      pendingBack++;
      history.go(-n);
    }
  }
  const close = () => popTo(dialogs.length - 1);
  const closeAll = () => popTo(0);
  window.addEventListener('popstate', (e) => {
    if (pendingBack) {
      pendingBack--;
      return;
    }
    if (dialogs.length) popTo(Math.min(dialogs.length - 1, e.state?.bella || 0), true);
    else if (e.state?.bella) history.replaceState(null, '');
  });
  sheet.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  sheet.addEventListener('click', (e) => {
    if (e.target !== sheet) return;
    const r = sheet.getBoundingClientRect();
    if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) close();
  });
  function refresh(keep = true) {
    const f = focusField();
    renderFilters();
    renderList();
    renderNight();
    if (sheet.open) paintModal(keep);
    if (!sheet.open) restoreAction(f);
    persist();
  }
  function searchNow() {
    clearTimeout(timer);
    query = draft.trim();
    parsed = B.parse(query);
    renderList();
  }
  function replaceQuery(s) {
    draft = s;
    if ($('#search')) $('#search').value = s;
    renderSearchAction();
    searchNow();
  }
  function nav(dest, scrollTop = true) {
    closeAll();
    view = dest;
    clearTimeout(timer);
    if (dest === 'explore') {
      query = draft.trim();
      parsed = B.parse(query);
    }
    draw();
    if (scrollTop) window.scrollTo(0, 0);
  }
  function browse() {
    if (view !== 'explore') filters = {};
    draft = '';
    nav('explore', false);
    $('#results').focus({ preventScroll: true });
    $('#results').scrollIntoView({ block: 'start' });
  }

  function refreshPlan() {
    updated = now();
    pendingSwap = null;
    refresh();
  }
  function remove(i) {
    stops.splice(i, 1);
    if (!stops.length && current()?.type === 'review') closeAll();
    refreshPlan();
  }
  function preview(next, reverse = false) {
    openSheet('preview', { next, reverse, snapshot: JSON.stringify(stops) });
  }
  function add(id) {
    if (offline) return;
    const o = B.all[id];
    if (inPlan(id)) {
      remove(stops.findIndex((s) => s.id === id));
      toast(t('已从行程移除', 'Removed from plan'));
      return;
    }
    if (B.single(o, cfg, day, set)) return;
    if (stale()) {
      openSheet('review');
      return;
    }
    const same = stops.findIndex((s) => B.all[s.id].venue === o.venue);
    if (pendingSwap !== null || same !== -1) {
      const i = pendingSwap ?? same;
      preview(stops.map((s, j) => (j === i ? { ...s, id } : s)));
      return;
    }
    if (stops.length === 2) {
      openSheet('swap', id);
      return;
    }
    stops.push({ id, stay: 40 });
    closeAll();
    refreshPlan();
    if (window.matchMedia('(max-width: 767px)').matches) return;
    if (stops.length === 2)
      toast(
        t('已选两站', 'Both stops added'),
        'plan',
        calc().ok ? t('查看行程', 'Check stops') : t('调整行程', 'Resolve')
      );
    else toast(t('第一站已选好', 'First stop added. Pick another.'));
  }
  function toggleSave(id) {
    if (offline) return;
    const was = inSaved(id);
    if (was) saved = saved.filter((s) => s.id !== id);
    else saved.unshift({ id, at: now() });

    refresh();
    toast(was ? t('已取消收藏', 'Removed from saved') : t('已收藏', 'Saved'));
  }
  function applyPrefs(skip) {
    pref = skip ? emptyPref() : preferenceDraft;
    order = pickCount() ? 'pref' : 'default';
    persist();
    nav('explore', false);
    if (!skip) $('#results').scrollIntoView({ block: 'start' });
  }

  function wipe() {
    closeAll();
    Player.stop();
    try {
      localStorage.removeItem(memoryKey);
      sessionStorage.removeItem(sessionKey);
    } catch {}
    saved = [];
    stops = [];
    hidden = [];
    pref = emptyPref();
    order = 'default';
    last = 0;
    cfg = { ...B.defaults };
    filters = {};
    pendingSwap = null;
    draft = '';

    day = B.first;

    nav('explore');
    toast(t('已清除本机数据', 'Device data cleared'));
  }
  function recheck() {
    if (offline) return;
    const next = stops.map(({ id, stay }) => ({
      id: choiceData().find((o) => o.event === B.all[id].event)?.id,
      stay,
    }));
    if (calc(next).problems.length) return;
    stops = next;
    closeAll();
    refreshPlan();
    openSheet('plan');
  }
  function confirmAction(title, info, action) {
    openSheet('confirm', { title, info, action });
  }
  document.addEventListener('click', (e) => {
    if (!e.target.closest('button') && e.target.closest('#lookup')) $('#search')?.focus();
    const el = e.target.closest('button[data-act]');
    if (!el || el.disabled) return;
    const { act: a, arg: v } = el.dataset,
      o = B.all[v];
    if (['add', 'save', 'confirmSwap', 'pass', 'confirmReview', 'feedback', 'remove'].includes(a)) {
      if (lastChange.id === a + v && now() - lastChange.at < 420) return;
      lastChange = { id: a + v, at: now() };
    }
    if (
      offline &&
      [
        'add',
        'save',
        'remove',
        'stay',
        'confirmSwap',
        'pass',
        'confirmReview',
        'chooseSwap',
        'reverse',
        'doClearPlan',
        'doClearSaved',
        'feedback',
        'report',
        'hide',
        'undo',
      ].includes(a)
    ) {
      toast(readonly());
      return;
    }
    const n = $('#notice');
    n?.classList.remove('shown');
    switch (a) {
      case 'cityMap':
        openSheet('cityMap', { key: null, level: 0 });
        return;
      case 'spot':
        current().data.key = v;
        paintModal(true);
        sheet.querySelector('.markers .on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
        return;
      case 'zoom':
        current().data.level = Math.max(0, Math.min(3, current().data.level + Number(v)));
        paintModal(true);
        return;
      case 'nextPhoto':
        current().img = ((current().img || 0) + 1) % o.pics.length;
        paintModal(true);
        return;
      case 'copyAddress': {
        const value = '上海市' + B.tags[o.district][0] + o.road[0] + ' · ' + o.name;
        const fallback = () => {
          let el = sheet.querySelector('.venue-address span');
          const range = document.createRange();
          range.selectNodeContents(el);
          getSelection().removeAllRanges();
          getSelection().addRange(range);
          toast(t('已选中地址，可手动复制', 'Address selected for copying'));
        };
        if (navigator.clipboard?.writeText)
          navigator.clipboard.writeText(value).then(() => toast(t('地址已复制', 'Address copied')), fallback);
        else fallback();
        return;
      }
      case 'close':
        close();
        return;
      case 'settings':
      case 'filters':
      case 'review':
      case 'prefs':
        openSheet(a);
        return;
      case 'retry':
        network();
        if (offline) toast(readonly());
        return;
      case 'home':
        if (view !== 'saved') {
          draft = '';
          filters = {};
        }
        nav('explore');
        return;
      case 'explore':
      case 'saved':
        nav(a);
        return;
      case 'browse':
        browse();
        return;
      case 'lang':
        lang = t('en', 'zh');
        persist();
        draw();
        return;
      case 'shelf':
        openSheet('shelf', { genre: 'all' });
        return;
      case 'trackInfo':
        openSheet('trackInfo', v);
        return;
      case 'credits':
        openSheet('credits');
        return;
      case 'playlistFilter': {
        const old = sheet.querySelector('.genres').scrollLeft;
        current().data.genre = v;
        paintModal(true);
        sheet.querySelector('.sheet-body').scrollTop = 0;
        sheet.querySelector('.genres').scrollLeft = old;
        sheet.querySelector('.genres .on').scrollIntoView({ block: 'nearest', inline: 'nearest' });
        return;
      }
      case 'playToggle':
        Player.toggle(Player.track);
        return;
      case 'nextTrack':
        Player.move(1);
        return;
      case 'backTrack':
        Player.move(-1);
        return;
      case 'dismissPlayer':
        Player.stop();
        return;
      case 'sound':
        sound(el);
        return;
      case 'clear':
        replaceQuery('');
        $('#search')?.focus();
        return;
      case 'conditions':
        if (parsed.day) day = parsed.day;
        if (parsed.budget !== undefined) cfg.budget = parsed.budget;
        updated = now();
        replaceQuery([...parsed.words, ...parsed.picked.map(tr)].join(' + '));
        refresh();
        return;
      case 'omit':
        replaceQuery([...parsed.words, ...parsed.picked.map(tr)].join(' + '));
        return;
      case 'token': {
        const tokens = [...parsed.picked.map(tr), ...parsed.words];
        tokens.splice(Number(v), 1);
        const options = [parsed.day, parsed.budget != null ? parsed.budget / 100 + '元以内' : ''];
        replaceQuery([...tokens, ...options].filter(Boolean).join(' + '));
        return;
      }
      case 'reset':
        cfg = { ...B.defaults };
        filters = {};
        updated = now();
        refresh();
        return;
      case 'unlimited':
        if (cfg.budget === null) cfg.budget = previousBudget;
        else {
          previousBudget = cfg.budget;
          cfg.budget = null;
        }
        updated = now();
        refresh();
        return;
      case 'filter':
      case 'vibe': {
        const [d, val] = v.split('.'),
          obj = a === 'vibe' ? preferenceDraft : filters;
        const items = obj[d] || [];
        if (items.includes(val)) obj[d] = items.filter((item) => item !== val);
        else if (a === 'vibe' && ['intent', 'join'].includes(d)) obj[d] = [val];
        else if (a === 'vibe' && items.length >= 2) {
          obj[d] = [items[items.length - 1], val];
        } else obj[d] = [...items, val];
        if (a === 'vibe') paintModal(true);
        else refresh();
        return;
      }
      case 'detail':
      case 'inspectSaved': {
        const target = a === 'detail' ? o : choiceData().find((s) => s.event === o.event);
        if (!target) return;

        openSheet('detail', target.id);
        return;
      }
      case 'save':
        toggleSave(v);
        return;
      case 'add':
        add(v);
        return;
      case 'remove':
        remove(Number(v));
        return;
      case 'plan':
        openSheet('plan');
        return;

      case 'pass':
        if (checked()) {
          openSheet('pass');
        } else refresh();
        return;
      case 'stay': {
        const [i, d] = v.split('.').map(Number);
        stops[i].stay = Math.max(20, Math.min(120, stops[i].stay + d));
        refreshPlan();
        return;
      }
      case 'reverse':
        preview([...stops].reverse(), true);
        return;
      case 'resolve': {
        const issue = calc().problems[0];
        if (!issue) return;
        if (calc([...stops].reverse()).ok) {
          preview([...stops].reverse(), true);
          return;
        }
        const block = sheet.querySelector('.edit-conditions');
        block.open = true;
        sheet.querySelector('#firstProblem')?.focus();
        sheet.querySelector('.sheet-body').scrollTop = 0;
        return;
      }
      case 'chooseSwap':
        pendingSwap = Number(v);
        draft = '';
        filters = {};
        browse();
        return;
      case 'cancelSwap':
        pendingSwap = null;
        renderList();
        return;
      case 'swapPreview': {
        const [i, id] = v.split('|');
        preview(stops.map((s, j) => (j === Number(i) ? { ...s, id } : s)));
        return;
      }
      case 'confirmSwap': {
        const data = current().data;
        if (JSON.stringify(stops) !== data.snapshot || calc(data.next).problems.length) {
          toast(t('行程有更新', 'Plan updated'));
          return;
        }
        stops = data.next;

        closeAll();
        refreshPlan();
        toast(t('行程已更新', 'Plan updated'), 'plan', t('查看行程', 'Review'));
        return;
      }
      case 'confirmReview':
        recheck();
        return;
      case 'revert':
        day = B.all[stops[0].id].date;

        closeAll();
        renderHeader();
        refreshPlan();
        return;
      case 'skip':
        applyPrefs(true);
        return;
      case 'applyPref':
        applyPrefs(false);
        return;
      case 'unpref':
        pref = emptyPref();
        order = 'default';
        refresh();
        return;
      case 'hide':
        hidden = [...new Set([...hidden, v])];
        closeAll();
        refresh();
        toast(t('已隐藏这家店', 'Venue hidden'), 'undo', t('撤销', 'Undo'), v);
        return;
      case 'restoreAll':
        hidden = [];
        refresh();
        return;
      case 'undo':
        hidden = hidden.filter((id) => id !== v);
        refresh();
        return;

      case 'clearSaved':
        confirmAction(
          t('清空收藏？', 'Clear saved venues?'),
          t('将移除本机全部收藏，保留当前行程。', 'Your plan will be kept.'),
          'doClearSaved'
        );
        return;
      case 'doClearSaved':
        saved = [];

        closeAll();
        refresh();
        return;
      case 'clearPlan':
        confirmAction(
          t('清空行程？', 'Clear plan?'),
          t('已选场所将从本次行程中移除。', 'Selected stops will be removed.'),
          'doClearPlan'
        );
        return;
      case 'doClearPlan':
        stops = [];
        closeAll();
        refreshPlan();
        return;

      case 'wipe':
        confirmAction(
          t('清除本机数据？', 'Clear device data?'),
          t('清除收藏、行程和偏好？', 'Remove saved venues, itinerary and preferences?'),
          'wipeNow'
        );
        return;
      case 'wipeNow':
        wipe();
        return;
    }
  });
  document.addEventListener('keydown', (e) => {
    if (
      e.key === '/' &&
      !sheet.open &&
      !e.altKey &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.target.matches('input,select,textarea') &&
      $('#search')
    ) {
      e.preventDefault();
      $('#search').focus();
    }
  });
  document.addEventListener('compositionstart', (e) => {
    if (e.target.id === 'search') {
      isTyping = true;
      clearTimeout(timer);
    }
  });
  document.addEventListener('compositionend', (e) => {
    if (e.target.id === 'search') {
      isTyping = false;
      draft = e.target.value;
      clearTimeout(timer);
      timer = setTimeout(searchNow, 250);
    }
  });
  document.addEventListener('submit', (e) => {
    if (e.target.id === 'lookup') {
      e.preventDefault();
      if (!isTyping) {
        searchNow();
        $('#search').blur();
        $('#results').scrollIntoView({ block: 'start' });
      }
    }
  });
  document.addEventListener('input', (e) => {
    const el = e.target,
      k = el.dataset.field;
    if (el.id === 'search') {
      draft = el.value;
      renderSearchAction();
      clearTimeout(timer);
      if (!isTyping && !e.isComposing) timer = setTimeout(searchNow, 250);
    } else if (k === 'walk' || k === 'budget') {
      cfg[k] = Number(el.value) * (k === 'budget' ? 100 : 1);
      updated = now();
      el.style.setProperty('--pct', ((el.value - el.min) / (el.max - el.min)) * 100 + '%');
      el.closest('.range').querySelector('output').textContent =
        k === 'budget' ? yuan(cfg.budget) : minutes(cfg.walk);
      renderList();
      renderNight();
      persist();
    }
  });
  document.addEventListener('change', (e) => {
    const el = e.target,
      k = el.dataset.field;
    if (!k) return;
    if (k === 'day') day = el.value;
    if (k === 'order') {
      order = el.value;
      const old = focusField();
      renderList();
      restoreAction(old);
      return;
    }
    if (k === 'start' || k === 'end') {
      if (!el.value) return refresh();
      const [h, m] = el.value.split(':').map(Number),
        value = h * 60 + m;
      cfg[k] = k === 'start' && value < 360 ? value + 1440 : value;
      cfg.end %= 1440;
      if (cfg.end < cfg.start) cfg.end += 1440;
    }
    updated = now();
    refresh();
  });
  function network() {
    offline = !navigator.onLine;
    if (current()?.type === 'pass' && offline) close();
    draw();
    if (sheet.open) paintModal(true);
  }
  window.addEventListener('offline', network);
  window.addEventListener('online', network);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (Player.current) Player.pause();
      updateSound();
    } else {
      const active = calc();
      if (stops.length && !fresh(updated)) {
        stops = [];
        pendingSwap = null;
        closeAll();
      }
      saved = saved.filter((s) => fresh(s.at));

      if (now() - last >= 1800000) {
        hidden = [];
        pref = emptyPref();
        order = 'default';
      }
      if (active.complete !== calc().complete || !sheet.open) refresh();
    }
  });

  try {
    history.scrollRestoration = 'manual';
    history.replaceState(null, '');
  } catch {}
  dock.addEventListener('input', (e) => {
    if (e.target.type === 'range') Player.seek(Number(e.target.value) / 1000);
  });
  document.addEventListener(
    'pointerdown',
    (ev) => {
      const k = ev.target.closest('[data-act=sound]')?.dataset.arg;
      if (k) Player.prepare(k);
    },
    { passive: true }
  );
  Player.connect(updateSound, tick, () => toast(t('这首歌没能加载', 'Track unavailable')));
  paintStreets();
  persist();
  draw();
  if (!navigator.connection?.saveData) {
    const warm = () => library.slice(0, 2).forEach((k) => Player.prepare(k));
    if ('requestIdleCallback' in window) requestIdleCallback(warm);
    else setTimeout(warm, 600);
  }
})();
