/* Wish Lantern Sky 2027 — shared data, sky rendering, state and ambient sound */
(function (global) {
  'use strict';

  var STORE_WISHES = 'wishLanternSky.wishes.v1';
  var STORE_LOVES = 'wishLanternSky.loves.v1';
  var STORE_SOUND = 'wishLanternSky.sound.v1';
  var BASE_WISH_COUNT = 14829;
  var SVG_NS = 'http://www.w3.org/2000/svg';

  /* Shared wish store: server API when served over http(s), localStorage fallback */
  var wishesCache = null;
  var apiAvailable = /^https?:$/.test(global.location ? global.location.protocol : '');

  function apiFetch(url, options) {
    return global.fetch(url, options).then(function (res) {
      if (!res.ok) throw new Error('api ' + res.status);
      return res.json();
    });
  }

  function postWishRemote(wish) {
    return apiFetch('/api/wishes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(wish)
    });
  }

  /* One-time migration: push wishes saved in this browser up to the shared store */
  function migrateLocalWishes(remoteIds) {
    var local = readJSON(STORE_WISHES, []);
    if (!Array.isArray(local) || !local.length) return Promise.resolve([]);
    var missing = local.filter(function (w) {
      return w && w.id && remoteIds.indexOf(w.id) === -1;
    });
    return Promise.all(missing.map(function (w) {
      return postWishRemote({
        id: w.id,
        wish: w.wish,
        author: w.author,
        category: w.category,
        color: w.color,
        shape: w.shape
      }).catch(function () { return null; });
    })).then(function (results) {
      return results.filter(Boolean);
    });
  }

  var palettes = {
    amber: { label: 'Warm Amber', top: '#C28413', mid: '#F5B041', bot: '#FFEEDC', aura: '#F5B041', fill: '#F5B041', rim: '#FFD193' },
    gold: { label: 'Champagne Gold', top: '#AD8B5C', mid: '#FFD193', bot: '#FFFBFF', aura: '#FFD193', fill: '#FFD193', rim: '#FFEEDC' },
    ember: { label: 'Sunset Ember', top: '#93000A', mid: '#E19E30', bot: '#FFD193', aura: '#E19E30', fill: '#E19E30', rim: '#FFD193' },
    starlight: { label: 'Starlight Blue', top: '#004C6D', mid: '#56B4EC', bot: '#E5F2FF', aura: '#B2DEFF', fill: '#B2DEFF', rim: '#E5F2FF' }
  };

  var shapes = {
    classic: {
      label: 'Classic',
      d: 'M18 16C18 10.5 24.3 7 32 7C39.7 7 46 10.5 46 16L50 54C50 60 41.9 65 32 65C22.1 65 14 60 14 54L18 16Z',
      ribs: 'M24 8.5C24 8.5 22 36 22 63M40 8.5C40 8.5 42 36 42 63'
    },
    round: {
      label: 'Round',
      d: 'M32 8C44.2 8 54 22 54 38C54 54 44.2 66 32 66C19.8 66 10 54 10 38C10 22 19.8 8 32 8Z',
      ribs: 'M22 12C16 26 16 50 22 62M42 12C48 26 48 50 42 62'
    },
    lotus: {
      label: 'Lotus',
      d: 'M32 6L50 22L45 54C45 61 39.2 66 32 66C24.8 66 19 61 19 54L14 22L32 6Z',
      ribs: 'M32 8L32 64M22 23L28 62M42 23L36 62'
    }
  };

  /* Curated sky positions: depth, slot class and responsive visibility */
  var SLOTS = [
    { pos: 'sky-slot sky-slot-0', depth: 'far' },
    { pos: 'sky-slot sky-slot-1', depth: 'far' },
    { pos: 'sky-slot sky-slot-2', depth: 'mid' },
    { pos: 'sky-slot sky-slot-3', depth: 'mid' },
    { pos: 'sky-slot sky-slot-4', depth: 'far' },
    { pos: 'sky-slot sky-slot-5', depth: 'far' },
    { pos: 'sky-slot sky-slot-6', depth: 'far' },
    { pos: 'sky-slot sky-slot-7', depth: 'near' },
    { pos: 'sky-slot sky-slot-8', depth: 'near' },
    { pos: 'sky-slot sky-slot-9', depth: 'mid' },
    { pos: 'sky-slot sky-slot-10', depth: 'mid' },
    { pos: 'sky-slot sky-slot-11', depth: 'near' },
    { pos: 'sky-slot sky-slot-12', depth: 'near' },
    { pos: 'sky-slot sky-slot-13', depth: 'mid' },
    { pos: 'sky-slot sky-slot-14', depth: 'mid' },
    { pos: 'sky-slot sky-slot-15', depth: 'far' },
    { pos: 'sky-slot sky-slot-16', depth: 'far' },
    { pos: 'sky-slot sky-slot-17', depth: 'far' }
  ];

  /* Featured wishes that glow in the shared midnight sky */
  var FEATURED_WISHES = [
    { id: '0', author: 'Elena, Lisbon', category: 'Peace', color: 'amber', shape: 'classic', loves: 48,
      wish: 'May 2027 bring quiet mornings, unhurried conversations, and peace in every corner of the world.' },
    { id: '1', author: 'Sora, Seoul', category: 'Family', color: 'gold', shape: 'round', loves: 73,
      wish: 'Wishing my parents gentle days, good health, and many more dinners filled with laughter around our table.' },
    { id: '2', author: 'Maya, Toronto', category: 'Health', color: 'ember', shape: 'classic', loves: 31,
      wish: 'Strength for every morning run, deeper rest at night, and healing for everyone recovering this year.' },
    { id: '3', author: 'Kenji, Kyoto', category: 'Career', color: 'amber', shape: 'lotus', loves: 54,
      wish: 'Courage to launch the studio I have sketched for three years and collaborate with kind, curious people.' },
    { id: '4', author: 'Anonymous', category: 'Peace', color: 'starlight', shape: 'round', loves: 62,
      wish: 'Letting go of old worries so 2027 feels lighter, slower, and full of small everyday wonders.' },
    { id: '5', author: 'Mateo, Buenos Aires', category: 'Family', color: 'gold', shape: 'classic', loves: 91,
      wish: 'Welcoming our first baby this spring and building a home full of warmth, music, and patience.' },
    { id: '6', author: 'Nadia, Cairo', category: 'Health', color: 'ember', shape: 'lotus', loves: 39,
      wish: 'Clearer minds, gentle self-compassion, and good health for all healthcare workers tonight.' },
    { id: '7', author: 'Liam, Dublin', category: 'Career', color: 'amber', shape: 'classic', loves: 27,
      wish: 'Finishing my degree this autumn and finding work that leaves the world a little kinder.' },
    { id: '8', author: 'Priya, Mumbai', category: 'Peace', color: 'gold', shape: 'lotus', loves: 58,
      wish: 'May our cities breathe a little easier and every stranger pass along a small kindness.' },
    { id: '9', author: 'Hana, Prague', category: 'Health', color: 'starlight', shape: 'classic', loves: 44,
      wish: 'For quiet nights, steady breaths, and the patience to take good care of myself.' },
    { id: '10', author: 'Owen, Melbourne', category: 'Family', color: 'amber', shape: 'round', loves: 66,
      wish: 'One more summer road trip with everyone in the same car and nowhere we have to be.' },
    { id: '11', author: 'Amara, Lagos', category: 'Career', color: 'ember', shape: 'classic', loves: 82,
      wish: 'To turn the little idea I keep sketching into something that gives others a chance.' },
    { id: '12', author: 'Sofia, Madrid', category: 'Peace', color: 'gold', shape: 'round', loves: 35,
      wish: 'More slow afternoons with old friends and fewer screens between us.' },
    { id: '13', author: 'Jonas, Bergen', category: 'Health', color: 'amber', shape: 'lotus', loves: 29,
      wish: 'A year of deep sleep, warm meals, and long walks under northern skies.' },
    { id: '14', author: 'Chloe, Nairobi', category: 'Career', color: 'starlight', shape: 'lotus', loves: 51,
      wish: 'Trusting my own voice enough to begin before I feel completely ready.' },
    { id: '15', author: 'Mei, Taipei', category: 'Family', color: 'ember', shape: 'classic', loves: 77,
      wish: 'Grandma healthy and laughing at her own jokes for many more years to come.' },
    { id: '16', author: 'Anonymous', category: 'Peace', color: 'amber', shape: 'round', loves: 43,
      wish: 'May 2027 find me braver than I was yesterday and gentler with myself along the way.' },
    { id: '17', author: 'Luca, Milan', category: 'Career', color: 'gold', shape: 'classic', loves: 37,
      wish: 'To build a small workshop where craft and friendship share the same table.' }
  ];

  function readJSON(key, fallback) {
    try {
      var raw = global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      // Ignore storage errors (private mode / disabled storage)
    }
  }

  function getWishes() {
    if (wishesCache) return wishesCache;
    var wishes = readJSON(STORE_WISHES, []);
    return Array.isArray(wishes) ? wishes : [];
  }

  function addWish(wish) {
    var item = {
      id: 'user-' + Date.now() + '-' + Math.floor(Math.random() * 10000),
      wish: String(wish.wish || '').trim().slice(0, 180),
      author: String(wish.author || 'Anonymous').trim().slice(0, 40) || 'Anonymous',
      category: wish.category || 'Peace',
      color: palettes[wish.color] ? wish.color : 'amber',
      shape: shapes[wish.shape] ? wish.shape : 'classic',
      loves: 0,
      createdAt: new Date().toISOString()
    };
    wishesCache = getWishes();
    wishesCache.unshift(item);
    wishesCache = wishesCache.slice(0, 500);

    if (apiAvailable) {
      postWishRemote(item).catch(function () {
        writeJSON(STORE_WISHES, wishesCache.slice(0, 40));
      });
    } else {
      writeJSON(STORE_WISHES, wishesCache.slice(0, 40));
    }
    return item;
  }

  /* Load shared wishes, migrate any local-only wishes, then start ambient sound */
  function init() {
    var ready;
    if (apiAvailable) {
      ready = apiFetch('/api/wishes').then(function (list) {
        wishesCache = Array.isArray(list) ? list : [];
        var remoteIds = wishesCache.map(function (w) { return w.id; });
        return migrateLocalWishes(remoteIds).then(function (migrated) {
          if (migrated.length) {
            wishesCache = migrated.concat(wishesCache).slice(0, 500);
          }
          return wishesCache;
        });
      }).catch(function () {
        wishesCache = getWishes();
        return wishesCache;
      });
    } else {
      ready = Promise.resolve(getWishes());
    }
    return ready.then(function (wishes) {
      wishesCache = wishes || [];
      sound.init();
      return wishesCache;
    });
  }

  function getWishById(id) {
    return FEATURED_WISHES.find(function (w) { return w.id === id; }) ||
      getWishes().find(function (w) { return w.id === id; }) || null;
  }

  function getAllWishes() {
    return getWishes().concat(FEATURED_WISHES);
  }

  function getLoves() {
    var loves = readJSON(STORE_LOVES, {});
    return loves && typeof loves === 'object' ? loves : {};
  }

  function isLoved(id) {
    return !!getLoves()[id];
  }

  function toggleLove(id) {
    var loves = getLoves();
    loves[id] = !loves[id];
    writeJSON(STORE_LOVES, loves);
    return loves[id];
  }

  function getWishCount() {
    return BASE_WISH_COUNT + getWishes().length;
  }

  function svgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs || {}).forEach(function (key) {
      el.setAttribute(key, String(attrs[key]));
    });
    return el;
  }

  function buildLantern(wish, slot, index) {
    var palette = palettes[wish.color] || palettes.amber;
    var shape = shapes[wish.shape] || shapes.classic;
    var isUserWish = String(wish.id).indexOf('user-') === 0;
    var displayAuthor = isUserWish ? wish.author : 'Shared wish';
    var safeId = String(wish.id).replace(/[^a-zA-Z0-9_-]/g, '') + '-' + index;
    var sizes = { far: 30, mid: 44, near: 62 };
    var size = sizes[slot.depth] || 44;
    if (slot.depth !== 'far') size += (index % 3) * 3;

    var svg = svgEl('svg', {
      width: size,
      height: Math.round(size * 86 / 64),
      viewBox: '0 0 64 86',
      fill: 'none',
      xmlns: SVG_NS,
      class: 'lantern-art',
      'aria-hidden': 'true'
    });

    var defs = svgEl('defs', {});
    var auraGrad = svgEl('radialGradient', { id: 'aura-' + safeId });
    auraGrad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': palette.aura, 'stop-opacity': '0.36' }));
    auraGrad.appendChild(svgEl('stop', { offset: '65%', 'stop-color': palette.aura, 'stop-opacity': '0.12' }));
    auraGrad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': palette.aura, 'stop-opacity': '0' }));

    var bodyGrad = svgEl('linearGradient', { id: 'grad-' + safeId, x1: '32', y1: '7', x2: '32', y2: '66', gradientUnits: 'userSpaceOnUse' });
    bodyGrad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': palette.top }));
    bodyGrad.appendChild(svgEl('stop', { offset: '0.55', 'stop-color': palette.mid }));
    bodyGrad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': palette.bot }));
    defs.appendChild(auraGrad);
    defs.appendChild(bodyGrad);
    svg.appendChild(defs);

    svg.appendChild(svgEl('ellipse', { class: 'lantern-aura', cx: '32', cy: '38', rx: '32', ry: '40', fill: 'url(#aura-' + safeId + ')' }));
    svg.appendChild(svgEl('path', { d: shape.d, fill: 'url(#grad-' + safeId + ')' }));
    if (shape.ribs) {
      svg.appendChild(svgEl('path', { d: shape.ribs, stroke: '#694500', 'stroke-opacity': '0.22', 'stroke-width': '1', fill: 'none' }));
    }
    svg.appendChild(svgEl('ellipse', { cx: '32', cy: '61.5', rx: '11', ry: '3.2', stroke: '#694500', 'stroke-width': '1.2', fill: palette.rim }));
    svg.appendChild(svgEl('ellipse', { class: 'lantern-flame', cx: '32', cy: '55', rx: '4.2', ry: '7', fill: '#FFF8F4' }));

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sky-lantern ' + slot.pos + ' depth-' + slot.depth +
      ' ' + (index % 2 === 0 ? 'lantern-float-slow' : 'lantern-float-med');
    btn.style.animationDelay = '-' + ((index * 1.37) % 9).toFixed(2) + 's';
    btn.setAttribute('data-lantern-id', String(wish.id));
    btn.setAttribute('data-category', wish.category);
    btn.setAttribute('data-author', displayAuthor);
    btn.setAttribute('data-wish', wish.wish);
    btn.setAttribute('data-loves', String(wish.loves || 0));
    btn.setAttribute('aria-label', 'Read ' + wish.category + ' wish from ' + displayAuthor);
    btn.setAttribute('title', displayAuthor + ' · ' + wish.category);
    btn.appendChild(svg);

    if (isUserWish) {
      var tip = document.createElement('span');
      tip.className = 'lantern-tip';
      tip.setAttribute('aria-hidden', 'true');
      tip.setAttribute('data-category', wish.category);
      tip.textContent = wish.author;
      btn.appendChild(tip);
    }

    var cat = document.createElement('span');
    cat.className = 'lantern-cat';
    cat.setAttribute('aria-hidden', 'true');
    cat.textContent = wish.category;
    btn.appendChild(cat);

    return btn;
  }

  /* Render every wish as a clickable lantern in the given sky layer */
  function renderSky(container) {
    if (!container) return [];
    container.textContent = '';
    var wishes = getAllWishes().slice(0, SLOTS.length);
    var buttons = wishes.map(function (wish, index) {
      var btn = buildLantern(wish, SLOTS[index], index);
      container.appendChild(btn);
      return btn;
    });
    return buttons;
  }

  /* Spawn an animated rising lantern for a newly released wish */
  function spawnRisingLantern(container, color, shapeName) {
    if (!container) return null;
    var palette = palettes[color] || palettes.amber;
    var shape = shapes[shapeName] || shapes.classic;
    var el = document.createElement('div');
    el.className = 'lantern-rising';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML =
      '<svg width="58" height="78" viewBox="0 0 64 86" fill="none" xmlns="http://www.w3.org/2000/svg" class="rising-lantern-svg">' +
      '<ellipse cx="32" cy="38" rx="32" ry="40" fill="' + palette.aura + '" fill-opacity="0.28"/>' +
      '<path d="' + shape.d + '" fill="' + palette.mid + '"/>' +
      '<ellipse cx="32" cy="61.5" rx="11" ry="3.2" fill="' + palette.rim + '"/>' +
      '<ellipse class="lantern-flame" cx="32" cy="55" rx="4.5" ry="7.5" fill="#FFF8F4"/>' +
      '</svg>';
    container.appendChild(el);
    setTimeout(function () { el.remove(); }, 19000);
    return el;
  }

  /* Shared ambient night-sky pad via Web Audio */
  var sound = (function () {
    var ctx = null;
    var master = null;
    var oscillators = [];
    var on = false;

    function start() {
      var Ctx = global.AudioContext || global.webkitAudioContext;
      if (!Ctx) return;
      if (!ctx) {
        ctx = new Ctx();
        master = ctx.createGain();
        master.gain.setValueAtTime(0, ctx.currentTime);
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();

      if (!oscillators.length) {
        [220, 329.63, 440].forEach(function (freq, i) {
          var osc = ctx.createOscillator();
          var gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, ctx.currentTime);
          gain.gain.setValueAtTime(i === 0 ? 0.4 : 0.18, ctx.currentTime);
          osc.connect(gain);
          gain.connect(master);
          osc.start();
          oscillators.push(osc);
        });
      }
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0.035, ctx.currentTime, 0.4);
    }

    function stop() {
      if (!ctx || !master) return;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
    }

    function set(enabled) {
      on = !!enabled;
      try {
        if (on) start(); else stop();
      } catch (e) {
        on = false;
      }
      try { global.sessionStorage.setItem(STORE_SOUND, on ? '1' : '0'); } catch (e) {}
      document.querySelectorAll('#sound-toggle').forEach(function (btn) {
        btn.setAttribute('aria-pressed', String(on));
      });
      return on;
    }

    function toggle() {
      return set(!on);
    }

    function init() {
      var remembered = false;
      try { remembered = global.sessionStorage.getItem(STORE_SOUND) === '1'; } catch (e) {}
      set(remembered);
      document.querySelectorAll('#sound-toggle').forEach(function (btn) {
        btn.addEventListener('click', toggle);
      });
    }

    return { init: init, set: set, toggle: toggle, isOn: function () { return on; } };
  })();

  global.WishSky = {
    palettes: palettes,
    shapes: shapes,
    featuredWishes: FEATURED_WISHES,
    slotCount: SLOTS.length,
    baseWishCount: BASE_WISH_COUNT,
    getWishes: getWishes,
    addWish: addWish,
    getWishById: getWishById,
    getAllWishes: getAllWishes,
    isLoved: isLoved,
    toggleLove: toggleLove,
    getWishCount: getWishCount,
    init: init,
    renderSky: renderSky,
    spawnRisingLantern: spawnRisingLantern,
    sound: sound
  };
})(window);
