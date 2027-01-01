(function () {
  const ROWS = 11;
  const COLS = 24;
  let protocol = 'wt737/dh8d';

  function acceptsProtocol(fmcType) {
    return String(fmcType || '') === 'wt737/dh8d';
  }

  const app = document.querySelector('.app');
  const captUnit = document.getElementById('unit');
  const captBtn = document.getElementById('side-capt');
  const foBtn = document.getElementById('side-fo');
  const bothBtn = document.getElementById('side-both');
  const foUnit = captUnit.cloneNode(true);
  foUnit.id = 'unit-fo';
  foUnit.hidden = true;
  const foSide = foUnit.querySelector('.uns-side');
  if (foSide) foSide.remove();
  foUnit.querySelectorAll('[id]').forEach(function (el) { el.removeAttribute('id'); });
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
      const storedSide = localStorage.getItem('lim-dh8d-cdu-side') || '1';
      if (storedSide === 'both') both = true;
      else if (parseInt(storedSide, 10) === 2) side = 2;
    } catch (_) { /* ignore */ }
  }
  activeSide = side;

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

  function displayContent(col) {
    const raw = col && col.content != null ? col.content : ' ';
    const text = Array.isArray(raw) ? String(raw[0] == null ? ' ' : raw[0]) : String(raw);
    const chars = Array.from(text);
    const ch = chars.length ? chars[0] : ' ';
    // dh8d_cdu_state writes FMS arrows as { } ^ _. Older bridges already
    // turn { and } into left and right arrows before the hub sees them.
    if (ch === '{') return '\u2190';
    if (ch === '}') return '\u2192';
    if (ch === '^') return '\u2191';
    if (ch === '_') return '\u2193';
    return ch;
  }

  function paintScreen(unit, ctx, screen) {
    const lines = screen && screen.lines;
    const powered = !screen || screen.power !== false;
    ctx.screenEl.classList.toggle('off', !powered);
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

  function screenFor(which) {
    return which === 2 ? legacy.right : legacy.left;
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
    try { localStorage.setItem('lim-dh8d-cdu-side', both ? 'both' : String(side)); } catch (_) { /* ignore */ }
    repaint();
  }

  function applyUpdate(payload) {
    if (!payload || typeof payload !== 'object') return;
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
    const mapped = name === 'PREVPAGE' ? 'PREV' : name === 'NEXTPAGE' ? 'NEXT' : name === 'PWR_DIM' ? 'PWR' : name;
    socket.send('event:' + protocol + ':' + target + ':' + mapped);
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
      setTimeout(function () {
        if (socket && socket.readyState === WebSocket.OPEN && !legacy.left && !legacy.right) {
          socket.send('requestUpdate');
        }
      }, 400);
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

  function bindUnit(unit) {
    unit.querySelectorAll('[data-key]').forEach(function (btn) {
      const key = btn.getAttribute('data-key');
      let held = false;
      btn.addEventListener('pointerdown', function (ev) {
        if (ev.button != null && ev.button !== 0) return;
        if (typeof limPlayKeyDown === 'function') limPlayKeyDown();
        activeSide = panelSide(unit);
        held = true;
        try { btn.setPointerCapture(ev.pointerId); } catch (_) { /* ignore */ }
        btn.classList.add('down');
      });
      function release() {
        if (!held) return;
        held = false;
        if (typeof limPlayKeyUp === 'function') limPlayKeyUp();
        btn.classList.remove('down');
        sendEvent(key, panelSide(unit));
      }
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
    });
  }

  bindUnit(captUnit);
  bindUnit(foUnit);

  captBtn.addEventListener('click', function () { setSide(1); });
  foBtn.addEventListener('click', function () { setSide(2); });
  bothBtn.addEventListener('click', function () { setSide('both'); });
  setSide(both ? 'both' : side);

  function keyName(ev) {
    if (ev.key === 'Enter') return 'ENTER';
    if (ev.key === 'Backspace') return 'BACK';
    if (ev.key === 'PageUp') return 'PREVPAGE';
    if (ev.key === 'PageDown') return 'NEXTPAGE';
    if (ev.key.length === 1) {
      const ch = ev.key.toUpperCase();
      if (/^[A-Z0-9]$/.test(ch)) return ch;
      if (ch === '/') return 'SLASH';
      if (ch === '.') return 'DOT';
      if (ch === '-') return 'MINUS';
      if (ch === '+') return 'PLUSMINUS';
    }
    return '';
  }

  window.addEventListener('keydown', function (ev) {
    if (ev.repeat) return;
    const name = keyName(ev);
    if (!name) return;
    ev.preventDefault();
    sendEvent(name, both ? activeSide : side);
  });

  connect();
})();
