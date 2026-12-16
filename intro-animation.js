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
        "Digital energy forms the HAI mark.",
        "Intelligence takes shape.",
        "The cloud. Reimagined.",
        "Secure at every layer.",
        "A world of connected products.",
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
        "تتشكّل علامة هاي من طاقة رقمية",
        "يتجسّد الذكاء أمامك",
        "سحابة تعيد تعريف الإمكانات",
        "حماية متكاملة في كل طبقة",
        "عالم من المنتجات المترابطة",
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
    intro.classList.toggle("is-finale", finalScene);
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

  function drawDigitalTunnel(seconds, localTime) {
    var centerY = 500 + Math.sin(localTime * 0.8) * 8;
    var energy = easeOut(localTime / 3.2);
    ctx.save();

    var horizon = ctx.createRadialGradient(960, centerY, 8, 960, centerY, 640);
    horizon.addColorStop(0, "rgba(45, 196, 255, 0.48)");
    horizon.addColorStop(0.12, "rgba(22, 126, 238, 0.2)");
    horizon.addColorStop(1, "rgba(3, 10, 23, 0)");
    ctx.fillStyle = horizon;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.strokeStyle = "rgba(50, 173, 255, 0.3)";
    ctx.lineWidth = 1;
    for (var ray = 0; ray <= 24; ray += 1) {
      var edgeX = (ray / 24) * WIDTH;
      ctx.globalAlpha = 0.08 + (ray % 3) * 0.025;
      ctx.beginPath();
      ctx.moveTo(960, centerY);
      ctx.lineTo(edgeX, HEIGHT + 20);
      ctx.stroke();
    }

    for (var row = 1; row <= 13; row += 1) {
      var depth = row / 13;
      var y = centerY + depth * depth * (HEIGHT - centerY + 28);
      ctx.globalAlpha = 0.08 + depth * 0.15;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WIDTH, y);
      ctx.stroke();
    }

    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = "#56dfff";
    ctx.shadowColor = "#1dafff";
    ctx.shadowBlur = 34;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, centerY);
    ctx.lineTo(WIDTH, centerY);
    ctx.stroke();
    ctx.shadowBlur = 0;

    for (var particle = 0; particle < 105; particle += 1) {
      var seed = particle * 97.31;
      var progressValue = (seconds * 0.32 + particle * 0.071) % 1;
      var startX = seed % WIDTH;
      var startY = 125 + ((particle * 173) % 830);
      var x = 960 + (startX - 960) * (1 - progressValue);
      var y = centerY + (startY - centerY) * (1 - progressValue);
      var size = 0.8 + progressValue * 2.8;
      ctx.globalAlpha = (1 - progressValue) * (0.28 + energy * 0.62);
      ctx.fillStyle = particle % 5 === 0 ? "#ffffff" : "#71e7ff";
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function ringPoint(angle, radiusX, radiusY, rotation, centerY, seconds) {
    var x = Math.cos(angle) * radiusX;
    var y = Math.sin(angle) * radiusY;
    var rotatedX = x * Math.cos(rotation) - y * Math.sin(rotation);
    var rotatedY = x * Math.sin(rotation) + y * Math.cos(rotation);
    var depth = Math.sin(angle) * 28 + Math.cos(angle * 2 + seconds) * 8;
    var perspective = 1120 / (1120 - depth);
    return {
      x: 960 + rotatedX * perspective,
      y: centerY + rotatedY * perspective,
      scale: perspective
    };
  }

  function drawOrbitalRing(seconds, centerY, radiusX, radiusY, frontHalf, opacity) {
    var start = frontHalf ? 0 : Math.PI;
    var end = frontHalf ? Math.PI : Math.PI * 2;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = frontHalf ? "#a4f5ff" : "#398dff";
    ctx.shadowColor = "#2acaff";
    ctx.shadowBlur = frontHalf ? 24 : 12;
    ctx.lineCap = "round";
    ctx.lineWidth = frontHalf ? 8 : 3;
    ctx.beginPath();
    for (var step = 0; step <= 64; step += 1) {
      var angle = start + (end - start) * (step / 64);
      var point = ringPoint(angle, radiusX, radiusY, -0.17, centerY, seconds);
      if (step === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawMetalWordmark(seconds, centerY, size, opacity) {
    ctx.save();
    ctx.globalAlpha = opacity;
    var radiusX = size * 1.62;
    var radiusY = size * 0.43;
    drawOrbitalRing(seconds, centerY, radiusX, radiusY, false, 0.75);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 " + size + 'px "Arial Black", "Segoe UI", Arial, sans-serif';
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(2, size * 0.018);
    ctx.strokeStyle = "#123c68";
    ctx.shadowColor = "#168eff";
    ctx.shadowBlur = 38;

    for (var layer = 16; layer >= 3; layer -= 3) {
      ctx.fillStyle = layer > 9 ? "#07182f" : "#1767a8";
      ctx.fillText("HAI", 960 + layer * 0.48, centerY + layer);
    }

    var metallic = ctx.createLinearGradient(0, centerY - size * 0.52, 0, centerY + size * 0.52);
    metallic.addColorStop(0, "#ffffff");
    metallic.addColorStop(0.23, "#b8d7f2");
    metallic.addColorStop(0.48, "#f5fcff");
    metallic.addColorStop(0.58, "#4da7f6");
    metallic.addColorStop(0.78, "#e1f4ff");
    metallic.addColorStop(1, "#719bc4");
    ctx.fillStyle = metallic;
    ctx.fillText("HAI", 960, centerY);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(226, 249, 255, 0.88)";
    ctx.lineWidth = Math.max(1.2, size * 0.006);
    ctx.strokeText("HAI", 960, centerY);

    drawOrbitalRing(seconds, centerY, radiusX, radiusY, true, 0.96);
    ctx.restore();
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
    var extrusionGradient = ctx.createLinearGradient(0, 330, 0, 560);
    extrusionGradient.addColorStop(0, "#536f8b");
    extrusionGradient.addColorStop(0.55, "#143b63");
    extrusionGradient.addColorStop(1, "#07182f");
    ctx.fillStyle = extrusionGradient;
    ctx.beginPath();
    logoDots.forEach(function (dot) {
      var point = getLogoDotPosition(dot, progressValue, seconds);
      var extrusion = 10 * progressValue;
      ctx.moveTo(point.x + extrusion + point.size, point.y + extrusion);
      ctx.arc(point.x + extrusion, point.y + extrusion, point.size, 0, Math.PI * 2);
    });
    ctx.fill();

    var faceGradient = ctx.createLinearGradient(0, 320, 0, 560);
    faceGradient.addColorStop(0, "#ffffff");
    faceGradient.addColorStop(0.38, "#a9eaff");
    faceGradient.addColorStop(0.7, "#53b5ff");
    faceGradient.addColorStop(1, "#d5faff");
    ctx.fillStyle = faceGradient;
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
    drawDigitalTunnel(seconds, localTime);
    drawOrbitalRing(seconds, 440, 410, 125, false, 0.62);
    drawLogoParticles(progressValue, seconds);
    var logoOpacity = easeOut((localTime - 2.25) / 0.75);
    drawMetalWordmark(seconds, 440, 214, logoOpacity);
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

  function traceBrainShape() {
    ctx.beginPath();
    ctx.moveTo(958, 624);
    ctx.bezierCurveTo(917, 660, 850, 653, 824, 598);
    ctx.bezierCurveTo(754, 619, 699, 567, 721, 504);
    ctx.bezierCurveTo(669, 460, 690, 390, 749, 360);
    ctx.bezierCurveTo(740, 302, 810, 271, 861, 319);
    ctx.bezierCurveTo(891, 257, 956, 267, 970, 330);
    ctx.bezierCurveTo(1025, 270, 1098, 287, 1112, 346);
    ctx.bezierCurveTo(1181, 304, 1252, 349, 1231, 410);
    ctx.bezierCurveTo(1294, 451, 1277, 518, 1221, 540);
    ctx.bezierCurveTo(1235, 594, 1181, 634, 1123, 597);
    ctx.bezierCurveTo(1083, 650, 1014, 641, 980, 600);
    ctx.bezierCurveTo(972, 618, 966, 624, 958, 624);
    ctx.closePath();
  }

  function drawBrainFolds(seconds) {
    ctx.save();
    ctx.strokeStyle = "rgba(201, 250, 255, 0.6)";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.shadowColor = "#6be9ff";
    ctx.shadowBlur = 12;

    ctx.beginPath();
    ctx.moveTo(950, 345);
    ctx.bezierCurveTo(909, 319, 864, 343, 880, 382);
    ctx.bezierCurveTo(896, 414, 850, 431, 827, 406);
    ctx.moveTo(947, 357);
    ctx.bezierCurveTo(909, 380, 938, 415, 901, 443);
    ctx.bezierCurveTo(869, 466, 858, 492, 884, 516);
    ctx.moveTo(930, 469);
    ctx.bezierCurveTo(904, 490, 920, 527, 894, 550);
    ctx.moveTo(949, 552);
    ctx.bezierCurveTo(925, 572, 941, 594, 958, 604);

    ctx.moveTo(977, 345);
    ctx.bezierCurveTo(1018, 319, 1063, 343, 1047, 382);
    ctx.bezierCurveTo(1031, 414, 1077, 431, 1100, 406);
    ctx.moveTo(980, 357);
    ctx.bezierCurveTo(1018, 380, 989, 415, 1026, 443);
    ctx.bezierCurveTo(1058, 466, 1069, 492, 1043, 516);
    ctx.moveTo(997, 469);
    ctx.bezierCurveTo(1023, 490, 1007, 527, 1033, 550);
    ctx.moveTo(978, 552);
    ctx.bezierCurveTo(1002, 572, 986, 594, 969, 604);
    ctx.stroke();

    ctx.globalAlpha = 0.56 + Math.sin(seconds * 3) * 0.12;
    ctx.strokeStyle = "#e2fdff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(964, 335);
    ctx.bezierCurveTo(957, 414, 970, 500, 964, 595);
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

    var brainReveal = easeOut(localTime / 0.9);
    ctx.save();
    ctx.globalAlpha = brainReveal;
    drawNetworkOrbit(390, rotationY, rotationX, seconds, 0.42);
    drawNetworkOrbit(370, rotationY + Math.PI / 2, rotationX + 0.2, seconds, 0.28);
    ctx.save();
    ctx.translate(0, 18);
    traceBrainShape();
    ctx.fillStyle = "rgba(4, 21, 48, 0.94)";
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = "rgba(32, 113, 197, 0.75)";
    ctx.stroke();
    ctx.restore();

    var brainGradient = ctx.createRadialGradient(860, 340, 24, 960, 460, 465);
    brainGradient.addColorStop(0, "#75ebff");
    brainGradient.addColorStop(0.24, "#238ed2");
    brainGradient.addColorStop(0.66, "#123b76");
    brainGradient.addColorStop(1, "#07172f");
    ctx.shadowColor = "#27caff";
    ctx.shadowBlur = 52;
    traceBrainShape();
    ctx.fillStyle = brainGradient;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 7;
    ctx.strokeStyle = "rgba(157, 242, 255, 0.86)";
    ctx.stroke();

    ctx.save();
    traceBrainShape();
    ctx.clip();
    var neuralGlow = ctx.createRadialGradient(960, 440, 20, 960, 440, 390);
    neuralGlow.addColorStop(0, "rgba(32, 192, 235, 0.36)");
    neuralGlow.addColorStop(0.7, "rgba(30, 114, 198, 0.17)");
    neuralGlow.addColorStop(1, "rgba(5, 17, 36, 0)");
    ctx.fillStyle = neuralGlow;
    ctx.fillRect(620, 250, 680, 430);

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

    drawBrainFolds(seconds);
    ctx.restore();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = 1 - brainReveal;
    drawLogoParticles(1, seconds);
    drawMetalWordmark(seconds, 440, 214, 1);
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = 0.5 + Math.sin(localTime * 3) * 0.13;
    ctx.shadowColor = "#52dfff";
    ctx.shadowBlur = 22;
    ctx.strokeStyle = "#52dfff";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(960, 452, 510, 250, -0.17, 0, Math.PI * 2);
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
    var formation = easeOut(localTime / 0.9);
    ctx.save();
    ctx.shadowColor = "#22c8ff";
    ctx.shadowBlur = 64;
    var shieldGradient = ctx.createLinearGradient(730, 275, 1190, 785);
    shieldGradient.addColorStop(0, "rgba(206, 244, 255, 0.84)");
    shieldGradient.addColorStop(0.16, "rgba(56, 167, 229, 0.52)");
    shieldGradient.addColorStop(0.52, "rgba(24, 93, 177, 0.35)");
    shieldGradient.addColorStop(1, "rgba(7, 27, 68, 0.82)");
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
    var shieldStroke = ctx.createLinearGradient(760, 290, 1150, 750);
    shieldStroke.addColorStop(0, "#f2fdff");
    shieldStroke.addColorStop(0.4, "#77eaff");
    shieldStroke.addColorStop(1, "#3a82eb");
    ctx.strokeStyle = shieldStroke;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = 0.45 + formation * 0.5;
    ctx.shadowColor = "#48dfff";
    ctx.shadowBlur = 15;
    for (var particle = 0; particle < 72; particle += 1) {
      var angle = (particle / 72) * Math.PI * 2 + seconds * 0.18;
      var offset = (1 - formation) * 86;
      var x = 960 + Math.cos(angle) * (shieldWidth * 0.47 + offset);
      var y = 520 + Math.sin(angle) * (shieldHeight * 0.46 + offset);
      ctx.fillStyle = particle % 6 === 0 ? "#ffffff" : "#7ceaff";
      ctx.beginPath();
      ctx.arc(x, y, 1.8 + (particle % 4) * 0.48, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.shadowColor = "#49dcff";
    ctx.shadowBlur = 35;
    var lockMetal = ctx.createLinearGradient(875, 405, 1045, 600);
    lockMetal.addColorStop(0, "#f7fdff");
    lockMetal.addColorStop(0.25, "#79dcff");
    lockMetal.addColorStop(0.52, "#edfaff");
    lockMetal.addColorStop(0.76, "#4d9fe1");
    lockMetal.addColorStop(1, "#d5f4ff");
    ctx.strokeStyle = lockMetal;
    ctx.fillStyle = "rgba(17, 74, 129, 0.8)";
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.arc(960, 447, 73, Math.PI, 0);
    ctx.lineTo(1033, 482);
    ctx.stroke();
    roundRectPath(875, 456, 170, 142, 20);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(960, 511, 16, 0, Math.PI * 2);
    ctx.fillStyle = "#e8fcff";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(951, 510);
    ctx.lineTo(969, 510);
    ctx.lineTo(966, 548);
    ctx.lineTo(954, 548);
    ctx.closePath();
    ctx.fill();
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
    var radius = Math.min(24, width * 0.1);
    ctx.save();
    ctx.translate(x, y + Math.sin(seconds * 1.2 + index) * 9);
    ctx.shadowColor = "#25bfff";
    ctx.shadowBlur = 32;
    ctx.save();
    ctx.translate(9, 12);
    roundRectPath(-width / 2, -height / 2, width, height, radius);
    ctx.fillStyle = "#030a18";
    ctx.fill();
    ctx.restore();

    var frame = ctx.createLinearGradient(-width / 2, -height / 2, width / 2, height / 2);
    frame.addColorStop(0, "#e5faff");
    frame.addColorStop(0.13, "#4aaee5");
    frame.addColorStop(0.5, "#102e50");
    frame.addColorStop(0.84, "#7bcdf1");
    frame.addColorStop(1, "#17385d");
    roundRectPath(-width / 2, -height / 2, width, height, radius);
    ctx.fillStyle = frame;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(192, 246, 255, 0.92)";
    ctx.stroke();
    ctx.shadowBlur = 0;

    var screenX = -width / 2 + 9;
    var screenY = -height / 2 + 11;
    var screenWidth = width - 18;
    var screenHeight = height - 22;
    roundRectPath(screenX, screenY, screenWidth, screenHeight, Math.max(6, radius - 7));
    var screen = ctx.createLinearGradient(screenX, screenY, screenX + screenWidth, screenY + screenHeight);
    screen.addColorStop(0, "rgba(5, 28, 57, 0.98)");
    screen.addColorStop(0.5, "rgba(13, 61, 105, 0.94)");
    screen.addColorStop(1, "rgba(4, 17, 38, 0.98)");
    ctx.fillStyle = screen;
    ctx.fill();

    ctx.fillStyle = "rgba(143, 226, 255, 0.65)";
    roundRectPath(screenX + 10, screenY + 10, Math.max(16, screenWidth * 0.38), 5, 3);
    ctx.fill();
    var chartTop = screenY + 30;
    var chartHeight = Math.max(18, screenHeight * 0.34);
    ctx.strokeStyle = "rgba(127, 235, 255, 0.9)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (var point = 0; point < 6; point += 1) {
      var px = screenX + 12 + point * ((screenWidth - 24) / 5);
      var py = chartTop + chartHeight * (0.25 + 0.55 * Math.abs(Math.sin(point * 0.8 + seconds + index)));
      if (point === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    var rows = height < 240 ? 2 : 3;
    var cardGap = 7;
    var cardWidth = (screenWidth - 24 - cardGap * (rows - 1)) / rows;
    for (var card = 0; card < rows; card += 1) {
      var cardX = screenX + 12 + card * (cardWidth + cardGap);
      var cardY = screenY + screenHeight * 0.63;
      ctx.fillStyle = card % 2 ? "rgba(63, 180, 236, 0.31)" : "rgba(66, 122, 224, 0.34)";
      roundRectPath(cardX, cardY, cardWidth, Math.max(12, screenHeight * 0.2), 4);
      ctx.fill();
      ctx.fillStyle = "rgba(211, 248, 255, 0.55)";
      ctx.fillRect(cardX + 5, cardY + 5, Math.max(4, cardWidth * 0.48), 3);
    }

    ctx.fillStyle = "#a9f5ff";
    ctx.beginPath();
    ctx.arc(0, height / 2 - 5, Math.min(3, width * 0.025), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawMonitor(x, y, width, height, seconds) {
    var float = Math.sin(seconds * 1.1 + 1) * 10;
    ctx.save();
    ctx.translate(0, float);
    var stand = ctx.createLinearGradient(x - 34, 0, x + 36, 0);
    stand.addColorStop(0, "#18436b");
    stand.addColorStop(0.48, "#d5f4ff");
    stand.addColorStop(1, "#285d88");
    ctx.fillStyle = stand;
    ctx.strokeStyle = "rgba(197, 243, 255, 0.78)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 31, y + height / 2);
    ctx.lineTo(x + 31, y + height / 2);
    ctx.lineTo(x + 24, y + height / 2 + 91);
    ctx.lineTo(x - 24, y + height / 2 + 91);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 118, y + height / 2 + 96);
    ctx.lineTo(x + 118, y + height / 2 + 96);
    ctx.lineTo(x + 90, y + height / 2 + 112);
    ctx.lineTo(x - 90, y + height / 2 + 112);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    drawInterfacePanel(x - width / 2, y - height / 2, width, height, seconds, 1);
  }

  function drawLaptop(x, y, width, height, seconds) {
    var float = Math.sin(seconds * 1.1 + 2) * 10;
    ctx.save();
    ctx.translate(0, float);
    var baseGradient = ctx.createLinearGradient(0, y + height / 2, 0, y + height / 2 + 48);
    baseGradient.addColorStop(0, "#d6f4ff");
    baseGradient.addColorStop(0.17, "#4a91bc");
    baseGradient.addColorStop(1, "#122e4b");
    ctx.fillStyle = baseGradient;
    ctx.strokeStyle = "rgba(181, 237, 255, 0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - width / 2, y + height / 2 - 12);
    ctx.lineTo(x + width / 2, y + height / 2 - 12);
    ctx.lineTo(x + width / 2 + 46, y + height / 2 + 38);
    ctx.lineTo(x - width / 2 - 46, y + height / 2 + 38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(5, 24, 45, 0.78)";
    ctx.beginPath();
    ctx.moveTo(x - width / 2 + 30, y + height / 2 - 4);
    ctx.lineTo(x + width / 2 - 30, y + height / 2 - 4);
    ctx.lineTo(x + width / 2 + 18, y + height / 2 + 26);
    ctx.lineTo(x - width / 2 - 18, y + height / 2 + 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(220, 247, 255, 0.8)";
    ctx.beginPath();
    ctx.ellipse(x, y + height / 2 + 32, 25, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawInterfacePanel(x - width / 2, y - height / 2 - 10, width, height, seconds, 2);
  }

  function drawInterfaceScene(localTime, seconds) {
    var points = [[435, 618], [700, 500], [960, 460], [1235, 500], [1470, 618]];
    ctx.save();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(75, 215, 255, 0.48)";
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

    drawMonitor(960, 330, 650, 330, seconds);
    drawLaptop(450, 600, 390, 230, seconds);
    drawDevice(1470, 592, 210, 320, seconds, 3);
    drawDevice(1195, 724, 124, 222, seconds, 4);
  }

  function drawEarthHorizon(localTime, seconds) {
    var radius = 2100;
    var centerY = 2770 - easeOut(localTime / 1.8) * 112;
    ctx.save();
    ctx.shadowColor = "#1c9eff";
    ctx.shadowBlur = 70;
    var earth = ctx.createRadialGradient(720, 1170, 100, 1000, 2000, 2400);
    earth.addColorStop(0, "#1769a8");
    earth.addColorStop(0.42, "#0b3e70");
    earth.addColorStop(0.74, "#061d3b");
    earth.addColorStop(1, "#020916");
    ctx.fillStyle = earth;
    ctx.beginPath();
    ctx.arc(960, centerY, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(960, centerY, radius - 4, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = "rgba(75, 169, 207, 0.46)";
    ctx.strokeStyle = "rgba(148, 225, 255, 0.38)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(245, 875);
    ctx.bezierCurveTo(265, 850, 275, 830, 307, 820);
    ctx.bezierCurveTo(322, 800, 350, 797, 372, 816);
    ctx.bezierCurveTo(391, 814, 405, 830, 423, 836);
    ctx.bezierCurveTo(451, 837, 475, 857, 482, 877);
    ctx.lineTo(464, 894);
    ctx.bezierCurveTo(442, 902, 433, 917, 408, 920);
    ctx.bezierCurveTo(400, 939, 380, 945, 360, 930);
    ctx.bezierCurveTo(346, 915, 329, 918, 310, 908);
    ctx.bezierCurveTo(288, 904, 270, 890, 245, 875);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(460, 917);
    ctx.bezierCurveTo(480, 912, 502, 922, 513, 944);
    ctx.bezierCurveTo(525, 968, 515, 991, 522, 1012);
    ctx.bezierCurveTo(515, 1042, 500, 1073, 492, 1090);
    ctx.bezierCurveTo(474, 1061, 465, 1037, 458, 1008);
    ctx.bezierCurveTo(446, 981, 448, 953, 460, 917);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(670, 872);
    ctx.bezierCurveTo(695, 842, 730, 847, 754, 866);
    ctx.bezierCurveTo(779, 882, 790, 906, 772, 929);
    ctx.bezierCurveTo(785, 964, 767, 1012, 744, 1048);
    ctx.bezierCurveTo(730, 1066, 710, 1054, 701, 1028);
    ctx.bezierCurveTo(691, 996, 676, 969, 680, 941);
    ctx.bezierCurveTo(659, 915, 652, 891, 670, 872);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(820, 850);
    ctx.bezierCurveTo(854, 818, 889, 806, 925, 818);
    ctx.bezierCurveTo(947, 795, 988, 803, 1012, 821);
    ctx.bezierCurveTo(1043, 813, 1063, 830, 1086, 832);
    ctx.bezierCurveTo(1114, 808, 1152, 817, 1169, 841);
    ctx.bezierCurveTo(1199, 840, 1215, 858, 1242, 865);
    ctx.bezierCurveTo(1260, 881, 1237, 897, 1214, 903);
    ctx.bezierCurveTo(1180, 899, 1162, 916, 1132, 913);
    ctx.bezierCurveTo(1106, 933, 1083, 924, 1067, 913);
    ctx.bezierCurveTo(1048, 930, 1022, 920, 1006, 902);
    ctx.bezierCurveTo(983, 914, 960, 900, 948, 885);
    ctx.bezierCurveTo(923, 904, 893, 889, 875, 890);
    ctx.bezierCurveTo(848, 885, 830, 871, 820, 850);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "rgba(126, 218, 250, 0.27)";
    ctx.lineWidth = 2;
    for (var latitude = 0; latitude < 5; latitude += 1) {
      ctx.beginPath();
      ctx.ellipse(960, centerY + 520 + latitude * 110, 1980, 480, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (var longitude = 0; longitude < 5; longitude += 1) {
      ctx.beginPath();
      ctx.ellipse(960, centerY + 520, 360 + longitude * 250, 1450, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (var light = 0; light < 420; light += 1) {
      var cityX = (light * 193 + 37) % WIDTH;
      var cityY = 740 + ((light * 131) % 410);
      var intensity = 0.35 + (Math.sin(seconds * 1.8 + light) + 1) * 0.22;
      ctx.globalAlpha = intensity;
      ctx.fillStyle = light % 5 === 0 ? "#ffdca1" : "#6ce9ff";
      ctx.beginPath();
      ctx.arc(cityX, cityY, light % 4 === 0 ? 2.2 : 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    var atmosphere = ctx.createLinearGradient(0, centerY - radius, 0, centerY - radius + 78);
    atmosphere.addColorStop(0, "rgba(26, 130, 255, 0)");
    atmosphere.addColorStop(0.45, "rgba(37, 177, 255, 0.7)");
    atmosphere.addColorStop(0.7, "rgba(211, 250, 255, 0.95)");
    atmosphere.addColorStop(1, "rgba(36, 152, 255, 0)");
    ctx.save();
    ctx.beginPath();
    ctx.arc(960, centerY, radius, 4.18, 5.245);
    ctx.strokeStyle = atmosphere;
    ctx.lineWidth = 10;
    ctx.shadowColor = "#35bfff";
    ctx.shadowBlur = 44;
    ctx.stroke();
    ctx.restore();
  }

  function drawBrandFinale(localTime, seconds) {
    ctx.save();
    ctx.fillStyle = "rgba(1, 5, 14, 0.58)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.restore();

    drawEarthHorizon(localTime, seconds);

    ctx.save();
    ctx.translate(0, -50);
    ctx.globalAlpha = 0.75;
    drawLogoParticles(easeOut(localTime / 0.85), seconds);
    ctx.restore();

    var logoOpacity = easeOut(localTime / 0.7);
    drawMetalWordmark(seconds, 390, 195, logoOpacity);

    ctx.save();
    ctx.globalAlpha = 0.34;
    ctx.strokeStyle = "#83eaff";
    ctx.shadowColor = "#3fbfff";
    ctx.shadowBlur = 26;
    ctx.lineWidth = 1.5;
    for (var trail = 0; trail < 8; trail += 1) {
      var phase = (seconds * 0.3 + trail * 0.13) % 1;
      var startX = 330 + trail * 180;
      var startY = 720 + (trail % 3) * 58;
      var endX = 960 + Math.sin(trail * 1.7) * 170;
      var endY = 420 + Math.cos(trail) * 60;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo(
        (startX + endX) / 2 + Math.sin(seconds + trail) * 55,
        (startY + endY) / 2,
        startX + (endX - startX) * phase,
        startY + (endY - startY) * phase
      );
      ctx.stroke();
    }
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
