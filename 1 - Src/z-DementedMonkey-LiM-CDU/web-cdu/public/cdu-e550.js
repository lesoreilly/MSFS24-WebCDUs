(function () {
  const PROTOCOL = 'wt737/E550_MKP';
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
  foUnit.querySelector('.plate').textContent = 'MKP R';
  app.appendChild(foUnit);

  captUnit.setAttribute('data-panel', '1');
  foUnit.setAttribute('data-panel', '2');

  let both = false;
  let side = 1;
  const screenQuery = /(?:\?|&)screen=(\w+)/.exec(window.location.search);
  if (screenQuery) {
    if (screenQuery[1] === '2' || screenQuery[1] === 'right') side = 2;
    else if (screenQuery[1] === 'both') both = true;
  }

  const pads = { 1: { text: '', keyboard: false, power: true }, 2: { text: '', keyboard: false, power: true } };
  const WS_PORT = Number(window.LIM_WS_PORT) || 8088;
  let socket = null;
  let backoff = 500;

  function wsUrl() {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    return proto + '//' + (location.hostname || '127.0.0.1') + ':' + WS_PORT;
  }

  function setStatus(on) {
    document.querySelectorAll('.status').forEach(function (el) {
      el.textContent = on ? '' : 'NO LINK';
      el.classList.toggle('disconnected', !on);
    });
  }

  function unitFor(which) {
    return which === 2 ? foUnit : captUnit;
  }

  function paintPad(which) {
    const pad = pads[which] || { text: '', power: true };
    const el = unitFor(which).querySelector('.scratch');
    if (!el) return;
    el.textContent = pad.text || '';
    el.classList.toggle('off', pad.power === false);
    const lamp = unitFor(which).querySelector('.exec-lamp');
    if (lamp) lamp.classList.toggle('on', !!pad.exec);
  }

  function repaint() {
    paintPad(1);
    paintPad(2);
  }

  function textOf(screen) {
    const lines = screen && screen.lines;
    if (!Array.isArray(lines) || !lines.length) return '';
    const cols = (lines[lines.length - 1] && lines[lines.length - 1].cols) || [];
    return cols.map(function (col) {
      const raw = col && col.content != null ? col.content : ' ';
      return Array.isArray(raw) ? String(raw[0] == null ? ' ' : raw[0]) : String(raw);
    }).join('').replace(/\s+$/g, '');
  }

  function applySide(which, block, screen) {
    const text = block && block.text != null ? String(block.text) : textOf(screen);
    pads[which] = {
      text: text,
      keyboard: !!(block && block.keyboard) || !!(screen && screen.keyboard),
      power: !screen || screen.power !== false,
      exec: !!((block && block.exec) || (screen && screen.exec))
    };
  }

  function applyUpdate(payload) {
    if (!payload || typeof payload !== 'object') return;
    const scratch = payload.scratchpad || {};
    applySide(1, scratch.left, payload.left);
    applySide(2, scratch.right, payload.right);
    repaint();
    setStatus(true);
  }

  function setSide(next) {
    both = next === 'both';
    if (!both) side = next === 2 ? 2 : 1;
    captBtn.classList.toggle('on', !both && side === 1);
    foBtn.classList.toggle('on', !both && side === 2);
    bothBtn.classList.toggle('on', both);
    foUnit.hidden = !both;
    app.classList.toggle('both', both);
    if (captPlate) captPlate.textContent = both ? 'MKP L' : (side === 2 ? 'MKP R' : 'E550 MKP');
    repaint();
  }

  function targetFor(unit) {
    if (!both) return side;
    return unit && unit.getAttribute('data-panel') === '2' ? 2 : 1;
  }

  function sendEvent(name, which) {
    if (!socket || socket.readyState !== WebSocket.OPEN || !name) return;
    socket.send('event:' + PROTOCOL + ':' + which + ':' + name);
  }

  function playDown() { if (typeof limPlayKeyDown === 'function') limPlayKeyDown(); }
  function playUp() { if (typeof limPlayKeyUp === 'function') limPlayKeyUp(); }

  function bindUnit(unit) {
    unit.querySelectorAll('[data-key]').forEach(function (btn) {
      const key = btn.getAttribute('data-key');
      const hold = btn.getAttribute('data-hold');
      if (!hold) {
        btn.addEventListener('pointerdown', function (ev) {
          if (ev.button) return;
          playDown();
          sendEvent(key, targetFor(unit));
        });
        btn.addEventListener('pointerup', playUp);
        btn.addEventListener('pointercancel', playUp);
        return;
      }
      let timer = null;
      let firedLong = false;
      btn.addEventListener('pointerdown', function (ev) {
        if (ev.button) return;
        firedLong = false;
        playDown();
        const which = targetFor(unit);
        if (hold === 'mem') sendEvent('MEM_DOWN', which);
        else if (hold === 'arrow') sendEvent(key, which);
        const delay = hold === 'mem' ? 3000 : 500;
        const longName = hold === 'clr' ? 'CLR_DEL_LONG' : (hold === 'mem' ? 'MEM_LONG' : key + '_LONG');
        timer = setTimeout(function () {
          firedLong = true;
          sendEvent(longName, which);
        }, delay);
      });
      function finish() {
        clearTimeout(timer);
        const which = targetFor(unit);
        if (hold === 'clr' && !firedLong) sendEvent('CLR_DEL', which);
        if (hold === 'mem') sendEvent('MEM_UP', which);
        if (hold === 'arrow') sendEvent(key + '_UP', which);
        playUp();
      }
      btn.addEventListener('pointerup', finish);
      btn.addEventListener('pointercancel', function () { clearTimeout(timer); playUp(); });
    });
  }

  function connect() {
    try { socket = new WebSocket(wsUrl()); }
    catch (_) { setTimeout(connect, backoff); return; }
    socket.onopen = function () {
      backoff = 500;
      socket.send('requestUpdate');
      setStatus(false);
    };
    socket.onmessage = function (ev) {
      const raw = String(ev.data || '');
      if (typeof LIM_maybeRedirect === 'function' && LIM_maybeRedirect(raw, { screen: both ? 'both' : String(side) })) return;
      const prefix = 'update:' + PROTOCOL + ':';
      if (raw.indexOf(prefix) !== 0) return;
      try { applyUpdate(JSON.parse(raw.slice(prefix.length))); } catch (_) { /* ignore */ }
    };
    socket.onclose = function () {
      setStatus(false);
      const delay = backoff;
      backoff = Math.min(4000, backoff * 1.5);
      setTimeout(connect, delay);
    };
  }

  bindUnit(captUnit);
  bindUnit(foUnit);
  captBtn.addEventListener('click', function () { setSide(1); });
  foBtn.addEventListener('click', function () { setSide(2); });
  bothBtn.addEventListener('click', function () { setSide('both'); });
  setSide(both ? 'both' : side);
  connect();
})();
