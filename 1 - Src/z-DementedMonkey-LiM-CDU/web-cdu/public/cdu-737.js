(function () {
  const ROWS = 14;
  const COLS = 24;
  /** Native LiM 737, or any WinCtrl-ingested wt737/<planeTag> except uns1 / wt747. */
  let protocol = 'wt737';

  function acceptsProtocol(fmcType) {
    const t = String(fmcType || '');
    if (t === 'wt737') return true;
    if (t.indexOf('wt737/') !== 0) return false;
    if (t === 'wt737/wt747' || t === 'wt737/uns1' || t === 'wt737/atr' || t === 'wt737/pmdg737' || t === 'wt737/pmdg777' || t === 'wt737/ascrj' || t === 'wt737/bb757' || t === 'wt737/E550_MKP' || t === 'wt737/dh8d') return false;
    return true;
  }

  const app = document.querySelector('.app');
  const captUnit = document.getElementById('unit');
  const captBtn = document.getElementById('side-capt');
  const foBtn = document.getElementById('side-fo');
  const bothBtn = document.getElementById('side-both');
  const captPlate = captUnit.querySelector('.plate');

  const foUnit = captUnit.cloneNode(true);
  foUnit.id = 'unit-fo';
  foUnit.hidden = true;
  foUnit.querySelectorAll('[id]').forEach(function (el) { el.removeAttribute('id'); });
  const foSide = foUnit.querySelector('.side');
  if (foSide) foSide.remove();
  foUnit.querySelector('.plate').textContent = 'F/O';
  app.appendChild(foUnit);

  captUnit.setAttribute('data-panel', '1');
  foUnit.setAttribute('data-panel', '2');

  let both = false;
  let side = 1;
  let activeSide = 1;
  const screenQuery = /(?:\?|&)screen=(\w+)/.exec(window.location.search);
  if (screenQuery) {
    if (screenQuery[1] === '2') side = 2;
    else if (screenQuery[1] === 'both') both = true;
  } else {
    try {
      const storedSide = localStorage.getItem('lim737-cdu-side') || '1';
      if (storedSide === 'both') both = true;
      else if (parseInt(storedSide, 10) === 2) side = 2;
    } catch (_) { /* ignore */ }
  }
  activeSide = side;

  const byCdu = Object.create(null);
  const seenCdu = Object.create(null);
  const legacy = { left: null, right: null };

  function buildScreen(screenEl) {
    const letterEls = [];
    const rowEls = [];
    for (let r = 0; r < ROWS; r++) {
      const row = document.createElement('div');
      row.className = 'fmc-row d-text';
      const rowLetters = [];
      for (let c = 0; c < COLS; c++) {
        const cell = document.createElement('div');
        cell.className = 'fmc-letter';
        cell.textContent = ' ';
        row.appendChild(cell);
        rowLetters.push(cell);
      }
      screenEl.appendChild(row);
      rowEls.push(row);
      letterEls.push(rowLetters);
    }
    return { screenEl: screenEl, letterEls: letterEls, rowEls: rowEls };
  }

  const captCtx = buildScreen(captUnit.querySelector('.screen'));
  const foCtx = buildScreen(foUnit.querySelector('.screen'));

  const WS_PORT = Number(window.LIM_WS_PORT) || 8088;

  function wsUrl() {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = location.hostname || '127.0.0.1';
    return proto + '//' + host + ':' + WS_PORT;
  }

  let socket = null;
  let backoff = 500;

  function setStatus(connected) {
    document.querySelectorAll('.status').forEach(function (el) {
      el.textContent = connected ? '' : 'NO LINK';
      el.classList.toggle('connected', connected);
      el.classList.toggle('disconnected', !connected);
    });
  }

  function cduIdFor(which) {
    if (which === 2) {
      if (seenCdu[2]) return 2;
      if (seenCdu[0] && seenCdu[1]) return 1;
      return 2;
    }
    if (seenCdu[2] || (seenCdu[1] && !seenCdu[0])) return 1;
    if (seenCdu[0]) return 0;
    return 1;
  }

  function screenFor(which) {
    const tagged = byCdu[cduIdFor(which)];
    if (tagged) return tagged;
    return which === 2 ? legacy.right : legacy.left;
  }

  function displayContent(col) {
    const raw = col && col.content != null ? col.content : ' ';
    const text = Array.isArray(raw) ? String(raw[0] == null ? ' ' : raw[0]) : String(raw);
    const chars = Array.from(text);
    return chars.length ? chars[0] : ' ';
  }

  function execLit() {
    const screens = [];
    Object.keys(byCdu).forEach(function (id) { screens.push(byCdu[id]); });
    if (legacy.left) screens.push(legacy.left);
    if (legacy.right) screens.push(legacy.right);
    return screens.some(function (screen) { return !!(screen && screen.exec); });
  }

  function paintScreen(unit, ctx, screen) {
    const lines = screen && screen.lines;
    const powered = !screen || screen.power !== false;
    ctx.screenEl.classList.toggle('off', !powered);
    const execKey = unit.querySelector('[data-key="EXEC"]');
    if (execKey) execKey.classList.toggle('lit', execLit());
    ['dspy', 'fail', 'msg', 'ofst'].forEach(function (name) {
      const el = unit.querySelector('[data-ann="' + name + '"]');
      if (el) el.classList.toggle('lit', !!(screen && screen[name]));
    });
    if (!Array.isArray(lines)) return;
    for (let r = 0; r < ROWS; r++) {
      const line = lines[r] || { rowStyle: 'fmc-row d-text', cols: [] };
      const rowStyle = String(line.rowStyle || 'fmc-row d-text').trim() || 'fmc-row d-text';
      if (ctx.rowEls[r].className !== rowStyle) ctx.rowEls[r].className = rowStyle;
      const cols = line.cols || [];
      for (let c = 0; c < COLS; c++) {
        const src = cols[c] || { content: ' ', styles: '' };
        const el = ctx.letterEls[r][c];
        const next = displayContent(src);
        if (el.textContent !== next) el.textContent = next;
        const cls = ('fmc-letter ' + (src.styles || '')).trim();
        if (el.className !== cls) el.className = cls;
      }
    }
  }

  function repaint() {
    if (both) {
      const left = screenFor(1);
      const right = screenFor(2);
      if (left) paintScreen(captUnit, captCtx, left);
      if (right) paintScreen(foUnit, foCtx, right);
      return;
    }
    const screen = screenFor(side);
    if (screen) paintScreen(captUnit, captCtx, screen);
  }

  function setSide(next) {
    both = next === 'both';
    if (!both) side = next === 2 ? 2 : 1;
    activeSide = both ? activeSide : side;
    if (both && activeSide !== 1 && activeSide !== 2) activeSide = 1;
    captBtn.classList.toggle('on', !both && side === 1);
    foBtn.classList.toggle('on', !both && side === 2);
    bothBtn.classList.toggle('on', both);
    app.classList.toggle('both', both);
    foUnit.hidden = !both;
    if (captPlate) captPlate.textContent = both ? 'CAPT' : (protocol === 'wt737/ifly737' ? 'iFly 737 CDU' : '737 CDU');
    try { localStorage.setItem('lim737-cdu-side', both ? 'both' : String(side)); } catch (_) { /* ignore */ }
    repaint();
  }

  function applyUpdate(payload) {
    if (!payload || typeof payload !== 'object') return;
    const id = payload.cdu != null && payload.cdu !== '' ? Number(payload.cdu) : NaN;
    if (!isNaN(id) && payload.screen) {
      byCdu[id] = payload.screen;
      seenCdu[id] = true;
      setStatus(true);
      if (both) {
        if (id === cduIdFor(1)) paintScreen(captUnit, captCtx, payload.screen);
        if (id === cduIdFor(2)) paintScreen(foUnit, foCtx, payload.screen);
      } else if (id === cduIdFor(side)) {
        paintScreen(captUnit, captCtx, payload.screen);
      }
      return;
    }
    if (payload.left) legacy.left = payload.left;
    if (payload.right) legacy.right = payload.right;
    if (both) {
      if (payload.left) paintScreen(captUnit, captCtx, payload.left);
      if (payload.right) paintScreen(foUnit, foCtx, payload.right);
    } else {
      const screen = side === 2 ? payload.right : payload.left;
      if (screen) paintScreen(captUnit, captCtx, screen);
    }
    setStatus(true);
  }

  function panelSide(unit) {
    if (!both) return side;
    return unit && unit.getAttribute('data-panel') === '2' ? 2 : 1;
  }

  function sendEvent(name, which) {
    const target = which || activeSide;
    if (!socket || socket.readyState !== WebSocket.OPEN || !name) return;
    socket.send('event:' + protocol + ':' + target + ':' + name);
  }

  function flash(key, unit) {
    const root = unit || (both && activeSide === 2 ? foUnit : captUnit);
    const btn = root.querySelector('[data-key="' + key + '"]');
    if (!btn) return;
    btn.classList.add('down');
    setTimeout(function () { btn.classList.remove('down'); }, 90);
  }

  function connect() {
    try {
      socket = new WebSocket(wsUrl());
    } catch (_) {
      schedule();
      return;
    }

    socket.onopen = function () {
      backoff = 500;
      socket.send('requestUpdate');
      setStatus(false);
    };

    socket.onmessage = function (ev) {
      const raw = String(ev.data || '');
      if (typeof LIM_maybeRedirect === 'function' &&
          LIM_maybeRedirect(raw, { screen: both ? 'both' : String(side) })) {
        return;
      }
      if (raw.indexOf('update:') !== 0) return;
      const colon = raw.indexOf(':', 7);
      if (colon < 0) return;
      const fmcType = raw.slice(7, colon);
      if (!acceptsProtocol(fmcType)) return;
      protocol = fmcType;
      if (captPlate && !both) captPlate.textContent = protocol === 'wt737/ifly737' ? 'iFly 737 CDU' : '737 CDU';
      try {
        applyUpdate(JSON.parse(raw.slice(colon + 1)));
      } catch (_) { /* ignore */ }
    };

    socket.onclose = function () {
      setStatus(false);
      schedule();
    };
  }

  function schedule() {
    const delay = backoff;
    backoff = Math.min(4000, backoff * 1.5);
    setTimeout(connect, delay);
  }

  function applyBrt(screenEl, input, value) {
    const n = Math.max(35, Math.min(140, Number(value) || 100));
    if (screenEl) screenEl.style.filter = 'brightness(' + (n / 100) + ')';
    if (input && String(input.value) !== String(n)) input.value = String(n);
    try { localStorage.setItem('lim737-cdu-brt', String(n)); } catch (_) { /* ignore */ }
  }

  let storedBrt = null;
  try { storedBrt = localStorage.getItem('lim737-cdu-brt'); } catch (_) { /* ignore */ }

  function bindUnit(unit, ctx) {
    const brtInput = unit.querySelector('input[type="range"]');
    if (storedBrt) applyBrt(ctx.screenEl, brtInput, storedBrt);
    if (brtInput) {
      brtInput.addEventListener('input', function () {
        applyBrt(ctx.screenEl, brtInput, brtInput.value);
      });
    }

    unit.querySelectorAll('[data-key]').forEach(function (btn) {
      const key = btn.getAttribute('data-key');
      let held = false;
      let clrTimer = null;
      let clrLong = false;
      btn.addEventListener('pointerdown', function (ev) {
        if (ev.button != null && ev.button !== 0) return;
        limPlayKeyDown();
        activeSide = panelSide(unit);
        held = true;
        try { btn.setPointerCapture(ev.pointerId); } catch (_) { /* ignore */ }
        btn.classList.add('down');
        if (key === 'CLR') {
          clrLong = false;
          clrTimer = setTimeout(function () {
            clrTimer = null;
            clrLong = true;
            sendEvent('CLR_Long', panelSide(unit));
          }, 550);
        }
      });
      function release() {
        if (!held) return;
        held = false;
        limPlayKeyUp();
        btn.classList.remove('down');
        if (key === 'CLR') {
          if (clrTimer) {
            clearTimeout(clrTimer);
            clrTimer = null;
            if (!clrLong) sendEvent('CLR', panelSide(unit));
          }
          clrLong = false;
          return;
        }
        sendEvent(key, panelSide(unit));
      }
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
    });
  }

  bindUnit(captUnit, captCtx);
  bindUnit(foUnit, foCtx);

  captBtn.addEventListener('click', function () { setSide(1); });
  foBtn.addEventListener('click', function () { setSide(2); });
  bothBtn.addEventListener('click', function () { setSide('both'); });
  setSide(both ? 'both' : side);

  let backspaceTimer = null;
  let backspaceLong = false;
  const heldKeys = Object.create(null);

  function keyName(ev) {
    if (ev.key === 'Enter') return 'ENTER';
    if (ev.key === 'Backspace') return 'CLR';
    if (ev.key === 'Delete') return 'DEL';
    if (ev.key === 'PageUp') return 'PREVPAGE';
    if (ev.key === 'PageDown') return 'NEXTPAGE';
    if (ev.key === ' ') return 'SP';
    if (ev.key.length === 1) {
      const ch = ev.key.toUpperCase();
      if (/^[A-Z0-9]$/.test(ch)) return ch;
      if (ch === '/') return 'DIV';
      if (ch === '.') return 'DOT';
      if (ch === '+' || ch === '-') return 'PLUSMINUS';
    }
    return '';
  }

  window.addEventListener('keydown', function (ev) {
    if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA')) return;
    if (ev.repeat && ev.key !== 'Backspace') return;
    const which = both ? activeSide : side;
    const name = keyName(ev);
    if (!name) return;
    ev.preventDefault();

    if (name === 'CLR') {
      if (!ev.repeat && !backspaceTimer) {
        limPlayKeyDown();
        heldKeys.CLR = true;
        backspaceLong = false;
        backspaceTimer = setTimeout(function () {
          backspaceTimer = null;
          backspaceLong = true;
          sendEvent('CLR_Long', both ? activeSide : side);
          flash('CLR');
        }, 550);
      }
      return;
    }

    if (heldKeys[name]) return;
    heldKeys[name] = true;
    limPlayKeyDown();
    flash(name);
  });

  window.addEventListener('keyup', function (ev) {
    const name = keyName(ev);
    if (!name) return;
    if (name === 'CLR') {
      if (!heldKeys.CLR) return;
      delete heldKeys.CLR;
      limPlayKeyUp();
      if (backspaceTimer) {
        clearTimeout(backspaceTimer);
        backspaceTimer = null;
        if (!backspaceLong) {
          sendEvent('CLR', both ? activeSide : side);
          flash('CLR');
        }
      }
      backspaceLong = false;
      return;
    }
    if (!heldKeys[name]) return;
    delete heldKeys[name];
    limPlayKeyUp();
    sendEvent(name, both ? activeSide : side);
  });

  connect();
})();
