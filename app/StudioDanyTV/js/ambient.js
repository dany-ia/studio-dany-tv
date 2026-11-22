/* ambient.js — the living parts of the scene: pelican, crab, ferry and sailboat on the horizon,
   patrons who walk in along the sand, sit at the stools, chat, drink and leave (plus a dog, a kid
   with a bucket and someone taking a selfie), fire-pit and grill smoke, fireflies, wind debris.
   Since v0.4 also the random beach life (see "beach life" below): hammock guest, marshmallows at the
   fire pit, swimmers, a surfer, dolphins, couples, a bar scuffle, seagulls, kite, fireworks...
   Characters are drawn from cached sprite frames (one small canvas per pose/frame/variant), so a
   frame costs a handful of drawImage calls plus a few rects for bubbles and particles. */
(function (global) {
  "use strict";
  var R, P, HOR_Y = 292, SHORE_Y = 394, X = 588;
  var pelican = { t: -1 }, crab = { t: -1 }, ferry = { t: -1 }, boat = { t: -1 }, next = { pelican: 20, crab: 35, ferry: 60, boat: 140 };
  var smoke = [], flies = [], debris = [], FIREP = { x: 474, y: 446 };   // fire pit (same as Sprites.fire)

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  /* ---------- schedule of the one-off visitors ---------- */
  function schedule(t, L) {
    if (pelican.t < 0 && t > next.pelican && !(L.d > 0.35)) next.pelican = t + rnd(60, 180);   // no birds at night: try again later
    if (pelican.t < 0 && t > next.pelican) { pelican = { t: t, y: rnd(60, 160), dir: Math.random() < 0.5 ? 1 : -1, v: rnd(26, 40) }; next.pelican = t + rnd(90, 240); }
    if (crab.t < 0 && t > next.crab) { crab = { t: t, dir: Math.random() < 0.5 ? 1 : -1, v: rnd(10, 16) }; next.crab = t + rnd(120, 300); }
    if (ferry.t < 0 && t > next.ferry) { ferry = { t: t, dir: 1, v: 9 }; next.ferry = t + rnd(400, 900); }
    if (boat.t < 0 && t > next.boat) { boat = { t: t, dir: -1, v: 7 }; next.boat = t + rnd(300, 700); }
  }

  /* ---------- sprites ---------- */
  function drawPelican(t, L) {
    var e = t - pelican.t, x = pelican.dir > 0 ? -30 + e * pelican.v : 990 - e * pelican.v; if (x < -40 || x > 1000 || L.d < 0.2) { pelican.t = -1; return; }
    var y = pelican.y + Math.sin(e * 1.2) * 4, flap = Math.sin(e * 7) > 0, d = pelican.dir, body = L.d > 0.3 ? "#f0eee6" : "#8a8ea0", dark = "#5a5a66";
    R(x - 8, y, 16, 3, body); R(x + d * 8, y - 1, 6 * d, 2, body); R(x + d * 13, y, 7 * d, 2, "#ff9d3b");       // body, neck, pouch/bill
    if (flap) { R(x - 10, y - 6, 8, 2, dark); R(x - 12, y - 8, 4, 2, dark); R(x + 2, y - 6, 8, 2, dark); R(x + 8, y - 8, 4, 2, dark); }
    else { R(x - 12, y + 3, 10, 2, dark); R(x + 2, y + 3, 10, 2, dark); }
  }
  function drawCrab(t) {
    var e = t - crab.t, len = 340, s = e * crab.v; if (s > len) { crab.t = -1; return; }
    var k = crab.dir > 0 ? s / len : 1 - s / len, x = 120 + k * 338, y = 528 - k * 68 + Math.sin(k * 26) * 2, legs = Math.floor(e * 8) % 2;
    R(x - 6, y - 4, 12, 5, "#e8532f"); R(x - 4, y - 6, 8, 2, "#f06a45"); R(x - 5, y - 8, 2, 2, "#2b1d14"); R(x + 3, y - 8, 2, 2, "#2b1d14");
    R(x - 11, y - 6 + legs, 4, 3, "#e8532f"); R(x + 7, y - 6 + legs, 4, 3, "#e8532f");                           // claws
    for (var i = 0; i < 3; i++) { R(x - 9 - i, y + 1 + (i + legs) % 2, 3, 1, "#c9411f"); R(x + 7 + i, y + 1 + (i + legs + 1) % 2, 3, 1, "#c9411f"); }
  }
  function drawFerry(t, L) {
    var e = t - ferry.t, x = -70 + e * ferry.v; if (x > 1000) { ferry.t = -1; return; }
    var y = HOR_Y - 2, hull = L.d > 0.3 ? "#f4f4f4" : "#9aa0b8", bob = Math.round(Math.sin(e * 0.8));
    R(x, y + bob, 60, 5, hull); R(x + 6, y - 5 + bob, 48, 5, hull); R(x + 14, y - 9 + bob, 30, 4, hull); R(x + 24, y - 13 + bob, 6, 4, "#2bb3a9");
    for (var i = 0; i < 8; i++) R(x + 9 + i * 6, y - 3 + bob, 2, 2, L.d < 0.3 ? "#ffd36b" : "#5aa0c8");
    R(x, y + 5 + bob, 60, 1, "#1b6f8a"); R(x - 6, y + 2 + bob, 6, 1, "#eafcff"); R(x + 60, y + 3 + bob, 8, 1, "#eafcff");    // wake
    R(x + 40, y - 17 + bob, 1, 5, "#333"); R(x + 41, y - 17 + bob, 4, 3, "#e8453c");
  }
  function drawBoat(t, L) {
    var e = t - boat.t, x = 1000 - e * boat.v; if (x < -40) { boat.t = -1; return; }
    var y = HOR_Y - 1, bob = Math.round(Math.sin(e * 1.1)), sail = L.d > 0.3 ? "#ffffff" : "#aab0c4";
    R(x, y + bob, 22, 3, "#8a5a2b"); R(x + 10, y - 16 + bob, 1, 16, "#5a3a1a");
    for (var i = 0; i < 14; i++) R(x + 11, y - 16 + i + bob, Math.round(i * 0.7) + 1, 1, sail);
    for (var j = 0; j < 10; j++) R(x + 10 - Math.round(j * 0.5), y - 12 + j + bob, Math.round(j * 0.5) + 1, 1, sail);
  }

  /* Night lights of the ferry and the sailboat, painted in the glow pass (after the night tint) so they stay bright:
     two rows of lit portholes, deck and mast lamps, a soft halo and their flickering reflection on the water.
     A light is skipped where the boat is behind a palm trunk or the bar. */
  function seen(x) { return x > 2 && x < 548 && !(x > 167 && x < 181) && !(x > 335 && x < 349); }
  function lamp(x, y, c, t, refl) {
    if (!seen(x)) return;
    R(x - 1, y - 1, 4, 4, "rgba(255,211,107,0.22)"); R(x, y, 2, 2, c);
    if (refl) R(x + Math.round(Math.sin(t * 3 + x) * 1.5), HOR_Y + 5 + ((x * 7) % 5), 2, 1, "rgba(255,211,107," + (0.3 + 0.25 * Math.sin(t * 5 + x)).toFixed(2) + ")");
  }
  function boatLights(t, L) {
    if (L.d >= 0.3) return;
    var i, e, x, y, bob;
    if (ferry.t >= 0) { e = t - ferry.t; x = -70 + e * ferry.v; y = HOR_Y - 2; bob = Math.round(Math.sin(e * 0.8));
      for (i = 0; i < 9; i++) lamp(x + 6 + i * 6, y - 3 + bob, "#ffe08a", t, i % 2 === 0);                   // hull portholes
      for (i = 0; i < 7; i++) lamp(x + 10 + i * 6, y - 8 + bob, "#ffd36b", t, false);                         // upper deck
      for (i = 0; i < 4; i++) lamp(x + 17 + i * 7, y - 12 + bob, "#fff2cc", t, false);                        // top deck
      lamp(x + 40, y - 19 + bob, "#ff5e5e", t, false); lamp(x + 58, y - 1 + bob, "#9bff8a", t, true); lamp(x + 1, y - 1 + bob, "#ff5e5e", t, true); }   // mast, bow and stern
    if (boat.t >= 0) { e = t - boat.t; x = 1000 - e * boat.v; y = HOR_Y - 1; bob = Math.round(Math.sin(e * 1.1)); lamp(x + 10, y - 18 + bob, "#fff2cc", t, false); lamp(x + 4, y - 2 + bob, "#ffd36b", t, true); }
  }

  /* ---------- characters: cached frames ----------
     Each frame is painted once into a small canvas with the origin at the feet (x centred) and reused. */
  var VARIANTS = [
    { shirt: "#ffd36b", hair: "#2b1d14", skin: "#d9a06b", pants: "#3b5a8a", hat: null },
    { shirt: "#5ea8ff", hair: "#8a5a2b", skin: "#f1c9a5", pants: "#2b2b33", hat: null },
    { shirt: "#ff9ad5", hair: "#2b1d14", skin: "#8d5a3b", pants: "#f4f4f4", hat: "#e6c87a", g: "f" },
    { shirt: "#2f9e4f", hair: "#5a3a1a", skin: "#d9a06b", pants: "#c0392b", hat: null },
    { shirt: "#f4f4f4", hair: "#c0392b", skin: "#f1c9a5", pants: "#2bb3a9", hat: "#ff5e5e", g: "f" },
    { shirt: "#c4a2ff", hair: "#2b1d14", skin: "#8d5a3b", pants: "#3b5a8a", hat: null, g: "f" }
  ];
  /* Women (g: "f") wear long hair in every frame and a bikini or one-piece by day; men have short hair and trunks.
     MEN / WOMEN list the variant indexes, used to pair couples as one man and one woman. */
  var MEN = [], WOMEN = [];
  (function () { for (var i = 0; i < VARIANTS.length; i++) (VARIANTS[i].g ? WOMEN : MEN).push(i); })();
  var frames = {}, Z = 1.5;                                  // characters are drawn at 1.5x like the bartender
  /* Wardrobe (v0.4.2): swimwear by day, clothes at night. WEAR is "d" or "n" (set every frame from the daylight) and is part
     of every frame key. By day look(v) returns a palette whose shirt / pants are markers; the frame painter below turns them
     into bare skin plus trunks (style 0), a bikini (1) or a one-piece (2), drops the shirt seam and leaves the feet bare. */
  var WEAR = "d", curSwim = null, SWIMS = [];
  (function () { var ST = [0, 0, 1, 0, 2, 1]; for (var i = 0; i < VARIANTS.length; i++) { var B = VARIANTS[i]; SWIMS.push({ g: B.g, skin: B.skin, hair: B.hair === "#2b1d14" ? "#2b1d15" : B.hair, hat: B.hat, shirt: "@top", pants: "@legs", style: ST[i % ST.length], c: B.shirt === "#f4f4f4" ? B.pants : B.shirt }); } })();
  function look(v) { if (WEAR !== "d") { curSwim = null; return VARIANTS[v]; } curSwim = SWIMS[v]; return curSwim; }
  function frame(key, w, h, ox, oy, paint) {                 // ox, oy = origin (feet) inside the canvas, in unscaled units
    key += WEAR; var c = frames[key];
    if (!c) {
      var S = curSwim, B = function (x, y, ww, hh, col) { R((ox + x) * Z, (oy + y) * Z, ww * Z, hh * Z, col); };
      c = document.createElement("canvas"); c.width = w * Z; c.height = h * Z;
      P.withContext(c.getContext("2d"), function () { paint(!S ? B : function (x, y, ww, hh, col) {
        if (col === "@top") { if (S.style === 2) { B(x, y, ww, hh, S.c); return; } B(x, y, ww, hh, S.skin); if (S.style === 1) B(x, y + 1, ww, Math.min(4, hh), S.c); return; }
        if (col === "@legs") { if (ww > 10) { B(x, y, 5, hh, S.c); B(x + 5, y, ww - 5, hh, S.skin); } else if (hh >= 6) { var k = S.style === 0 ? 5 : 3; B(x, y, ww, k, S.c); B(x, y + k, ww, hh - k, S.skin); } else B(x, y, ww, hh, S.c); return; }
        if (col === "#2b1d14" && ww >= 3 && hh <= 2) { B(x, y, ww, hh, S.skin); return; }       // shoes -> bare feet
        if (col === "#ffffff" && ww === 2 && hh >= 12) return;                                    // no shirt seam on a bare chest
        B(x, y, ww, hh, col);
      }); });
      c.ox = ox * Z; c.oy = oy * Z; frames[key] = c;
    }
    curSwim = null; return c;
  }
  function put(c, x, y) { P.ctx().drawImage(c, Math.round(x - c.ox), Math.round(y - c.oy)); }

  /* person walking (dir -1/1, two leg frames) */
  function walkFrame(v, f, dir) {
    var V = look(v);
    return frame("w" + v + f + dir, 28, 44, 14, 42, function (Q) {
      var d = dir;
      Q(-4, -34, 8, 8, V.skin); Q(-5, -36, 10, 3, V.hair); Q(d > 0 ? 3 : -5, -33, 2, 5, V.hair);           // head, hair
      Q(d > 0 ? 1 : -2, -31, 1, 1, "#2b1d14");                                                             // eye
      if (V.hat) { Q(-6, -38, 12, 2, V.hat); Q(-4, -41, 8, 3, V.hat); }
      Q(-5, -26, 10, 12, V.shirt); Q(d * 2 - 1, -26, 2, 12, "#ffffff");                                      // body, shirt seam
      Q(-7, -25, 3, 9, V.skin); Q(4, -25, 3, 9, V.skin);                                                    // arms
      if (f === 0) { Q(-4, -14, 3, 12, V.pants); Q(1, -14, 3, 12, V.pants); Q(-5, -2, 4, 2, "#2b1d14"); Q(1, -2, 4, 2, "#2b1d14"); }
      else { Q(-6 + d, -14, 3, 11, V.pants); Q(2 - d, -14, 3, 12, V.pants); Q(-7 + d, -3, 4, 2, "#2b1d14"); Q(1 - d, -2, 4, 2, "#2b1d14"); }
      if (V.g) Q(d > 0 ? -6 : 4, -34, 3, 13, V.hair);                                                         // long hair down the back
    });
  }
  /* person sitting on a stool, back to the viewer (nod 0/1, sip 0/1) */
  function sitFrame(v, nod, sip) {
    var V = look(v);
    return frame("s" + v + nod + sip, 30, 44, 15, 40, function (Q) {
      var n = nod;
      Q(-5, -36 + n, 10, 10, V.skin); Q(-6, -38 + n, 12, 4, V.hair); Q(-6, -34 + n, 1, 4, V.hair); Q(5, -34 + n, 1, 4, V.hair);
      if (V.hat) { Q(-8, -39 + n, 16, 2, V.hat); Q(-5, -42 + n, 10, 3, V.hat); }
      Q(-7, -26 + n, 14, 18, V.shirt); Q(-1, -26 + n, 2, 18, "rgba(0,0,0,0.12)");
      Q(-10, -24 + n, 3, 12, V.skin);
      if (sip) { Q(7, -30 + n, 3, 8, V.skin); Q(8, -36 + n, 4, 8, "#5ef2ff"); Q(9, -38 + n, 2, 2, "#ff5e7a"); } else Q(7, -24 + n, 3, 10, V.skin);
      Q(-6, -8, 5, 8, V.pants); Q(3, -8, 5, 8, V.pants);
      if (V.g) Q(-6, -34 + n, 12, 12, V.hair);
    });
  }
  function dogFrame(f, dir) {
    return frame("d" + f + dir, 20, 14, 10, 12, function (Q) {
      var d = dir;
      Q(-6, -8, 12, 5, "#b5804a"); Q(d * 6 - 2, -11, 6, 5, "#b5804a"); Q(d * 6 - (d > 0 ? 0 : 4), -13, 3, 3, "#8a5a2b");    // body, head, ear
      Q(d * 8 + (d > 0 ? 0 : -1), -9, 1, 1, "#2b1d14"); Q(d * 9 + (d > 0 ? 0 : -2), -8, 2, 1, "#2b1d14");                   // eye, nose
      Q(-d * 7 - (d > 0 ? 1 : -1), -11 + f, 2, 4, "#b5804a");                                                                   // tail (wags)
      Q(-5, -3, 2, 3 + f, "#8a5a2b"); Q(-1, -3, 2, 3 - f + 1, "#8a5a2b"); Q(2, -3, 2, 3 + f, "#8a5a2b"); Q(5, -3, 2, 3 - f + 1, "#8a5a2b");
      Q(-3, -6, 6, 2, "#f4f4f4");                                                                                               // white chest patch
    });
  }
  function kidFrame(f, dir, dig) {
    return frame("k" + f + dir + dig, 24, 36, 12, 34, function (Q) {
      var d = dir;
      Q(-3, -24 + dig, 6, 6, "#d9a06b"); Q(-4, -26 + dig, 8, 3, "#5a3a1a"); Q(d > 0 ? 1 : -2, -22 + dig, 1, 1, "#2b1d14");
      Q(-5, -28 + dig, 10, 2, "#ff5e5e"); Q(-3, -30 + dig, 6, 2, "#ff5e5e");                                                 // cap
      Q(-4, -18 + dig, 8, 9, "#ffd36b"); Q(-1, -18 + dig, 2, 9, "#ffffff");
      Q(-6, -17 + dig, 2, 7, "#d9a06b"); Q(4, -17 + dig, 2, 7, "#d9a06b");
      if (f === 0) { Q(-3, -9, 2, 9, "#5ea8ff"); Q(1, -9, 2, 9, "#5ea8ff"); } else { Q(-4, -9, 2, 9, "#5ea8ff"); Q(2, -9, 2, 9, "#5ea8ff"); }
      Q(-4, -1, 3, 1, "#2b1d14"); Q(1, -1, 3, 1, "#2b1d14");
      Q(d * 8 - 3, -7, 6, 6, "#e8453c"); Q(d * 8 - 3, -9, 6, 1, "#8a8a96"); Q(d * 8 - 3, -7, 1, 6, "#ff9d3b");             // bucket
    });
  }
  function selfieFrame(v, flash) {
    var V = look(v);
    return frame("f" + v + flash, 28, 48, 14, 46, function (Q) {
      Q(-4, -34, 8, 8, V.skin); Q(-5, -36, 10, 3, V.hair); Q(-1, -31, 1, 1, "#2b1d14"); Q(2, -31, 1, 1, "#2b1d14"); Q(0, -28, 2, 1, "#a05a3a");
      if (V.hat) { Q(-6, -38, 12, 2, V.hat); Q(-4, -41, 8, 3, V.hat); }
      Q(-5, -26, 10, 12, V.shirt); Q(-7, -25, 3, 9, V.skin);
      Q(4, -30, 3, 6, V.skin); Q(6, -36, 3, 7, V.skin); Q(7, -42, 3, 4, "#2b2b33"); Q(8, -41, 1, 2, flash ? "#ffffff" : "#5ef2ff");  // raised arm, phone
      Q(-4, -14, 3, 12, V.pants); Q(1, -14, 3, 12, V.pants); Q(-5, -2, 4, 2, "#2b1d14"); Q(1, -2, 4, 2, "#2b1d14");
      if (V.g) { Q(-6, -34, 2, 12, V.hair); Q(4, -34, 2, 12, V.hair); }
    });
  }

  /* ---------- speech bubbles ---------- */
  var ICONS = {
    heart: ["01010", "11111", "11111", "01110", "00100", "#e8453c"], note: ["00110", "00100", "00100", "11100", "11100", "#2b1d14"],
    sun: ["10101", "01110", "11111", "01110", "10101", "#ff9d3b"], drink: ["11111", "01110", "00100", "00100", "01110", "#2bb3a9"],
    coffee: ["01000", "11110", "11111", "11110", "01110", "#6b4a22"], smile: ["01010", "00000", "10001", "01110", "00000", "#2b1d14"],
    zzz: ["11100", "00100", "01000", "11100", "00000", "#5ea8ff"], excl: ["00100", "00100", "00100", "00000", "00100", "#c0392b"],
    meat: ["01110", "11111", "11111", "01111", "00010", "#a0522d"],
    fish: ["00110", "01111", "11111", "01111", "00110", "#5ea8ff"], star: ["00100", "01110", "11111", "01110", "01010", "#ffd36b"]
  };
  function bubble(x, y, icon) {
    var I = ICONS[icon] || ICONS.smile;
    R(x - 5, y - 10, 11, 9, "#ffffff"); R(x - 6, y - 9, 13, 7, "#ffffff"); R(x - 2, y - 1, 2, 1, "#ffffff"); R(x - 1, y, 1, 1, "#ffffff");
    for (var r = 0; r < 5; r++) for (var c = 0; c < 5; c++) if (I[r].charAt(c) === "1") R(x - 2 + c, y - 9 + r, 1, 1, I[5]);
  }

  /* ---------- patrons: state machine ----------
     in: walk from the left along the sand to a free stool. sit: nod, sip, chat (bubbles). out: walk back left.
     Specials: a dog with its owner, a kid with a bucket digging near the shore, someone taking a selfie. */
  var agents = [], stools = [false, false, false], STOOL_X = [X + 51, X + 151, X + 251], WALK_Y = 518, SIT_Y = 484, SPEED = 26;
  var nextArrival = 4, nextSpecial = 40, special = null;
  function wanted(h) {                                   // how many patrons the hour calls for (0-3)
    if (h >= 3 && h < 6.5) return 0;
    if (h < 10) return 1; if (h < 16) return 1 + (Math.random() < 0.5 ? 1 : 0);
    if (h < 23) return 3; return 1;
  }
  function freeStool() { var f = []; for (var i = 0; i < 3; i++) if (!stools[i]) f.push(i); return f.length ? pick(f) : -1; }
  function patronsHere() { var n = 0; for (var i = 0; i < agents.length; i++) if (agents[i].kind === "patron" && agents[i].state !== "out") n++; return n; }
  function spawnPatron(t, h) {
    var st = freeStool(); if (st < 0) return;
    stools[st] = true;
    var a = { kind: "patron", v: Math.floor(Math.random() * VARIANTS.length), x: -16, y: WALK_Y, dir: 1, state: "in", stool: st, tx: STOOL_X[st], t0: t,
      stay: rnd(70, 200), nextBubble: t + rnd(4, 10), bubbleUntil: 0, icon: "smile", sipUntil: 0, nextSip: t + rnd(6, 15), walk: 0 };
    agents.push(a);
    if (Math.random() < 0.3 && !special) { special = { kind: "dog", owner: a, x: -34, y: WALK_Y + 2, dir: 1, walk: 0 }; agents.push(special); }
  }
  function spawnSpecial(t, h) {
    if (special) return;
    var r = Math.random();
    if (h >= 8 && h < 18 && r < 0.45) special = { kind: "kid", x: -14, y: WALK_Y, dir: 1, state: "in", tx: rnd(200, 420), ty: rnd(404, 424), t0: t, stay: rnd(25, 45), walk: 0 };
    else if (h >= 9 && h < 21) special = { kind: "selfie", v: Math.floor(Math.random() * VARIANTS.length), x: -14, y: rnd(498, 514), dir: 1, state: "in", tx: rnd(120, 520), t0: t, stay: rnd(14, 24), flashAt: [], walk: 0 };
    else return;
    if (special.kind === "selfie") { for (var i = 0; i < 3; i++) special.flashAt.push(rnd(3, special.stay - 2)); }
    agents.push(special);
  }
  function stepWalk(a, dt, toX) {                        // returns true on arrival
    var d = toX - a.x, step = SPEED * dt; a.walk += dt * 6;
    if (Math.abs(d) <= step) { a.x = toX; return true; }
    a.x += d > 0 ? step : -step; a.dir = d > 0 ? 1 : -1; return false;
  }
  function updateAgents(t, dt, S, L) {
    var h = S.hour;
    CTX = context(t, S, L); WEAR = L.d > 0.35 ? "d" : "n";
    if (t > nextArrival) { nextArrival = t + rnd(6, 20); if (patronsHere() < wanted(h) && Math.random() < 0.8) spawnPatron(t, h); }
    if (t > nextSpecial) { nextSpecial = t + rnd(60, 180); spawnSpecial(t, h); }
    var closing = h >= 3 && h < 6.5;
    for (var i = agents.length - 1; i >= 0; i--) {
      var a = agents[i];
      if (a.kind === "patron") {
        if (a.state === "in") { if (stepWalk(a, dt, a.tx)) { a.state = "sit"; a.t0 = t; a.y = SIT_Y; } }
        else if (a.state === "sit") {
          if (t - a.t0 > a.stay || closing || (patronsHere() > wanted(h) + 1)) { a.state = "out"; a.y = WALK_Y; stools[a.stool] = false; }
          if (t > a.nextBubble) { a.icon = pick(h < 12 ? ["coffee", "sun", "smile", "note", "heart", "fish"] : ["drink", "note", "heart", "smile", "sun", "star", "excl"]); a.bubbleUntil = t + rnd(2, 3.2); a.nextBubble = t + rnd(7, 18); }
          if (t > a.nextSip) { a.sipUntil = t + 1.6; a.nextSip = t + rnd(8, 20); }
        }
        else if (a.state === "out") { if (stepWalk(a, dt, -24)) { agents.splice(i, 1); continue; } }
        /* state "fight": driven by the scuffle controller (evFight) */
      } else if (a.step) { if (a.step(a, t, dt) === false) { agents.splice(i, 1); continue; }
      } else if (a.kind === "dog") {
        var o = a.owner, target = o.state === "sit" ? o.tx - 28 : o.x - 22;
        if (o.state === "out" && o.x < -20) { agents.splice(i, 1); special = null; continue; }
        a.sit = o.state === "sit" && Math.abs(a.x - target) < 1; if (!a.sit) stepWalk(a, dt, target); else a.walk += dt * 3;
        a.dir = o.state === "sit" ? 1 : o.dir;
      } else if (a.kind === "kid") {
        if (a.state === "in") { if (stepWalk(a, dt, a.tx)) { a.state = "dig"; a.t0 = t; } a.y += (a.ty - a.y) * Math.min(1, dt * 0.8); }
        else if (a.state === "dig") { if (t - a.t0 > a.stay || closing) { a.state = "out"; } }
        else if (stepWalk(a, dt, -20)) { agents.splice(i, 1); special = null; continue; }
        if (a.state === "out") a.y += (WALK_Y - a.y) * Math.min(1, dt * 0.8);
      } else if (a.kind === "selfie") {
        if (a.state === "in") { if (stepWalk(a, dt, a.tx)) { a.state = "pose"; a.t0 = t; } }
        else if (a.state === "pose") { if (t - a.t0 > a.stay || closing) a.state = "out"; }
        else if (stepWalk(a, dt, -20)) { agents.splice(i, 1); special = null; continue; }
      }
    }
  }
  function drawAgents(t, L) {
    agents.sort(function (a, b) { return a.y - b.y; });
    for (var i = 0; i < agents.length; i++) {
      var a = agents[i], f = Math.floor(a.walk) % 2;
      if (a.layer) continue;                                // sea / sky actors are painted in their own pass
      if (a.draw) { a.draw(a, t, L); continue; }
      if (a.kind === "patron") {
        if (a.state === "sit") { var nod = Math.floor(t * 1.5 + a.stool) % 2, sip = t < a.sipUntil ? 1 : 0; put(sitFrame(a.v, nod, sip), a.x, a.y); if (t < a.bubbleUntil) bubble(a.x + 14, a.y - 66 - nod * Z, a.icon); }
        else if (a.state === "fight") { put(a.brawl ? punchFrame(a.v, a.dir, a.punch) : walkFrame(a.v, 0, a.dir), a.x, a.y); if (t < a.bubbleUntil) bubble(a.x + a.dir * 4, a.y - 70, a.dizzy ? "star" : a.icon); }
        else { put(walkFrame(a.v, f, a.dir), a.x, a.y); if (a.dizzy && t < a.bubbleUntil) bubble(a.x + 4, a.y - 70, Math.floor(t * 2) % 2 ? "star" : "zzz"); }
      } else if (a.kind === "dog") { put(dogFrame(a.sit ? Math.floor(t * 4) % 2 : f, a.dir), a.x, a.y); }
      else if (a.kind === "kid") {
        if (a.state === "dig") { var dg = Math.floor(t * 3) % 2; put(kidFrame(0, a.dir, dg), a.x, a.y); if (dg) { R(a.x + a.dir * 15, a.y - 5, 3, 2, "#e4cf98"); R(a.x + a.dir * 19, a.y - 9, 2, 2, "#e4cf98"); } R(a.x - 12, a.y - 1, 24, 3, "#e4cf98"); }
        else put(kidFrame(f, a.dir, 0), a.x, a.y);
      } else if (a.kind === "selfie") {
        if (a.state === "pose") { var e = t - a.t0, fl = false; for (var k = 0; k < a.flashAt.length; k++) if (e > a.flashAt[k] && e < a.flashAt[k] + 0.12) fl = true;
          put(selfieFrame(a.v, fl ? 1 : 0), a.x, a.y); if (fl) P.radial(a.x + 13, a.y - 60, 34, "rgba(255,255,255,A)", 0.7); if (e > a.stay - 2) bubble(a.x + 6, a.y - 70, "heart"); }
        else put(walkFrame(a.v, f, a.dir), a.x, a.y);
      }
    }
  }

  /* ---------- particles ---------- */
  function updSmoke(t, dt, L, S, lit, grillOn) {
    var w = S.windEff != null ? S.windEff : S.wind;
    if (lit && Math.random() < 0.35) smoke.push({ x: FIREP.x + rnd(-6, 6), y: FIREP.y - 13, vx: rnd(-3, 3) + w * 0.4, vy: -rnd(10, 16), a: 0.35, life: 0 });
    if (grillOn && Math.random() < 0.45) smoke.push({ x: 936 + rnd(-4, 4), y: 492, vx: rnd(-2, 2) + w * 0.4, vy: -rnd(9, 14), a: 0.3, life: 0 });
    for (var i = smoke.length - 1; i >= 0; i--) { var p = smoke[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.life += dt; p.a -= dt * 0.07; if (p.a <= 0) { smoke.splice(i, 1); continue; }
      var s = 2 + Math.floor(p.life * 2); P.ctx().fillStyle = "rgba(200,200,210," + p.a.toFixed(2) + ")"; P.ctx().fillRect(Math.round(p.x), Math.round(p.y), s, s); }
  }
  function updFlies(t, dt, L) {
    if (L.night < 0.4) { flies.length = 0; return; }
    while (flies.length < 14) flies.push({ x: rnd(40, 560), y: rnd(300, 500), ph: rnd(0, 6.28), s: rnd(0.3, 0.8) });
    for (var i = 0; i < flies.length; i++) { var f = flies[i]; f.x += Math.sin(t * f.s + f.ph) * 0.4; f.y += Math.cos(t * f.s * 1.3 + f.ph) * 0.3;
      var a = Math.max(0, Math.sin(t * 2.2 + f.ph)); if (a > 0.5) { R(f.x, f.y, 2, 2, "rgba(190,255,120," + (a * L.night).toFixed(2) + ")"); } }
  }
  /* wind debris above ~20 km/h: leaves torn from the palm crowns and sand streaks skimming the ground, blown to the right */
  function updDebris(t, dt, S) {
    var w = S.windEff != null ? S.windEff : S.wind, k = Math.max(0, (w - 18) / 30);
    if (k > 0) {
      if (debris.length < 8 + k * 30 && Math.random() < k * 0.6) {
        if (Math.random() < 0.3) debris.push({ leaf: 1, x: rnd(120, 420), y: rnd(190, 270), vx: 40 + w * 3, vy: rnd(10, 30), ph: rnd(0, 6), life: rnd(2, 4), c: pick(["#3fb55d", "#7fe08a", "#a67c3b", "#1f7a3a"]) });
        else debris.push({ leaf: 0, x: rnd(-20, 900), y: rnd(470, 536), vx: 90 + w * 5, vy: 0, ph: 0, life: rnd(0.6, 1.4), c: "rgba(255,245,215,0.55)" });
      }
    }
    for (var i = debris.length - 1; i >= 0; i--) { var d = debris[i]; d.life -= dt; d.x += d.vx * dt; d.y += (d.vy + (d.leaf ? Math.sin(t * 5 + d.ph) * 25 : 0)) * dt;
      if (d.life <= 0 || d.x > 980 || d.y > 540) { debris.splice(i, 1); continue; }
      if (d.leaf) R(d.x, d.y, 3, 2, d.c); else R(d.x, d.y, 5 + Math.round(w * 0.1), 1, d.c); }
  }
  var grill = null;                                 // the running carne asada (evGrill), or null: the grill is only lit while someone is cooking
  function drawGrill(S, t) {                        // charcoal grill on the sand beside the bar
    var x = 935, y = 500, on = !!(grill && grill.lit);
    R(x - 11, y - 6, 24, 9, "#333"); R(x - 9, y - 8, 20, 2, "#555"); R(x - 8, y + 3, 2, 14, "#333"); R(x + 8, y + 3, 2, 14, "#333"); R(x - 6, y + 10, 14, 1, "#333");
    for (var i = 0; i < 5; i++) R(x - 9 + i * 5, y - 7, 3, 1, "#777");
    if (on) { grillFire(x, y, t); R(x - 8, y - 5, 18, 2, "#c43d1f"); }
    return on;
  }

  function grillFire(x, y, t) {                     // low flames licking through the grate and the meat on it (raw, browning, done; then a fresh batch)
    for (var i = 0; i < 4; i++) { var h = 2 + Math.round(Math.abs(Math.sin(t * 8 + i * 1.7)) * 3); R(x - 8 + i * 5, y - 8 - h, 3, h, i % 2 ? "#ffd36b" : "#ff9d3b"); }
    var m = ((t - grill.t0) % 24) / 24, c = m < 0.3 ? "#c0392b" : (m < 0.65 ? "#8a4a2b" : "#5a3416");
    for (var k = 0; k < 3; k++) R(x - 8 + k * 6, y - 10, 5, 2, c);
  }

  /* ================= beach life (v0.4): random events driven by hour, weekday, date and weather =================
     A director picks one eligible event every 20-60 s (weighted by the context below); each event owns a zone
     (hammock, fire, swim, surf, dolph, sand, bar, path, sky) and only one event per zone runs at a time.
     Events are plain actors in `agents` with step(a, t, dt) (return false = gone) and draw / drawSea / drawSky.
     Sea actors are painted before the sand and palms (so they sit behind them) and get the night tint there.
     The dev overlay ("evento" field) and ?event=name fire any of them on demand, ignoring the conditions. */
  var warming = false, CTX = null, fireOn = false, lastRun = {}, nextEvent = 25, lastEvent = "", pending = [], hamGuest = null, HAMG = { x1: 166, x2: 346, y: 388, S: 24 }, splashes = [];
  var FIESTAS = { "9-15": 1, "9-16": 1, "12-24": 1, "12-31": 1, "1-1": 1 };                 // fireworks nights
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function context(t, S, L) {
    var E = global.ENV || {}, W = S.weather || {}, dow = S.date ? S.date.getDay() : 0, h = S.hour, A = S.astro || {};
    return { t: t, h: h, S: S, L: L, day: L.d > 0.5, night: L.d < 0.1, cloud: W.cloud || 0, clear: (W.cloud || 0) <= 0.5 && !(W.rain > 0) && !(W.fog > 0), rain: W.rain || 0, wet: (W.rain || 0) > 0.3, storm: !!W.storm,
      wind: S.wind || 0, windEff: S.windEff != null ? S.windEff : (S.wind || 0), temp: E.temp != null ? E.temp : 28,
      weekend: dow === 0 || dow === 6 || (dow === 5 && h >= 18), sat: dow === 6, month: S.month, dom: S.day, fiesta: !!FIESTAS[S.month + "-" + S.day], love: S.month === 2 && S.day === 14,
      fullMoon: A.moonFrac > 0.9 && A.moonUp > 0.2, closing: h >= 3 && h < 6.5, fire: fireOn, acts: todaysActs(S) };
  }
  /* walk in 2D toward (tx, ty); true on arrival */
  function go(a, dt, tx, ty, sp) {
    var dx = tx - a.x, dy = ty - a.y, d = Math.sqrt(dx * dx + dy * dy), st = (sp || SPEED) * dt; a.walk += dt * 6;
    if (Math.abs(dx) > 0.5) a.dir = dx > 0 ? 1 : -1;
    if (d <= st) { a.x = tx; a.y = ty; return true; }
    a.x += dx / d * st; a.y += dy / d * st; return false;
  }
  function actor(o) { o.walk = 0; if (!o.dir) o.dir = 1; if (o.v == null) o.v = Math.floor(Math.random() * VARIANTS.length); agents.push(o); return o; }
  function busy(z) { for (var i = 0; i < agents.length; i++) if (agents[i].zone === z) return true; return false; }
  function sandX(a, b) { return rnd(Math.max(a, 300), Math.max(b, 420)); }   // a spot on the open front sand, right of the now-playing block (x < 300 sits behind the HUD text)
  function walker(a) { var w = WEAR; if (a.zone === "swim") WEAR = "d"; put(walkFrame(a.v, Math.floor(a.walk) % 2, a.dir), a.x, a.y); WEAR = w; }   // swimmers stay in swimwear whatever the hour
  function say(a, t, icons, every) { if (t > (a.nextBubble || 0)) { a.icon = pick(icons); a.bubbleUntil = t + rnd(2, 3); a.nextBubble = t + rnd(every, every * 2.2); } }

  /* ---------- extra cached frames ---------- */
  function groundSitFrame(v, dir, arm) {                  // sitting cross-legged on the sand, side view; arm 0 = holding a stick out, 1 = hand at the mouth
    var V = look(v);
    return frame("g" + v + dir + arm, 30, 36, 15, 34, function (Q) {
      var d = dir;
      Q(-4, -25, 8, 8, V.skin); Q(-5, -27, 10, 3, V.hair); Q(d > 0 ? -5 : 3, -24, 2, 5, V.hair); Q(d > 0 ? 2 : -3, -22, 1, 1, "#2b1d14");
      if (V.hat) { Q(-6, -29, 12, 2, V.hat); Q(-4, -32, 8, 3, V.hat); }
      Q(-5, -17, 10, 12, V.shirt);
      Q(d > 0 ? -3 : -7, -6, 10, 5, V.pants); Q(d > 0 ? 6 : -9, -9, 3, 7, V.pants); Q(d > 0 ? 8 : -11, -2, 3, 2, "#2b1d14");
      if (arm) Q(d > 0 ? 3 : -6, -19, 3, 6, V.skin); else Q(d > 0 ? 3 : -10, -14, 7, 3, V.skin);
      if (V.g) Q(d > 0 ? -6 : 4, -25, 3, 12, V.hair);
    });
  }
  function lieFrame(v, knee) {                            // lying in the hammock, head to the left; knee 0/1 = one knee up
    var V = look(v);
    return frame("l" + v + knee, 44, 18, 22, 16, function (Q) {
      Q(-17, -9, 7, 7, V.skin); Q(-19, -10, 3, 8, V.hair); Q(-17, -11, 7, 2, V.hair);
      if (V.hat) Q(-16, -13, 9, 4, V.hat); else Q(-12, -6, 1, 1, "#2b1d14");
      Q(-10, -8, 13, 6, V.shirt); Q(-7, -10, 7, 2, V.skin);
      Q(3, -7, 12, 5, V.pants);
      if (knee) { Q(8, -12, 3, 6, V.pants); Q(11, -8, 5, 3, V.pants); } Q(15, -9, 3, 5, V.skin);
      if (V.g) { Q(-21, -9, 3, 8, V.hair); Q(-19, -3, 7, 2, V.hair); }
    });
  }
  function surfFrame(v, dir) {                            // crouched on a board, arms out
    var V = look(v);
    return frame("u" + v + dir, 26, 28, 13, 26, function (Q) {
      var d = dir;
      Q(-3 + d, -23, 6, 6, V.skin); Q(-4 + d, -25, 8, 3, V.hair); Q(d > 0 ? 3 : -2, -21, 1, 1, "#2b1d14");
      Q(-4, -17, 8, 9, V.shirt); Q(-10, -16, 6, 2, V.skin); Q(4, -16, 6, 2, V.skin);
      Q(-6, -8, 4, 5, V.pants); Q(2, -8, 4, 5, V.pants); Q(-8, -3, 4, 3, V.skin); Q(4, -3, 4, 3, V.skin);
      if (V.g) Q(d > 0 ? -5 : 3, -23, 3, 10, V.hair);
    });
  }
  function punchFrame(v, dir, f) {                        // standing, fists up; f = 1 throws the front arm
    var V = look(v);
    return frame("p" + v + dir + f, 36, 44, 18, 42, function (Q) {
      var d = dir;
      Q(-4, -34, 8, 8, V.skin); Q(-5, -36, 10, 3, V.hair); Q(d > 0 ? -5 : 3, -33, 2, 5, V.hair); Q(d > 0 ? 1 : -2, -31, 1, 1, "#2b1d14"); Q(d > 0 ? 1 : -3, -28, 2, 1, "#a05a3a");
      if (V.hat) { Q(-6, -38, 12, 2, V.hat); Q(-4, -41, 8, 3, V.hat); }
      Q(-5, -26, 10, 12, V.shirt);
      Q(d > 0 ? -7 : 4, -25, 3, 6, V.skin); Q(d > 0 ? -6 : 3, -28, 3, 4, V.skin);
      if (f) { Q(d > 0 ? 4 : -14, -25, 10, 3, V.skin); Q(d > 0 ? 13 : -16, -26, 3, 5, V.skin); } else { Q(d > 0 ? 4 : -7, -25, 3, 5, V.skin); Q(d > 0 ? 5 : -9, -28, 4, 4, V.skin); }
      Q(-6, -14, 3, 12, V.pants); Q(3, -14, 3, 12, V.pants); Q(-7, -2, 4, 2, "#2b1d14"); Q(3, -2, 4, 2, "#2b1d14");
      if (V.g) Q(d > 0 ? -6 : 4, -34, 3, 13, V.hair);
    });
  }
  /* a walk frame standing in water: only the top `vis` px show, with a foam line at the waterline (y) */
  function putWater(c, x, y, vis) {
    vis = Math.round(clamp(vis, 4, c.height));
    P.ctx().drawImage(c, 0, 0, c.width, vis, Math.round(x - c.ox), Math.round(y - vis), c.width, vis);
    R(x - 8, y - 1, 16, 2, "rgba(255,255,255,0.75)");
  }
  function splash(x, y, n) { if (CTX) splashes.push({ x: x, y: y, t0: CTX.t, n: n }); }
  function drawSplashes(t) {
    for (var i = splashes.length - 1; i >= 0; i--) { var s = splashes[i], e = t - s.t0; if (e > 0.8 || e < 0) { splashes.splice(i, 1); continue; }
      for (var k = 0; k < s.n; k++) { var vx = (((k * 37) % 17) / 17 - 0.5) * 60, vy = -22 - ((k * 53) % 13) * 3.2, y = s.y + vy * e + 75 * e * e; if (y < s.y + 1) R(s.x + vx * e, y, 2, 2, "#ffffff"); } }
  }

  /* ---------- 1. hammock: someone climbs in, rocks, naps, sits up for a drink, leaves ---------- */
  function evHammock(t, C, force) {
    hamGuest = actor({ zone: "hammock", x: -16, y: WALK_Y, state: "in", stay: rnd(60, 150), forced: force, pose: 0, knee: 0, nextPose: 0, sipUntil: 0, nextBubble: t + rnd(10, 18),
      step: function (a, t, dt) {
        var C = CTX, mx = (HAMG.x1 + HAMG.x2) / 2;
        if (a.state === "in") { if (a.x < 150) go(a, dt, 150, WALK_Y); else if (go(a, dt, mx - 8, 470)) { a.state = "lie"; a.t0 = t; a.nextPose = t + rnd(10, 20); } }
        else if (a.state === "lie") {
          if (t - a.t0 > a.stay || C.closing || (!a.forced && (C.wet || C.wind > 34))) { a.state = "out"; return; }
          if (t > a.nextPose) { a.pose = a.pose ? 0 : (Math.random() < 0.55 ? 1 : 0); a.knee = Math.random() < 0.5 ? 1 : 0; a.nextPose = t + (a.pose ? rnd(7, 13) : rnd(9, 20)); if (a.pose) a.sipUntil = t + rnd(2, 4); }
          say(a, t, a.pose ? ["drink", "sun", "note", "smile"] : ["zzz", "zzz", "note", "heart"], 9);
        }
        else if (go(a, dt, -26, WALK_Y)) { hamGuest = null; return false; }
      },
      draw: function (a) { if (a.state !== "lie") walker(a); } });
  }
  function hammockGuest(t, swing, G, front) {
    HAMG = G; var a = hamGuest; if (!a || a.state !== "lie") return;
    var x = (G.x1 + G.x2) / 2 + swing, top = G.y + G.S;
    if (!front && a.pose) put(sitFrame(a.v, Math.floor(t * 1.5) % 2, t < a.sipUntil ? 1 : 0), x, top + 15);       // sitting up, back to us, legs behind the cloth
    if (front && !a.pose) put(lieFrame(a.v, a.knee), x + 3, top + 5);
    if (front && t < a.bubbleUntil) bubble(x + 14, top - (a.pose ? 52 : 18), a.icon);
  }

  /* ---------- 2. bonfire: a few people sit around the fire pit at night and roast marshmallows ---------- */
  var SPOTS = [[434, 437, 1], [514, 437, -1], [414, 447, 1], [532, 448, -1], [438, 425, 1], [510, 425, -1]];   // around the fire pit, clear of the two chairs
  function evBonfire(t, C, force) {
    var n = Math.min(6, 2 + Math.floor(rnd(0, C.weekend || C.fiesta ? 4.99 : 2.99))), stay = rnd(90, 210);
    for (var i = 0; i < n; i++) actor({ zone: "fire", x: -16 - i * 20, y: WALK_Y, spot: SPOTS[i], state: "in", stay: stay + i * 3, forced: force, m: 0, cook: rnd(12, 20), burn: false, eating: false, eatUntil: 0, coldAt: 0, nextBubble: t + rnd(6, 16), step: stepRoast, draw: drawRoast });
  }
  function stepRoast(a, t, dt) {
    var C = CTX;
    if (a.state === "in") { if (go(a, dt, a.spot[0], a.spot[1])) { a.state = "roast"; a.t0 = t; a.dir = a.spot[2]; } }
    else if (a.state === "roast") {
      if (!fireOn && !a.forced) { if (!a.coldAt) a.coldAt = t; } else a.coldAt = 0;                       // the fire went out (rain, dawn): they get up
      if (t - a.t0 > a.stay || C.closing || (a.coldAt && t - a.coldAt > 4)) { a.state = "out"; return; }
      if (t >= a.eatUntil) {
        if (a.eating) { a.eating = false; a.m = 0; a.cook = rnd(12, 20); a.burn = Math.random() < 0.2; }
        a.m += dt / a.cook;
        if (a.m >= (a.burn ? 1.22 : 1)) { a.eating = true; a.eatUntil = t + 2.6; a.icon = a.burn ? "excl" : pick(["heart", "smile", "star"]); a.bubbleUntil = t + 2.2; a.nextBubble = t + rnd(8, 18); }
      }
      if (!a.eating) say(a, t, ["note", "note", "smile", "star", "heart"], 10);
    }
    else if (go(a, dt, -26, WALK_Y)) return false;
  }
  function drawRoast(a, t) {
    if (a.state !== "roast") { walker(a); return; }
    var d = a.dir; put(groundSitFrame(a.v, d, a.eating ? 1 : 0), a.x, a.y);
    if (!a.eating) {                                        // the stick toward the flames and the marshmallow: white, golden, brown... or on fire
      var hx = a.x + d * 14, hy = a.y - 20, tx = FIREP.x - d * 13, ty = hy + 4, m = a.m, n = Math.max(2, Math.round(Math.abs(tx - hx) / 4));
      for (var i = 0; i < n; i++) R(hx + (tx - hx) * i / n - (d > 0 ? 0 : 4), hy + Math.round(4 * i / n), 4, 1, "#5a3a1a");
      R(tx - 2, ty - 2, 4, 4, m < 0.45 ? "#ffffff" : (m < 0.8 ? "#f4dcae" : (m < 1 ? "#c98b4a" : "#3b2314")));
      if (m >= 1) { var fl = Math.floor(t * 10) % 2; R(tx - 2, ty - 6 - fl, 4, 4, "#ff9d3b"); R(tx - 1, ty - 8 - fl, 2, 3, "#ffd36b"); }
    } else if (!a.burn) R(a.x + d * 7, a.y - 31, 3, 3, "#f4dcae");
    if (t < a.bubbleUntil) bubble(a.x + d * 3, a.y - 52, a.icon);
  }

  /* ---------- 3. a dip in the sea: 2-4 people normally, up to 12 on hot days and weekends ---------- */
  function evSwim(t, C, force, big) {
    var n = big ? 12 : ((C.weekend || C.temp >= 30) && Math.random() < 0.3 ? 5 + Math.floor(rnd(0, 3.99)) : 2 + Math.floor(rnd(0, 2.99)));
    var cx = rnd(140, 420), stay = rnd(45, 110);
    for (var i = 0; i < n; i++) { var sx = clamp(cx + rnd(-1, 1) * (40 + n * 16), 30, 540);
      actor({ zone: "swim", x: -16 - i * 15, y: WALK_Y + rnd(-5, 8), state: "in", sx: sx, wx: clamp(sx + rnd(-24, 24), 24, 546), wy: rnd(346, 384), stay: stay + rnd(-10, 25), forced: force, ph: rnd(0, 6.28), vis: 66, nextBubble: t + rnd(8, 30), step: stepSwim, draw: walker, drawSea: drawSwim }); }
  }
  function stepSwim(a, t, dt) {
    var C = CTX, FULL = 66, HEAD = 27, top = SHORE_Y + 4;
    if (a.state === "in") { if (go(a, dt, a.sx, top)) { a.state = "wade"; a.layer = "sea"; } }
    else if (a.state === "wade") { var done = go(a, dt, a.wx, a.wy, 15); a.vis = HEAD + (FULL - HEAD) * clamp((a.y - a.wy) / (top - a.wy), 0, 1); if (done) { a.state = "swim"; a.t0 = t; a.hx = a.wx; a.hy = a.wy; a.nextMove = t + rnd(3, 8); } }
    else if (a.state === "swim") {
      a.vis = HEAD;
      if (t - a.t0 > a.stay || C.closing || (!a.forced && (C.wet || C.storm || C.L.d < 0.3))) { a.state = "back"; return; }
      if (t > a.nextMove) { a.hx = clamp(a.wx + rnd(-30, 30), 24, 546); a.hy = clamp(a.wy + rnd(-8, 8), 344, 386); a.nextMove = t + rnd(4, 10); if (Math.random() < 0.35) splash(a.x, a.y - 6, 6); }
      go(a, dt, a.hx, a.hy, 7); say(a, t, ["sun", "smile", "fish", "heart", "note"], 16);
    }
    else if (a.state === "back") { var d2 = go(a, dt, a.sx, top, 15); a.vis = HEAD + (FULL - HEAD) * clamp((a.y - a.wy) / (top - a.wy), 0, 1); if (d2) { a.state = "out"; a.layer = null; } }
    else if (go(a, dt, -26, WALK_Y)) return false;
  }
  function drawSwim(a, t) {
    var sw = a.state === "swim", y = a.y + (sw ? Math.sin(t * 2 + a.ph) * 1.5 : 0), wr = WEAR; WEAR = "d";
    putWater(walkFrame(a.v, sw ? 0 : Math.floor(a.walk) % 2, a.dir), a.x, y, a.vis);
    if (sw && Math.sin(t * 1.1 + a.ph * 3) > 0.82) { var V = VARIANTS[a.v], up = Math.floor(t * 6) % 2; R(a.x - 12, y - 12 - up * 3, 3, 9, V.skin); R(a.x + 9, y - 9 - (1 - up) * 3, 3, 9, V.skin); R(a.x - 14, y - 16, 2, 2, "#ffffff"); R(a.x + 13, y - 14, 2, 2, "#ffffff"); }
    if (t < a.bubbleUntil) bubble(a.x + 12, y - a.vis - 2, a.icon);
    WEAR = wr;
  }

  /* ---------- 4. paddle board: someone glides along standing on a board, paddling on one side and then the other ----------
     Comes in from the left, turns around near the middle and paddles back. Now and then they lose their balance, fall in
     with a splash and finish the trip kneeling. */
  function evPaddle(t, C, force) {
    var y0 = rnd(346, 372);
    actor({ zone: "surf", layer: "sea", x: -34, y: y0, y0: y0, dir: 1, state: "ride", turnX: rnd(300, 490), wipe: Math.random() < 0.2, forced: force, sp: rnd(16, 22), ph: rnd(0, 6), board: pick(["#ffd36b", "#e8453c", "#f4f4f4", "#ff9ad5", "#9bff8a"]),
      step: function (a, t, dt) {
        if (!a.forced && (CTX.storm || CTX.L.d < 0.3) && a.dir > 0) a.dir = -1;                               // weather turned or night is falling: head back
        if (a.state === "ride") { a.x += a.dir * a.sp * dt; a.y = a.y0 + Math.sin(t * 0.9 + a.ph) * 1.5;
          if (a.dir > 0 && a.x >= a.turnX) { if (a.wipe) { a.state = "wipe"; a.t0 = t; splash(a.x, a.y - 4, 14); } else a.dir = -1; }
          if (a.x < -48) return false; }
        else if (a.state === "wipe") { if (t - a.t0 > 2.6) { a.state = "kneel"; a.dir = -1; } }
        else { a.x -= 15 * dt; a.y = a.y0 + Math.sin(t * 0.9 + a.ph) * 1.5; if (a.x < -48) return false; }
      },
      drawSea: function (a, t) {
        var x = a.x, y = a.y, d = a.dir, V = VARIANTS[a.v], wr = WEAR, i, side = Math.floor(t * 0.8 + a.ph) % 2 ? 1 : -1, dip = Math.abs(Math.sin(t * 2.5 + a.ph)); WEAR = "d";
        var board = function (bx) { R(bx - 17, y, 34, 3, a.board); R(bx - 20, y + 1, 3, 2, a.board); R(bx + 17, y + 1, 3, 2, a.board); R(bx - 17, y + 3, 34, 1, "rgba(0,20,40,0.45)"); R(bx - 8, y + 1, 16, 1, "#2b2b33"); };
        if (a.state === "ride") {
          for (i = 0; i < 4; i++) R(d > 0 ? x - 24 - i * 7 : x + 20 + i * 7, y + 2 + (i % 2), 5 - i, 1, "rgba(255,255,255," + (0.6 - i * 0.13).toFixed(2) + ")");   // a gentle wake
          board(x); put(walkFrame(a.v, 0, d), x, y);
          var px = x + d * (side > 0 ? 9 : -3), top = y - 46;                                                 // the paddle: shaft from the hands down to the water, blade dipping
          for (i = 0; i < 6; i++) R(px + d * i * 1.2, top + i * 8, 2, 8, "#8a5a2b");
          R(px + d * 7 - 1, y - 1 + Math.round(dip * 3), 4, 7, "#3b2314"); R(x + d * 5, y - 38, 6, 3, V.skin);
          if (dip > 0.8) R(px + d * 8, y + 3, 6, 1, "rgba(255,255,255,0.7)");
        } else if (a.state === "wipe") {
          var e = t - a.t0; board(x + 8 + e * 2); if (e > 1.2) putWater(walkFrame(a.v, 0, -1), x - 12, y + 4, 24);
        } else {                                                                                               // kneeling, paddling home
          board(x); R(x - 5, y - 6, 10, 6, V.skin); R(x - 4, y - 20, 9, 14, SWIMS[a.v].style === 0 ? V.skin : SWIMS[a.v].c); R(x - 5, y - 30, 8, 8, V.skin); R(x - 6, y - 32, 10, 3, V.hair);
          R(x - 12 + Math.round(dip * 3), y - 16, 2, 20, "#8a5a2b"); R(x - 13 + Math.round(dip * 3), y + 1, 4, 5, "#3b2314");
        }
        WEAR = wr;
      } });
  }

  /* ---------- 5. dolphins: a pod of 2-4 leaping far out, by day only ---------- */
  function drawDolphin(x, y, d, ang) {
    var cs = Math.cos(ang), sn = Math.sin(ang), body = "#2f4d68", SZ = [3, 5, 7, 8, 7, 5, 4];
    R(x - d * 13 * cs - 1, y - 13 * sn - 5, 3, 10, body);                                                                        // tail flukes
    for (var j = -3; j <= 3; j++) { var px = x + d * j * 3.4 * cs, py = y + j * 3.4 * sn, s = SZ[j + 3]; R(px - s / 2, py - s / 2, s + 1, s, body);
      if (j === 0) R(px - d * 2 - 2, py - s / 2 - 3, 4, 3, body);                                                                 // dorsal fin
      if (j >= -1 && j <= 2) R(px - 2, py + s / 2 - 2, 5, 2, "#c9dde6"); }                                                         // pale belly
    R(x + d * 13.5 * cs - 2, y + 13.5 * sn - 1, 4, 2, body);                                                                      // snout
  }
  function evDolphins(t, C, force) {
    var d = Math.random() < 0.5 ? 1 : -1, n = 2 + Math.floor(rnd(0, 2.99)), pod = [];
    for (var i = 0; i < n; i++) pod.push({ off: i * rnd(20, 30), per: rnd(2.8, 3.8), ph: rnd(0, 1), hgt: rnd(17, 26), dy: rnd(-4, 5), u: 1, jump: false });
    actor({ zone: "dolph", layer: "sea", x: d > 0 ? -20 : 545, y: rnd(308, 322), dir: d, pod: pod, t0: t, sp: rnd(24, 32), forced: force,
      step: function (a, t, dt) {
        a.x += a.dir * a.sp * dt; var off = a.pod[a.pod.length - 1].off, quit = !a.forced && (CTX.L.d < 0.4 || CTX.storm);
        for (var i = 0; i < a.pod.length; i++) { var p = a.pod[i], x = a.x - a.dir * p.off, u = ((t - a.t0) / p.per + p.ph) % 1;
          if (u < p.u) { p.jump = !quit && x > 10 && x < 490; if (p.jump) splash(x, a.y + p.dy, 4); }                           // a new cycle starts: leap only while in open water
          p.u = u; }
        if (a.dir > 0 ? a.x - off > 560 : a.x + off < -30) return false;
      },
      drawSea: function (a, t) {
        for (var i = 0; i < a.pod.length; i++) { var p = a.pod[i], x = a.x - a.dir * p.off, y = a.y + p.dy, u = p.u;
          if (p.jump && u < 0.36) { var s = u / 0.36; drawDolphin(x + a.dir * s * 16, y - Math.sin(s * Math.PI) * p.hgt, a.dir, -0.85 * Math.cos(s * Math.PI)); if (s > 0.88) { R(x + a.dir * 18 - 5, y - 2, 10, 2, "#ffffff"); R(x + a.dir * 18 - 2, y - 5, 2, 3, "#ffffff"); R(x + a.dir * 18 + 3, y - 4, 2, 2, "#ffffff"); } }
          else if (p.jump && u > 0.6 && u < 0.76) { R(x - 2, y - 4, 4, 4, "#2f4d68"); R(x - 7, y, 14, 1, "rgba(255,255,255,0.6)"); } }      // just the fin between leaps
      } });
  }

  /* ---------- 6. two people meet on the sand and chat; a couple ends with a kiss ---------- */
  var TALK = ["smile", "sun", "drink", "note", "fish", "star", "smile", "excl"];
  function evMeet(t, C, force, kiss) {
    var tx = sandX(150, 520), ty = rnd(507, 526), v1 = Math.floor(Math.random() * VARIANTS.length), v2 = (v1 + 1 + Math.floor(Math.random() * (VARIANTS.length - 1))) % VARIANTS.length;
    if (kiss) { v1 = pick(MEN); v2 = pick(WOMEN); if (Math.random() < 0.5) { var sw = v1; v1 = v2; v2 = sw; } }       // a couple is always a man and a woman
    var G = { here: 0, t0: 0, kiss: kiss, dur: rnd(8, 16), seed: Math.floor(rnd(0, 8)), tx: tx };
    for (var i = 0; i < 2; i++) actor({ zone: "sand", grp: G, i: i, v: i ? v2 : v1, x: -16 - i * 22, y: ty, tx: tx + (i ? -9 : 9), state: "in", forced: force,
      step: function (a, t, dt) {
        var G = a.grp;
        if (a.state === "in") { if (go(a, dt, a.tx, a.y)) { a.state = "talk"; a.dir = a.i ? 1 : -1; if (++G.here === 2) G.t0 = t; } }
        else if (a.state === "talk") { if (G.here === 2 && (t - G.t0 > G.dur || CTX.closing || (!a.forced && CTX.wet))) { if (G.kiss && !CTX.closing) { a.state = "kiss"; a.x = a.tx + (a.i ? 4 : -4); G.k0 = t; } else a.state = "out"; } }
        else if (a.state === "kiss") { if (t - G.k0 > 4.5) a.state = "out"; }
        else if (go(a, dt, -26, a.y)) return false;
      },
      draw: function (a, t) {
        var G = a.grp;
        if (a.state === "talk" || a.state === "kiss") put(walkFrame(a.v, 0, a.dir), a.x, a.y); else walker(a);
        if (a.state === "talk" && G.here === 2) { var turn = Math.floor((t - G.t0) / 2.4); if (turn % 2 === a.i && (t - G.t0) % 2.4 < 2) bubble(a.x + (a.i ? -4 : 8), a.y - 70, G.kiss && turn > 2 && turn % 3 === 0 ? "heart" : TALK[(turn * 3 + G.seed) % TALK.length]); }
        if (a.state === "kiss" && a.i === 0) { var e = t - G.k0, hy = a.y - 70 - e * 5; bubble(G.tx + 1, hy, "heart"); if (e > 1) { R(G.tx - 12, hy + 10 - e * 2, 2, 2, "#e8453c"); R(G.tx + 13, hy + 16 - e * 3, 2, 2, "#ff9ad5"); } }
      } });
  }

  /* ---------- 7. a scuffle at the bar: two seated patrons argue, a cartoon dust cloud, then they make up or one walks off dizzy ---------- */
  function evFight(t, C, force) {
    var s = [], i; for (i = 0; i < agents.length; i++) if (agents[i].kind === "patron" && agents[i].state === "sit") s.push(agents[i]);
    if (s.length < 2) return false;
    s.sort(function (p, q) { return p.stool - q.stool; }); var k = Math.floor(rnd(0, s.length - 1.001)), a = s[k], b = s[k + 1], cx = (a.tx + b.tx) / 2;
    a.state = b.state = "fight"; a.y = b.y = WALK_Y - 2; a.punch = b.punch = 0; a.brawl = b.brawl = false; a.bubbleUntil = b.bubbleUntil = 0; a.dizzy = b.dizzy = false;
    actor({ zone: "bar", x: cx, y: WALK_Y - 1, a: a, b: b, t0: t, dur: rnd(5, 8), makeup: Math.random() < 0.55, phase: 0,
      step: function (c, t, dt) {
        var e = t - c.t0, a = c.a, b = c.b, cx = c.x;
        if (e < 3) { if (go(a, dt, cx - 11, a.y)) a.dir = 1; if (go(b, dt, cx + 11, b.y)) b.dir = -1;
          var sp = Math.floor(e / 0.8) % 2 ? a : b; sp.icon = "excl"; sp.bubbleUntil = t + 0.1; }
        else if (e < 3 + c.dur) { c.phase = 1; a.dir = 1; b.dir = -1; a.x = cx - 7 + Math.sin(t * 11) * 2; b.x = cx + 7 + Math.sin(t * 13 + 1) * 2; a.brawl = b.brawl = true; a.punch = Math.floor(t * 5) % 2; b.punch = 1 - a.punch; }
        else if (c.phase < 2) { c.phase = 2; c.t1 = t; a.brawl = b.brawl = false; a.x = cx - 12; b.x = cx + 12;
          if (c.makeup) { a.icon = "smile"; b.icon = "smile"; a.bubbleUntil = b.bubbleUntil = t + 2.4; }
          else { c.loser = Math.random() < 0.5 ? a : b; c.loser.dizzy = true; c.loser.bubbleUntil = t + 9; } }
        else if (t - c.t1 > 2.6) {
          a.y = b.y = WALK_Y; a.state = b.state = "in";                                                   // back to their stools...
          if (!c.makeup) { c.loser.state = "out"; stools[c.loser.stool] = false; }                          // ...except the one who has had enough
          return false;
        }
      },
      draw: function (c, t) {
        var e = t - c.t0, i;
        if (e < 3 + c.dur && Math.floor(t * 2) % 2) bubble(X + 174, 330, "excl");                         // the bartender is not amused
        if (c.phase === 1) {
          for (i = 0; i < 7; i++) R(c.x + Math.sin(t * 9 + i * 2.1) * 17 - 5, WALK_Y - 30 + Math.cos(t * 7 + i * 1.7) * 20 - 4, 9 + (i % 3) * 2, 7, i % 2 ? "rgba(244,236,214,0.9)" : "rgba(228,207,152,0.9)");
          for (i = 0; i < 3; i++) { var sx = c.x + Math.sin(t * 5 + i * 2.4) * 24, sy = WALK_Y - 34 + Math.cos(t * 6 + i * 2) * 26; R(sx - 2, sy, 5, 1, "#ffd36b"); R(sx, sy - 2, 1, 5, "#ffd36b"); }
        }
      } });
  }

  /* ---------- 8. feeding the seagulls: someone scatters crumbs and a few gulls fly in, peck around and leave ---------- */
  function drawGull(g, t) {
    var x = g.x, y = g.y, d = g.d, W = "#f4f4f4", G = "#a9aeba";
    if (g.st === "land") { var pk = t < g.peck ? 3 : 0;
      R(x - 4, y - 6, 8, 4, W); R(x - 3, y - 6, 6, 2, G); R(d > 0 ? x - 6 : x + 4, y - 6, 2, 2, "#555555");
      R(d > 0 ? x + 3 : x - 6, y - 9 + pk, 3, 3, W); R(d > 0 ? x + 6 : x - 8, y - 8 + pk, 2, 1, "#ff9d3b"); R(x - 2, y - 2, 1, 2, "#ff9d3b"); R(x + 1, y - 2, 1, 2, "#ff9d3b"); }
    else { var up = Math.sin(t * 16 + x * 0.1) > 0;
      R(x - 4, y, 8, 3, W); R(d > 0 ? x + 4 : x - 6, y - 1, 2, 2, W); R(d > 0 ? x + 6 : x - 8, y, 2, 1, "#ff9d3b");
      if (up) { R(x - 7, y - 3, 6, 2, G); R(x + 1, y - 3, 6, 2, G); R(x - 9, y - 5, 3, 2, G); R(x + 6, y - 5, 3, 2, G); } else { R(x - 7, y + 2, 6, 2, G); R(x + 1, y + 2, 6, 2, G); } }
  }
  function flyTo(g, dt, sp) { var dx = g.tx - g.x, dy = g.ty - g.y, d = Math.sqrt(dx * dx + dy * dy), st = sp * dt; if (Math.abs(dx) > 1) g.d = dx > 0 ? 1 : -1; if (d <= st) { g.x = g.tx; g.y = g.ty; return true; } g.x += dx / d * st; g.y += dy / d * st; return false; }
  function evGulls(t, C, force) {
    var tx = sandX(170, 500), ty = rnd(508, 522), n = 4 + Math.floor(rnd(0, 3.99)), gs = [];
    for (var i = 0; i < n; i++) gs.push({ x: tx + rnd(-320, 320), y: -12 - rnd(0, 80), tx: 0, ty: 0, st: "wait", at: rnd(1.5, 9), d: 1, next: 0, peck: 0 });
    actor({ zone: "sand", x: -16, y: WALK_Y, tx: tx, ty: ty, state: "in", stay: rnd(26, 46), gulls: gs, forced: force, nextThrow: 0, throwUntil: 0, crumbT: -9, cx: 0, cy: 0,
      step: function (a, t, dt) {
        var C = CTX, i, g, alive = 0;
        if (a.state === "in") { if (go(a, dt, a.tx, a.ty)) { a.state = "feed"; a.t0 = t; a.dir = a.tx < 330 ? 1 : -1; } }
        else if (a.state === "feed") {
          if (t - a.t0 > a.stay || C.closing || (!a.forced && (C.wet || C.L.d < 0.3))) { a.state = "out"; a.tOut = t; }
          else if (t > a.nextThrow) { a.nextThrow = t + rnd(1.4, 2.6); a.throwUntil = t + 0.45; a.cx = a.x + a.dir * rnd(22, 60); a.cy = a.y + rnd(-6, 8); a.crumbT = t; }
        } else if (!a.gone && go(a, dt, -26, WALK_Y)) a.gone = true;
        for (i = 0; i < a.gulls.length; i++) { g = a.gulls[i]; if (g.st === "done") continue; alive++;
          if (g.st === "wait") { if (a.state === "feed" && t - a.t0 > g.at) { g.st = "fly"; g.tx = a.x + a.dir * rnd(18, 66); g.ty = a.y + rnd(-8, 10); } else if (a.state === "out") g.st = "done"; }
          else if (g.st === "fly") { if (flyTo(g, dt, 90)) { g.st = "land"; g.next = t + rnd(0.3, 1); } }
          else if (g.st === "land") {
            if (a.state === "out" && t - a.tOut > g.at * 0.4) { g.st = "away"; g.tx = g.x + rnd(-260, 260); g.ty = -30; }
            else if (t > g.next) { g.next = t + rnd(0.5, 1.6); var mx = clamp(a.cx + rnd(-12, 12) - g.x, -9, 9); g.x += mx; g.y += clamp(a.cy + rnd(-6, 6) - g.y, -4, 4); if (Math.abs(mx) > 1) g.d = mx > 0 ? 1 : -1; g.peck = t + 0.35; } }
          else if (flyTo(g, dt, 110)) g.st = "done";
        }
        if (a.gone && !alive) return false;
      },
      draw: function (a, t) {
        var i, V = VARIANTS[a.v], d = a.dir;
        if (!a.gone) {
          if (a.state === "feed") { put(walkFrame(a.v, 0, d), a.x, a.y); R(a.x - d * 10 - 2, a.y - 26, 6, 8, "#c9a35a");                                   // paper bag in the other hand
            if (t < a.throwUntil) R(d > 0 ? a.x + 7 : a.x - 16, a.y - 44, 9, 4, V.skin); } else walker(a);
          var e = t - a.crumbT;
          if (e >= 0 && e < 0.45) { for (i = 0; i < 3; i++) { var k = e / 0.45, px = a.x + d * 12 + (a.cx - a.x - d * 12 + (i - 1) * 6) * k, py = a.y - 42 + (a.cy - a.y + 42) * k - Math.sin(k * Math.PI) * 14; R(px, py, 2, 2, "#f4e4b8"); } }
          else if (e < 2.2) for (i = 0; i < 3; i++) R(a.cx + (i - 1) * 6, a.cy + (i % 2) * 2, 2, 1, "#f4e4b8");
        }
        for (i = 0; i < a.gulls.length; i++) if (a.gulls[i].st !== "wait" && a.gulls[i].st !== "done") drawGull(a.gulls[i], t);
      } });
  }

  /* ---------- 9. weather and date extras: kite (wind), jogger (early), umbrella (rain), fireworks (fiestas), sea turtle (nesting season) ---------- */
  function evKite(t, C, force) {
    actor({ zone: "sand", x: -16, y: WALK_Y, tx: rnd(440, 480), ty: rnd(510, 522), state: "in", stay: rnd(45, 95), k: 0, forced: force, c1: pick(["#e8453c", "#ffd36b", "#ff9ad5"]), c2: pick(["#2bb3a9", "#5ea8ff", "#c4a2ff"]),
      step: function (a, t, dt) {
        var C = CTX;
        if (a.state === "in") { if (go(a, dt, a.tx, a.ty)) { a.state = "fly"; a.t0 = t; a.dir = 1; } }
        else if (a.state === "fly") { a.k = Math.min(1, a.k + dt / 5); if (t - a.t0 > a.stay || C.closing || (!a.forced && (C.wet || C.wind < 7))) a.state = "reel"; }
        else if (a.state === "reel") { a.k -= dt / 3; if (a.k <= 0) { a.k = 0; a.state = "out"; } }
        else if (go(a, dt, -26, WALK_Y)) return false;
      },
      draw: function (a, t) {
        if (a.state === "in" || a.state === "out") { walker(a); return; }
        put(walkFrame(a.v, 0, 1), a.x, a.y); R(a.x + 6, a.y - 47, 3, 10, VARIANTS[a.v].skin);
        var w = CTX ? CTX.windEff : 12, k = a.k, hx = a.x + 8, hy = a.y - 47, kx = hx + (58 + Math.sin(t * 0.5) * 11 + Math.min(18, w * 0.5)) * k, ky = hy - (244 + Math.sin(t * 0.83 + 1) * 9 + Math.sin(t * 2.7) * 2) * k, i, n = 36, sh = Math.ceil((hy - ky) / n) + 1;
        for (i = 1; i < n; i++) { var u = i / n; R(hx + (kx - hx) * u * u, hy + (ky - hy) * u, 1, sh, "rgba(255,255,255,0.65)"); }       // the line, bellied by the wind
        var ws = [2, 6, 10, 8, 6, 4, 2]; for (i = 0; i < 7; i++) R(kx - ws[i] / 2, ky - 6 + i * 2, ws[i], 2, i < 3 ? a.c1 : a.c2);
        for (i = 0; i < 5; i++) R(kx - 1 + Math.sin(t * 4 + i) * 2 - i, ky + 10 + i * 4, 2, 2, i % 2 ? a.c1 : a.c2);
      } });
  }
  function evCross(t, C, force, kind) {
    var d = Math.random() < 0.6 ? 1 : -1;
    actor({ zone: "path", mode: kind, x: d > 0 ? -16 : 976, y: rnd(512, 528), dir: d, sp: kind === "jog" ? 62 : (C.storm ? 58 : 36), c: pick(["#e8453c", "#2b2b33", "#ffd36b", "#5ea8ff"]),
      step: function (a, t, dt) { a.x += a.dir * a.sp * dt; a.walk += dt * a.sp / 4.4; return a.x > -30 && a.x < 990; },
      draw: function (a) {
        var f = Math.floor(a.walk) % 2; put(walkFrame(a.v, f, a.dir), a.x, a.y - (a.mode === "jog" ? f : 0));
        if (a.mode === "rain") { var ux = a.x + a.dir * 2, uy = a.y - 70; R(ux - 13, uy, 26, 3, a.c); R(ux - 10, uy - 3, 20, 3, a.c); R(ux - 6, uy - 5, 12, 2, a.c); R(ux, uy + 3, 1, 26, "#2b2b33"); }
      } });
  }
  /* The night's show: people walk to the water's edge first (LEAD seconds), then 60-95 s of rockets with a fast finale.
     Spectators stand with their backs to us. Up there their heads are above the sand band that the night tint covers, so
     near the shore they are painted in the "glow" pass (after the tint) from frames that carry the night colours already. */
  function nightHex(c) { if (c.charAt(0) !== "#") return c; var k = 0.72, r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16); return "rgb(" + Math.round(r * (1 - k) + 18 * k) + "," + Math.round(g * (1 - k) + 28 * k) + "," + Math.round(b * (1 - k) + 72 * k) + ")"; }
  function backFrame(v, f, night) {                       // standing with the back to us; f 0/1 = steps, 2 = both arms up
    var V = look(v);
    return frame("b" + v + f + (night ? "n" : "d"), 28, 44, 14, 42, function (Q0) {
      var Q = night ? function (x, y, w, h, c) { Q0(x, y, w, h, nightHex(c)); } : Q0;
      Q(-4, -34, 8, 8, V.skin); Q(-5, -36, 10, 7, V.hair); Q(-2, -28, 4, 2, V.skin);
      if (V.hat) { Q(-6, -38, 12, 2, V.hat); Q(-4, -41, 8, 3, V.hat); }
      Q(-5, -26, 10, 12, V.shirt); Q(-1, -26, 2, 12, "rgba(0,0,0,0.12)");
      if (f === 2) { Q(-8, -34, 3, 10, V.skin); Q(5, -34, 3, 10, V.skin); } else { Q(-7, -25, 2, 9, V.skin); Q(5, -25, 2, 9, V.skin); }
      if (f === 1) { Q(-5, -14, 3, 11, V.pants); Q(2, -14, 3, 12, V.pants); Q(-5, -3, 3, 2, "#2b1d14"); Q(2, -2, 3, 2, "#2b1d14"); }
      else { Q(-4, -14, 3, 12, V.pants); Q(1, -14, 3, 12, V.pants); Q(-4, -2, 3, 2, "#2b1d14"); Q(1, -2, 3, 2, "#2b1d14"); }
      if (V.g) Q(-6, -34, 12, 12, V.hair);
    });
  }
  var WATCH_X = [30, 56, 82, 108, 134, 196, 222, 248, 274, 300, 326, 430], LEAD = 26;      // free spots along the shore (clear of trunks, the tent spot and the fire pit)      // free spots along the shore (clear of trunks, fire pit and chairs)
  function spectators(t, until, force) {
    var xs = WATCH_X.slice(), n = 5 + Math.floor(rnd(0, 4.99));
    for (var i = 0; i < n; i++) actor({ zone: "show", x: -16 - i * 14, y: WALK_Y + rnd(-4, 6), sx: xs.splice(Math.floor(Math.random() * xs.length), 1)[0], sy: 398 + Math.floor(rnd(0, 6)), state: "in", until: until + rnd(2, 8), forced: force, nextBubble: t + LEAD + rnd(2, 20), nextCheer: t + LEAD + rnd(3, 14), cheerUntil: 0,
      step: function (a, t, dt) {
        if (a.state === "in") { if (go(a, dt, a.sx, a.y, 36)) a.state = "up"; }
        else if (a.state === "up") { if (go(a, dt, a.sx, a.sy, 30)) a.state = "watch"; }
        else if (a.state === "watch") {
          if (t > a.until || CTX.closing) { a.state = "down"; return; }
          say(a, t, ["star", "heart", "excl", "smile", "star"], 9);
          if (t > a.nextCheer) { a.cheerUntil = t + rnd(0.9, 1.8); a.nextCheer = t + rnd(6, 16); }
        }
        else if (a.state === "down") { if (go(a, dt, a.sx, 464, 26)) a.state = "out"; }
        else if (go(a, dt, -26, WALK_Y)) return false;
        a.layer = (a.state === "up" || a.state === "watch" || a.state === "down") && a.y < 460 ? "glow" : null;
      },
      draw: walker,
      drawSky: function (a, t, L) {
        var w = a.state === "watch"; put(backFrame(a.v, w ? (t < a.cheerUntil ? 2 : 0) : Math.floor(a.walk) % 2, L.d < 0.35), a.x, a.y - (w && t < a.cheerUntil ? Math.floor(t * 6) % 2 : 0));
        if (w && t < a.bubbleUntil) bubble(a.x + 10, a.y - 68, a.icon);
      } });
  }
  /* ---------- bicycles: one or two riders cross the beach ---------- */
  function wheel(cx, cy, sp) {
    var c = "#2b2b33"; R(cx - 4, cy - 7, 8, 2, c); R(cx - 4, cy + 5, 8, 2, c); R(cx - 7, cy - 4, 2, 8, c); R(cx + 5, cy - 4, 2, 8, c); R(cx - 6, cy - 6, 2, 2, c); R(cx + 4, cy - 6, 2, 2, c); R(cx - 6, cy + 4, 2, 2, c); R(cx + 4, cy + 4, 2, 2, c);
    if (sp) R(cx, cy - 5, 1, 10, "#8a8a96"); else R(cx - 5, cy, 10, 1, "#8a8a96"); R(cx - 1, cy - 1, 2, 2, "#c8ccd8");
  }
  function evBike(t, C, force) {
    var d = Math.random() < 0.5 ? 1 : -1, n = Math.random() < 0.4 ? 2 : 1, y = rnd(512, 524);
    for (var i = 0; i < n; i++) actor({ zone: "path", x: d > 0 ? -22 - i * 46 : 982 + i * 46, y: y + i * 6, dir: d, sp: rnd(70, 84) - i * 0, col: pick(["#e8453c", "#2bb3a9", "#ffd36b", "#5ea8ff", "#ff9ad5"]), bell: t + rnd(2, 9),
      step: function (a, t, dt) { a.x += a.dir * a.sp * dt; a.walk += dt * 9; return a.x > -90 && a.x < 1050; },
      draw: function (a, t) {
        var x = a.x, y = a.y, d = a.dir, V = VARIANTS[a.v], f = Math.floor(a.walk) % 2, leg = WEAR === "d" ? V.skin : V.pants, c = walkFrame(a.v, 0, d), top = 42;
        wheel(x - 12, y - 7, f); wheel(x + 12, y - 7, f);
        R(x - 12, y - 9, 12, 2, a.col); R(x - 2, y - 9, 2, 2, a.col); for (var k = 0; k < 6; k++) { R(x - 11 + k * 2 * 1, y - 10 - k * 2, 3, 2, a.col); R(x + d * 12 - d * k * 1.2 - 1, y - 9 - k * 2.4, 2, 3, a.col); }
        R(x - 8, y - 22, 16, 2, a.col); R(x - d * 8 - 4, y - 25, 8, 3, "#2b1d14"); R(x + d * 7, y - 30, 2, 9, "#8a8a96"); R(x + d * 6 - 1, y - 31, 5, 2, "#2b2b33");       // top tube, saddle, stem and bars
        R(x - d * 3 - 1, y - 24, 3, 9 + f * 4, leg); R(x - d * 1 + 1, y - 24, 3, 13 - f * 4, leg); R(x - 4, y - 12 + f * 3, 8, 2, "#555555");                               // legs on the pedals
        P.ctx().drawImage(c, 0, 0, c.width, top, Math.round(x - d * 5 - c.ox), Math.round(y - 25 - top), c.width, top);                                                      // head and torso, seated
        R(d > 0 ? x - 1 : x - 8, y - 44, 9, 3, V.skin);                                                                                                                      // arms to the bars
        if (CTX && CTX.L.d < 0.3) { R(x + d * 9, y - 28, 3, 3, "#fff2cc"); }
        if (t > a.bell && t < a.bell + 1.2) bubble(x + 4, y - 74, "note");
      } });
  }

  /* ---------- camping: some nights a few friends pitch a tent on the upper beach, sleep in it and pack up at dawn ----------
     One controller actor owns the tent and its people. Roughly one night in three (by date), starting between 21:30 and
     midnight; it stays through the hours when the bar is closed and nothing else happens. */
  function campNight(C) { var h = Math.imul((C.month * 31 + C.dom) ^ 0x5bd1e995, 2654435761) >>> 0; h ^= h >>> 14; return h % 3 === 0; }
  var TENT = { x: 384, y: 436 }, camp = null;                // between the right palm and the beach chairs, clear of the now-playing block
  function drawTent(k, lit) {                              // k = 0..1 how far it is pitched
    var x = TENT.x, y = TENT.y, H = Math.round(36 * k), r, w;
    if (H < 3) { R(x - 22, y - 3, 44, 3, "#ff7f50"); return; }
    for (r = 0; r <= H; r++) { w = Math.round(26 * r / H); R(x - w, y - H + r, w, 1, "#ff7f50"); R(x, y - H + r, w, 1, "#e0633a"); }
    R(x - 1, y - H - 2, 2, H + 2, "#f4e4b8");                                                                // ridge seam and pole tip
    if (k >= 1) { for (r = 0; r < 20; r++) { w = Math.round(7 * r / 20); R(x - w, y - 20 + r, w * 2, 1, lit ? "#ffd98a" : "#3b2314"); }               // the door
      R(x - 34, y - 1, 3, 2, "#8a8a96"); R(x + 32, y - 1, 3, 2, "#8a8a96"); for (r = 0; r < 5; r++) { R(x - 26 - r * 2, y - 8 + r * 2, 1, 1, "#f4f4f4"); R(x + 26 + r * 2, y - 8 + r * 2, 1, 1, "#f4f4f4"); } }
  }
  function evCamp(t, C, force) {
    var n = 2 + Math.floor(rnd(0, 1.99)), ppl = [];
    for (var i = 0; i < n; i++) ppl.push({ v: Math.floor(Math.random() * VARIANTS.length), x: -16 - i * 20, y: WALK_Y, sx: [360, 408, 384][i], sy: [452, 452, 460][i], dir: 1, walk: 0, st: "in", at: 0 });
    camp = actor({ zone: "camp", x: TENT.x, y: TENT.y, state: "arrive", t0: t, k: 0, lamp: false, ppl: ppl, forced: force, hang: rnd(25, 45), zz: 0,
      step: function (c, t, dt) {
        var i, p, all = true, C = CTX, e = t - c.t0;
        if (c.state === "arrive") { for (i = 0; i < c.ppl.length; i++) { p = c.ppl[i]; if (!go(p, dt, p.sx, p.sy)) all = false; } if (all) { c.state = "pitch"; c.t0 = t; } }
        else if (c.state === "pitch") { c.k = Math.min(1, e / 8); for (i = 0; i < c.ppl.length; i++) c.ppl[i].dir = c.ppl[i].sx < TENT.x ? 1 : -1; if (e > 9) { c.state = "hang"; c.t0 = t; c.lamp = true; } }
        else if (c.state === "hang") { if (e > c.hang) { c.state = "enter"; c.t0 = t; } }
        else if (c.state === "enter") { for (i = 0; i < c.ppl.length; i++) { p = c.ppl[i]; if (p.st === "gone") continue; all = false; if (e > i * 2.2 && go(p, dt, TENT.x, TENT.y + 2)) p.st = "gone"; } if (all) { c.state = "sleep"; c.t0 = t; } }
        else if (c.state === "sleep") {
          if (e > 150) c.lamp = false;                                                                        // lights out after a while
          if (t > c.zz) c.zz = t + rnd(7, 14);
          if (c.forced ? e > 45 : (C.L.d > 0.2 && C.h >= 5 && C.h < 14 && !C.wet) || e > 12 * 3600) { c.state = "wake"; c.t0 = t; c.lamp = false; for (i = 0; i < c.ppl.length; i++) { p = c.ppl[i]; p.st = "in"; p.x = TENT.x; p.y = TENT.y + 2; } }
        }
        else if (c.state === "wake") { for (i = 0; i < c.ppl.length; i++) { p = c.ppl[i]; if (e > i * 2 && !go(p, dt, p.sx, p.sy)) all = false; if (e <= i * 2) all = false; } if (all && e > c.ppl.length * 2 + 5) { c.state = "pack"; c.t0 = t; } }
        else if (c.state === "pack") { c.k = Math.max(0, 1 - e / 5); if (e > 6) { c.state = "leave"; } }
        else { for (i = 0; i < c.ppl.length; i++) if (!go(c.ppl[i], dt, -30 - i * 16, WALK_Y)) all = false; if (all) { camp = null; return false; } }
      },
      draw: function (c, t) {
        var i, p, s = c.state;
        if (s !== "arrive" && s !== "leave") drawTent(c.k, c.lamp);
        for (i = 0; i < c.ppl.length; i++) { p = c.ppl[i]; if (p.st === "gone" || s === "sleep") continue; if (s === "wake" && t - c.t0 <= i * 2) continue;
          if (s === "hang") { put(groundSitFrame(p.v, p.dir, 0), p.x, p.y); }
          else if (s === "wake" && p.x === p.sx && p.y === p.sy) put(frontFrame(p.v, Math.floor(t * 3) % 2), p.x, p.y);               // a good stretch
          else if (s === "pitch" || s === "pack") put(walkFrame(p.v, Math.floor(t * 3 + i) % 2, p.dir), p.x, p.y);
          else put(walkFrame(p.v, Math.floor(p.walk) % 2, p.dir), p.x, p.y); }
        if (s === "hang") { R(TENT.x - 3, TENT.y + 4, 6, 8, "#3b3b46"); R(TENT.x - 2, TENT.y + 6, 4, 4, "#ffd36b"); if (Math.floor(t / 5) % 2) bubble(c.ppl[0].x + 8, c.ppl[0].y - 50, Math.floor(t / 10) % 2 ? "star" : "note"); }
        if (s === "sleep" && t > c.zz - 3 && t < c.zz) bubble(TENT.x + 18, TENT.y - 40, "zzz");
      } });
  }

  var FWC = ["255,211,107", "255,94,122", "94,242,255", "155,255,138", "196,162,255", "255,157,59"];
  function fx(type, data) { if (!warming && global.Ambient && global.Ambient.onFx) { try { global.Ambient.onFx(type, data); } catch (e) {} } }   // hue.js listens: the room follows the show
  function evFireworks(t, C, force) {
    var dur = rnd(60, 95);
    spectators(t, t + LEAD + dur, force);
    actor({ zone: "sky", layer: "glow", x: 0, y: 0, t0: t + LEAD, dur: dur, next: t + LEAD, rockets: [], sparks: [], forced: force,
      step: function (a, t, dt) {
        var i, k, r, s, e = t - a.t0, on = e >= 0 && e < a.dur && (a.forced || !CTX.wet), wait = e < 0 && (a.forced || !CTX.wet);
        if (on && t > a.next && a.sparks.length < 120) { a.next = t + (e > a.dur - 7 ? rnd(0.2, 0.45) : rnd(0.5, 1.6)); a.rockets.push({ x: rnd(60, 600), y: HOR_Y - 2, ty: rnd(46, 150), vy: -rnd(110, 140), c: pick(FWC) }); }
        for (i = a.rockets.length - 1; i >= 0; i--) { r = a.rockets[i]; r.y += r.vy * dt;
          if (r.y <= r.ty) { for (k = 0; k < 24; k++) { var an = k / 24 * 6.283, sp = k % 2 ? rnd(40, 58) : rnd(20, 30); a.sparks.push({ x: r.x, y: r.y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, life: rnd(1.1, 1.7), c: k % 3 ? r.c : "255,255,255" }); } a.rockets.splice(i, 1); fx("burst", r.c); } }
        for (i = a.sparks.length - 1; i >= 0; i--) { s = a.sparks[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 24 * dt; s.vx *= 1 - dt * 0.8; s.life -= dt; if (s.life <= 0) a.sparks.splice(i, 1); }
        if (on && !a.started) { a.started = true; fx("showStart"); }
        if (!on && !wait && !a.rockets.length && !a.sparks.length) { if (a.started) fx("showEnd"); return false; }
      },
      drawSky: function (a) {
        var i, r, s;
        for (i = 0; i < a.rockets.length; i++) { r = a.rockets[i]; R(r.x, r.y, 2, 3, "#fff2cc"); R(r.x, r.y + 3, 1, 5, "rgba(255,200,120,0.5)"); }
        for (i = 0; i < a.sparks.length; i++) { s = a.sparks[i]; var z = s.life > 0.8 ? 3 : 2; R(s.x, s.y, z, z, "rgba(" + s.c + "," + Math.min(1, s.life).toFixed(2) + ")"); R(s.x - s.vx * 0.06, s.y - s.vy * 0.06, 1, 1, "rgba(" + s.c + ",0.5)"); }
      } });
  }
  function evTurtle(t, C, force) {
    actor({ zone: "sand", x: rnd(40, 76), y: SHORE_Y + 3, ty: rnd(430, 446), state: "up", forced: force,
      step: function (a, t, dt) {
        if (a.state === "up") { if (go(a, dt, a.x, a.ty, 5)) { a.state = "nest"; a.t0 = t; } }
        else if (a.state === "nest") { if (t - a.t0 > 24) a.state = "down"; }
        else if (go(a, dt, a.x, SHORE_Y + 2, 6)) return false;
      },
      draw: function (a, t) {
        var x = a.x, y = a.y, f = a.state === "nest" ? Math.floor(t * 3) % 2 : Math.floor(t * 1.5) % 2, sk = "#7a9a6a";
        R(x - 2, a.state === "down" ? y : y - 13, 4, 4, sk); R(x - 9, y - 9 + f, 3, 4, sk); R(x + 6, y - 8 - f, 3, 4, sk); R(x - 8, y - 2 - f, 3, 2, sk); R(x + 5, y - 3 + f, 3, 2, sk);
        R(x - 6, y - 9, 12, 8, "#3f6b4a"); R(x - 4, y - 10, 8, 10, "#3f6b4a"); R(x - 3, y - 7, 2, 2, "#5f8f62"); R(x + 1, y - 5, 2, 2, "#5f8f62"); R(x - 2, y - 3, 2, 1, "#5f8f62");
        if (a.state === "nest") { R(x - 11 - f * 2, y, 2, 2, "#e4cf98"); R(x + 10 + f * 2, y - 1, 2, 2, "#e4cf98"); }
      } });
  }

  /* ---------- 10. carne asada: someone lights the grill beside the bar and cooks for a few friends ----------
     They come in from the right edge (the grill is right there). The cook wears an apron and works the tongs; the others
     stand around with a drink, chat, and get served now and then. The grill only burns while this runs. */
  var GRILL_SPOTS = [[888, 524, 1], [866, 514, 1], [950, 524, -1], [902, 534, 1]];
  function evGrill(t, C, force) {
    var n = 2 + Math.floor(rnd(0, C.weekend ? 2.99 : 1.99)), G = { t0: t, lit: false, stay: rnd(80, 160), done: false, cookAt: 0, serve: -1, serveUntil: 0, nextServe: 0, n: n, forced: force };
    grill = G;
    actor({ zone: "grill", grp: G, x: 978, y: 511, state: "in", v: pick(MEN),
      step: function (a, t, dt) {
        var G = a.grp, C = CTX;
        if (a.state === "in") { if (go(a, dt, 913, 511)) { a.state = "cook"; a.dir = 1; G.lit = true; G.t0 = t; G.cookAt = t; G.nextServe = t + rnd(14, 22); } }
        else if (a.state === "cook") {
          if (t - G.cookAt > G.stay || C.closing || (!G.forced && C.wet)) { a.state = "out"; G.lit = false; G.done = true; return; }
          if (t > G.nextServe) { G.serve = Math.floor(Math.random() * G.n); G.serveUntil = t + 3; G.nextServe = t + rnd(16, 28); }
          say(a, t, ["meat", "smile", "note", "meat"], 12);
        }
        else if (go(a, dt, 992, 511)) { if (grill === a.grp) grill = null; return false; }
      },
      draw: function (a, t) {
        if (a.state !== "cook") { walker(a); return; }
        var V = VARIANTS[a.v], G = a.grp, up = t < G.serveUntil ? 6 : Math.round(Math.abs(Math.sin(t * 2.2)) * 2);
        put(walkFrame(a.v, 0, 1), a.x, a.y);
        R(a.x - 6, a.y - 38, 12, 18, "#f4f4f4"); R(a.x - 3, a.y - 41, 6, 3, "#f4f4f4"); R(a.x - 4, a.y - 30, 8, 1, "#c0392b");          // apron
        if (!V.hat) { R(a.x - 6, a.y - 61, 12, 5, "#f4f4f4"); R(a.x - 7, a.y - 65, 14, 5, "#ffffff"); }                                   // chef's hat
        R(a.x + 6, a.y - 30 - up, 9, 3, V.skin); R(a.x + 14, a.y - 29 - up, 8, 1, "#c8ccd8"); R(a.x + 14, a.y - 27 - up, 8, 1, "#c8ccd8"); // arm and tongs over the grate
        if (t < G.serveUntil) R(a.x + 20, a.y - 31 - up, 4, 3, "#8a4a2b");                                                               // a piece held up for whoever is next
        if (t < a.bubbleUntil) bubble(a.x - 4, a.y - 74, a.icon);
      } });
    for (var i = 0; i < n; i++) actor({ zone: "grill", grp: G, i: i, spot: GRILL_SPOTS[i], x: 996 + i * 18, y: GRILL_SPOTS[i][1], state: "in", nextBubble: t + rnd(12, 26),
      step: function (a, t, dt) {
        var G = a.grp;
        if (a.state === "in") { if (go(a, dt, a.spot[0], a.spot[1])) { a.state = "hang"; a.dir = a.spot[2]; } }
        else if (a.state === "hang") { if (G.done) { a.state = "out"; return; } if (G.serve === a.i && t < G.serveUntil) { a.icon = "meat"; a.bubbleUntil = G.serveUntil + 1.5; a.nextBubble = t + rnd(8, 16); } else say(a, t, ["drink", "smile", "note", "sun", "heart", "meat"], 11); }
        else if (go(a, dt, 992 + a.i * 4, a.y)) return false;
      },
      draw: function (a, t) {
        if (a.state !== "hang") { walker(a); return; }
        put(walkFrame(a.v, 0, a.dir), a.x, a.y);
        R(a.x + a.dir * 8 - 1, a.y - 33, 3, 8, "#c98b2a"); R(a.x + a.dir * 8 - 1, a.y - 36, 2, 3, "#e6c87a");                           // a cold one in hand
        if (t < a.bubbleUntil) bubble(a.x + a.dir * 4, a.y - 72, a.icon);
      } });
  }

  /* ---------- 11. ocurrencias: small random acts, a different set every day ----------
     Twelve little things a sim may suddenly do. Each date picks four of them (seeded by the date, so the whole day is
     consistent and tomorrow is different); the first one is the day's star and comes up about twice as often.
     One act at a time (zone "act"). The dev overlay can fire any of them, today's or not. */
  var ACTS = ["baile", "rueda", "resbalon", "sombrero", "castillo", "malabares", "guitarra", "saludo", "cangrejo", "siesta", "volibol"];   // (yoga is a regular morning class since v0.5.1)
  var actsKey = "", actsToday = {}, actsList = [], castles = [];
  function todaysActs(S) {
    var key = S.year + "-" + S.month + "-" + S.day; if (key === actsKey) return actsToday;
    var seed = Math.imul((S.year * 372 + S.month * 31 + S.day) ^ 0x9E3779B9, 2654435761) >>> 0; seed ^= seed >>> 15; seed = Math.imul(seed, 2246822519) >>> 0; seed ^= seed >>> 13;   // scramble, so consecutive dates give unrelated picks
    var pool = ACTS.slice(), i, j, x;
    function rand() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    for (i = 0; i < 5; i++) rand();
    for (i = pool.length - 1; i > 0; i--) { j = Math.floor(rand() * (i + 1)); x = pool[i]; pool[i] = pool[j]; pool[j] = x; }
    actsKey = key; actsList = pool.slice(0, 4); actsToday = {}; for (i = 0; i < 4; i++) actsToday[actsList[i]] = i === 0 ? 2 : 1;
    return actsToday;
  }
  function frontFrame(v, wave) {                          // facing us, one arm up (wave 0/1 moves the hand)
    var V = look(v);
    return frame("o" + v + wave, 30, 48, 15, 46, function (Q) {
      Q(-4, -34, 8, 8, V.skin); Q(-5, -36, 10, 3, V.hair); Q(-2, -31, 1, 1, "#2b1d14"); Q(1, -31, 1, 1, "#2b1d14"); Q(-2, -28, 4, 1, "#a05a3a");
      if (V.hat) { Q(-6, -38, 12, 2, V.hat); Q(-4, -41, 8, 3, V.hat); }
      Q(-5, -26, 10, 12, V.shirt); Q(-7, -25, 3, 9, V.skin);
      Q(4, -30, 3, 6, V.skin); Q(wave ? 7 : 5, -38, 3, 9, V.skin); Q(wave ? 7 : 5, -41, 4, 4, V.skin);
      Q(-4, -14, 3, 12, V.pants); Q(1, -14, 3, 12, V.pants); Q(-5, -2, 4, 2, "#2b1d14"); Q(1, -2, 4, 2, "#2b1d14");
      if (V.g) { Q(-6, -34, 2, 12, V.hair); Q(4, -34, 2, 12, V.hair); }
    });
  }
  /* shared skeleton: walk in from the left to (tx, ty), do the act for `stay` seconds, walk out. o.act(a, t) draws the act. */
  function performer(t, o) {
    o.zone = "act"; o.x = o.x != null ? o.x : -16; o.y = o.y != null ? o.y : WALK_Y; o.state = "in"; o.nextBubble = t + rnd(3, 8);
    o.step = function (a, t, dt) {
      if (a.state === "in") { if (go(a, dt, a.tx, a.ty)) { a.state = "act"; a.t0 = t; if (a.begin) a.begin(a, t); } }
      else if (a.state === "act") { if (t - a.t0 > a.stay || CTX.closing || (!a.forced && CTX.wet)) { a.state = "out"; if (a.end) a.end(a, t); } else if (a.tick) a.tick(a, t, dt); }
      else if (go(a, dt, a.exitX != null ? a.exitX : -26, WALK_Y)) return false;
    };
    o.draw = function (a, t) { if (a.state === "act") a.act(a, t); else walker(a); if (t < (a.bubbleUntil || 0)) bubble(a.x + 8, a.y - 72, a.icon); };
    return actor(o);
  }
  function drawCastle(x, y, k) {                          // k = 0..1 how much of it is built
    var c = "#e4cf98", d = "#c9b27a";
    R(x - 11, y - 5, 22, 6, c); R(x - 11, y, 22, 1, d);
    if (k > 0.3) { R(x - 11, y - 12, 6, 7, c); R(x + 5, y - 12, 6, 7, c); R(x - 11, y - 14, 2, 2, c); R(x - 7, y - 14, 2, 2, c); R(x + 5, y - 14, 2, 2, c); R(x + 9, y - 14, 2, 2, c); }
    if (k > 0.6) { R(x - 4, y - 17, 8, 12, c); R(x - 4, y - 19, 2, 2, c); R(x + 2, y - 19, 2, 2, c); R(x - 1, y - 7, 3, 4, d); }
    if (k >= 1) { R(x, y - 27, 1, 9, "#5a3a1a"); R(x + 1, y - 27, 5, 3, "#e8453c"); }
  }
  /* morning yoga class: an instructor in front and three to five people on mats behind, all facing the sea and moving together */
  function evYoga(t, C, force) {
    var n = 3 + Math.floor(rnd(0, 2.99)), x0 = rnd(300, 336), stay = rnd(70, 120), mats = ["#c4a2ff", "#2bb3a9", "#ff9ad5", "#ffd36b", "#5ea8ff", "#ff7f50"];
    for (var i = 0; i <= n; i++) { var lead = i === 0, col = (i - 1) % 3, row = Math.floor((i - 1) / 3);
      performer(t, { v: lead ? pick(WOMEN) : undefined, x: -16 - i * 18, tx: lead ? x0 + 66 : x0 + col * 44 + row * 22, ty: lead ? 503 : 519 + row * 10, stay: stay, forced: force, mat: mats[i % mats.length], lead: lead,
        tick: function (a, t) { if (a.lead) say(a, t, ["sun", "smile", "heart"], 12); },
        act: function (a, t) { var p = Math.floor(t / 4.5) % 4, V = VARIANTS[a.v];                                  // the whole class shares the clock, so the poses are in step
          R(a.x - 14, a.y - 1, 28, 3, a.mat);
          if (p === 3) { put(groundSitFrame(a.v, 1, 1), a.x, a.y); return; }                                          // seated breathing
          put(backFrame(a.v, p === 1 ? 2 : 0, false), a.x, a.y);
          if (p === 2) { R(a.x - 14, a.y - 39, 7, 3, V.skin); R(a.x + 7, a.y - 39, 7, 3, V.skin); } } }); }                // arms out to the sides
  }
  var ACT = {
    baile: function (t, C, f) {                           // one to three break into a dance
      var n = 1 + Math.floor(rnd(0, 2.99)), x0 = sandX(170, 470), y0 = rnd(508, 524), stay = rnd(20, 40);
      for (var i = 0; i < n; i++) performer(t, { x: -16 - i * 20, tx: x0 + i * 24, ty: y0 + (i % 2) * 5, stay: stay, forced: f, ph: i * 1.3,
        tick: function (a, t) { say(a, t, ["note", "note", "heart", "star"], 5); },
        act: function (a, t) { var V = VARIANTS[a.v], b = Math.floor(t * 4 + a.ph) % 2, d = Math.floor(t * 1.2 + a.ph) % 2 ? 1 : -1, y = a.y - Math.round(Math.abs(Math.sin(t * 6 + a.ph)) * 3);
          put(walkFrame(a.v, b, d), a.x, y); R(a.x - 11, y - 52 + b * 8, 3, 10, V.skin); R(a.x + 8, y - 44 - b * 8, 3, 10, V.skin); } });
    },
    rueda: function (t, C, f) {                           // cartwheels across the sand
      performer(t, { tx: rnd(300, 340), ty: rnd(510, 524), stay: 5.2, forced: f, x1: 0,
        begin: function (a) { a.x1 = a.x; },
        tick: function (a, t) { a.x = a.x1 + (t - a.t0) * 30; },
        end: function (a, t) { a.icon = "star"; a.bubbleUntil = t + 2.5; },
        act: function (a, t) { var g = P.ctx(), c = walkFrame(a.v, 0, 1), k = Math.floor((t - a.t0) * 5.4) % 8; g.save(); g.imageSmoothingEnabled = false; g.translate(Math.round(a.x), Math.round(a.y - 30)); g.rotate(k * Math.PI / 4); g.drawImage(c, -c.ox, -c.oy + 30); g.restore(); } });
    },
    resbalon: function (t, C, f) {                        // slips on a banana peel, sees stars, gets up
      var tx = sandX(180, 480), ty = rnd(510, 524);
      performer(t, { tx: tx, ty: ty, stay: 4.5, forced: f,
        end: function (a, t) { a.icon = "excl"; a.bubbleUntil = t + 2; },
        act: function (a, t) { var e = t - a.t0; put(lieFrame(a.v, 0), a.x + 6, a.y); R(a.x + 26, a.y - 3, 5, 2, "#ffd36b"); R(a.x + 25, a.y - 1, 2, 2, "#ffd36b"); R(a.x + 30, a.y - 1, 2, 2, "#ffd36b");
          for (var i = 0; i < 3; i++) { var an = e * 4 + i * 2.1, sx = a.x - 14 + Math.cos(an) * 9, sy = a.y - 22 + Math.sin(an) * 3; R(sx - 2, sy, 5, 1, "#ffd36b"); R(sx, sy - 2, 1, 5, "#ffd36b"); } } });
    },
    sombrero: function (t, C, f) {                        // the wind takes his hat and he runs after it
      var hat = function (x, y) { R(x - 9, y, 18, 3, "#e6c87a"); R(x - 6, y - 5, 12, 5, "#e6c87a"); R(x - 6, y - 1, 12, 1, "#c0392b"); };
      performer(t, { v: pick(MEN), tx: rnd(300, 330), ty: rnd(510, 524), stay: 9, forced: f, hx: 0, hy: 0, got: false, hat: hat, x1: 0, stopX: rnd(470, 520),
        begin: function (a, t) { a.hx = a.x; a.x1 = a.x; a.icon = "excl"; a.bubbleUntil = t + 2; },
        tick: function (a, t, dt) { var e = t - a.t0;
          if (!a.got) { a.hx = Math.min(a.stopX, a.x1 + e * 62); a.hy = a.hx < a.stopX ? Math.abs(Math.sin(e * 5)) * 16 : 0; if (e > 0.8) { a.x = Math.min(a.hx - 6, a.x + 50 * dt); a.walk += dt * 12; a.dir = 1; } if (a.hx >= a.stopX && a.x >= a.hx - 8) { a.got = true; a.icon = "smile"; a.bubbleUntil = t + 2; a.stay = e + 1.5; } } },
        act: function (a, t) { put(walkFrame(a.v, a.got ? 0 : Math.floor(a.walk) % 2, 1), a.x, a.y); if (a.got) a.hat(a.x, a.y - 58); else a.hat(a.hx, a.y - 6 - a.hy); },
        end: function (a) { a.keep = true; } });
      var me = agents[agents.length - 1], base = me.draw; me.draw = function (a, t) { base(a, t); if (a.state === "in" || (a.state === "out" && a.keep)) a.hat(a.x, a.y - 58 - 0); };
    },
    castillo: function (t, C, f) {                        // builds a sandcastle that stays for a while
      performer(t, { tx: sandX(180, 470), ty: rnd(506, 522), stay: rnd(28, 40), forced: f,
        begin: function (a) { a.dir = 1; },
        end: function (a, t) { if (castles.length > 1) castles.shift(); castles.push({ x: a.x + 24, y: a.y, until: t + rnd(360, 600) }); a.icon = "star"; a.bubbleUntil = t + 2.5; },
        act: function (a, t) { var k = (t - a.t0) / (a.stay - 3), pat = Math.floor(t * 3) % 2; put(groundSitFrame(a.v, 1, 0), a.x, a.y); drawCastle(a.x + 24, a.y, Math.min(1, k)); if (pat) R(a.x + 16, a.y - 22, 3, 3, "#e4cf98"); } });
    },
    malabares: function (t, C, f) {                       // juggles three balls
      performer(t, { tx: sandX(180, 470), ty: rnd(508, 524), stay: rnd(22, 36), forced: f,
        tick: function (a, t) { say(a, t, ["star", "smile", "excl"], 9); },
        act: function (a, t) { var cols = ["#e8453c", "#ffd36b", "#5ea8ff"]; put(frontFrame(a.v, Math.floor(t * 4) % 2), a.x, a.y);
          for (var i = 0; i < 3; i++) { var ph = (t * 1.5 + i / 3) % 1; R(a.x - 9 + 18 * ph, a.y - 50 - Math.sin(ph * Math.PI) * 24, 3, 3, cols[i]); } } });
    },
    guitarra: function (t, C, f) {                        // sits down with a guitar
      performer(t, { tx: sandX(180, 470), ty: rnd(508, 524), stay: rnd(40, 75), forced: f, nextBubble: 0,
        begin: function (a) { a.dir = 1; },
        tick: function (a, t) { say(a, t, ["note", "note", "note", "heart"], 3.5); },
        act: function (a, t) { var s = Math.floor(t * 5) % 2; put(groundSitFrame(a.v, 1, 0), a.x, a.y); R(a.x + 2, a.y - 20, 11, 9, "#c98b4a"); R(a.x + 4, a.y - 18, 5, 5, "#5a3416"); R(a.x + 12, a.y - 19 - 1, 14, 2, "#6b4a22"); R(a.x + 25, a.y - 22, 3, 5, "#3b2314"); R(a.x + 6, a.y - 17 + s, 3, 3, VARIANTS[a.v].skin); } });
    },
    saludo: function (t, C, f) {                          // stops, turns to the living room and waves
      performer(t, { tx: rnd(330, 480), ty: rnd(516, 528), stay: rnd(6, 9), forced: f,
        begin: function (a, t) { a.icon = pick(["smile", "heart", "sun"]); a.bubbleUntil = t + 4; a.nextBubble = t + 99; },
        act: function (a, t) { put(frontFrame(a.v, Math.floor(t * 5) % 2), a.x, a.y); } });
    },
    cangrejo: function (t, C, f) {                        // runs for it with a crab on his heels
      var y = rnd(512, 526);
      actor({ zone: "act", x: -16, y: y, dir: 1, forced: f, crabX: -70,
        step: function (a, t, dt) { a.x += 64 * dt; a.walk += dt * 15; a.crabX += (a.x < 520 ? 60 : 22) * dt; return a.crabX < 990; },
        draw: function (a, t) { var cx = a.crabX, cy = a.y + 2, l = Math.floor(t * 10) % 2;
          if (a.x < 990) { put(walkFrame(a.v, Math.floor(a.walk) % 2, 1), a.x, a.y - Math.floor(a.walk) % 2); R(a.x - 11, a.y - 50, 3, 9, VARIANTS[a.v].skin); R(a.x + 8, a.y - 50, 3, 9, VARIANTS[a.v].skin); if (Math.floor(t * 2) % 2) bubble(a.x + 8, a.y - 72, "excl"); }
          R(cx - 6, cy - 5, 12, 5, "#e8532f"); R(cx - 4, cy - 7, 8, 2, "#f06a45"); R(cx - 5, cy - 9, 2, 2, "#2b1d14"); R(cx + 3, cy - 9, 2, 2, "#2b1d14"); R(cx + 7, cy - 9 + l, 5, 4, "#e8532f"); R(cx - 12, cy - 7 - l, 5, 4, "#e8532f");
          for (var i = 0; i < 3; i++) { R(cx - 9 - i, cy + (i + l) % 2, 3, 1, "#c9411f"); R(cx + 7 + i, cy + (i + l + 1) % 2, 3, 1, "#c9411f"); } } });
    },
    siesta: function (t, C, f) {                          // spreads a towel and falls asleep
      performer(t, { tx: sandX(180, 470), ty: rnd(508, 524), stay: rnd(50, 90), forced: f, towel: pick(["#5ea8ff", "#ff7f50", "#2bb3a9"]),
        tick: function (a, t) { say(a, t, ["zzz", "zzz", "sun"], 6); },
        act: function (a) { for (var i = 0; i < 8; i++) R(a.x - 26 + i * 7, a.y - 3, 7, 5, i % 2 ? a.towel : "#f4f4f4"); put(lieFrame(a.v, 1), a.x + 4, a.y - 2); } });
    },
    volibol: function (t, C, f) {                         // two of them keep a ball in the air
      var x0 = sandX(170, 400), y0 = rnd(510, 522), stay = rnd(30, 50), G = { t0: 0, here: 0 };
      for (var i = 0; i < 2; i++) performer(t, { i: i, grp: G, x: -16 - i * 22, tx: x0 + (i ? 0 : 76), ty: y0, stay: stay + 4, forced: f,
        begin: function (a, t) { a.dir = a.i ? 1 : -1; if (++a.grp.here === 2) a.grp.t0 = t; },
        act: function (a, t) { var G = a.grp, V = VARIANTS[a.v], e = t - G.t0, ph = (e * 0.8) % 2, k = ph < 1 ? ph : 2 - ph, mine = a.i ? k < 0.15 : k > 0.85;      // k: 0 at the left player, 1 at the right one
          put(walkFrame(a.v, 0, a.dir), a.x, a.y - (mine && G.here === 2 ? 3 : 0));
          if (mine && G.here === 2) { R(a.x - 9, a.y - 56, 3, 12, V.skin); R(a.x + 6, a.y - 56, 3, 12, V.skin); }
          if (a.i && G.here === 2) { var bx = a.x + k * 76, by = a.y - 56 - Math.sin(k * Math.PI) * 40; R(bx - 3, by - 3, 7, 7, "#ffffff"); R(bx - 4, by - 2, 9, 5, "#ffffff"); R(bx - 1, by - 3, 2, 7, "#5ea8ff"); R(bx - 4, by, 9, 1, "#ffd36b"); } } });
    }
  };
  var ACT_OK = {                                           // when each act makes sense
    siesta: function (C) { return C.L.d > 0.6 && C.h >= 11.5 && C.h < 17.5; },
    volibol: function (C) { return C.L.d > 0.5; }, castillo: function (C) { return C.L.d > 0.5; }, rueda: function (C) { return C.L.d > 0.3; },
    sombrero: function (C) { return C.L.d > 0.3 && C.wind >= 6; }, guitarra: function (C) { return C.h >= 16 || C.h < 2; }
  };

  /* ---------- the director: what can happen now, and how likely ----------
     w(C) = weight in the current context (0 = cannot happen), cd = seconds before the same event may repeat. */
  var EVENTS = {
    hamaca:    { zone: "hammock", cd: 240, go: evHammock,  w: function (C) { return !C.closing && !C.wet && C.wind < 30 ? (C.day ? 1.3 : 0.7) : 0; } },
    fogata:    { zone: "fire",    cd: 300, go: evBonfire,  w: function (C) { return C.fire && !C.closing ? (C.weekend || C.fiesta ? 2.6 : 1.7) * (C.fullMoon ? 1.4 : 1) : 0; } },
    nadar:     { zone: "swim",    cd: 200, go: evSwim,     w: function (C) { return C.L.d > 0.45 && !C.wet && !C.storm && C.wind < 32 && !C.closing ? 1.4 * (C.temp >= 30 ? 1.6 : (C.temp < 24 ? 0.4 : 1)) * (C.weekend ? 1.4 : 1) : 0; } },
    chapuzon:  { zone: "swim",    cd: 900, go: function (t, C, f) { return evSwim(t, C, f, true); }, w: function (C) { return C.L.d > 0.6 && !C.wet && !C.storm && C.wind < 28 && C.h >= 10 && C.h < 17.5 ? (C.weekend || C.temp >= 30 ? 0.4 : 0.08) : 0; } },
    paddle:    { zone: "surf",    cd: 170, go: evPaddle,   w: function (C) { return C.L.d > 0.45 && !C.storm && C.rain < 0.3 && C.wind < 26 && !C.closing ? (C.wind < 14 ? 1.5 : 0.8) : 0; } },   // calm water is paddle weather
    yoga:      { zone: "act",     cd: 1500, go: evYoga,    w: function (C) { return !C.wet && C.wind < 30 && C.h >= 6.6 && C.h < 9.8 ? 2.2 : 0; } },
    bici:      { zone: "path",    cd: 140, go: evBike,     w: function (C) { return !C.wet && !C.closing && C.h >= 7 && C.h < 21.5 ? 1.0 : 0; } },
    campamento: { zone: "camp",   cd: 21600, go: evCamp,   w: function (C) { return C.night && !C.wet && C.h >= 21.5 && campNight(C) ? 1.2 : 0; } },
    delfines:  { zone: "dolph",   cd: 400, go: evDolphins, w: function (C) { return C.L.d > 0.6 && !C.storm && C.rain < 0.3 && C.wind < 25 ? ((C.h >= 7 && C.h < 10) || (C.h >= 16 && C.h < 18) ? 1.5 : 0.9) : 0; } },
    pareja:    { zone: "sand",    cd: 180, go: function (t, C, f) { return evMeet(t, C, f, true); }, w: function (C) { return !C.wet && !C.closing ? 0.8 * (C.love ? 4 : 1) * (C.L.tw > 0.3 ? 1.8 : 1) * (C.fullMoon && C.night ? 1.6 : 1) : 0; } },
    platica:   { zone: "sand",    cd: 150, go: function (t, C, f) { return evMeet(t, C, f, false); }, w: function (C) { return !C.wet && !C.closing ? 0.9 : 0; } },
    pelea:     { zone: "bar",     cd: 600, go: evFight,    w: function (C) { return C.closing ? 0 : ((C.h >= 20 || C.h < 3) ? 0.5 : (C.h >= 14 ? 0.12 : 0)) * (C.weekend ? 1.8 : 1); } },
    asada:     { zone: "grill",   cd: 600, go: evGrill,    w: function (C) { return !C.wet && !C.closing && C.h >= 12.5 && C.h < 22.5 ? (C.weekend ? 1.7 : 0.9) : 0; } },
    gaviotas:  { zone: "sand",    cd: 220, go: evGulls,    w: function (C) { return C.L.d > 0.5 && !C.wet && C.wind < 28 ? 1.1 : 0; } },
    papalote:  { zone: "sand",    cd: 300, go: evKite,     w: function (C) { return C.L.d > 0.5 && !C.wet && C.wind >= 12 && C.wind < 34 ? 1.3 : 0; } },
    corredor:  { zone: "path",    cd: 120, go: function (t, C, f) { return evCross(t, C, f, "jog"); }, w: function (C) { return C.wet || C.closing ? 0 : (C.h >= 6.3 && C.h < 9.5 ? 1.5 : (C.h >= 17 && C.h < 19 ? 0.8 : 0)); } },
    paraguas:  { zone: "path",    cd: 50,  go: function (t, C, f) { return evCross(t, C, f, "rain"); }, w: function (C) { return C.rain > 0.2 && !C.closing ? 2.5 : 0; } },
    fuegos:    { zone: "sky",     cd: 1500, go: evFireworks, w: function (C) { return C.night && C.clear && C.fiesta && (C.h >= 20 || C.h < 1.5) ? 6 : 0; } },   // extra shows on fiestas; the nightly ones come from showDue()
    tortuga:   { zone: "sand",    cd: 900, go: evTurtle,   w: function (C) { return C.night && !C.wet && C.month >= 5 && C.month <= 10 && (C.h >= 21 || C.h < 4.5) ? 0.9 : 0; } }
  };
  (function () {                                            // the twelve acts join the director; only today's four have any weight
    for (var i = 0; i < ACTS.length; i++) (function (n) {
      EVENTS[n] = { zone: "act", cd: 170, go: ACT[n], w: function (C) { var k = C.acts[n]; return k && !C.wet && !C.closing && (!ACT_OK[n] || ACT_OK[n](C)) ? 1.1 * k : 0; } };
    })(ACTS[i]);
  })();
  var EXCL = { hammock: 1, fire: 1, bar: 1, grill: 1, camp: 1 };                // zones where a forced event must still wait for the current one
  function run(name, t, C, force) {
    var E = EVENTS[name]; if (!E || (force && EXCL[E.zone] && busy(E.zone))) return false;
    if (E.go(t, C, force) === false) return false;
    lastRun[name] = t; lastEvent = name; return true;
  }
  /* the nightly fireworks: around 20:30, 23:00 and 01:30 (each night's times shift up to ±18 min), only under a clear or
     partly clear sky (stars visible: no overcast, rain or fog). Returns the slot key when one is due right now. */
  var SHOWS = [20.5, 23, 1.5], showDone = {};
  function showDue(C) {
    if (!C.night || !C.clear || C.closing || busy("sky")) return null;
    for (var i = 0; i < SHOWS.length; i++) { var j = Math.sin((C.month * 31 + C.dom) * 12.9898 + i * 78.233) * 43758.5453, T = SHOWS[i] + ((j - Math.floor(j)) - 0.5) * 0.6, key = C.month + "-" + C.dom + "-" + i;
      if (C.h >= T && C.h < T + 0.1 && !showDone[key]) return key; }
    return null;
  }
  function director(t, C) {
    while (pending.length) run(pending.shift(), t, C, true);
    var due = showDue(C); if (due && run("fuegos", t, C, false)) showDone[due] = true;
    if (t < nextEvent) return;
    nextEvent = t + rnd(22, 60) * (C.weekend || C.fiesta ? 0.7 : 1);
    var names = [], ws = [], sum = 0, k, i;
    for (k in EVENTS) { var E = EVENTS[k], w = (lastRun[k] != null && t - lastRun[k] < E.cd) || busy(E.zone) ? 0 : E.w(C); if (w > 0) { names.push(k); ws.push(w); sum += w; } }
    if (!sum) return;
    var r = Math.random() * sum; for (i = 0; i < names.length; i++) { r -= ws[i]; if (r <= 0) { run(names[i], t, C, false); return; } }
  }
  function drawLayer(layer, t, L) {
    var n = 0; for (var i = 0; i < agents.length; i++) { var a = agents[i]; if (a.layer !== layer) continue; n++; if (layer === "sea") a.drawSea(a, t, L); else a.drawSky(a, t, L); }     // "glow" = bright things painted after the night tint (fireworks)
    return n;
  }
  function drawSea(t, L) {
    var n = drawLayer("sea", t, L) + splashes.length; drawSplashes(t);
    if (n && L.d < 0.97) { var g = P.ctx(); g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(18,28,72," + (0.7 * (1 - L.d)).toFixed(3) + ")"; g.fillRect(0, 262, 960, 136); g.globalCompositeOperation = "source-over"; }   // same dusk tint the sand gets
  }

  global.Ambient = {
    init: function (painter) { P = painter; R = P.R; },
    /* called every frame from sprites.js at the right z positions */
    sky: function (t, L) { if (pelican.t >= 0) drawPelican(t, L); },
    glow: function (t, L) { boatLights(t, L); if (camp && camp.lamp && L.d < 0.6) { P.radial(TENT.x, TENT.y - 12, 40, "rgba(255,190,110,A)", 0.4 * (1 - L.d)); if (camp.state === "hang") P.radial(TENT.x, TENT.y + 8, 16, "rgba(255,211,107,A)", 0.6); } if (grill && grill.lit && L.d < 0.6) { grillFire(935, 500, t); P.radial(935, 494, 46, "rgba(255,150,60,A)", 0.3 * (1 - L.d)); } drawLayer("glow", t, L); },         // after the lighting pass: fireworks keep their colour at night
    horizon: function (t, L) { schedule(t, L); drawSea(t, L); if (ferry.t >= 0) drawFerry(t, L); if (boat.t >= 0) drawBoat(t, L); },
    sand: function (t, dt, S, L, fireLit) { fireOn = fireLit; for (var ci = castles.length - 1; ci >= 0; ci--) { if (t > castles[ci].until) castles.splice(ci, 1); else drawCastle(castles[ci].x, castles[ci].y, 1); } if (crab.t >= 0) drawCrab(t); updFlies(t, dt, L); var grillOn = drawGrill(S, t); updSmoke(t, dt, L, S, fireLit, grillOn); updDebris(t, dt, S); },
    front: function (t, dt, S, L) { updateAgents(t, dt, S, L); director(t, CTX); drawAgents(t, L); },
    /* the hammock guest, painted by sprites.js right behind / in front of the cloth; boost = extra swing while occupied */
    hammockBack: function (t, swing, G) { hammockGuest(t, swing, G, false); },
    hammockFront: function (t, swing, G) { hammockGuest(t, swing, G, true); },
    hammockBoost: function () { return hamGuest && hamGuest.state === "lie" ? (hamGuest.pose ? 1.4 : 2.4) : 0; },
    /* beach-life events: names, fire one now (dev overlay / ?event=), last one that ran */
    events: function () { var n = []; for (var k in EVENTS) n.push(k); return n; },
    trigger: function (name) { if (EVENTS[name]) pending.push(name); },
    last: function () { return lastEvent; },
    today: function () { return actsList.slice(); },             // the four acts picked for the scene's date (the first is the star)
    /* pre-simulate `sec` seconds (t from -sec to 0) so patrons are already seated in a fresh render (?warm=120) */
    warm: function (sec, S, L) { nextArrival = -sec + 3; nextSpecial = -sec + 20; fireOn = L.lightsOn > 0.05 && !(S.weather && S.weather.rain >= 0.3); warming = true; for (var t = -sec; t < 0; t += 0.1) { updateAgents(t, 0.1, S, L); while (pending.length) run(pending.shift(), t, CTX, true); } warming = false; },
    count: function () { return agents.length; }
  };
})(window);
