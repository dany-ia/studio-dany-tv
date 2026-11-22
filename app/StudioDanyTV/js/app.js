/* app.js — HUD (clock, Spanish date, Open-Meteo weather, lofi radio), remote keys, dev overlay. */
(function () {
  "use strict";

  var CFG = {
    lat: 20.63, lon: -87.07, tz: "America/Cancun",
    weatherEveryMs: 15 * 60 * 1000,
    devOnStart: false,          // dev/fps overlay hidden by default (0 key toggles it; ?dev=1 in a browser)
    benchOnStart: false         // run the resolution/quality benchmark 5 s after launch (measurement runs only)
  };

  var $ = function (id) { return document.getElementById(id); };
  var DIAS = ["DOMINGO", "LUNES", "MARTES", "MIÉRCOLES", "JUEVES", "VIERNES", "SÁBADO"];
  var MESES = ["ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"];
  var p2 = function (n) { return (n < 10 ? "0" : "") + n; };

  // shared environment for the scene (window.ENV) and dev overrides (window.DEV)
  window.ENV = { sunrise: 6.5, sunset: 18.1, code: 0, wind: 10, isDay: 1 };
  window.DEV = { on: false, field: 0, hour: null, code: null, month: null, day: null, wind: null, q: 2, res: 720, sky: 4 };

  // ---------- clock ----------
  var accentNow = "", dayNow = null;
  function tick() {
    var S = Scene.state(), d = S.date;                       // the scene's date: real, or forced through the dev overlay
    $("hm").textContent = p2(d.getHours()) + ":" + p2(d.getMinutes());
    $("ss").textContent = p2(d.getSeconds());
    $("date").textContent = DIAS[d.getDay()] + " " + d.getDate() + " DE " + MESES[d.getMonth()];
    // HUD accent by sun elevation: sand-gold by day, coral around sunrise/sunset, pale cyan at night
    var e = S.astro.elev, accent = e > 0.12 ? "#f2c66d" : (e > -0.10 ? "#ff7f66" : "#9fe8ff");
    if (S.astro.isDay !== dayNow) { dayNow = S.astro.isDay; if (lastWx) renderWx(lastWx.data); }   // sunrise / sunset: the sky emoji switches between sun and moon
    if (accent !== accentNow) { accentNow = accent; document.documentElement.style.setProperty("--accent", accent); }
  }

  // ---------- weather ----------
  var WX = {
    0: "despejado", 1: "mayormente despejado", 2: "parcialmente nublado", 3: "nublado", 45: "niebla", 48: "niebla",
    51: "llovizna", 53: "llovizna", 55: "llovizna", 56: "llovizna helada", 57: "llovizna helada",
    61: "lluvia ligera", 63: "lluvia", 65: "lluvia fuerte", 66: "lluvia helada", 67: "lluvia helada",
    71: "nieve", 73: "nieve", 75: "nieve", 77: "nieve", 80: "chubascos", 81: "chubascos", 82: "chubascos fuertes",
    85: "nieve", 86: "nieve", 95: "tormenta", 96: "tormenta con granizo", 99: "tormenta con granizo"
  };
  // the sky as an emoji instead of the word: [day, night] per Open-Meteo code
  var WXE = { 0: ["☀️", "🌙"], 1: ["🌤️", "🌙"], 2: ["⛅", "☁️"], 3: ["☁️", "☁️"], 45: ["🌫️", "🌫️"], 48: ["🌫️", "🌫️"],
    51: ["🌦️", "🌧️"], 53: ["🌦️", "🌧️"], 55: ["🌧️", "🌧️"], 56: ["🌧️", "🌧️"], 57: ["🌧️", "🌧️"], 61: ["🌦️", "🌧️"], 63: ["🌧️", "🌧️"], 65: ["🌧️", "🌧️"], 66: ["🌧️", "🌧️"], 67: ["🌧️", "🌧️"],
    71: ["❄️", "❄️"], 73: ["❄️", "❄️"], 75: ["❄️", "❄️"], 77: ["❄️", "❄️"], 80: ["🌦️", "🌧️"], 81: ["🌧️", "🌧️"], 82: ["🌧️", "🌧️"], 85: ["❄️", "❄️"], 86: ["❄️", "❄️"], 95: ["⛈️", "⛈️"], 96: ["⛈️", "⛈️"], 99: ["⛈️", "⛈️"] };
  // does this engine draw colour emoji? (paint a sun on a canvas and look for a saturated pixel); if not, the word stays
  var emojiOK = (function () {
    try { var c = document.createElement("canvas"); c.width = c.height = 32; var x = c.getContext("2d"); x.font = "24px sans-serif"; x.textBaseline = "top"; x.fillStyle = "#000"; x.fillText("☀️", 2, 2);
      var d = x.getImageData(0, 0, 32, 32).data; for (var i = 0; i < d.length; i += 4) if (d[i + 3] > 100 && Math.abs(d[i] - d[i + 2]) > 60) return true; } catch (e) {}
    return false;
  })();
  function hourOf(iso) { var m = /T(\d\d):(\d\d)/.exec(iso || ""); return m ? (+m[1]) + (+m[2]) / 60 : -1; }
  var lastWx = null;
  function renderWx(j, offline) {
    var c = j.current, d = j.daily, forced = window.DEV && window.DEV.code != null, code = forced ? window.DEV.code : c.weather_code;
    var day = window.Scene && Scene.state ? Scene.state().astro.isDay : c.is_day !== 0;      // sun or moon follows the scene's hour
    var sep = "<span class='sep'>·</span>", gust = c.wind_gusts_10m != null ? Math.round(c.wind_gusts_10m) : 0, w = Math.round(c.wind_speed_10m);
    // two short lines under the date: humidity and wind first, then the sky and the temperatures
    $("wx").innerHTML = "<div><b>" + Math.round(c.relative_humidity_2m) + "%</b> <span class='lbl'>humedad</span>" + sep +
      "<span class='lbl'>viento</span> <b>" + w + "</b> <span class='lbl'>km/h</span>" + (gust >= w + 10 ? " <span class='lbl'>ráfagas</span> <b>" + gust + "</b>" : "") + "</div>" +
      "<div>" + (emojiOK && WXE[code] ? "<span class='emo'>" + WXE[code][day ? 0 : 1] + "</span>" : "<span class='lbl'>" + (WX[code] || "clima") + "</span>") + (forced && !CFG.clean ? " <span class='lbl'>(dev)</span>" : "") + sep +
      "<span class='lbl'>ahora</span> <b>" + Math.round(c.temperature_2m) + "°</b>" + sep +
      "<span class='lbl'>mín</span> <b>" + Math.round(d.temperature_2m_min[0]) + "°</b>" + sep + "<span class='lbl'>máx</span> <b>" + Math.round(d.temperature_2m_max[0]) + "°</b>" +
      (offline ? sep + "<span class='warn'>sin conexión</span>" : "") + "</div>";
    window.ENV.code = c.weather_code; window.ENV.temp = c.temperature_2m; window.ENV.wind = c.wind_speed_10m; window.ENV.gust = c.wind_gusts_10m; window.ENV.isDay = c.is_day;
    var sr = hourOf(d.sunrise[0]), ss = hourOf(d.sunset[0]);     // kept only as a cross-check against SunCalc (shown in the dev overlay)
    if (sr > 0 && ss > sr) { window.ENV.sunrise = sr; window.ENV.sunset = ss; window.ENV.sunriseOM = d.sunrise[0].slice(11); window.ENV.sunsetOM = d.sunset[0].slice(11); }
    if (window.Scene) Scene.skyDirty = true;
  }
  function weather() {
    var url = "https://api.open-meteo.com/v1/forecast?latitude=" + CFG.lat + "&longitude=" + CFG.lon +
      "&current=temperature_2m,relative_humidity_2m,weather_code,is_day,wind_speed_10m,wind_gusts_10m&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset&timezone=" +
      encodeURIComponent(CFG.tz) + "&forecast_days=1";
    var x = new XMLHttpRequest(); x.open("GET", url, true); x.timeout = 12000;
    x.onload = function () {
      try {
        if (x.status !== 200) throw new Error("http " + x.status);
        var j = JSON.parse(x.responseText); lastWx = { at: Date.now(), data: j }; renderWx(j);
        try { localStorage.setItem("wx", JSON.stringify(lastWx)); } catch (e) {}
      } catch (e) { wxFail(); }
    };
    x.onerror = wxFail; x.ontimeout = wxFail;
    try { x.send(); } catch (e) { wxFail(); }
  }
  function wxFail() {
    if (lastWx) renderWx(lastWx.data, true);
    else { $("wx").textContent = "clima no disponible · sin conexión"; }
  }
  try { var cached = JSON.parse(localStorage.getItem("wx")); if (cached && cached.data) { lastWx = cached; renderWx(cached.data); } } catch (e) {}

  // ---------- audio: Spotify Connect first (js/spotify.js), stream radio as fallback (js/radio.js) ----------
  var audioSrc = "none";          // "spotify" | "radio"
  function radioUI(l) {
    if (audioSrc !== "radio") return;
    $("bars").className = "bars " + (l.status === "sonando" ? "" : "off");
    $("radioSlot").textContent = l.slot.toLowerCase() + " · radio";
    $("radioLabel").textContent = l.station || "radio";
    var why = window.Spotify ? Spotify.state().reason : "";            // say why Spotify is not the one playing
    $("radioSub").textContent = l.status + (why && why !== "iniciando" ? " · spotify: " + why : "");
    $("art").classList.add("hidden");
  }
  function spotifyUI(s) {
    if (s.ok && audioSrc !== "spotify") { audioSrc = "spotify"; Radio.stop(); }
    if (!s.ok && audioSrc !== "radio") { audioSrc = "radio"; Radio.play(); return; }
    if (audioSrc !== "spotify") return;
    $("bars").className = "bars " + (s.playing ? "" : "off");
    $("radioSlot").textContent = (s.slot || "spotify").toLowerCase();
    $("radioLabel").textContent = s.track ? s.track : (s.hint ? s.hint : (s.playing ? "spotify" : "pausa · OK para reproducir"));
    $("radioSub").textContent = s.track ? s.artist : (s.device || "\u00a0");
    var img = $("art"); if (s.art) { if (img.src !== s.art) img.src = s.art; img.classList.remove("hidden"); } else img.classList.add("hidden");
  }
  // Playback follows the real wall clock only. The dev overlay's forced hour/date/weather changes the
  // scene, never the playlist slot, and never sends a playback command: the overlay shows the slot it
  // would pick as "(simulado)". Spotify.slotFor(hour) is the single source of truth for the slot name.
  function realHour() { var n = new Date(); return n.getHours() + n.getMinutes() / 60 + n.getSeconds() / 3600; }
  function radioInit() {
    Radio.init($("radioA"), $("radioB"), realHour, radioUI, false);  // loaded but silent until Spotify is unavailable
    Spotify.init(realHour, spotifyUI);
  }
  function toggleRadio() { if (audioSrc === "spotify") Spotify.toggle(); else Radio.toggle(); hint("cOk"); }
  function nextTrack(dir) { if (audioSrc === "spotify") Spotify.next(dir); else Radio.next(dir); hint(dir > 0 ? "cNext" : "cPrev"); }
  // the on-screen remote hints under the track (◄ anterior · OK pausa · siguiente ►): the pressed one lights up for a moment
  var hintTimer = null;
  function hint(id) { var ids = ["cPrev", "cOk", "cNext"]; for (var i = 0; i < 3; i++) $(ids[i]).className = ids[i] === id ? "hit" : ""; clearTimeout(hintTimer); hintTimer = setTimeout(function () { $(id).className = ""; }, 700); }

  // ---------- dev overlay (0 key) ----------
  // fields: hour / weather code / month / day / wind (scene overrides) + quality / resolution / sky rate (live switches)
  var CODES = [0, 1, 2, 3, 45, 51, 61, 63, 65, 80, 82, 95];
  var FIELDS = ["hora", "clima", "mes", "día", "año", "viento", "calidad", "res", "cielo", "evento"];
  var RES = [540, 720, 1080], SKY = [1, 2, 4];
  // review presets on the number keys: 1-4 hours, 6 Día de Muertos, 7 Navidad, 8 lluvia, 9 tormenta; 5 clears everything
  var PRESETS = { 49: { hour: 6.5 }, 50: { hour: 12.0 }, 51: { hour: 18.25 }, 52: { hour: 23.0 },
                  54: { hour: 20.0, month: 11, day: 2, code: 0 }, 55: { hour: 19.0, month: 12, day: 20, code: 1 }, 56: { hour: 15.0, code: 63 }, 57: { hour: 21.0, code: 95 } };
  function devAdjust(dir) {
    var D = window.DEV, S = Scene.state();
    if (D.field === 0) D.hour = ((D.hour == null ? Math.floor(S.hour) : D.hour) + dir * 0.5 + 24) % 24;
    if (D.field === 1) { var i = Math.max(0, CODES.indexOf(S.code)); D.code = CODES[(i + dir + CODES.length) % CODES.length]; }
    if (D.field === 2) D.month = ((S.month - 1 + dir + 12) % 12) + 1;
    if (D.field === 3) D.day = ((S.day - 1 + dir + 31) % 31) + 1;
    if (D.field === 4) D.year = S.year + dir;
    if (D.field === 5) D.wind = Math.max(0, S.wind + dir * 5);
    if (D.field === 6) { D.q = (D.q + dir + 3) % 3; Scene.setQuality(D.q); }
    if (D.field === 7) { D.res = RES[(RES.indexOf(D.res) + dir + 3) % 3]; Scene.setRes(D.res * 16 / 9, D.res); }
    if (D.field === 8) { D.sky = SKY[(SKY.indexOf(D.sky) + dir + 3) % 3]; Scene.setSkyEvery(D.sky); }
    if (D.field === 9) { var EV = Ambient.events(); D.ev = ((D.ev == null ? -1 : D.ev) + dir + EV.length) % EV.length; Ambient.trigger(EV[D.ev]); }   // fire a beach-life event now (ignores hour/weather conditions)
    Scene.skyDirty = true; refreshWx();
  }
  function refreshWx() { if (lastWx) renderWx(lastWx.data); }
  // the slot line of the overlay: the real slot (what is playing), plus the one the forced hour would pick, marked simulado
  function slotLine(D, S) {
    var real = Spotify.slotFor(realHour()).name;
    return D.hour == null ? real : Spotify.slotFor(S.hour).name + " (simulado) · suena " + real;
  }
  function devRender() {
    if (!window.DEV.on) { if (!$("devmark").classList.contains("hidden")) $("devmark").textContent = "DEV · " + Scene.fps.value + " fps"; return; }
    var D = window.DEV, S = Scene.state(), A = S.astro, f = Scene.fps, z = Scene.size(), I = Scene.info;
    var vals = [S.hour.toFixed(1) + "h", S.code + " " + (WX[S.code] || ""), MESES[S.month - 1].slice(0, 3), S.day, S.year, Math.round(S.wind) + "/" + Math.round(S.gust) + "km/h " + Weather.wind(S.windEff).name, "q" + z.q, z.h + "p", "1/" + z.s, (D.ev != null ? Ambient.events()[D.ev] : "–") + " (último: " + (Ambient.last() || "–") + ")"];
    var line = "";
    for (var i = 0; i < FIELDS.length; i++) line += (i === D.field ? "[" : " ") + FIELDS[i] + " " + vals[i] + (i === D.field ? "]" : " ") + " ";
    var om = window.ENV.sunriseOM != null ? "  open-meteo " + window.ENV.sunriseOM + "/" + window.ENV.sunsetOM : "";
    $("dev").textContent = "FPS " + f.value + " (peor " + f.worst + " ms)  bg " + z.w + "x" + z.h + " q" + z.q + " cielo 1/" + z.s + "  " + I.gl + "  gpu " + I.renderer.slice(0, 22) + "\n" +
      "bench " + (I.bench || "…") + "   audio " + audioSrc + (Spotify.state().broker ? " @ " + Spotify.state().broker : "") + (Spotify.state().reason ? " (" + Spotify.state().reason + ")" : "") + "   slot " + slotLine(D, S) + "   radio " + (Radio.testLog() || "(VERDE: probar estaciones)") + "\n" +
      "sol alt " + A.sunAlt.toFixed(1) + "° az " + A.sunAz.toFixed(0) + "°  sale " + A.hm(A.times.sunrise) + " pone " + A.hm(A.times.sunset) + om + "  dorada " + A.hm(A.times.goldenHour) + "  azul/noche " + A.hm(A.times.dusk) + "-" + A.hm(A.times.night) + "\n" +
      "luna " + A.phaseName + " " + A.illumPct + "% (edad " + A.moonAge.toFixed(1) + " d)  alt " + A.moonAlt.toFixed(1) + "° az " + A.moonAz.toFixed(0) + "°  sale " + A.moonrise + " pone " + A.moonset + (A.moonUp > 0.01 ? "  · visible" : "  · bajo el horizonte") + "\n" +
      "hue: " + (window.Hue ? Hue.status() : "–") + "\n" + "ocurrencias de hoy: " + (Ambient.today().join(", ") || "…") + "\n" + line + "\n◄► campo  ▲▼ valor (en evento: dispara)  1-4 horas  6 muertos  7 navidad  8 lluvia  9 tormenta  5 real  ROJO reset  VERDE radio  AMARILLO demo Hue  AZUL simular Spotify caído  0 cerrar";
  }

  // ---------- keys ----------
  var KEY = { ENTER: 13, RETURN: 10009, PLAYPAUSE: 10252, PLAY: 415, PAUSE: 19, RED: 403, GREEN: 404, YELLOW: 405, BLUE: 406, NEXT: 10233, PREV: 10232, FF: 417, RW: 412, LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, ZERO: 48, FIVE: 53 };
  function registerKeys() {
    var names = ["MediaPlayPause", "MediaPlay", "MediaPause", "MediaTrackNext", "MediaTrackPrevious", "MediaFastForward", "MediaRewind", "ColorF0Red", "ColorF1Green", "ColorF2Yellow", "ColorF3Blue", "0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
    for (var i = 0; i < names.length; i++) { try { tizen.tvinputdevice.registerKey(names[i]); } catch (e) {} }
  }
  function clearOverrides() { var D = window.DEV; D.hour = D.code = D.month = D.day = D.year = D.wind = null; Scene.skyDirty = true; $("devmark").classList.add("hidden"); refreshWx(); }
  function hasOverrides() { var D = window.DEV; return D.hour != null || D.code != null || D.month != null || D.day != null || D.year != null || D.wind != null; }
  var hideTimer = null;
  function onKey(e) {
    var k = e.keyCode, D = window.DEV;
    if (k === KEY.ZERO) {                       // 0: show/hide the overlay. Forced states survive hiding (for photos) and auto-clear after 10 min.
      D.on = !D.on; $("dev").classList.toggle("hidden", !D.on); clearTimeout(hideTimer);
      if (!D.on && hasOverrides()) { $("devmark").classList.remove("hidden"); hideTimer = setTimeout(clearOverrides, 10 * 60 * 1000); }
      if (D.on) $("devmark").classList.add("hidden");
      return;
    }
    if (D.on || hasOverrides()) {
      // the arrows drive the overlay only while it is open; with it closed they always change the track, even with a forced hour
      if (!D.on && (k === KEY.LEFT || k === KEY.RIGHT || k === KEY.UP || k === KEY.DOWN)) { if (k === KEY.LEFT) nextTrack(-1); if (k === KEY.RIGHT) nextTrack(1); return; }
      if (k === KEY.LEFT) { D.field = (D.field + FIELDS.length - 1) % FIELDS.length; devRender(); return; }
      if (k === KEY.RIGHT) { D.field = (D.field + 1) % FIELDS.length; devRender(); return; }
      if (k === KEY.UP) { devAdjust(1); devRender(); return; }
      if (k === KEY.DOWN) { devAdjust(-1); devRender(); return; }
      if (k === KEY.RED) { clearOverrides(); devRender(); return; }
      if (k === KEY.GREEN) { Radio.test(7); devRender(); return; }
      if (k === KEY.YELLOW && D.on) { if (window.Hue) Hue.test(); devRender(); return; }
      if (k === KEY.BLUE) { D.spotifyDown = !D.spotifyDown; Spotify.simulateDown(D.spotifyDown); devRender(); return; }
      if (PRESETS[k] != null) { var pr = PRESETS[k]; D.hour = pr.hour != null ? pr.hour : null; D.month = pr.month != null ? pr.month : null; D.day = pr.day != null ? pr.day : null; D.code = pr.code != null ? pr.code : null; Scene.skyDirty = true; refreshWx(); devRender(); return; }
      if (k === KEY.FIVE) { clearOverrides(); devRender(); return; }
    }
    if (k === KEY.ENTER || k === KEY.PLAYPAUSE || k === KEY.PLAY || k === KEY.PAUSE) { toggleRadio(); e.preventDefault(); }
    else if (k === KEY.LEFT || k === KEY.PREV || k === KEY.RW) nextTrack(-1);
    else if (k === KEY.RIGHT || k === KEY.NEXT || k === KEY.FF) nextTrack(1);
    else if (k === KEY.RETURN) { try { tizen.application.getCurrentApplication().exit(); } catch (err) {} }
  }

  // ---------- URL params (local preview in a desktop browser): ?hour=23&code=61&month=11&day=2&wind=20&dev=0 ----------
  function applyUrlParams() {
    var q = {}, m, re = /[?&]([^=&]+)=([^&]*)/g, s = location.search;
    while ((m = re.exec(s))) q[m[1]] = decodeURIComponent(m[2]);
    var D = window.DEV;
    if (q.hour != null) D.hour = parseFloat(q.hour); if (q.code != null) D.code = parseInt(q.code, 10);
    if (q.month != null) D.month = parseInt(q.month, 10); if (q.day != null) D.day = parseInt(q.day, 10); if (q.year != null) D.year = parseInt(q.year, 10); if (q.wind != null) D.wind = parseFloat(q.wind);
    if (q.dev != null) CFG.devOnStart = q.dev === "1";
    if (q.radio === "0") CFG.radio = false;
    if (q.clean === "1") CFG.clean = true;        // no "(dev)" marker: for screenshots and the README GIF
    if (q.warm != null) CFG.warm = parseFloat(q.warm);          // pre-simulate the patrons for N seconds (screenshots)
    if (q.event) CFG.events = q.event.split(",");               // fire beach-life events at start: ?event=fogata,delfines (names in Ambient.events())
    if (q.uptime != null) Scene.setUptime(parseFloat(q.uptime));   // pretend the app has been running for N seconds (shader precision checks)
    if (q.broker) window.BROKER_OVERRIDE = q.broker;             // e.g. http://127.0.0.1:8899 for a render on the broker's own machine
    if (q.readonly === "1") window.SPOTIFY_READONLY = true;     // show what plays, never send play/pause/transfer (renders)
  }

  // ---------- boot ----------
  window.onload = function () {
    applyUrlParams();
    tick(); setInterval(tick, 1000);
    registerKeys(); document.addEventListener("keydown", onKey);
    try { webapis.appcommon.setScreenSaver(webapis.appcommon.AppCommonScreenSaverState.SCREEN_SAVER_OFF); } catch (e) {}
    Sprites.start($("fg"));
    Decor.init(Sprites.painter); Ambient.init(Sprites.painter); Weather.init(Sprites.painter);
    var ok = Scene.start($("bg"));
    if (CFG.events) for (var ei = 0; ei < CFG.events.length; ei++) Ambient.trigger(CFG.events[ei]);
    if (CFG.warm) { var S0 = Scene.state(); Ambient.warm(CFG.warm, S0, Scene.light(S0)); }
    weather(); setInterval(weather, CFG.weatherEveryMs);
    if (CFG.radio !== false) radioInit();
    if (window.Hue && CFG.radio !== false) Hue.init();           // house lights follow the beach (through the same broker as Spotify)
    if (CFG.devOnStart) { window.DEV.on = true; $("dev").classList.remove("hidden"); }
    setInterval(devRender, 500);
    if (ok && CFG.benchOnStart) setTimeout(function () { Scene.bench(); }, 5000);
  };
})();
