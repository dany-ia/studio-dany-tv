#!/usr/bin/env node
/* Hue relay for Studio Dany TV. Node, no dependencies.
   macOS "Local Network" privacy stops the broker (a launchd job running as the user) from reaching the Hue bridge on
   the LAN (EHOSTUNREACH), and that permission can only be granted on the Mac's own screen. Programs running as root are
   exempt, so this tiny relay runs as a root LaunchDaemon and does one thing: it listens on 127.0.0.1:8898 ONLY (never on
   the LAN) and forwards GET/PUT on /lights and /groups to the bridge. The broker talks to it over loopback.
   Usage: node hue-relay.js /path/to/hue.json      hue.json = { bridge, bridgeid, username } */
"use strict";
const http = require("http"), https = require("https"), fs = require("fs");
const hue = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const OK = /^\/(lights|groups)(\/[0-9]+(\/(state|action))?)?$/;
function call(method, p, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const req = https.request({ hostname: hue.bridge, path: "/api/" + hue.username + p, method, rejectUnauthorized: false, timeout: 4000, headers: data ? { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(data) } : {} },
      res => { let d = ""; res.on("data", c => d += c); res.on("end", () => { let j = null; try { j = JSON.parse(d); } catch (e) { j = { raw: d.slice(0, 200) }; } resolve({ status: res.statusCode, json: j }); }); });
    req.on("timeout", () => req.destroy(new Error("hue timeout"))); req.on("error", reject); if (data) req.write(data); req.end();
  });
}
function find() {          // the bridge's address changed (DHCP): Philips' discovery service knows where our bridge id is now
  return new Promise(resolve => {
    https.get("https://discovery.meethue.com", res => { let d = ""; res.on("data", c => d += c); res.on("end", () => { try { const b = JSON.parse(d).find(x => String(x.id || "").toLowerCase() === String(hue.bridgeid || "").toLowerCase()); resolve(b ? b.internalipaddress : null); } catch (e) { resolve(null); } }); }).on("error", () => resolve(null));
  });
}
async function forward(m, p, b) {
  try { return await call(m, p, b); }
  catch (e) { const ip = await find(); if (!ip || ip === hue.bridge) throw e; console.log("bridge moved: " + hue.bridge + " -> " + ip); hue.bridge = ip; return call(m, p, b); }
}
http.createServer((req, res) => {
  const send = (code, obj) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(obj)); };
  let d = ""; req.on("data", c => { d += c; if (d.length > 20000) req.destroy(); });
  req.on("end", async () => {
    let c = null; try { c = JSON.parse(d || "null"); } catch (e) {}
    if (req.method !== "POST" || !c || !/^(GET|PUT)$/.test(c.m) || !OK.test(c.p || "")) return send(400, { error: "bad request" });
    try { send(200, await forward(c.m, c.p, c.m === "PUT" ? c.b : null)); } catch (e) { send(502, { error: e.message }); }
  });
}).listen(8898, "127.0.0.1", () => console.log("hue relay on 127.0.0.1:8898 -> " + hue.bridge + " (uid " + process.getuid() + ")"));
