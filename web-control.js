"use strict";

var fs = require("fs");
var http = require("http");
var net = require("net");
var { spawn, exec } = require("child_process");
var path = require("path");

var CONTROL_PORT = 5501;
var WEB_PORT = 5500;
var root = __dirname;
var PAUSE_FILE = path.join(root, "data", "web-paused.json");
var webProc = null;

function readPaused() {
  try {
    var raw = String(fs.readFileSync(PAUSE_FILE, "utf8")).replace(/^\uFEFF/, "");
    return JSON.parse(raw).paused === true;
  } catch (error) {
    return false;
  }
}

function setPaused(paused) {
  try {
    var dir = path.dirname(PAUSE_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      PAUSE_FILE,
      JSON.stringify({ paused: !!paused, updatedAt: new Date().toISOString() }, null, 2)
    );
    return true;
  } catch (error) {
    return false;
  }
}

function sendJson(res, code, data) {
  res.writeHead(code, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });
  res.end(JSON.stringify(data));
}

function killPort(port, done) {
  var cmd =
    'for /f "tokens=5" %a in (\'netstat -ano ^| findstr ":' +
    port +
    '" ^| findstr "LISTENING"\') do @taskkill /PID %a /F';
  exec(cmd, { cwd: root, windowsHide: true }, function () {
    if (typeof done === "function") done();
  });
}

function stopWeb(done) {
  if (webProc && !webProc.killed) {
    try {
      webProc.kill();
    } catch (error) {}
    webProc = null;
  }
  killPort(WEB_PORT, done);
}

function startWeb(done) {
  stopWeb(function () {
    setTimeout(function () {
      webProc = spawn(process.execPath, [path.join(root, "server", "index.js")], {
        cwd: root,
        windowsHide: true,
        stdio: "ignore",
        env: Object.assign({}, process.env, { PORT: String(WEB_PORT) })
      });
      webProc.on("exit", function () {
        webProc = null;
      });
      if (typeof done === "function") done();
    }, 400);
  });
}

var server = http.createServer(function (req, res) {
  if (req.method === "OPTIONS") {
    sendJson(res, 200, { ok: true });
    return;
  }

  var url = (req.url || "").split("?")[0];

  if (url === "/status") {
    sendJson(res, 200, { ok: true, control: true, webPort: WEB_PORT, paused: readPaused() });
    return;
  }

  if (url === "/run" && (req.method === "POST" || req.method === "GET")) {
    setPaused(false);
    isPortInUse(WEB_PORT, function (running) {
      if (running) {
        sendJson(res, 200, { ok: true, action: "run", message: "Website resumed." });
        return;
      }
      startWeb(function () {
        sendJson(res, 200, {
          ok: true,
          action: "run",
          message: "Website starting on http://localhost:" + WEB_PORT
        });
      });
    });
    return;
  }

  if (url === "/stop" && (req.method === "POST" || req.method === "GET")) {
    isPortInUse(WEB_PORT, function (running) {
      if (!running) {
        sendJson(res, 200, { ok: true, action: "stop", message: "Website is not running." });
        return;
      }
      setPaused(true);
      sendJson(res, 200, {
        ok: true,
        action: "stop",
        message: "Website paused. Visitors will see a paused message."
      });
    });
    return;
  }

  sendJson(res, 404, { ok: false, message: "Not found" });
});

function isPortInUse(port, done) {
  var socket = net.connect(port, "127.0.0.1");
  var finished = false;
  function finish(result) {
    if (finished) return;
    finished = true;
    socket.destroy();
    done(result);
  }
  socket.once("connect", function () { finish(true); });
  socket.once("error", function () { finish(false); });
  socket.setTimeout(800, function () { finish(false); });
}

server.on("error", function (error) {
  if (error && error.code === "EADDRINUSE") {
    console.log("HAI control is already running on http://127.0.0.1:" + CONTROL_PORT);
    process.exit(0);
  }
  throw error;
});

server.listen(CONTROL_PORT, "127.0.0.1", function () {
  console.log("HAI control ready on http://127.0.0.1:" + CONTROL_PORT);
  console.log("Endpoints: /run  /stop  /status");
  isPortInUse(WEB_PORT, function (running) {
    if (running) {
      console.log("Website already running on http://localhost:" + WEB_PORT);
      return;
    }
    startWeb(function () {
      console.log("Website: http://localhost:" + WEB_PORT);
    });
  });
});
