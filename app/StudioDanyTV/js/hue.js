/* hue.js — Philips Hue follows the beach (phase 3).
   The Hue bridge only speaks HTTPS with its own certificate, which this TV's web engine rejects, so every call goes
   through the LAN broker on the Mac Studio (tools/spotify-broker.js, POST /hue with the same app key as Spotify);
   the broker holds the bridge address and key (.local/hue.json) and follows the bridge if its IP changes.
   Rules (chosen 2026-11-21): zone "Cinema" (group 85), from the golden hour until midnight on the REAL clock and the
   real weather (the dev overlay's forced hour never moves the house lights), ambience plus shows.
   - It never switches a light on: commands carry no "on", so lamps that are off stay off.
   - Ambience: one slow group change when the phase changes (golden hour, sunset, dusk, night, rainy night). Nothing
     is re-sent in between, so a manual change in the Hue app stays until the next phase.
   - Shows: fireworks (room dims, a colour flash per burst, at most one a second) and lightning (a white flash).
   - When the window opens the lights' colour and brightness are saved; at midnight they are put back (again without
     switching anything on or off).
   - YELLOW with the dev overlay open runs a 20 s demo at any hour and restores the lights afterwards. */
(function (global) {
  "use strict";
  var CFG = { group: "85", fromHour: 15, minGap: 150, burstGap: 950 };
  var st = { on: false, phase: "", err: "", sent: 0, show: false, test: false, snap: null, lastSend: 0, lastBurst: 0, lastFlash: 0, flashWas: 0, queue: [], timer: null };

  function post(calls, cb) {
    var B = global.Spotify && global.Spotify.brokerInfo && global.Spotify.brokerInfo();
    if (!B) { st.err = "sin broker"; return cb && cb(st.err); }
    var x = new XMLHttpRequest(); x.open("POST", B.url + "/hue", true); x.timeout = 8000;
    x.setRequestHeader("X-App-Key", B.key); x.setRequestHeader("Content-Type", "application/json");
    x.onload = function () { var j = null; try { j = JSON.parse(x.responseText); } catch (e) {} st.err = x.status === 200 ? "" : "broker " + x.status + (j && j.error ? " " + j.error : ""); if (cb) cb(st.err || null, j); };
    x.onerror = x.ontimeout = function () { st.err = "broker sin respuesta"; if (cb) cb(st.err); };
    try { x.send(JSON.stringify(calls)); st.sent++; } catch (e) { st.err = "envío falló"; if (cb) cb(st.err); }
  }
  /* group action, spaced at least minGap apart (the bridge takes about one group command a second comfortably) */
  function action(body) { st.queue.push(body); pump(); }
  function pump() {
    if (st.timer || !st.queue.length) return;
    var wait = Math.max(0, st.lastSend + CFG.minGap - Date.now());
    st.timer = setTimeout(function () { st.timer = null; var b = st.queue.shift(); if (st.queue.length > 3) st.queue = st.queue.slice(-2); st.lastSend = Date.now(); post([{ m: "PUT", p: "/groups/" + CFG.group + "/action", b: b }]); pump(); }, wait);
  }
  function rgbXY(s) {                                    // "r,g,b" -> CIE xy
    var p = s.split(","), f = function (v) { v = v / 255; return v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92; }, r = f(+p[0]), g = f(+p[1]), b = f(+p[2]);
    var X = 0.4124 * r + 0.3576 * g + 0.1805 * b, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = 0.0193 * r + 0.1192 * g + 0.9505 * b, S = X + Y + Z || 1;
    return [Math.round(X / S * 1000) / 1000, Math.round(Y / S * 1000) / 1000];
  }

  /* ---------- ambience by phase (real sun, real weather) ---------- */
  var PH = {
    dorada:    { xy: [0.50, 0.415], bri: 205 },           // golden hour: warm white with a touch of gold
    atardecer: { xy: [0.57, 0.375], bri: 165 },           // the sun on the horizon: orange
    crepusculo: { xy: [0.47, 0.30], bri: 120 },           // dusk: rose going violet
    noche:     { xy: [0.555, 0.405], bri: 85 },           // night: low amber, like the bar's lamps
    lluvia:    { xy: [0.44, 0.39], bri: 70 }              // rainy night: cooler and lower
  };
  function realState() {
    var now = new Date(), A = global.Astro.at(now), E = global.ENV || {}, W = global.Weather ? global.Weather.params(E.code || 0) : { rain: 0 };
    return { h: now.getHours() + now.getMinutes() / 60, elev: A.elev, rain: W.rain || 0, storm: !!W.storm };
  }
  function phaseOf(R) { return R.elev > 0.08 ? "dorada" : (R.elev > -0.04 ? "atardecer" : (R.elev > -0.14 ? "crepusculo" : (R.rain > 0.3 ? "lluvia" : "noche"))); }
  function inWindow(R) { return R.h >= CFG.fromHour && R.elev < 0.25; }                                   // golden hour .. 23:59
  function ambient(tt) { var P = PH[st.phase] || PH.noche; action({ xy: P.xy, bri: P.bri, transitiontime: tt }); }

  /* ---------- save / restore what the lights were doing ---------- */
  function snapshot(cb) {
    post([{ m: "GET", p: "/groups/" + CFG.group }, { m: "GET", p: "/lights" }], function (err, j) {
      if (err || !j || !j[0] || !j[1] || !j[0].json || !j[0].json.lights) return cb && cb(false);
      var ids = j[0].json.lights, all = j[1].json, snap = {};
      for (var i = 0; i < ids.length; i++) { var s = all[ids[i]] && all[ids[i]].state; if (s) snap[ids[i]] = { on: !!s.on, bri: s.bri, xy: s.xy, ct: s.ct, mode: s.colormode }; }
      st.snap = snap; try { localStorage.setItem("hueSnap", JSON.stringify({ day: new Date().toDateString(), snap: snap })); } catch (e) {}
      if (cb) cb(true);
    });
  }
  function restore() {
    var snap = st.snap, calls = []; if (!snap) return;
    // colour and brightness only, never "on": a lamp switched off since then stays off (the bridge ignores the change), and nobody's lights come on at midnight
    for (var id in snap) { var s = snap[id]; if (!s.on) continue; var b = { bri: s.bri, transitiontime: 20 }; if (s.mode === "ct" && s.ct) b.ct = s.ct; else if (s.xy) b.xy = s.xy; calls.push({ m: "PUT", p: "/lights/" + id + "/state", b: b }); }
    if (!calls.length) { st.snap = null; return; }
    st.queue = []; post(calls); st.snap = null; try { localStorage.removeItem("hueSnap"); } catch (e) {}
  }

  /* ---------- the loop ---------- */
  function tick() {
    if (st.test || st.arming) return;
    var R = realState(), want = inWindow(R);
    if (want && !st.on) {                                  // the window opens (or the app starts inside it)
      // not before the broker has been found (a couple of seconds after launch), and never before the lights have been saved:
      // v0.6.0 marked the phase as sent when its first command had gone nowhere, and then never sent it again
      if (!(global.Spotify && global.Spotify.brokerInfo && global.Spotify.brokerInfo()) || Date.now() < (st.retryAt || 0)) return;
      var saved = null; try { saved = JSON.parse(localStorage.getItem("hueSnap")); } catch (e) {}
      if (saved && saved.day === new Date().toDateString()) { st.snap = saved.snap; st.on = true; st.phase = ""; }   // keep today's snapshot across an app restart
      else { st.arming = true; snapshot(function (ok) { st.arming = false; if (ok) { st.on = true; st.phase = ""; } else st.retryAt = Date.now() + 20000; }); return; }
    }
    if (!want && st.on) { st.on = false; st.show = false; st.phase = ""; restore(); return; }
    if (!st.on) return;
    var ph = phaseOf(R);
    if (ph !== st.phase && Date.now() >= (st.retryAt || 0)) {                                         // 30 s fade into the new phase; if the command does not get through, try again in 20 s
      if (st.show) st.phase = ph;
      else { var P = PH[ph]; post([{ m: "PUT", p: "/groups/" + CFG.group + "/action", b: { xy: P.xy, bri: P.bri, transitiontime: 300 } }], function (err) { if (err) { st.phase = ""; st.retryAt = Date.now() + 20000; } }); st.phase = ph; }
    }
    var f = global.Weather ? global.Weather.flash() : 0;                                                 // lightning: rising edge of the scene's flash
    if (R.storm && f > 0.9 && st.flashWas <= 0.9 && Date.now() - st.lastFlash > 3000) { st.lastFlash = Date.now(); flash(); }
    st.flashWas = f;
  }
  function flash() { action({ ct: 153, bri: 254, transitiontime: 0 }); setTimeout(function () { if (st.show) action({ bri: 45, transitiontime: 4 }); else ambient(5); }, 260); }
  /* fireworks, called from ambient.js through Ambient.onFx */
  function fx(type, data) {
    if (!st.on && !st.test) return;
    if (type === "showStart") { st.show = true; action({ bri: 45, transitiontime: 30 }); }
    else if (type === "burst" && st.show) { if (Date.now() - st.lastBurst < CFG.burstGap) return; st.lastBurst = Date.now();
      action({ xy: rgbXY(data || "255,211,107"), bri: 254, transitiontime: 0 }); setTimeout(function () { if (st.show) action({ bri: 70, transitiontime: 7 }); }, 320); }
    else if (type === "showEnd" && st.show) { st.show = false; if (!st.test) ambient(40); }
  }
  /* 20 s demo at any hour: dim, six bursts, one lightning flash, then everything back as it was */
  function test() {
    if (st.test) return; st.test = true; st.err = "";
    var had = st.snap, cols = ["255,94,122", "94,242,255", "255,211,107", "155,255,138", "196,162,255", "255,157,59"], i = 0;
    snapshot(function (ok) {
      if (!ok) { st.test = false; if (had) st.snap = had; return; }
      var mine = st.snap; fx("showStart");
      var iv = setInterval(function () { if (i < 6) { st.lastBurst = 0; fx("burst", cols[i]); } else if (i === 7) flash(); i++;
        if (i > 9) { clearInterval(iv); st.show = false; st.snap = mine; restore(); st.snap = had; st.test = false; st.phase = ""; } }, 1800);
    });
  }

  global.Hue = {
    init: function () { if (global.Ambient) global.Ambient.onFx = fx; setInterval(tick, 500); },
    test: test,
    status: function () { return (st.test ? "demo" : (st.on ? "activo · " + (st.show ? "show" : st.phase || "…") : "en espera (ventana: hora dorada a medianoche)")) + " · " + st.sent + " envíos" + (st.err ? " · " + st.err : ""); }
  };
})(window);
