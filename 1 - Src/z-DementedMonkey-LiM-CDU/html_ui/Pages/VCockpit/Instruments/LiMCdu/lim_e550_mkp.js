/**
 * Shared WebSocket settings for the Praetor MKP bridge and the AFD menu.
 * Storage is read on get/set, never while this file is loading.
 *
 * Defaults: enabled, 127.0.0.1, port 8088.
 */
(function () {
  'use strict';

  var g = typeof window !== 'undefined' ? window : globalThis;
  if (g.__LiM_WTE550_WsSettings) {
    return;
  }

  var PREFIX = 'lim-wte550';
  var LEGACY_KEY = 'LIM_WTE550_MKP_WS';
  var DEFAULT_IP = '127.0.0.1';
  var DEFAULT_PORT = '8088';
  var listeners = [];
  var plane = '';
  var migrated = false;

  function sanitize(value) {
    return String(value || '')
      .replace(/[^A-Za-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 64);
  }

  function planeKey() {
    if (plane && plane !== 'default') return plane;
    var title = '';
    try {
      title = SimVar.GetSimVarValue('TITLE', 'string');
    } catch (e) {
      title = '';
    }
    plane = sanitize(title) || 'default';
    return plane;
  }

  function storeKey(name) {
    return PREFIX + '/' + planeKey() + '/' + name;
  }

  function readRaw(key) {
    try {
      if (typeof GetStoredData !== 'function') return null;
      var raw = GetStoredData(key);
      if (raw === undefined || raw === null || raw === '') return null;
      return String(raw);
    } catch (e) {
      return null;
    }
  }

  function writeRaw(key, value) {
    try {
      if (typeof SetStoredData === 'function') {
        SetStoredData(key, value == null ? '' : String(value));
      }
    } catch (e) {
      /* ignore */
    }
  }

  function readSetting(name) {
    return readRaw(storeKey(name));
  }

  function writeSetting(name, value) {
    writeRaw(storeKey(name), value);
  }

  function migrateLegacy() {
    if (migrated) return;
    migrated = true;
    if (readSetting('ws_ip') != null) return;
    var raw = readRaw(LEGACY_KEY);
    if (!raw) return;
    var parsed = null;
    try { parsed = JSON.parse(raw); } catch (e) { parsed = null; }
    if (!parsed || typeof parsed !== 'object') return;
    if (typeof parsed.enabled === 'boolean') writeSetting('ws_enabled', parsed.enabled ? '1' : '0');
    if (parsed.ip) writeSetting('ws_ip', String(parsed.ip));
    if (parsed.port) writeSetting('ws_port', String(parsed.port));
  }

  function getConfig() {
    migrateLegacy();
    var enabledRaw = readSetting('ws_enabled');
    var ip = readSetting('ws_ip');
    var portRaw = readSetting('ws_port');
    var port = parseInt(portRaw || DEFAULT_PORT, 10);
    if (!port || port < 1 || port > 65535) port = 8088;
    return {
      enabled: enabledRaw == null ? true : enabledRaw === '1',
      ip: ip || DEFAULT_IP,
      port: port
    };
  }

  function notify() {
    var cfg = getConfig();
    var i;
    for (i = 0; i < listeners.length; i++) {
      try { listeners[i](cfg); } catch (e) { /* ignore */ }
    }
  }

  function setConfig(partial) {
    if (!partial || typeof partial !== 'object') return getConfig();
    if (typeof partial.enabled === 'boolean') writeSetting('ws_enabled', partial.enabled ? '1' : '0');
    if (partial.ip != null && String(partial.ip).trim() !== '') writeSetting('ws_ip', String(partial.ip).trim());
    if (partial.port != null && String(partial.port).trim() !== '') writeSetting('ws_port', String(partial.port).trim());
    notify();
    return getConfig();
  }

  function parseIp(input) {
    if (input == null) return null;
    var text = String(input).trim();
    if (!text) return null;
    if (text.toLowerCase() === 'localhost') return '127.0.0.1';
    if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(text)) return null;
    var parts = text.split('.');
    var i;
    for (i = 0; i < parts.length; i++) {
      var n = parseInt(parts[i], 10);
      if (n < 0 || n > 255) return null;
    }
    return text;
  }

  function parsePort(input) {
    if (input == null) return null;
    var n = parseInt(String(input).trim(), 10);
    if (!isFinite(n) || n < 1 || n > 65535) return null;
    return String(n);
  }

  function onChange(fn) {
    if (typeof fn === 'function') listeners.push(fn);
  }

  g.__LiM_WTE550_WsSettings = {
    get: getConfig,
    set: setConfig,
    onChange: onChange,
    parseIp: parseIp,
    parsePort: parsePort,
    getStatus: function () {
      return readSetting('ws_status') || 'OFF';
    },
    setStatus: function (status) {
      writeRaw(storeKey('ws_status'), status == null ? 'OFF' : String(status));
    },
    defaults: { ip: DEFAULT_IP, port: 8088, enabled: true }
  };
})();

/**
 * Adds WEBSOCKETS to the AFD half-format MAINTENANCE menu.
 * IP and port are taken from the left MKP scratchpad, the same way the
 * A220 data-load page reads its scratchpad.
 */
(function () {
  'use strict';

  var g = typeof window !== 'undefined' ? window : globalThis;
  if (g.__LiM_WTE550_WsMenu) return;
  g.__LiM_WTE550_WsMenu = true;

  var busRequested = false;
  var panel = null;
  var panelTimer = null;
  var note = '';

  function settings() {
    return g.__LiM_WTE550_WsSettings || null;
  }

  function ensureBus() {
    if (busRequested || g['__wtfusion-shared-data-bus']) return;
    busRequested = true;
    try {
      var listener = RegisterViewListener('JS_LISTENER_SHAREDGLOBAL', function () {
        try {
          listener.call('REQUEST_SHARED_GLOBAL', '__wtfusion-shared-data-bus');
        } catch (e) { /* ignore */ }
      });
    } catch (e2) { /* the scratchpad line stays blank until the bus attaches */ }
  }

  function scratchpad() {
    var bus = g['__wtfusion-shared-data-bus'];
    if (!bus || !bus.dataItemEntries || typeof bus.dataItemEntries.get !== 'function') return '';
    try {
      var label = bus.dataItemEntries.get('mkp_display_text');
      var entry = label && label.dataItemEntries && label.dataItemEntries.get(1);
      var current = entry && entry.current;
      if (!current || (current.status !== 1 && current.status !== 4) || current.value == null) return '';
      return String(current.value).trim();
    } catch (e) {
      return '';
    }
  }

  function el(tag, css, text) {
    var node = document.createElement(tag);
    if (css) node.style.cssText = css;
    if (text != null) node.textContent = text;
    return node;
  }

  var FONT = 'font-family:WTFusion,monospace;font-size:var(--wtfusion-font-size-2,22px);letter-spacing:0;';

  function row(label, value, onClick) {
    var line = el('div', 'display:flex;align-items:center;justify-content:space-between;height:36px;margin:2px 0;padding:0 9px;' + FONT);
    line.appendChild(el('span', FONT + 'color:var(--wtfusion-color-white,#fff);', label));
    var shown = el('span', FONT + 'color:var(--wtfusion-color-cyan,#00e5ff);', value);
    line.appendChild(shown);
    if (onClick) {
      line.style.cursor = 'pointer';
      line.addEventListener('mouseup', function (ev) {
        if (ev && ev.stopPropagation) ev.stopPropagation();
        if (ev && ev.preventDefault) ev.preventDefault();
        onClick();
      });
    }
    return line;
  }

  function closePanel() {
    if (panelTimer) {
      clearInterval(panelTimer);
      panelTimer = null;
    }
    if (panel && panel.parentNode) panel.parentNode.removeChild(panel);
    panel = null;
  }

  function paint(host) {
    var api = settings();
    var cfg = api && api.get ? api.get() : { enabled: true, ip: '127.0.0.1', port: 8088 };
    var status = api && api.getStatus ? api.getStatus() : 'OFF';
    var pad = scratchpad();
    closePanel();
    panel = el('div', 'position:absolute;left:0;top:0;right:0;bottom:0;z-index:30;box-sizing:border-box;padding:22px 18px 12px;background:var(--wtfusion-background-shaded-gray,#6e6e6e);color:var(--wtfusion-color-white,#fff);' + FONT);
    panel.addEventListener('mouseup', function (ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
    });
    panel.appendChild(el('div', 'text-align:center;margin-bottom:10px;' + FONT, 'WEBSOCKETS'));
    panel.appendChild(row('ENABLE', cfg.enabled ? 'ON' : 'OFF', function () {
      if (api && api.set) api.set({ enabled: !cfg.enabled });
      paint(host);
    }));
    panel.appendChild(row('IP', cfg.ip, function () {
      var next = api && api.parseIp ? api.parseIp(scratchpad()) : null;
      if (next && api.set) {
        api.set({ ip: next });
        note = '';
      } else {
        note = scratchpad() ? 'INVALID IP' : 'Type the IP on the MKP, then select IP.';
      }
      paint(host);
    }));
    panel.appendChild(row('PORT', String(cfg.port), function () {
      var next = api && api.parsePort ? api.parsePort(scratchpad()) : null;
      if (next && api.set) {
        api.set({ port: next });
        note = '';
      } else {
        note = scratchpad() ? 'INVALID PORT' : 'Type the port on the MKP, then select PORT.';
      }
      paint(host);
    }));
    panel.appendChild(row('STATUS', cfg.enabled ? status : 'OFF', null));
    panel.appendChild(el('div', 'margin-top:12px;' + FONT, 'MKP: ' + (pad || '----')));
    if (note) panel.appendChild(el('div', 'margin-top:8px;color:var(--wtfusion-color-amber,#ffb45a);' + FONT, note));
    panel.appendChild(el('div', 'margin-top:8px;' + FONT, 'ws://127.0.0.1:8088'));
    var back = el('div', 'display:flex;align-items:center;height:36px;margin-top:14px;padding:0 9px;cursor:pointer;' + FONT, 'BACK');
    back.addEventListener('mouseup', function (ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      note = '';
      closePanel();
    });
    panel.appendChild(back);
    host.appendChild(panel);
    if (!panelTimer) {
      panelTimer = setInterval(function () {
        if (!panel || !panel.parentNode) {
          closePanel();
          return;
        }
        var live = scratchpad();
        var nodes = panel.childNodes;
        var i;
        for (i = 0; i < nodes.length; i++) {
          if (nodes[i].textContent && nodes[i].textContent.indexOf('MKP:') === 0) {
            var nextText = 'MKP: ' + (live || '----');
            if (nodes[i].textContent !== nextText) nodes[i].textContent = nextText;
          }
        }
        var apiNow = settings();
        var statusNow = apiNow && apiNow.getStatus ? apiNow.getStatus() : '';
        var cfgNow = apiNow && apiNow.get ? apiNow.get() : null;
        if (cfgNow && !cfgNow.enabled) statusNow = 'OFF';
        for (i = 0; i < nodes.length; i++) {
          var rowNode = nodes[i];
          if (!rowNode.childNodes || rowNode.childNodes.length < 2) continue;
          if (rowNode.childNodes[0].textContent === 'STATUS' && rowNode.childNodes[1].textContent !== statusNow) {
            rowNode.childNodes[1].textContent = statusNow;
          }
        }
      }, 400);
    }
  }

  function openPanel(link) {
    ensureBus();
    var host = link;
    while (host && host.className && String(host.className).indexOf('mfw-menu-container') === -1) {
      host = host.parentNode;
    }
    if (!host || !host.appendChild) return;
    note = '';
    paint(host);
  }

  function addLink(inlay) {
    if (!inlay || inlay.querySelector && inlay.querySelector('[data-lim-ws]')) return;
    var existing = inlay.getElementsByTagName('div');
    var i;
    for (i = 0; i < existing.length; i++) {
      if (existing[i].getAttribute && existing[i].getAttribute('data-lim-ws') === '1') return;
    }
    var link = el('div', 'cursor:pointer;' + FONT, 'WEBSOCKETS');
    link.className = 'fusion-link fusion-component';
    link.setAttribute('data-lim-ws', '1');
    link.addEventListener('mouseup', function (ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (ev && ev.preventDefault) ev.preventDefault();
      openPanel(link);
    });
    inlay.appendChild(link);
  }

  function scan() {
    var inlays = document.getElementsByClassName('mfw-menu-inlay');
    var i;
    for (i = 0; i < inlays.length; i++) {
      var text = inlays[i].textContent || '';
      if (text.indexOf('DATA LOAD') !== -1 && text.indexOf('MAINTENANCE') !== -1) addLink(inlays[i]);
    }
  }

  setInterval(function () {
    try { scan(); } catch (e) { /* menu not built yet */ }
  }, 500);
})();

/**
 * Praetor scratchpad socket. MKP.html in this package loads this file.
 * Display text is read from the MKP page. Keys go out as
 * H:WT_E550_MKP_<index>_PC_ events. Export starts on at 127.0.0.1:8088.
 */
(function () {
  'use strict';

  var g = typeof window !== 'undefined' ? window : globalThis;
  if (g.__LiM_WTE550_MkpPlugin) return;
  g.__LiM_WTE550_MkpPlugin = true;

  var LOG = '[LiM-WTE550-MKP]';
  var PROTOCOL = 'wt737/E550_MKP';
  var OWNER_KEY = 'lim-wte550/ws-owner';
  var CDU_ROWS = 14;
  var CDU_COLS = 24;
  var MAX_LEN = 24;
  var myId = String(Date.now()) + '-' + String(Math.floor(Math.random() * 1000000000));

  var displays = { 1: { text: '', keyboard: false }, 2: { text: '', keyboard: false } };
  var socket = null;
  var config = { enabled: true, ip: '127.0.0.1', port: 8088 };
  var status = 'OFF';
  var lastPayload = '';
  var bus = null;
  var booted = false;

  function LimMkpPlugin(binder) {
    this.binder = binder;
  }

  LimMkpPlugin.prototype.onInstalled = function () {
    boot();
  };

  LimMkpPlugin.prototype.getChartsSources = function () {
    return [];
  };

  function boot() {
    if (booted) return;
    booted = true;
    ensureBus();
    setTimeout(function () {
      maintain();
      setInterval(maintain, 1000);
      setInterval(sampleInstrument, 100);
    }, 400 + Math.floor(Math.random() * 800));
  }

  function ensureBus() {
    if (g['__wtfusion-shared-data-bus']) {
      bus = g['__wtfusion-shared-data-bus'];
      return;
    }
    try {
      var listener = RegisterViewListener('JS_LISTENER_SHAREDGLOBAL', function () {
        try {
          listener.on('SharedGlobalAttached', function (name) {
            if (name === '__wtfusion-shared-data-bus') bus = g['__wtfusion-shared-data-bus'] || bus;
          });
          listener.call('REQUEST_SHARED_GLOBAL', '__wtfusion-shared-data-bus');
        } catch (e) { /* scratchpad stays empty until the bus attaches */ }
      });
    } catch (e2) { /* ignore */ }
  }

  function labelValue(label, index) {
    var rootBus = bus || g['__wtfusion-shared-data-bus'];
    if (!rootBus || !rootBus.dataItemEntries || typeof rootBus.dataItemEntries.get !== 'function') return undefined;
    try {
      var group = rootBus.dataItemEntries.get(label);
      var entry = group && group.dataItemEntries && group.dataItemEntries.get(index);
      var current = entry && entry.current;
      if (!current || (current.status !== 1 && current.status !== 4)) return undefined;
      return current.value;
    } catch (e) {
      return undefined;
    }
  }

  function readOwner() {
    try {
      if (typeof GetStoredData !== 'function') return null;
      var raw = GetStoredData(OWNER_KEY);
      if (!raw) return null;
      var parts = String(raw).split('|');
      return { id: parts[0], at: Number(parts[1]) || 0 };
    } catch (e) {
      return null;
    }
  }

  function writeOwner() {
    try {
      if (typeof SetStoredData === 'function') SetStoredData(OWNER_KEY, myId + '|' + String(Date.now()));
    } catch (e) { /* another display keeps the socket */ }
  }

  function amOwner() {
    var now = Date.now();
    var cur = readOwner();
    if (!cur || !cur.id || (now - cur.at) > 4000 || cur.id === myId) writeOwner();
    cur = readOwner();
    return !!(cur && cur.id === myId);
  }

  function loadConfig() {
    var cfg = { enabled: true, ip: '127.0.0.1', port: 8088 };
    try {
      var api = g.__LiM_WTE550_WsSettings;
      if (api && typeof api.get === 'function') {
        var next = api.get();
        if (next) {
          cfg.enabled = !!next.enabled;
          if (next.ip) cfg.ip = String(next.ip);
          if (next.port) cfg.port = Number(next.port) || cfg.port;
        }
      }
    } catch (e) { /* defaults */ }
    config = cfg;
    return config;
  }

  function setStatus(next) {
    status = next;
    g.__LiM_WTE550_MkpWsStatus = status;
    try {
      var api = g.__LiM_WTE550_WsSettings;
      if (api && typeof api.setStatus === 'function') api.setStatus(status);
    } catch (e) { /* ignore */ }
  }

  function isPowered() {
    try {
      var el = document.getElementById('Electricity');
      if (!el) return true;
      return el.getAttribute('state') !== 'off';
    } catch (e) {
      return true;
    }
  }

  function padCell(text, styles) {
    var s = text == null || text === '' ? ' ' : String(text);
    return { content: s, styles: styles || '' };
  }

  function blankRow() {
    var cols = [];
    var c;
    for (c = 0; c < CDU_COLS; c++) cols.push(padCell(' ', ''));
    return { rowStyle: 'fmc-row', cols: cols };
  }

  function textRow(text, styles) {
    var raw = text == null ? '' : String(text);
    var cols = [];
    var c;
    for (c = 0; c < CDU_COLS; c++) cols.push(padCell(c < raw.length ? raw.charAt(c) : ' ', styles || 'white s-text'));
    return { rowStyle: 'fmc-row', cols: cols };
  }

  function centeredTextRow(text, styles) {
    var raw = text == null ? '' : String(text).slice(0, CDU_COLS);
    var pad = Math.max(0, Math.floor((CDU_COLS - raw.length) / 2));
    var centered = '';
    var i;
    for (i = 0; i < pad; i++) centered += ' ';
    centered += raw;
    return textRow(centered, styles || 'white s-text');
  }

  function execLit(unitIndex) {
    var name = 'L:1:WT_E550_MKP_' + unitIndex + '_EXEC_LIGHT';
    var units = ['bool', 'number'];
    var i, raw;
    for (i = 0; i < units.length; i++) {
      try {
        raw = SimVar.GetSimVarValue(name, units[i]);
      } catch (e) {
        continue;
      }
      if (raw === true || raw === 1 || raw === '1') return true;
      if (typeof raw === 'number' && raw >= 0.5) return true;
    }
    return false;
  }

  function buildScreen(unitIndex) {
    var side = displays[unitIndex] || { text: '', keyboard: false };
    var lines = [];
    var r;
    lines.push(centeredTextRow('E550 MKP ' + String(unitIndex), 'magenta l-text'));
    for (r = 1; r < CDU_ROWS - 1; r++) lines.push(blankRow());
    lines.push(textRow(String(side.text || '').slice(0, CDU_COLS), 'white s-text'));
    return { lines: lines, exec: execLit(unitIndex), power: isPowered(), keyboard: !!side.keyboard };
  }

  function buildPayload() {
    var aircraft = '';
    try { aircraft = SimVar.GetSimVarValue('ATC MODEL', 'string') || ''; } catch (e) { aircraft = ''; }
    var left = displays[1] || { text: '' };
    var right = displays[2] || { text: '' };
    return {
      aircraft: aircraft,
      left: buildScreen(1),
      right: buildScreen(2),
      scratchpad: {
        text: left.text,
        error: null,
        data: null,
        display: left.text,
        deleteMode: left.text === '--DELETE--',
        left: { text: left.text, display: left.text, keyboard: !!left.keyboard, exec: execLit(1) },
        right: { text: right.text, display: right.text, keyboard: !!right.keyboard, exec: execLit(2) }
      }
    };
  }

  function connected() {
    return !!(socket && socket.readyState === 1);
  }

  function send(msg) {
    if (!connected()) return false;
    try { socket.send(msg); return true; } catch (e) { return false; }
  }

  function broadcast(force) {
    if (!config.enabled || !connected()) return;
    var body = JSON.stringify(buildPayload());
    if (!force && body === lastPayload) return;
    lastPayload = body;
    send('update:' + PROTOCOL + ':' + body);
  }

  function closeSocket() {
    if (socket) {
      try { socket.close(); } catch (e) { /* ignore */ }
      socket = null;
    }
    lastPayload = '';
    setStatus(config.enabled ? 'DISC' : 'OFF');
  }

  function connect(ip, port) {
    var host = ip || '127.0.0.1';
    var p = port || 8088;
    connectStarted = Date.now();
    nextConnect = connectStarted + 30000;
    var ws;
    try {
      ws = new WebSocket('ws://' + host + ':' + p);
    } catch (e) {
      socket = null;
      setStatus('DISC');
      return;
    }
    socket = ws;
    setStatus('DISC');
    ws.onopen = function () {
      nextConnect = 0;
      setStatus('CONN');
      send('mcduConnected');
      broadcast(true);
    };
    ws.onclose = function () {
      if (socket === ws) socket = null;
      lastPayload = '';
      setStatus(config.enabled ? 'DISC' : 'OFF');
    };
    ws.onerror = function () {
      setStatus(config.enabled ? 'DISC' : 'OFF');
    };
    ws.addEventListener('message', function (event) {
      var msg = event.data;
      if (msg === 'requestUpdate') {
        broadcast(true);
        return;
      }
      if (typeof msg !== 'string') return;
      var prefix = 'event:' + PROTOCOL + ':';
      if (msg.indexOf(prefix) !== 0) return;
      var rest = msg.substring(prefix.length);
      var split = rest.indexOf(':');
      if (split < 1) return;
      var side = rest.substring(0, split).toLowerCase();
      var key = rest.substring(split + 1);
      var index = side === '2' || side === 'right' ? 2 : 1;
      applyKey(index, key);
    });
  }

  var lastConnectKey = '';
  var nextConnect = 0;
  var connectStarted = 0;

  function ensureSocket() {
    loadConfig();
    if (!config.enabled) {
      lastConnectKey = '';
      nextConnect = 0;
      closeSocket();
      setStatus('OFF');
      return;
    }
    var key = String(config.ip) + ':' + String(config.port);
    if (key !== lastConnectKey) {
      lastConnectKey = key;
      nextConnect = 0;
      closeSocket();
    }
    var now = Date.now();
    // A refused websocket blocks Coherent GT for about two seconds. Leave a
    // connecting socket alone, and wait before opening another.
    if (socket && socket.readyState === 0) {
      if (!connectStarted || now - connectStarted < 8000) return;
      closeSocket();
      nextConnect = now + 30000;
      return;
    }
    if (socket && socket.readyState !== 3) return;
    if (nextConnect && now < nextConnect) return;
    connect(config.ip, config.port);
  }

  function maintain() {
    if (!amOwner()) {
      if (socket) closeSocket();
      return;
    }
    ensureSocket();
    sampleBus();
  }

  function sendH(index, suffix) {
    try {
      SimVar.SetSimVarValue('H:WT_E550_MKP_' + index + '_PC_' + suffix, 'number', 0);
    } catch (e) { /* ignore */ }
  }

  var PANEL_KEYS = {
    FMS: 1, ROUTE: 1, DEP_ARR: 1, DIRECT_TO: 1, MSG: 1, CHART: 1, CNS: 1, SYS: 1,
    CKLST: 1, PREV: 1, NEXT: 1, NAV: 1, COM: 1, CNCL: 1, EXEC: 1,
    MEM_DOWN: 1, MEM_UP: 1, MEM_LONG: 1,
    UP: 1, UP_LONG: 1, UP_UP: 1,
    DOWN: 1, DOWN_LONG: 1, DOWN_UP: 1,
    LEFT: 1, LEFT_LONG: 1, LEFT_UP: 1,
    RIGHT: 1, RIGHT_LONG: 1, RIGHT_UP: 1
  };

  var CCP_KEYS = {
    MENU: 1,
    PAGE_INC: 1, PAGE_DEC: 1,
    DATA_INC: 1, DATA_DEC: 1, DATA_ENTER: 1,
    LEFT_DU_FOCUS: 1, CENTER_DU_FOCUS: 1, RIGHT_DU_FOCUS: 1, LOWER_DU_FOCUS: 1,
    XPDR_IDENT: 1, PUSH_TO_TALK: 1
  };

  function sendPanel(index, suffix) {
    var side = index === 2 ? 'R' : 'L';
    try {
      SimVar.SetSimVarValue('H:E550_MKP_' + side + '_' + suffix, 'number', 0);
    } catch (e) { /* ignore */ }
  }

  function sendCcp(index, suffix) {
    var side = index === 2 ? 'R' : 'L';
    try {
      SimVar.SetSimVarValue('H:E550_CCP_' + side + '_' + suffix, 'number', 0);
    } catch (e) { /* ignore */ }
  }

  function mapKey(key) {
    if (!key) return null;
    var k = String(key).toUpperCase();
    if (k === 'CLEAR' || k === 'CLR' || k === 'CLR_DEL' || k === 'BACKSPACE') return 'KEY_CLR_DEL';
    if (k === 'DELETE' || k === 'CLR_DEL_LONG') return 'KEY_CLR_DEL_LONG';
    if (k === 'ENTER') return 'KEY_ENTER';
    if (k === 'DOT' || k === 'PERIOD' || k === '.') return 'KEY_PERIOD';
    if (k === 'SLASH' || k === '/') return 'KEY_SLASH';
    if (k === 'SPACE' || k === 'SP' || k === ' ') return 'KEY_SP';
    if (k === 'PLUS' || k === '+') return 'KEY_PLUS';
    if (k === 'MINUS' || k === '-') return 'KEY_MINUS';
    if (k === 'PLUS_MINUS') return 'KEY_MINUS';
    if (k === 'KEYBOARD_MODE_TOGGLE') return 'KEYBOARD_MODE_TOGGLE';
    if (k === 'KEYBOARD_MODE_OFF') return 'KEYBOARD_MODE_OFF';
    if (k.length === 1 && ((k >= 'A' && k <= 'Z') || (k >= '0' && k <= '9'))) return 'KEY_' + k;
    if (k.indexOf('KEY_') === 0) return k;
    return null;
  }

  function applyKey(index, key) {
    var raw = String(key || '').toUpperCase();
    if (CCP_KEYS[raw]) {
      sendCcp(index, raw);
      return;
    }
    if (PANEL_KEYS[raw] && raw !== 'ENTER' && raw !== 'CLR_DEL' && raw !== 'CLR_DEL_LONG') {
      sendPanel(index, raw);
      return;
    }
    var event = mapKey(key);
    if (!event) return;
    if (event === 'KEYBOARD_MODE_TOGGLE' || event === 'KEYBOARD_MODE_OFF') {
      sendH(index, event);
      return;
    }
    var keyboardOn = displays[index] && displays[index].keyboard;
    if (!keyboardOn) {
      sendH(index, 'KEYBOARD_MODE_TOGGLE');
      setTimeout(function () { sendH(index, event); }, 50);
      return;
    }
    sendH(index, event);
  }

  function sampleInstrument() {
    var found = false;
    try {
      var nodes = document.getElementsByTagName('e550-mkp');
      var n;
      for (n = 0; n < nodes.length; n++) {
        var inst = nodes[n].fsInstrument || nodes[n];
        var list = inst && inst.displays;
        if (!list || !list.length) continue;
        var i;
        for (i = 0; i < list.length; i++) {
          var d = list[i];
          var idx = d.index || (i + 1);
          var text = d.text == null ? '' : String(d.text);
          if (text.length > MAX_LEN) text = text.slice(0, MAX_LEN);
          displays[idx] = { text: text, keyboard: !!d.isKeyboardMode };
          found = true;
        }
      }
    } catch (e) {
      found = false;
    }
    if (found) {
      broadcast(false);
      return;
    }
    var dom = document.getElementsByClassName('mkp-display');
    var j;
    for (j = 0; j < dom.length; j++) {
      var el = dom[j];
      var idx2 = Number(el.getAttribute('data-mkp-index')) || (j + 1);
      var span = el.getElementsByClassName('mkp-display-text')[0];
      var text2 = span && span.textContent ? String(span.textContent) : '';
      if (text2.length > MAX_LEN) text2 = text2.slice(0, MAX_LEN);
      var kb = el.className && String(el.className).indexOf('mkp-display-keyboard-mode') !== -1;
      displays[idx2] = { text: text2, keyboard: !!kb };
      found = true;
    }
    if (found) broadcast(false);
    else sampleBus();
  }

  function sampleBus() {
    var i;
    for (i = 1; i <= 2; i++) {
      var text = labelValue('mkp_display_text', i);
      var keyboard = labelValue('mkp_keyboard_mode', i) === true;
      if (text === undefined) text = displays[i].text;
      text = text == null ? '' : String(text);
      if (text.length > MAX_LEN) text = text.slice(0, MAX_LEN);
      displays[i] = { text: text, keyboard: keyboard };
    }
    broadcast(false);
  }

  function onMkpPage() {
    return typeof MkpInstrument === 'function' || document.getElementsByClassName('mkp-display').length > 0;
  }

  function hookMkp() {
    if (typeof MkpInstrument !== 'function' || !MkpInstrument.prototype || MkpInstrument.prototype.__limWte550Hooked) return;
    var orig = MkpInstrument.prototype.Update;
    MkpInstrument.prototype.__limWte550Hooked = true;
    MkpInstrument.prototype.Update = function () {
      if (typeof orig === 'function') orig.apply(this, arguments);
      try { sampleInstrument(); } catch (e) { /* keep the socket up */ }
    };
  }

  var bootSocket = boot;
  boot = function () {
    if (!onMkpPage()) return;
    hookMkp();
    bootSocket();
  };

  function amOwnerOrSend() {
    var cur = readOwner();
    var now = Date.now();
    if (!cur || !cur.id || (now - cur.at) > 4000 || cur.id === myId) writeOwner();
    cur = readOwner();
    if (!cur || !cur.id) return true;
    return cur.id === myId;
  }

  maintain = function () {
    if (!amOwnerOrSend()) {
      if (socket) closeSocket();
      return;
    }
    ensureSocket();
    sampleInstrument();
  };

  if (onMkpPage()) setTimeout(boot, 0);
})();
