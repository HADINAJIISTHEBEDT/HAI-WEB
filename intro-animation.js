(function () {
  "use strict";

  var STORAGE_KEY = "hai_brand_intro_seen_v1";
  var DURATION = 22000;
  var WIDTH = 1920;
  var HEIGHT = 1080;
  var intro = document.querySelector("#brand-intro");
  var canvas = document.querySelector("#brand-intro-canvas");
  var skipButton = document.querySelector("#brand-intro-skip");
  var skipLabel = document.querySelector("#brand-intro-skip-label");
  var countdown = document.querySelector("#brand-intro-countdown");
  var soundButton = document.querySelector("#brand-intro-sound");
  var stageLabel = document.querySelector("#brand-intro-stage-label");
  var finale = document.querySelector("#brand-intro-finale");
  var companyName = document.querySelector("#brand-intro-company");
  var slogan = document.querySelector("#brand-intro-slogan");
  var progress = document.querySelector(".brand-intro-progress");
  var progressFill = progress && progress.querySelector("span");

  if (!intro || !canvas || !skipButton || !soundButton) return;

  var ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) {
    console.error("Could not start the HAI introduction: canvas rendering is unavailable.");
    return;
  }

  var isAdminPreview = false;
  try {
    isAdminPreview =
      new URLSearchParams(window.location.search).get("admin") === "1" &&
      localStorage.getItem("hai_admin_unlocked") === "1";
  } catch (error) {
    console.error("Could not check the HAI admin preview state:", error);
  }
  var prefersReducedMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var introWasSeen = false;
  try {
    introWasSeen = window.sessionStorage.getItem(STORAGE_KEY) === "1";
  } catch (error) {
    console.error("Could not read the HAI introduction session state:", error);
  }

  if (isAdminPreview || introWasSeen) return;

  var translations = {
    en: {
      stages: [
        "Ideas become intelligent",
        "An adaptive intelligence",
        "Infinite cloud. Boundless scale.",
        "Security at every layer.",
        "Connected experiences.",
        "HAI SOFTWARE INTELLIGENCE"
      ],
      skip: "Skip intro",
      soundOn: "Sound on",
      soundOff: "Sound off",
      soundUnavailable: "Sound unavailable",
      progress: "Introduction progress",
      slogan: "Build smarter software with intelligent systems."
    },
    ar: {
      stages: [
        "الأفكار تتحول إلى ذكاء",
        "ذكاء يتكيف مع احتياجاتك",
        "سحابة بلا حدود وإمكانات واسعة",
        "أمان متكامل في كل طبقة",
        "تجارب مترابطة",
        "هاي للبرمجيات الذكية"
      ],
      skip: "تخطّي المقدمة",
      soundOn: "الصوت مفعّل",
      soundOff: "الصوت مغلق",
      soundUnavailable: "الصوت غير متاح",
      progress: "تقدّم المقدمة",
      slogan: "نبني برمجيات أذكى بأنظمة ذكية."
    }
  };
  var stageStarts = [0, 4, 8, 12, 16, 20];
  var stageEnds = [4, 8, 12, 16, 20, 22];
  var sceneDrawers = [
    drawLogoFormation,
    drawNeuralNetwork,
    drawCloudScene,
    drawSecurityScene,
    drawInterfaceScene,
    drawBrandFinale
  ];
  var inertedElements = [];
  var audioContext = null;
  var audioMaster = null;
  var audioOscillators = [];
  var frameId = 0;
  var startTime = 0;
  var lastSecond = -1;
  var lastStage = -1;
  var isClosing = false;
  var soundIsOn = false;
  var scale = 1;
  var offsetX = 0;
  var offsetY = 0;
  var logoDots = [];
  var stars = [];
  var networkNodes = [];

  function randomGenerator(seed) {
    var value = seed >>> 0;
    return function () {
      value = (value * 1664525 + 1013904223) >>> 0;
      return value / 4294967296;
    };
  }

  var random = randomGenerator(42242);

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function easeOut(value) {
    var t = clamp(value, 0, 1);
    return 1 - Math.pow(1 - t, 3);
  }

  function easeInOut(value) {
    var t = clamp(value, 0, 1);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function currentLanguage() {
    return document.documentElement.lang === "ar" ? "ar" : "en";
  }

  function copyForLanguage() {
    return translations[currentLanguage()];
  }

  function setIntroLabels(stageIndex) {
    var copy = copyForLanguage();
    var finalScene = stageIndex >= 5;
    stageLabel.textContent = copy.stages[stageIndex];
    stageLabel.hidden = finalScene;
    finale.hidden = !finalScene;
    skipLabel.textContent = copy.skip;
    soundButton.textContent = soundIsOn ? copy.soundOn : copy.soundOff;
    progress.setAttribute("aria-label", copy.progress);

    var heroTitle = document.querySelector(".hero h1[data-company-name]");
    companyName.textContent = heroTitle
      ? heroTitle.textContent.trim()
      : copy.stages[5];
    slogan.textContent = copy.slogan;
    intro.setAttribute(
      "aria-label",
      currentLanguage() === "ar" ? "مقدمة هاي للبرمجيات الذكية" : "HAI brand introduction"
    );
    intro.dir = currentLanguage() === "ar" ? "rtl" : "ltr";
  }

  function markIntroSeen() {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, "1");
    } catch (error) {
      console.error("Could not save the HAI introduction session state:", error);
    }
  }

  function containBackgroundContent() {
    Array.prototype.forEach.call(document.body.children, function (element) {
      if (element === intro || element.tagName === "SCRIPT") return;
      inertedElements.push({
        element: element,
        inert: element.inert,
        ariaHidden: element.getAttribute("aria-hidden")
      });
      element.inert = true;
      element.setAttribute("aria-hidden", "true");
    });
  }

  function restoreBackgroundContent() {
    inertedElements.forEach(function (item) {
      item.element.inert = item.inert;
      if (item.ariaHidden === null) {
        item.element.removeAttribute("aria-hidden");
      } else {
        item.element.setAttribute("aria-hidden", item.ariaHidden);
      }
    });
    inertedElements = [];
  }

  function stopSound() {
    if (!audioContext || audioContext.state === "closed") return;
    audioContext.close().catch(function (error) {
      console.error("Could not stop the HAI introduction sound:", error);
    });
    audioContext = null;
    audioMaster = null;
    audioOscillators = [];
    soundIsOn = false;
  }

  function closeIntro() {
    if (isClosing) return;
    isClosing = true;
    window.cancelAnimationFrame(frameId);
    stopSound();
    intro.classList.add("is-closing");
    window.setTimeout(function () {
      intro.hidden = true;
      document.body.classList.remove("brand-intro-active");
      restoreBackgroundContent();
      var heading = document.querySelector(".hero h1[data-company-name]");
      if (heading) heading.focus({ preventScroll: true });
    }, 420);
  }

  function makeLogoDots() {
    var sampleCanvas = document.createElement("canvas");
    sampleCanvas.width = 760;
    sampleCanvas.height = 280;
    var sampleContext = sampleCanvas.getContext("2d", { willReadFrequently: true });
    if (!sampleContext) {
      console.error("Could not prepare the HAI logo particles.");
      return;
    }
    sampleContext.clearRect(0, 0, sampleCanvas.width, sampleCanvas.height);
    sampleContext.fillStyle = "#fff";
    sampleContext.textAlign = "center";
    sampleContext.textBaseline = "middle";
    sampleContext.font = '900 224px "Arial Black", "Segoe UI", Arial, sans-serif';
    sampleContext.fillText("HAI", sampleCanvas.width / 2, sampleCanvas.height / 2);

    var pixels = sampleContext.getImageData(0, 0, sampleCanvas.width, sampleCanvas.height).data;
    for (var y = 16; y < sampleCanvas.height; y += 16) {
      for (var x = 8; x < sampleCanvas.width; x += 16) {
        var pixelIndex = (y * sampleCanvas.width + x) * 4 + 3;
        if (pixels[pixelIndex] < 180) continue;
        logoDots.push({
          startX: random() * WIDTH,
          startY: random() * HEIGHT,
          startZ: random() * 2 - 1,
          x: 960 + (x - sampleCanvas.width / 2) * 1.08,
          y: 440 + (y - sampleCanvas.height / 2) * 1.08,
          depth: (random() - 0.5) * 42,
          size: 2.2 + random() * 2
        });
      }
    }
  }

  function makeStars() {
    for (var i = 0; i < 145; i += 1) {
      stars.push({
        x: random() * WIDTH,
        y: random() * HEIGHT,
        speed: 4 + random() * 22,
        size: 0.7 + random() * 2.1,
        phase: random() * Math.PI * 2
      });
    }
  }

  function makeNetwork() {
    var count = 76;
    var radius = 310;
    var goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (var index = 0; index < count; index += 1) {
      var y = 1 - ((index + 0.5) / count) * 2;
      var ringRadius = Math.sqrt(1 - y * y);
      var angle = goldenAngle * index;
      networkNodes.push({
        x: Math.cos(angle) * ringRadius * radius,
        y: y * radius,
        z: Math.sin(angle) * ringRadius * radius,
        phase: random() * Math.PI * 2,
        size: 3 + random() * 4
      });
    }
  }

  function resizeCanvas() {
    var rect = canvas.getBoundingClientRect();
    var pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    var pixelWidth = Math.max(1, Math.round(rect.width * pixelRatio));
    var pixelHeight = Math.max(1, Math.round(rect.height * pixelRatio));
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    scale = Math.max(pixelWidth / WIDTH, pixelHeight / HEIGHT);
    offsetX = (pixelWidth - WIDTH * scale) / 2;
    offsetY = (pixelHeight - HEIGHT * scale) / 2;
  }

  function drawBackground(seconds) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#020611";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);

    var glow = ctx.createRadialGradient(960, 450, 70, 960, 490, 920);
    glow.addColorStop(0, "#10264a");
    glow.addColorStop(0.52, "#07152d");
    glow.addColorStop(1, "#020611");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = "#2385cf";
    ctx.lineWidth = 1;
    var gridOffset = (seconds * 13) % 70;
    for (var x = -70 + gridOffset; x < WIDTH + 70; x += 70) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, HEIGHT);
      ctx.stroke();
    }
    for (var y = -70 + gridOffset; y < HEIGHT + 70; y += 70) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WIDTH, y);
      ctx.stroke();
    }
    ctx.restore();

    stars.forEach(function (star) {
      var x = (star.x + seconds * star.speed) % WIDTH;
      var pulse = 0.35 + (Math.sin(seconds * 1.3 + star.phase) + 1) * 0.3;
      ctx.globalAlpha = pulse;
      ctx.fillStyle = "#a9eaff";
      ctx.beginPath();
      ctx.arc(x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function withSceneAlpha(seconds, sceneIndex, draw) {
    var start = stageStarts[sceneIndex];
    var end = stageEnds[sceneIndex];
    if (seconds < start || seconds > end) return;
    var fadeIn = sceneIndex === 0 ? 1 : easeOut((seconds - start) / 0.55);
    var fadeOut = sceneIndex === 5 ? 1 : easeOut((end - seconds) / 0.55);
    ctx.save();
    ctx.globalAlpha = Math.min(fadeIn, fadeOut);
    draw(seconds - start, seconds);
    ctx.restore();
  }

  function rotatePoint3D(x, y, z, rotationY, rotationX) {
    var rotatedX = x * Math.cos(rotationY) + z * Math.sin(rotationY);
    var rotatedZ = -x * Math.sin(rotationY) + z * Math.cos(rotationY);
    return {
      x: rotatedX,
      y: y * Math.cos(rotationX) - rotatedZ * Math.sin(rotationX),
      z: y * Math.sin(rotationX) + rotatedZ * Math.cos(rotationX)
    };
  }

  function projectPoint3D(x, y, z, centerX, centerY, focalLength) {
    var perspective = focalLength / (focalLength - z);
    return {
      x: centerX + x * perspective,
      y: centerY + y * perspective,
      scale: perspective,
      depth: z
    };
  }

  function getLogoDotPosition(dot, progressValue, seconds) {
    var spin = (1 - progressValue) * 0.82 + Math.sin(seconds * 0.42) * 0.035;
    var burstDepth = dot.startZ * 260 * (1 - progressValue);
    var depth = dot.depth + burstDepth;
    var rotated = rotatePoint3D(
      dot.x - 960,
      dot.y - 440,
      depth,
      spin,
      Math.sin(seconds * 0.3) * 0.025
    );
    var target = projectPoint3D(rotated.x, rotated.y, rotated.z, 960, 440, 1180);
    return {
      x: dot.startX + (target.x - dot.startX) * progressValue,
      y: dot.startY + (target.y - dot.startY) * progressValue,
      size: dot.size * target.scale
    };
  }

  function drawLogoParticles(progressValue, seconds) {
    ctx.save();
    ctx.shadowColor = "#33cfff";
    ctx.shadowBlur = 20;
    ctx.fillStyle = "#155ea0";
    ctx.beginPath();
    logoDots.forEach(function (dot) {
      var point = getLogoDotPosition(dot, progressValue, seconds);
      var extrusion = 10 * progressValue;
      ctx.moveTo(point.x + extrusion + point.size, point.y + extrusion);
      ctx.arc(point.x + extrusion, point.y + extrusion, point.size, 0, Math.PI * 2);
    });
    ctx.fill();

    ctx.fillStyle = "#d8fbff";
    ctx.beginPath();
    logoDots.forEach(function (dot) {
      var point = getLogoDotPosition(dot, progressValue, seconds);
      var twinkle = Math.sin(seconds * 3 + dot.x * 0.013 + dot.y * 0.007) * 0.5;
      ctx.moveTo(point.x + point.size + twinkle, point.y);
      ctx.arc(point.x + twinkle, point.y, point.size, 0, Math.PI * 2);
    });
    ctx.fill();
    ctx.restore();
  }

  function drawLogoFormation(localTime, seconds) {
    var progressValue = easeOut(localTime / 3.2);
    drawLogoParticles(progressValue, seconds);

    var ringRadius = 345 - progressValue * 90;
    ctx.save();
    ctx.globalAlpha = 0.18 + progressValue * 0.24;
    ctx.strokeStyle = "#279dff";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(960, 440, ringRadius, ringRadius * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function projectNetworkNode(node, rotationY, rotationX) {
    var rotated = rotatePoint3D(node.x, node.y, node.z, rotationY, rotationX);
    return projectPoint3D(rotated.x, rotated.y, rotated.z, 960, 440, 1120);
  }

  function drawNetworkOrbit(radius, rotationY, rotationX, seconds, opacity) {
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = "#63dfff";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (var step = 0; step <= 72; step += 1) {
      var angle = (step / 72) * Math.PI * 2;
      var rotated = rotatePoint3D(
        Math.cos(angle) * radius,
        Math.sin(angle) * radius * 0.29,
        Math.sin(angle * 2 + seconds * 0.18) * 18,
        rotationY,
        rotationX
      );
      var point = projectPoint3D(rotated.x, rotated.y, rotated.z, 960, 440, 1120);
      if (step === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawNeuralNetwork(localTime, seconds) {
    var pulse = 0.55 + Math.sin(localTime * 2.4) * 0.12;
    var rotationY = localTime * 0.46;
    var rotationX = Math.sin(localTime * 0.32) * 0.16;
    var projectedNodes = networkNodes.map(function (node) {
      return {
        node: node,
        point: projectNetworkNode(node, rotationY, rotationX)
      };
    });

    var sphereGlow = ctx.createRadialGradient(960, 440, 22, 960, 440, 385);
    sphereGlow.addColorStop(0, "rgba(34, 178, 232, 0.2)");
    sphereGlow.addColorStop(0.68, "rgba(23, 100, 177, 0.12)");
    sphereGlow.addColorStop(1, "rgba(6, 18, 38, 0)");
    ctx.fillStyle = sphereGlow;
    ctx.beginPath();
    ctx.arc(960, 440, 385, 0, Math.PI * 2);
    ctx.fill();

    drawNetworkOrbit(340, rotationY, rotationX, seconds, 0.3);
    drawNetworkOrbit(340, rotationY + Math.PI / 2, rotationX + 0.2, seconds, 0.19);

    ctx.save();
    ctx.lineWidth = 1.6;
    networkNodes.forEach(function (node, index) {
      for (var nextIndex = index + 1; nextIndex < networkNodes.length; nextIndex += 1) {
        var next = networkNodes[nextIndex];
        var dx = next.x - node.x;
        var dy = next.y - node.y;
        var dz = next.z - node.z;
        var distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (distance > 155) continue;
        var firstPoint = projectedNodes[index].point;
        var secondPoint = projectedNodes[nextIndex].point;
        var depthLight = clamp((firstPoint.depth + secondPoint.depth + 620) / 1240, 0, 1);
        ctx.globalAlpha = (1 - distance / 155) * pulse * (0.32 + depthLight * 0.44);
        ctx.strokeStyle = "#4fdfff";
        ctx.beginPath();
        ctx.moveTo(firstPoint.x, firstPoint.y);
        ctx.lineTo(secondPoint.x, secondPoint.y);
        ctx.stroke();
      }
    });
    ctx.shadowColor = "#29c9ff";
    ctx.shadowBlur = 18;
    projectedNodes
      .slice()
      .sort(function (first, second) {
        return first.point.depth - second.point.depth;
      })
      .forEach(function (entry) {
        var node = entry.node;
        var point = entry.point;
        ctx.globalAlpha = 0.48 + Math.sin(seconds * 2 + node.phase) * 0.16 + point.scale * 0.18;
        ctx.fillStyle = "#aef5ff";
        ctx.beginPath();
        ctx.arc(point.x, point.y, node.size * point.scale, 0, Math.PI * 2);
        ctx.fill();
      });
    ctx.restore();

    drawLogoFormation(3.2, seconds);
    ctx.save();
    ctx.globalAlpha = 0.5 + Math.sin(localTime * 3) * 0.13;
    ctx.strokeStyle = "#52dfff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(960, 440, 470, 240, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawCloudPath(x, y, size) {
    ctx.beginPath();
    ctx.moveTo(x - size * 0.8, y + size * 0.2);
    ctx.bezierCurveTo(x - size * 1.08, y + size * 0.2, x - size, y - size * 0.24, x - size * 0.65, y - size * 0.28);
    ctx.bezierCurveTo(x - size * 0.54, y - size * 0.88, x + size * 0.23, y - size * 0.95, x + size * 0.4, y - size * 0.38);
    ctx.bezierCurveTo(x + size * 1.04, y - size * 0.6, x + size * 1.1, y + size * 0.12, x + size * 0.62, y + size * 0.2);
    ctx.closePath();
  }

  function drawDataCube(x, y, size, seconds, phase) {
    var bob = Math.sin(seconds * 1.7 + phase) * 8;
    var half = size / 2;
    var depth = size * 0.34;
    var topY = y - half + bob;
    ctx.save();
    ctx.lineWidth = 3;
    ctx.shadowColor = "#39cfff";
    ctx.shadowBlur = 24;
    ctx.strokeStyle = "rgba(90, 225, 255, 0.82)";
    ctx.fillStyle = "rgba(17, 74, 120, 0.48)";

    ctx.beginPath();
    ctx.moveTo(x, topY);
    ctx.lineTo(x + half, topY + depth);
    ctx.lineTo(x, topY + depth * 2);
    ctx.lineTo(x - half, topY + depth);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "rgba(19, 105, 163, 0.35)";
    ctx.beginPath();
    ctx.moveTo(x - half, topY + depth);
    ctx.lineTo(x, topY + depth * 2);
    ctx.lineTo(x, topY + size + depth * 2);
    ctx.lineTo(x - half, topY + size + depth);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "rgba(43, 175, 215, 0.24)";
    ctx.beginPath();
    ctx.moveTo(x, topY + depth * 2);
    ctx.lineTo(x + half, topY + depth);
    ctx.lineTo(x + half, topY + size + depth);
    ctx.lineTo(x, topY + size + depth * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawCloudScene(localTime, seconds) {
    var bob = Math.sin(localTime * 1.6) * 10;
    var cloudGradient = ctx.createLinearGradient(650, 310, 1270, 580);
    cloudGradient.addColorStop(0, "#75ebff");
    cloudGradient.addColorStop(0.55, "#258ff5");
    cloudGradient.addColorStop(1, "#1753b8");
    ctx.save();
    ctx.shadowColor = "#1da9ff";
    ctx.shadowBlur = 70;
    drawCloudPath(960, 408 + bob, 190);
    ctx.fillStyle = "#0a3977";
    ctx.fill();
    ctx.strokeStyle = "rgba(54, 160, 235, 0.62)";
    ctx.lineWidth = 3;
    ctx.stroke();
    drawCloudPath(960, 399 + bob, 190);
    ctx.fillStyle = "#16539a";
    ctx.fill();
    drawCloudPath(960, 390 + bob, 190);
    ctx.fillStyle = cloudGradient;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(188, 249, 255, 0.76)";
    ctx.stroke();
    ctx.restore();

    for (var i = 0; i < 5; i += 1) {
      var x = 480 + i * 240;
      var y = 730 + Math.sin(seconds * 1.2 + i) * 16;
      ctx.save();
      ctx.shadowColor = "#227eff";
      ctx.shadowBlur = 30;
      ctx.fillStyle = "rgba(11, 33, 72, 0.82)";
      ctx.strokeStyle = "rgba(61, 190, 255, 0.7)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 58, y - 100);
      ctx.lineTo(x + 77, y - 114);
      ctx.lineTo(x + 77, y + 86);
      ctx.lineTo(x + 58, y + 100);
      ctx.closePath();
      ctx.fillStyle = "rgba(5, 23, 54, 0.9)";
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 58, y - 100);
      ctx.lineTo(x - 39, y - 114);
      ctx.lineTo(x + 77, y - 114);
      ctx.lineTo(x + 58, y - 100);
      ctx.closePath();
      ctx.fillStyle = "rgba(42, 136, 203, 0.54)";
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(11, 33, 72, 0.82)";
      ctx.fillRect(x - 58, y - 100, 116, 200);
      ctx.strokeRect(x - 58, y - 100, 116, 200);
      for (var light = 0; light < 4; light += 1) {
        ctx.globalAlpha = 0.5 + Math.sin(seconds * 3 + light + i) * 0.35;
        ctx.fillStyle = light % 2 ? "#43edff" : "#438eff";
        ctx.fillRect(x - 38, y - 70 + light * 40, 76, 8);
      }
      ctx.restore();
    }
    drawDataCube(550, 510, 100, seconds, 0.2);
    drawDataCube(1360, 495, 120, seconds, 1.6);
    drawDataCube(960, 650, 80, seconds, 2.4);

    ctx.save();
    ctx.strokeStyle = "rgba(77, 220, 255, 0.65)";
    ctx.lineWidth = 2;
    for (var stream = 0; stream < 9; stream += 1) {
      var offset = (seconds * 85 + stream * 91) % 760;
      ctx.globalAlpha = 0.25 + (stream % 3) * 0.12;
      ctx.beginPath();
      ctx.moveTo(960 + (stream - 4) * 20, 550 + offset);
      ctx.lineTo(960 + (stream - 4) * 48, 790);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawShieldPath(x, y, width, height) {
    ctx.beginPath();
    ctx.moveTo(x, y - height * 0.5);
    ctx.lineTo(x + width * 0.45, y - height * 0.31);
    ctx.lineTo(x + width * 0.4, y + height * 0.1);
    ctx.bezierCurveTo(x + width * 0.34, y + height * 0.32, x + width * 0.12, y + height * 0.47, x, y + height * 0.5);
    ctx.bezierCurveTo(x - width * 0.12, y + height * 0.47, x - width * 0.34, y + height * 0.32, x - width * 0.4, y + height * 0.1);
    ctx.lineTo(x - width * 0.45, y - height * 0.31);
    ctx.closePath();
  }

  function drawSecurityScene(localTime, seconds) {
    var pulse = 0.92 + Math.sin(localTime * 2) * 0.04;
    var shieldWidth = 420 * pulse;
    var shieldHeight = 520 * pulse;
    ctx.save();
    ctx.shadowColor = "#22c8ff";
    ctx.shadowBlur = 64;
    var shieldGradient = ctx.createLinearGradient(700, 300, 1200, 780);
    shieldGradient.addColorStop(0, "rgba(54, 199, 255, 0.42)");
    shieldGradient.addColorStop(0.55, "rgba(28, 103, 225, 0.24)");
    shieldGradient.addColorStop(1, "rgba(11, 36, 91, 0.14)");
    ctx.save();
    ctx.translate(22, 18);
    drawShieldPath(960, 520, shieldWidth, shieldHeight);
    ctx.fillStyle = "rgba(5, 25, 62, 0.88)";
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = "rgba(31, 123, 209, 0.68)";
    ctx.stroke();
    ctx.restore();
    drawShieldPath(960, 520, shieldWidth, shieldHeight);
    ctx.fillStyle = shieldGradient;
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = "#75eaff";
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.shadowColor = "#49dcff";
    ctx.shadowBlur = 35;
    ctx.strokeStyle = "#d8fbff";
    ctx.fillStyle = "rgba(38, 178, 232, 0.24)";
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(960, 450, 72, Math.PI, 0);
    ctx.lineTo(1032, 465);
    ctx.stroke();
    roundRectPath(875, 450, 170, 140, 20);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(960, 510, 15, 0, Math.PI * 2);
    ctx.fillStyle = "#e8fcff";
    ctx.fill();
    ctx.fillRect(951, 510, 18, 38);
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = "#3e98ff";
    ctx.lineWidth = 2;
    for (var i = 0; i < 12; i += 1) {
      var angle = (i / 12) * Math.PI * 2 + seconds * 0.15;
      var x1 = 960 + Math.cos(angle) * 300;
      var y1 = 520 + Math.sin(angle) * 340;
      var x2 = 960 + Math.cos(angle) * 480;
      var y2 = 520 + Math.sin(angle) * 470;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.fillStyle = "#8df1ff";
      ctx.beginPath();
      ctx.arc(x2, y2, 4 + Math.sin(seconds + i) * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function roundRectPath(x, y, width, height, radius) {
    var r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height - r);
    ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    ctx.lineTo(x + r, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawInterfacePanel(x, y, width, height, seconds, index) {
    var float = Math.sin(seconds * 1.1 + index) * 10;
    ctx.save();
    ctx.translate(0, float);
    ctx.shadowColor = "#167bff";
    ctx.shadowBlur = 38;
    ctx.save();
    ctx.translate(13, 16);
    roundRectPath(x, y, width, height, 20);
    ctx.fillStyle = "rgba(3, 11, 26, 0.94)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(50, 124, 191, 0.56)";
    ctx.stroke();
    ctx.restore();
    roundRectPath(x, y, width, height, 20);
    ctx.fillStyle = "rgba(8, 24, 50, 0.78)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(92, 207, 255, 0.72)";
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(75, 182, 255, 0.55)";
    roundRectPath(x + 22, y + 22, width - 44, 13, 6);
    ctx.fill();

    var barWidth = (width - 72) / 5;
    for (var bar = 0; bar < 5; bar += 1) {
      var barHeight = 35 + ((bar * 29 + index * 17) % (height * 0.35));
      ctx.fillStyle = bar % 2 ? "rgba(59, 207, 255, 0.66)" : "rgba(55, 119, 255, 0.8)";
      ctx.fillRect(x + 30 + bar * (barWidth + 4), y + height - 34 - barHeight, barWidth, barHeight);
    }
    ctx.strokeStyle = "rgba(124, 219, 255, 0.45)";
    ctx.beginPath();
    for (var point = 0; point < 6; point += 1) {
      var px = x + 26 + point * ((width - 52) / 5);
      var py = y + height * 0.49 + Math.sin(point * 1.3 + seconds + index) * height * 0.09;
      if (!point) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawDevice(x, y, width, height, seconds, index) {
    ctx.save();
    ctx.translate(x, y + Math.sin(seconds * 1.2 + index) * 9);
    ctx.shadowColor = "#25bfff";
    ctx.shadowBlur = 32;
    roundRectPath(-width / 2, -height / 2, width, height, Math.min(24, width * 0.08));
    ctx.fillStyle = "rgba(5, 15, 34, 0.94)";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(132, 229, 255, 0.8)";
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(49, 157, 255, 0.2)";
    roundRectPath(-width / 2 + 12, -height / 2 + 20, width - 24, height - 40, 10);
    ctx.fill();
    ctx.fillStyle = "#72eaff";
    ctx.beginPath();
    ctx.arc(0, height / 2 - 11, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawInterfaceScene(localTime, seconds) {
    drawInterfacePanel(330, 300, 500, 300, seconds, 1);
    drawInterfacePanel(1090, 260, 500, 350, seconds, 2);
    drawDevice(960, 700, 230, 380, seconds, 0);

    var points = [
      [260, 760],
      [520, 670],
      [830, 590],
      [1090, 670],
      [1370, 750],
      [1650, 600]
    ];
    ctx.save();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(75, 215, 255, 0.7)";
    ctx.shadowColor = "#31cfff";
    ctx.shadowBlur = 16;
    for (var i = 0; i < points.length - 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(points[i][0], points[i][1]);
      ctx.lineTo(points[i + 1][0], points[i + 1][1]);
      ctx.stroke();
    }
    points.forEach(function (point, index) {
      ctx.globalAlpha = 0.65 + Math.sin(seconds * 2 + index) * 0.25;
      ctx.fillStyle = "#aaf5ff";
      ctx.beginPath();
      ctx.arc(point[0], point[1], 6, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
    drawNeuralNetwork(localTime, seconds);
  }

  function drawBrandFinale(localTime, seconds) {
    var glow = 0.5 + Math.sin(localTime * 2.2) * 0.12;
    ctx.save();
    ctx.globalAlpha = 0.55 + glow * 0.25;
    drawLogoParticles(1, seconds);
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = 0.28 + glow * 0.18;
    ctx.strokeStyle = "#2baeff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(960, 440, 430 + Math.sin(localTime) * 12, 195, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawFrame(timestamp) {
    if (isClosing) return;
    var elapsed = timestamp - startTime;
    if (elapsed >= DURATION) {
      closeIntro();
      return;
    }

    var seconds = elapsed / 1000;
    var stageIndex = Math.min(5, Math.floor(seconds / 4));
    drawBackground(seconds);

    for (var i = 0; i < sceneDrawers.length; i += 1) {
      withSceneAlpha(seconds, i, sceneDrawers[i]);
    }

    if (stageIndex !== lastStage) {
      lastStage = stageIndex;
      setIntroLabels(stageIndex);
    }
    if (Math.floor(seconds) !== lastSecond) {
      lastSecond = Math.floor(seconds);
      countdown.textContent = String(Math.ceil((DURATION - elapsed) / 1000));
      progress.setAttribute("aria-valuenow", String(Math.floor(seconds)));
    }

    var percent = clamp(elapsed / DURATION, 0, 1) * 100;
    progressFill.style.width = percent + "%";
    frameId = window.requestAnimationFrame(drawFrame);
  }

  function createAmbientSound() {
    var AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      soundButton.disabled = true;
      soundButton.textContent = copyForLanguage().soundUnavailable;
      return false;
    }

    audioContext = new AudioContextClass();
    audioMaster = audioContext.createGain();
    audioMaster.gain.value = 0.055;
    audioMaster.connect(audioContext.destination);

    [
      { frequency: 110, volume: 0.14 },
      { frequency: 164.81, volume: 0.07 },
      { frequency: 220, volume: 0.035 }
    ].forEach(function (tone) {
      var oscillator = audioContext.createOscillator();
      var gain = audioContext.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = tone.frequency;
      gain.gain.value = tone.volume;
      oscillator.connect(gain);
      gain.connect(audioMaster);
      oscillator.start();
      audioOscillators.push(oscillator);
    });
    return true;
  }

  async function toggleSound() {
    if (soundIsOn) {
      soundIsOn = false;
      soundButton.setAttribute("aria-pressed", "false");
      setIntroLabels(lastStage < 0 ? 0 : lastStage);
      if (audioContext && audioContext.state !== "closed") {
        try {
          await audioContext.suspend();
        } catch (error) {
          console.error("Could not pause the HAI introduction sound:", error);
        }
      }
      return;
    }

    try {
      if (!audioContext && !createAmbientSound()) return;
      await audioContext.resume();
      soundIsOn = true;
      soundButton.setAttribute("aria-pressed", "true");
      setIntroLabels(lastStage < 0 ? 0 : lastStage);
    } catch (error) {
      console.error("Could not play the HAI introduction sound:", error);
      soundIsOn = false;
      soundButton.setAttribute("aria-pressed", "false");
      soundButton.disabled = true;
      soundButton.textContent = copyForLanguage().soundUnavailable;
    }
  }

  function handleKeydown(event) {
    if (isClosing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeIntro();
      return;
    }
    if (event.key !== "Tab") return;
    var controls = [soundButton, skipButton].filter(function (button) {
      return !button.disabled;
    });
    var currentIndex = controls.indexOf(document.activeElement);
    if (event.shiftKey && currentIndex <= 0) {
      event.preventDefault();
      controls[controls.length - 1].focus();
    } else if (!event.shiftKey && currentIndex === controls.length - 1) {
      event.preventDefault();
      controls[0].focus();
    }
  }

  function beginIntro() {
    markIntroSeen();
    makeLogoDots();
    makeStars();
    makeNetwork();
    intro.hidden = false;
    intro.classList.remove("is-closing");
    document.body.classList.add("brand-intro-active");
    resizeCanvas();
    containBackgroundContent();
    setIntroLabels(0);
    skipButton.focus();
    startTime = performance.now();
    frameId = window.requestAnimationFrame(drawFrame);
  }

  window.addEventListener("resize", resizeCanvas);
  skipButton.addEventListener("click", closeIntro);
  soundButton.addEventListener("click", toggleSound);
  document.addEventListener("keydown", handleKeydown);

  var languageObserver = new MutationObserver(function () {
    setIntroLabels(lastStage < 0 ? 0 : lastStage);
  });
  languageObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["lang"]
  });
  window.addEventListener("beforeunload", stopSound);

  if (prefersReducedMotion) {
    markIntroSeen();
    return;
  }

  beginIntro();
})();
