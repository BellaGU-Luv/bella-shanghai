/* One HTML audio element for licensed recordings. Switches are serialised by a request id. */
const Player = (() => {
  const media = new Audio();
  media.preload = 'none';
  media.setAttribute('playsinline', '');
  let id = null,
    source = null,
    order = [],
    generation = 0,
    desired = false,
    changed = () => {},
    tick = () => {},
    failed = () => {};
  const ready = new Map(),
    waiting = new Map();
  const local = (k) => window.BELLA_AUDIO?.[k] || './' + k + '.mp3';
  function prepare(k) {
    const key = String(k);
    if (!Tracks[key] || window.BELLA_AUDIO || location.protocol === 'file:') return local(key);
    if (ready.has(key)) return ready.get(key);
    if (waiting.has(key)) return waiting.get(key);
    // Some static servers do not offer range requests. A local blob is seekable on them as well.
    const task = fetch(local(key))
      .then(async (response) => {
        if (!response.ok) throw new Error('Audio request failed');
        const bytes = await response.arrayBuffer();
        const url = URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }));
        ready.set(key, url);
        if (ready.size > 6) {
          const old = Array.from(ready.keys()).find((k) => k !== source && k !== id && k !== key);
          if (old) {
            URL.revokeObjectURL(ready.get(old));
            ready.delete(old);
          }
        }
        return url;
      })
      .catch(() => local(key))
      .finally(() => waiting.delete(key));
    waiting.set(key, task);
    return task;
  }
  function pause() {
    desired = false;
    generation++;
    media.pause();
    changed();
  }
  function stop() {
    desired = false;
    generation++;
    id = null;
    source = null;
    media.pause();
    media.removeAttribute('src');
    media.load();
    changed();
  }
  async function start(key, queue) {
    key = String(key);
    const track = Tracks[key];
    if (!track) return;
    const serial = ++generation;
    if (queue?.length) order = queue.map(String);
    if (id !== key) {
      desired = false;
      media.pause();
      id = key;
    }
    desired = true;
    changed();
    tick();
    try {
      if (source !== key || media.error) {
        const prepared = prepare(key);
        const url = typeof prepared === 'string' ? prepared : await prepared;
        if (serial !== generation) return;
        source = key;
        media.src = url;
        if ('mediaSession' in navigator && typeof MediaMetadata !== 'undefined') {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: track.title,
            artist: track.artist,
            album: 'BELLA Selects',
          });
        }
      } else if (media.ended) {
        media.currentTime = 0;
      }
      await media.play();
      if (generation === serial) changed();
    } catch (e) {
      if (generation !== serial) return;
      desired = false;
      changed();
      failed(e);
    }
  }
  function toggle(k, queue) {
    if (id === String(k) && desired) pause();
    else start(k, queue);
  }
  function move(n) {
    if (order.length > 1) start(order[(order.indexOf(id) + n + order.length) % order.length]);
    else if (id) {
      media.currentTime = 0;
      start(id);
    }
  }
  function seek(f) {
    if (id === source && media.readyState && Number.isFinite(media.duration)) {
      media.currentTime = media.duration * Math.max(0, Math.min(1, f));
      tick();
    }
  }
  media.addEventListener('ended', () => {
    if (media.ended && source === id) {
      desired = false;
      changed();
      tick();
    }
  });
  media.addEventListener('playing', () => {
    if (!desired || id !== source) media.pause();
    else changed();
  });
  media.addEventListener('pause', () => {
    if (id === source && media.paused && desired && !media.ended && media.readyState >= 2) {
      desired = false;
      changed();
    }
  });
  ['timeupdate', 'loadedmetadata', 'seeking'].forEach((ev) => media.addEventListener(ev, () => tick()));
  return {
    toggle,
    stop,
    move,
    pause,
    seek,
    prepare,
    get current() {
      return desired ? id : null;
    },
    get track() {
      return id;
    },
    get time() {
      return source === id ? media.currentTime || 0 : 0;
    },
    get length() {
      return source === id && media.duration && Number.isFinite(media.duration) ? media.duration : 24;
    },
    get count() {
      return order.length;
    },
    connect(onChange, onTick, fail) {
      changed = onChange;
      tick = onTick;
      failed = fail;
    },
  };
})();
