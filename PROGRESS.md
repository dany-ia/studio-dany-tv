# PROGRESS — Studio Dany TV

Private details (IPs, DUID, tokens) live in `.local/` (git-ignored). Dates are absolute.

## Verified observations
- 2026-11-05: TV identified over the LAN via its info endpoint: Samsung UN98DU9000FXZX, Tizen,
  3840x2160, lang es_MX. Developer Mode already ON with Host PC IP = this Mac; sdb port 26101 open.
  A Samsung soundbar (HW-LS60D) also answers on port 8001 and must be ignored.
- 2026-11-05: Mac has no Java and no Tizen tooling; Node 26, Python 3.14, ffmpeg 8 present.
- 2026-11-05: `tizen-sdk-skills` 1.7.0 (Samsung/tizen-agent-skills @ af741bc) installed via its
  Claude setup script into ~/.claude (skills, agents, hooks). Tizen SDK installing to ~/tizen-sdk.
- 2026-11-05: Watcher built (`watcher/`), auth paths tested with curl. Phone paired (after a LAN
  firewall fix on the user's side); frames arrive every ~3 s and the agent reads them.
- 2026-11-05: Tizen SDK 10.0 + TV-SAMSUNG-Public 10.0 installed in ~/tizen-sdk. sdb connects to the
  TV over Wi-Fi. Capability: profile tv, platform_version 9.0, armv7, restricted retail shell
  (shell commands return nothing; install/launch/uninstall via sdb-native commands work).
- 2026-11-05: Samsung online-CA author + distributor certs issued (profile `studiodany`, TV DUID
  included, Public privilege). Hello app (`app/StudioDanyHello`) built, signed, installed and launched;
  watcher photo shows "HOLA, TV" with the live clock. Uninstall tested: TV returns to Smart Hub home
  on its own; reinstall works. Evidence in `.local/evidence/` (not committed).

## Decisions
- Platform route: signed Tizen web app (.wgt) over sdb, Samsung online-CA certificate with the
  TV's DUID. No root, no firmware changes.
- Watcher is stdlib Python + local CA (no mkcert dependency), per docs/WATCHER.md.
- Reference visual: `reference/tv_ambient_v1.html` (pixel clock, Spanish date, Open-Meteo, lofi radio,
  procedural city). Phase 2 builds on it.

## Showcase re-architecture (2026-11-05)
- Step A: WebGL2 available (Mali-G51). Full-screen procedural shader: 1080p 27-33 fps, 4K 5-10 fps,
  720p q1 60, 540p q2 60. Decision: GPU background at 720p, upscaled bilinear.
- Step B: sky pass to texture every 4th frame makes q2 (Milky Way) fit at 720p (60 fps; sky every
  frame = 46). Sprite layer on a 960x540 canvas scaled 2x by CSS (nearest). Per-pixel cost rules:
  crop cached-layer draws to their bbox, never touch a 1080p 2D canvas per frame, cache sway frames.
  Review photos at 06:30/12:00/18:15/23:00 via dev presets (keys 1-4). Known glitch to check: radio
  label occasionally renders garbled in daytime photos (will-change layers?).

- Step C (2026-11-05/06): weather engine, Mexico-calendar decorations (JSON), ambient animations,
  radio by time of day (11 streams verified on the TV). After trimming the per-frame shader work:
  60 fps clear night, 57 in a storm. Dev overlay hidden by default from step D.
- Feedback round after v1 (2026-11-06): smooth Outfit clock/date/weather with a time-of-day
  accent, 160 px cover bottom-left, wind model from Open-Meteo speed + gusts (palms, sea, hammock,
  string lights, debris), coffee bar 06:30-11:30 with a one-by-one prop swap until 12:00, night
  cast clipped to sand/counter with the bartender on his own palette, patron state machine with
  dog/kid/selfie on cached frames. Renders in `.local/render/`, photos in `.local/evidence/`.
- Step D (2026-11-06): README, MIT license, CONTRIBUTING, day-cycle GIF from headless Chrome,
  public repo github.com/dany-ia/studio-dany-tv.

## Phase 1 status: DONE
Home while the app is in front opens the Smart Hub; Back exits the app; the WebSocket remote from
the Mac (`tools/tvremote.py`) is paired and used for all menu navigation.

## Autorun on power-on: DONE (2026-11-06)
Found via remote + camera: Características avanzadas → Opción de Pantalla Inicio → Ejecución de la
última aplicación: On (not under General y privacidad on this firmware). Standby/wake test from the
Mac: the beach came back by itself, Spotify kept playing, Home still opens the Smart Hub. Photos in
`.local/evidence/nav-*.jpg`. Caveat: tested with a short standby; a cold boot after a power cut may
show the Smart Hub first.

## v0.3.1 (2026-11-06): overlay decoupled from playback, DHCP notes
Radio and Spotify now take the real wall clock (`realHour` in app.js); forcing hour/date/weather in
the dev overlay changes the scene only and never sends a playback command. The overlay shows
`slot Lofi Coffee (simulado) · suena Lofi Reggae` while an hour is forced. REINSTALL 5a2: DHCP
reservations for TV, Mac and soundbar, with the manual-IP fallback and the Host PC IP update.

## v0.3.2 (2026-11-06): broker moved to the Mac Studio, TV finds it by itself
Broker now a LaunchAgent on the Mac Studio (`tools/broker-install.sh`, plist template in tools/),
authenticating by app key only (no IP allow-list). The TV discovers the broker at startup: config
URL → cached URL → scan of `brokerScan` on port 8899. Finding on this Tizen 8: the web engine does
not resolve mDNS `.local` names (tested with the Air's and the Studio's names, the broker always saw
the request arrive by IP), so the scan is the working path; it took ~2 s and the cached IP makes the
next boots instant. Verified on the TV: HUD showing the current track with the Air's broker stopped.

## v0.3.3 (2026-11-06): sky stutter and seam
Diagnosis on the panel: (1) the shaders received seconds since launch, unbounded (the app runs for
days), so fp32 fract()/hash degrade with uptime; (2) the sky texture advanced in 4-frame steps and
8-bit gradients showed contours that jumped as the sunset colours moved; (3) the "diagonal seam"
was the Milky Way band (a rotated noise stripe) leaking in at twilight. Fixes: drift phases
computed in JS in double precision and reduced modulo the 1024-cell noise period (the value-noise
hash is periodic in 1024 cells by construction, lacunarity exactly 2); wind-driven drifts
integrated in JS; sky rendered in four scissored slices into a third texture and crossfaded over
the next four frames; ±0.5 LSB quasi-random dither in both passes; Milky Way gated to full night.
Measured on the TV (overlay open): v0.3.2 baseline 59-60 fps; first attempt with a hash12-style
hash 48-50 (the sky-pass frame tipped over budget, confirmed by compiling old and new shaders side
by side: old/old 60, new sky 50-52, new main 56); final 57-60 (worst frame 17-34 ms). Sky every 2nd
frame measured 39 fps and was dropped. Camera bursts (30 fps, 3 s) in `.local/evidence/v033/`:
the sky-region frame-to-frame variation (sd of the mean luminance difference) fell from
0.09-0.35 to 0.01-0.05 at 18:15, 23:00 and real time.

## v0.4.0 (2026-11-15): beach life, random events by hour, weekday, date and weather (NOT yet on the TV)
Written in a Claude chat session against the working tree; verified only in headless Chrome (SwiftShader) plus an
11-hour simulated soak across hours / weather codes / wind / dates with no exceptions and a bounded actor count
(max 39 with forced events). Still to do: build the .wgt, install, and measure fps on the panel.
- Hammock lowered: attached at y=388 (was 316), lowest point about hip height. `HAM` in sprites.js is shared with
  ambient.js through `Ambient.hammockBack/Front/Boost`; a guest climbs in, rocks it, naps, sits up for a drink.
- Director in ambient.js ("beach life"): one eligible event every 22-60 s (x0.7 on weekends and fiestas), one event
  per zone, per-event cooldown, weights from the context (hour, weekday, month/day, rain, storm, wind, temperature
  from Open-Meteo as `ENV.temp`, full moon, fire lit). Events: hamaca, fogata (marshmallows at the fire pit, night),
  nadar (2-4 swimmers, 5-8 on hot days / weekends), chapuzon (12 at once), surf (more with wind >= 14 km/h),
  delfines (day only), pareja (chat then a kiss; x4 on Feb 14, more at sunset / full moon), platica, pelea (two
  seated patrons, dust cloud, they make up or one leaves; mostly 20:00-03:00, more on weekends), gaviotas (feeding
  the gulls, day), papalote (wind 12-34), corredor (06:20-09:30 and 17-19), paraguas (rain), fuegos (Sep 15-16,
  Dec 24, Dec 31, Jan 1; rarely on Saturday nights), tortuga (May-Oct nights).
- No birds at night: the pelican only spawns with daylight (L.d > 0.35) and is dropped below 0.2.
- Sea actors are painted in `Ambient.horizon` (behind sand, palms, hammock, bar) and get a source-atop dusk tint
  over the sea band; fireworks are painted after the lighting pass (`Ambient.glow`).
- Dev overlay: new field "evento" (UP/DOWN fires the next/previous event now, ignoring conditions). Browser:
  `?event=fogata,delfines` (combine with `&hour=21&warm=45`).

## v0.4.1 (2026-11-15): HUD tidy-up, track hints, nightly fireworks show (NOT yet on the TV)
- HUD: the weather is two short right-aligned lines under the date (humidity + wind, then sky + temperatures); the
  "STUDIO DANY VA" tag is gone, the top-left corner only says "Playa del Carmen · MX".
- Music: hint row under the track (◄ anterior · OK pausa · siguiente ►), the pressed one lights up. Left/right now
  change the track whenever the dev overlay is closed, even with a forced hour still active (before, a forced state
  kept the arrows for the overlay for up to 10 min). Also registered MediaTrackNext/Previous and FF/RW.
- Fireworks are a show: around 20:30, 23:00 and 01:30 (each night shifts up to +-18 min), only with a clear or partly
  clear sky (cloud <= 0.5, no rain, no fog). 5-9 spectators walk to the water's edge 26 s before, stand with their
  backs to us, cheer, and leave when it ends; 60-95 s of rockets with a fast finale. Spectators near the shore are
  painted in the glow pass from night-shaded frames (their heads are above the sand band the night tint covers).
  Fiesta dates keep extra shows (cooldown 25 min). Verified in a simulated night: 3 shows clear / partly cloudy,
  0 overcast, 0 rain.

## v0.4.2 (2026-11-15): wardrobe by daylight, boat lights, clearer weather line (NOT yet on the TV)
- People wear swimwear by day (trunks / bikini / one-piece, bare feet) and clothes at night: `WEAR` in ambient.js
  ("d" while L.d > 0.35) is part of every cached frame key; `look(v)` hands the frames marker colours that the frame
  painter resolves. Swimmers and the surfer are always in swimwear.
- Ferry and sailboat carry lights at night (portholes, deck rows, mast, bow/stern, reflections), painted in the glow
  pass so the night tint does not dim them; skipped where the boat is behind a trunk or the bar.
- Weather line 2 reads "nublado · ahora 26° · mín 23° · máx 28°" (the bare temperature after the sky was confusing).

## v0.4.3 (2026-11-15): fire pit moved, playlist label follows what is really playing (NOT yet on the TV)
- Fire pit moved from (300,505), where the now-playing block covered it, to (474,446): between the two beach chairs
  and a little up the beach (`FIRE` in sprites.js, `FIREP` in ambient.js; chairs nudged apart to 424 / 498). Seats,
  sticks, smoke and glow follow. The night tint now also covers the strip above the sand between the palms box and
  the bar (heads of the people sitting around the fire).
- Spotify label: the slot name only shows while one of the three slot playlists is the playing context; otherwise the
  HUD shows the name of the user's playlist (GET /playlists/{id}?fields=name, cached), album, artist, "tus me gusta"
  or plain "spotify". At a slot boundary the app no longer replaces music the user chose; the slot playlist returns
  when theirs ends. Not testable headless (needs the broker): check on the TV.

## v0.5.0 (2026-11-16): tiki bar remodel, carne asada, wardrobe rules, emoji weather (NOT yet on the TV)
- Bar remodel in sprites.js, same footprint (ridge y=252, eave y=312, posts, wall, counter top y=420, stools) so props,
  decorations.json, patrons and the bartender keep their places. The "stains" around the roof were the old straw
  strokes: they were scattered over the eave's full width at every height, so near the ridge they fell outside the
  roof. New: five thatch tiers with ragged hems and a clean outline, lashed bamboo ridge with crossed finials, bamboo
  posts, cane back wall with bottles of four shapes, two rattan pendants, a torch on each outer post, cane-front
  counter with two carved tiki masks, cushioned bamboo stools. Night pass `barNight` after the tint: neon DANICKYS
  letters (tiki sign only), LED strips under the shelves and the counter, lit pendants, glowing mask eyes (two cached
  layers) and per-frame torch flames. PROPSBOX grew 4 px up for the sign ropes.
- decorations.json: Christmas palm and gifts, the big Halloween pumpkin and the whale-shark sign moved to x=372-392
  (they stood where the fire pit and chairs are since v0.4.3).
- Also in this batch: carne asada event at the grill (`asada`; the grill only burns while someone cooks), women with
  long hair and couples always a man and a woman, weather emoji with a text fallback, "radio de spotify" label for
  Spotify-generated playlists, even lighting on the leaning surfboard.

## v0.5.1 (2026-11-16): daily acts, yoga class, paddle board, bicycles, tent (NOT yet on the TV)
- Ocurrencias: eleven small acts (baile, rueda, resbalon, sombrero, castillo, malabares, guitarra, saludo, cangrejo,
  siesta, volibol); each date picks four from a scrambled date seed, the first is the day's star (x2). Zone "act", one
  at a time. The dev overlay shows "ocurrencias de hoy" and can fire any of them.
- Yoga is a regular morning class (06:35-09:50): an instructor and 3-5 people on mats, poses in step.
- Paddle board replaces the surfer (`paddle`): standing, slow, calm-water weights; 20% fall in and finish kneeling.
- Bicycles (`bici`): one or two riders cross the beach, 07:00-21:30.
- Tent (`campamento`): about one night in three by date (`campNight`), pitched 21:30-24:00 between the right palm and
  the chairs (TENT 384,436), lantern, they sleep through the closed hours and pack at dawn.
- `sandX` keeps act spots at x >= 300: left of that the now-playing block covers the sand. decorations.json: Christmas
  palm and whale-shark sign nudged clear of the tent spot.

## v0.6.0 (2026-11-21): Philips Hue follows the beach; Spotify diagnosis (NOT yet on the TV or the Studio)
- Spotify on 2026-11-21: the TV had fallen back to the stream radio (no cover, station ads, arrows change stations).
  Cause found from the LAN: the Connect device in config.local.json ("Living Room", the Bose soundbar) was no longer in
  the account's device list (only the Mac Studio, the TV, "Study speaker" and "Robotina"), so `play?device_id=` fails.
  Also the broker's first /token took 11 s (the Studio apparently waking) against the app's 8 s timeout. App changes:
  token timeout 20 s; the radio line now says why Spotify is not playing ("bocina Living Room no disponible").
- Hue: bridge BSB003 at 192.168.0.49 (id fc268cfffe1164a4), paired as "studiodany#tv"; key in `.local/hue.json`
  (git-ignored). The bridge redirects HTTP to HTTPS with its own certificate, so the TV cannot call it: the broker got a
  `POST /hue` proxy (same app key; GET/PUT on /lights and /groups only; follows the bridge through
  discovery.meethue.com if its IP changes). Install on the Studio with `sh tools/hue-install.sh user@host` (copies only
  the broker script and hue.json, never .local/spotify).
- `js/hue.js` (rules chosen by Dany): zone "Cinema" (group 85, 11 lights), golden hour to midnight on the real clock
  and real weather, ambience + shows. Never sends "on". One slow group change per phase (dorada, atardecer,
  crepusculo, noche, lluvia); fireworks dim the room and flash a colour per burst (max 1/s) through `Ambient.onFx`;
  lightning flashes white. Colour and brightness are saved when the window opens and put back at midnight. YELLOW with
  the overlay open = 20 s demo. Tested against a mock broker (headless) and the proxy functions against the real
  bridge (read-only); no light has been changed yet.

## Next action (phase 2)
- Build `app/StudioDanyTV` from `reference/tv_ambient_v1.html`: pixel clock, Spanish date, Open-Meteo,
  lofi radio on OK, procedural city at 60 fps on the TV engine, scanlines/vignette. Autorun on power-on.
