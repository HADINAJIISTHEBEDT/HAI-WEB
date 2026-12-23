"use strict";

var fs = require("fs");
var http = require("http");
var net = require("net");
var { spawn, exec } = require("child_process");
var path = require("path");

var CONTROL_PORT = 5501;
var WEB_PORT = 5500;
var root = __dirname;
require("dotenv").config({ path: path.join(root, ".env") });
var PAUSE_FILE = path.join(root, "data", "web-paused.json");
var webProc = null;

async function updateLiveStatus(paused, message) {
  var token = process.env.GITHUB_TOKEN;
  if (!token) return "";
  var repo = "HADINAJIISTHEBEDT/HAI-WEB";
  var file = "content/site-status.json";
  var headers = {
    Accept: "application/vnd.github+json",
    Authorization: "Bearer " + token,
    "Content-Type": "application/json"
  };
  for (var attempt = 0; attempt < 3; attempt += 1) {
    try {
      var sha = "";
      var get = await fetch(
        "https://api.github.com/repos/" + repo + "/contents/" + file + "?ref=main&t=" + Date.now(),
        { headers: headers, cache: "no-store" }
      );
      if (get.ok) sha = (await get.json()).sha || "";
      var body = {
        message: paused ? "Pause live website" : "Resume live website",
        content: Buffer.from(
          JSON.stringify(
            {
              paused: !!paused,
              message: "The website is paused by the admin.",
              updatedAt: new Date().toISOString()
            },
            null,
            2
          )
        ).toString("base64"),
        branch: "main"
      };
      if (sha) body.sha = sha;
      var put = await fetch("https://api.github.com/repos/" + repo + "/contents/" + file, {
        method: "PUT",
        headers: headers,
        body: JSON.stringify(body)
      });
      if (put.ok) return paused ? " Live site paused." : " Live site resumed.";
      if (put.status !== 409 && put.status !== 422) return " Live site update failed.";
    } catch (error) {
      return " Live site update failed.";
    }
    await new Promise(function (resolve) {
      setTimeout(resolve, 500 * (attempt + 1));
    });
  }
  return " Live site update failed.";
}

function readPauseInfo() {
  try {
    var raw = String(fs.readFileSync(PAUSE_FILE, "utf8")).replace(/^\uFEFF/, "");
    var parsed = JSON.parse(raw);
    return { paused: parsed.paused === true, message: parsed.message || "" };
  } catch (error) {
    return { paused: false, message: "" };
  }
}

function readPaused() {
  return readPauseInfo().paused;
}

function setPaused(paused, message) {
  try {
    var dir = path.dirname(PAUSE_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    var current = readPauseInfo();
    var nextMessage = message != null ? String(message).slice(0, 300) : current.message;
    fs.writeFileSync(
      PAUSE_FILE,
      JSON.stringify({ paused: !!paused, message: nextMessage, updatedAt: new Date().toISOString() }, null, 2)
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

  if (url === "/message" && req.method === "POST") {
    var chunks = [];
    req.on("data", function (chunk) { chunks.push(chunk); });
    req.on("end", function () {
      var message = "";
      try {
        message = String(JSON.parse(Buffer.concat(chunks).toString("utf8")).message || "").trim().slice(0, 300);
      } catch (error) {}
      var info = readPauseInfo();
      setPaused(info.paused, message);
      updateLiveStatus(info.paused, message).then(function (extra) {
        sendJson(res, 200, { ok: true, message: "Message updated." + extra });
      });
    });
    return;
  }

  if (url === "/run" && (req.method === "POST" || req.method === "GET")) {
    setPaused(false);
    isPortInUse(WEB_PORT, function (running) {
      if (running) {
        updateLiveStatus(false, readPauseInfo().message).then(function (extra) {
          sendJson(res, 200, { ok: true, action: "run", message: "Website resumed." + extra });
        });
        return;
      }
      startWeb(function () {
        updateLiveStatus(false, readPauseInfo().message).then(function (extra) {
          sendJson(res, 200, {
            ok: true,
            action: "run",
            message: "Website starting on http://localhost:" + WEB_PORT + "." + extra
          });
        });
      });
    });
    return;
  }

  if (url === "/restart" && (req.method === "POST" || req.method === "GET")) {
    startWeb(function () {
      updateLiveStatus(false, readPauseInfo().message).then(function (extra) {
        sendJson(res, 200, {
          ok: true,
          action: "restart",
          message: "Website restarted on http://localhost:" + WEB_PORT + "." + extra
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
      updateLiveStatus(true, readPauseInfo().message).then(function (extra) {
        sendJson(res, 200, {
          ok: true,
          action: "stop",
          message: "Website paused. Visitors will see a paused message." + extra
        });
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
