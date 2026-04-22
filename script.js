(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const wrap = document.getElementById("canvasWrap");

  const ui = {
    score: document.getElementById("scoreText"),
    best: document.getElementById("bestText"),
    state: document.getElementById("stateText"),
    combo: document.getElementById("comboPop"),
    startPanel: document.getElementById("startPanel"),
    helpPanel: document.getElementById("helpPanel"),
    gameOverPanel: document.getElementById("gameOverPanel"),
    startBtn: document.getElementById("startBtn"),
    helpBtn: document.getElementById("helpBtn"),
    closeHelpBtn: document.getElementById("closeHelpBtn"),
    restartBtn: document.getElementById("restartBtn"),
    homeBtn: document.getElementById("homeBtn"),
    muteBtn: document.getElementById("muteBtn"),
    pauseBtn: document.getElementById("pauseBtn"),
    rank: document.getElementById("rankText"),
    summary: document.getElementById("summaryText"),
    finalScore: document.getElementById("finalScore"),
    finalDistance: document.getElementById("finalDistance"),
    finalItems: document.getElementById("finalItems"),
    finalBest: document.getElementById("finalBest")
  };

  // 文案数组区域：后续加吐槽、道具反馈、障碍名称和称号，主要改这里。
  const COPY = {
    crash: [
      "这句子主谓宾呢？！",
      "开头写春天，结尾已经飞去火星了！",
      "的地得先统一一下好吗！",
      "这阅读理解答案来自平行宇宙吧？",
      "又是没写名字的卷子！",
      "我批的是作文，不是悬疑小说！",
      "这标点符号集体请假了？",
      "公开课通知来得比下课铃还突然！"
    ],
    item: [
      "续命成功！",
      "这口咖啡值千金！",
      "红笔一开，谁都别来！",
      "双休券到账，灵魂归位！",
      "今天还能再撑一会儿！",
      "表扬小纸条：老师也需要被夸！"
    ],
    combo: [
      "连续躲避！批改手速提升",
      "丝滑换道，年级组沉默了",
      "这波走位，可以写进教案",
      "作文山都追不上你"
    ],
    gameOver: [
      "本局结束：红笔微烫，灵魂尚可。",
      "你已经很努力了，先把保温杯续上。",
      "作业山暂时获胜，但语文老师会回来。",
      "今日批注：有勇有谋，偶尔想睡。",
      "下课铃响了，但挑战还没下课。"
    ],
    ranks: [
      { min: 0, name: "新晋实习批改员" },
      { min: 900, name: "备课室求生者" },
      { min: 2200, name: "作业山攀登者" },
      { min: 4200, name: "年级组扛把子" },
      { min: 6800, name: "语文组战神" },
      { min: 9800, name: "期末周不死鸟" }
    ],
    obstacles: [
      { kind: "jump", visual: "homeworkMountain", label: "作业山", sub: "堆到天亮", color: "#f2c16b" },
      { kind: "jump", visual: "namelessPapers", label: "无名卷", sub: "猜猜我是谁", color: "#ffffff" },
      { kind: "slide", visual: "messageBubble", label: "在吗", sub: "弹窗", color: "#9bd7ff" },
      { kind: "slide", visual: "sentenceTornado", label: "病句", sub: "旋风", color: "#cda4ff" },
      { kind: "lane", visual: "openClassSign", label: "公开课", sub: "通知", color: "#ff9a7a" },
      { kind: "lane", visual: "inspectionBoard", label: "教研", sub: "检查", color: "#84d28b" },
      { kind: "slide", visual: "grammarBarrage", label: "的地得", sub: "乱飞", color: "#ff7fb2" },
      { kind: "jump", visual: "typoCard", label: "错字", sub: "开花", color: "#ffd65f" },
      { kind: "lane", visual: "extraClassCone", label: "加课", sub: "突然", color: "#93c5ff" },
      { kind: "jump", visual: "essayScroll", label: "作文卷", sub: "没标点", color: "#ffe9a8" },
      { kind: "slide", visual: "poemRain", label: "古诗", sub: "乱配", color: "#b8e6ff" }
    ],
    items: [
      { type: "shield", label: "枸杞", sub: "保温杯", color: "#ff8d61" },
      { type: "coffee", label: "咖啡", sub: "打鸡血", color: "#b56b3b" },
      { type: "pen", label: "红笔", sub: "风暴", color: "#ef3e4a" },
      { type: "weekend", label: "双休券", sub: "灵魂归位", color: "#67d98b" },
      { type: "praise", label: "表扬", sub: "小纸条", color: "#ffe770" }
    ]
  };

  const BASE_W = 960;
  const BASE_H = 540;
  const horizonY = 138;
  const groundY = 392;
  const laneTopXs = [BASE_W * 0.44, BASE_W * 0.5, BASE_W * 0.56];
  const laneXs = [BASE_W * 0.25, BASE_W * 0.5, BASE_W * 0.75];
  const playerBase = { w: 76, h: 112 };
  const storageKey = "chineseTeacherRunnerBest";

  let audioContext = null;
  let muted = false;
  let lastTime = 0;
  let rafId = 0;
  let popTimer = 0;

  const game = {
    mode: "home",
    paused: false,
    time: 0,
    speed: 310,
    spawnTimer: 0,
    itemTimer: 2.6,
    score: 0,
    distance: 0,
    best: Number(localStorage.getItem(storageKey) || 0),
    itemsCollected: 0,
    combo: 0,
    multiplier: 1,
    shake: 0,
    flash: 0,
    clearSlash: 0,
    lastDodgeZ: -100,
    backgroundPhase: 0,
    activeStates: {},
    obstacles: [],
    items: [],
    particles: []
  };

  const player = {
    lane: 1,
    targetLane: 1,
    x: laneXs[1],
    y: groundY,
    z: 0,
    vz: 0,
    fromX: laneXs[1],
    switchT: 1,
    switchKick: 0,
    landSquash: 0,
    itemPop: 0,
    slide: 0,
    hit: 0,
    cheer: 0,
    invincible: 0
  };

  function resizeCanvas() {
    const rect = wrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(canvas.width / BASE_W, 0, 0, canvas.height / BASE_H, 0, 0);
  }

  function randomOf(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  }

  function easeInOutCubic(t) {
    t = clamp(t, 0, 1);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function easeOutBack(t) {
    t = clamp(t, 0, 1);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function showPanel(panel) {
    [ui.startPanel, ui.helpPanel, ui.gameOverPanel].forEach((el) => el.classList.remove("show"));
    if (panel) panel.classList.add("show");
  }

  function showPop(text) {
    ui.combo.textContent = text;
    ui.combo.classList.add("show");
    clearTimeout(popTimer);
    popTimer = setTimeout(() => ui.combo.classList.remove("show"), 1050);
  }

  function updateHud() {
    ui.score.textContent = Math.floor(game.score).toString();
    ui.best.textContent = Math.floor(game.best).toString();
    const states = [];
    if (player.invincible > 0) states.push("枸杞护体");
    if (game.activeStates.coffee > 0) states.push("咖啡加分中");
    if (game.activeStates.weekend > 0) states.push("周末慢动作");
    if (game.activeStates.shield > 0) states.push("容错护盾");
    ui.state.textContent = states.length ? states.join(" · ") : "备课铃已响";
    ui.muteBtn.textContent = muted ? "×" : "♪";
    ui.pauseBtn.textContent = game.paused ? "▶" : "Ⅱ";
  }

  function ensureAudio() {
    if (!audioContext) {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
  }

  function sound(type) {
    if (muted) return;
    ensureAudio();
    const now = audioContext.currentTime;
    const gain = audioContext.createGain();
    const osc = audioContext.createOscillator();
    const frequencies = {
      click: [420, 560],
      item: [640, 860],
      hit: [130, 90],
      over: [330, 220],
      jump: [360, 520],
      slide: [240, 180]
    };
    const [a, b] = frequencies[type] || frequencies.click;
    osc.type = type === "hit" ? "sawtooth" : "triangle";
    osc.frequency.setValueAtTime(a, now);
    osc.frequency.exponentialRampToValueAtTime(b, now + 0.12);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(type === "hit" ? 0.13 : 0.08, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(audioContext.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  function resetGame() {
    Object.assign(game, {
      mode: "playing",
      paused: false,
      time: 0,
      speed: 310,
      spawnTimer: 0.9,
      itemTimer: 2.1,
      score: 0,
      distance: 0,
      itemsCollected: 0,
      combo: 0,
      multiplier: 1,
      shake: 0,
      flash: 0,
      clearSlash: 0,
      lastDodgeZ: -100,
      backgroundPhase: Math.floor(Math.random() * 4),
      activeStates: {},
      obstacles: [],
      items: [],
      particles: []
    });
    Object.assign(player, {
      lane: 1,
      targetLane: 1,
      x: laneXs[1],
      y: groundY,
      z: 0,
      vz: 0,
      fromX: laneXs[1],
      switchT: 1,
      switchKick: 0,
      landSquash: 0,
      itemPop: 0,
      slide: 0,
      hit: 0,
      cheer: 0,
      invincible: 1.8
    });
    showPanel(null);
    showPop("上课！向作业山冲锋！");
    sound("click");
    updateHud();
  }

  function endGame() {
    game.mode = "over";
    game.paused = false;
    game.best = Math.max(game.best, Math.floor(game.score));
    localStorage.setItem(storageKey, String(game.best));
    const rank = COPY.ranks.reduce((acc, item) => (game.score >= item.min ? item : acc), COPY.ranks[0]);
    ui.rank.textContent = rank.name;
    ui.summary.textContent = randomOf(COPY.gameOver);
    ui.finalScore.textContent = Math.floor(game.score).toString();
    ui.finalDistance.textContent = `${Math.floor(game.distance)}米`;
    ui.finalItems.textContent = `${game.itemsCollected}个`;
    ui.finalBest.textContent = Math.floor(game.best).toString();
    showPanel(ui.gameOverPanel);
    sound("over");
    updateHud();
  }

  function moveLane(dir) {
    if (game.mode !== "playing" || game.paused) return;
    const nextLane = clamp(player.targetLane + dir, 0, 2);
    if (nextLane !== player.targetLane) {
      player.fromX = player.x;
      player.targetLane = nextLane;
      player.switchT = 0;
      player.switchKick = 0.34;
      sound("click");
    }
  }

  function jump() {
    if (game.mode !== "playing" || game.paused) return;
    if (player.z <= 1 && player.slide <= 0) {
      player.vz = 720;
      player.z = 1;
      player.landSquash = 0;
      sound("jump");
    }
  }

  function slide() {
    if (game.mode !== "playing" || game.paused) return;
    if (player.z <= 2) {
      player.slide = 0.62;
      sound("slide");
    }
  }

  function spawnObstacleGroup() {
    const elapsed = game.time;
    const hard = elapsed > 45;
    const mid = elapsed > 18;
    const groupCount = hard ? 1 + Math.floor(Math.random() * 3) : mid && Math.random() < 0.45 ? 2 : 1;
    const used = new Set();
    for (let i = 0; i < groupCount; i += 1) {
      let lane = Math.floor(Math.random() * 3);
      let guard = 0;
      while (used.has(lane) && guard < 8) {
        lane = Math.floor(Math.random() * 3);
        guard += 1;
      }
      used.add(lane);
      const data = randomOf(COPY.obstacles);
      const zOffset = i * (hard ? 0.22 : 0.28) + Math.random() * 0.1;
      game.obstacles.push({
        id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
        lane,
        z: -zOffset,
        w: data.kind === "slide" ? 118 : 104,
        h: data.kind === "jump" ? 78 : data.kind === "slide" ? 128 : 112,
        kind: data.kind,
        visual: data.visual,
        label: data.label,
        sub: data.sub,
        color: data.color,
        passed: false,
        wobble: Math.random() * 10
      });
    }
  }

  function spawnItem() {
    const data = randomOf(COPY.items);
    const count = 5 + Math.floor(Math.random() * 3);
    const centerSafe = Math.random() < 0.58;
    const startLane = centerSafe ? 1 : Math.floor(Math.random() * 3);
    const curve = !centerSafe && Math.random() < 0.5 ? (Math.random() < 0.5 ? -1 : 1) : 0;
    for (let i = 0; i < count; i += 1) {
      const laneShift = curve ? Math.round(Math.sin((i / Math.max(1, count - 1)) * Math.PI) * curve) : 0;
      game.items.push({
        lane: clamp(startLane + laneShift, 0, 2),
        z: -0.06 - i * 0.105,
        type: data.type,
        label: data.label,
        sub: data.sub,
        color: data.color,
        spin: Math.random() * 6,
        pathIndex: i
      });
    }
  }

  function addParticles(x, y, color, count = 14) {
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const s = 80 + Math.random() * 210;
      game.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 40,
        life: 0.45 + Math.random() * 0.4,
        max: 0.85,
        color,
        size: 4 + Math.random() * 7
      });
    }
  }

  function applyItem(item) {
    game.itemsCollected += 1;
    game.score += item.type === "praise" ? 260 * game.multiplier : 120;
    player.cheer = 0.45;
    player.itemPop = 0.48;
    addParticles(player.x, groundY - 96 - player.z, item.color, 18);
    sound("item");

    if (item.type === "shield") {
      player.invincible = 5.5;
    } else if (item.type === "coffee") {
      game.activeStates.coffee = 5;
    } else if (item.type === "pen") {
      game.clearSlash = 0.8;
      game.obstacles = game.obstacles.filter((ob) => {
        const remove = ob.z > 0.12 && ob.z < 1.05;
        if (remove) {
          const pos = projectPoint(ob.lane, ob.z);
          addParticles(pos.x, pos.y - 50, "#ef3e4a", 10);
        }
        return !remove;
      });
    } else if (item.type === "weekend") {
      game.activeStates.weekend = 4.8;
      game.activeStates.shield = Math.max(game.activeStates.shield || 0, 1);
    }
    showPop(randomOf(COPY.item));
  }

  function onHit(obstacle) {
    if (player.invincible > 0) {
      const pos = projectPoint(obstacle.lane, obstacle.z);
      addParticles(pos.x, pos.y - 80, "#ffd45b", 12);
      showPop("枸杞护体：这锅先不背！");
      return;
    }
    if ((game.activeStates.shield || 0) > 0) {
      game.activeStates.shield = 0;
      player.invincible = 1.2;
      game.shake = 0.55;
      addParticles(player.x, groundY - 78, "#67d98b", 18);
      showPop("双休券挡下一次崩溃！");
      sound("hit");
      return;
    }
    player.hit = 0.8;
    game.shake = 0.75;
    game.flash = 0.25;
    showPop(randomOf(COPY.crash));
    sound("hit");
    setTimeout(() => {
      if (game.mode === "playing") endGame();
    }, 420);
  }

  function isObstacleCollision(ob) {
    if (ob.lane !== Math.round(player.targetLane)) return false;
    if (Math.abs(ob.z - 0.92) > 0.045) return false;
    if (ob.kind === "jump") return player.z < 42;
    if (ob.kind === "slide") return player.slide <= 0;
    return true;
  }

  function update(dt) {
    if (game.mode !== "playing" || game.paused) return;

    game.time += dt;
    const weekendSlow = game.activeStates.weekend > 0 ? 0.72 : 1;
    game.speed = (310 + Math.min(330, game.time * 5.7)) * weekendSlow;
    const scoreBoost = game.activeStates.coffee > 0 ? 1.8 : 1;
    game.distance += (game.speed * dt) / 13;
    game.score += (18 + game.speed * 0.035) * dt * game.multiplier * scoreBoost;
    game.backgroundPhase += dt * game.speed * 0.26;

    Object.keys(game.activeStates).forEach((key) => {
      game.activeStates[key] -= dt;
      if (game.activeStates[key] <= 0) delete game.activeStates[key];
    });
    player.invincible = Math.max(0, player.invincible - dt);
    player.hit = Math.max(0, player.hit - dt);
    player.cheer = Math.max(0, player.cheer - dt);
    player.slide = Math.max(0, player.slide - dt);
    game.shake = Math.max(0, game.shake - dt);
    game.flash = Math.max(0, game.flash - dt);
    game.clearSlash = Math.max(0, game.clearSlash - dt);

    player.switchKick = Math.max(0, player.switchKick - dt);
    player.landSquash = Math.max(0, player.landSquash - dt);
    player.itemPop = Math.max(0, player.itemPop - dt);
    if (player.switchT < 1) {
      player.switchT = Math.min(1, player.switchT + dt * 5.8);
      player.x = lerp(player.fromX, laneXs[player.targetLane], easeOutBack(player.switchT));
    } else {
      player.x += (laneXs[player.targetLane] - player.x) * Math.min(1, dt * 12);
    }
    if (Math.abs(laneXs[player.targetLane] - player.x) < 1) player.lane = player.targetLane;
    player.vz -= 1900 * dt;
    player.z += player.vz * dt;
    if (player.z <= 0) {
      if (player.vz < -260) player.landSquash = 0.22;
      player.z = 0;
      player.vz = 0;
    }

    const spawnGap = clamp(1.25 - game.time * 0.006, 0.58, 1.25);
    game.spawnTimer -= dt;
    if (game.spawnTimer <= 0) {
      spawnObstacleGroup();
      game.spawnTimer = spawnGap + Math.random() * 0.45;
    }

    game.itemTimer -= dt;
    if (game.itemTimer <= 0) {
      spawnItem();
      game.itemTimer = clamp(4.4 - game.time * 0.012, 2.4, 4.4) + Math.random() * 1.2;
    }

    game.obstacles.forEach((ob) => {
      const depth = clamp(ob.z, 0, 1.12);
      ob.z += (0.2 + game.speed / 980) * (0.46 + depth * 1.25) * dt;
      ob.wobble += dt * 7;
      if (!ob.passed && ob.z > 1.0) {
        ob.passed = true;
        game.combo += 1;
        game.multiplier = clamp(1 + Math.floor(game.combo / 5) * 0.25, 1, 3);
        game.score += 25 * game.multiplier;
        if (game.combo % 5 === 0) showPop(`${randomOf(COPY.combo)} x${game.multiplier.toFixed(2)}`);
      }
      if (!ob.hit && isObstacleCollision(ob)) {
        ob.hit = true;
        game.combo = 0;
        game.multiplier = 1;
        onHit(ob);
      }
    });
    game.obstacles = game.obstacles.filter((ob) => ob.z < 1.28);

    game.items.forEach((item) => {
      const depth = clamp(item.z, 0, 1.12);
      item.z += (0.22 + game.speed / 1020) * (0.5 + depth * 1.18) * dt;
      item.spin += dt * 6;
      if (!item.got && item.lane === Math.round(player.targetLane) && Math.abs(item.z - 0.88) < 0.06 && player.z < 90) {
        item.got = true;
        applyItem(item);
      }
    });
    game.items = game.items.filter((item) => item.z < 1.22 && !item.got);

    game.particles.forEach((p) => {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 520 * dt;
    });
    game.particles = game.particles.filter((p) => p.life > 0);

    updateHud();
  }

  function roundedRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawText(text, x, y, size, color = "#47332b", align = "center", weight = 900) {
    ctx.save();
    ctx.font = `${weight} ${size}px "Microsoft YaHei", sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawSticker(x, y, w, h, color, angle = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.strokeStyle = "#47332b";
    ctx.lineWidth = 4;
    roundedRect(-w / 2, -h / 2, w, h, 9);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawBackground() {
    const phase = game.backgroundPhase % 1000;
    const scenes = [
      { name: "办公室外街", sky: "#aeeaff", roadA: "#f98d26", roadB: "#ffbd59", side: "#ffc18c", accent: "#20b177" },
      { name: "教室走廊", sky: "#bdf7ff", roadA: "#f3a044", roadB: "#ffd467", side: "#ffcf9b", accent: "#4c91ff" },
      { name: "讲台区域", sky: "#ffe4ad", roadA: "#eb8c30", roadB: "#ffc14d", side: "#ffd6a7", accent: "#61bd73" },
      { name: "作业桌旁", sky: "#ffd4e0", roadA: "#e99a45", roadB: "#ffcc6a", side: "#ffc6d1", accent: "#37b4dd" }
    ];
    const scene = scenes[Math.floor(game.time / 18) % scenes.length];

    const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 70);
    sky.addColorStop(0, scene.sky);
    sky.addColorStop(0.72, "#e8fbff");
    sky.addColorStop(1, "#fff2b8");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, BASE_W, BASE_H);

    drawCampusSide(-1, scene, phase);
    drawCampusSide(1, scene, phase);

    ctx.fillStyle = scene.side;
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 22);
    ctx.lineTo(BASE_W * 0.37, horizonY + 8);
    ctx.lineTo(BASE_W * 0.08, BASE_H + 40);
    ctx.lineTo(0, BASE_H + 40);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(BASE_W, horizonY + 22);
    ctx.lineTo(BASE_W * 0.63, horizonY + 8);
    ctx.lineTo(BASE_W * 0.92, BASE_H + 40);
    ctx.lineTo(BASE_W, BASE_H + 40);
    ctx.closePath();
    ctx.fill();

    const roadTopLeft = BASE_W * 0.35;
    const roadTopRight = BASE_W * 0.65;
    const roadBottomLeft = -42;
    const roadBottomRight = BASE_W + 42;
    const roadGradient = ctx.createLinearGradient(0, horizonY, 0, BASE_H);
    roadGradient.addColorStop(0, scene.roadB);
    roadGradient.addColorStop(0.46, scene.roadA);
    roadGradient.addColorStop(1, "#8f6f78");
    ctx.fillStyle = roadGradient;
    ctx.beginPath();
    ctx.moveTo(roadTopLeft, horizonY);
    ctx.lineTo(roadTopRight, horizonY);
    ctx.lineTo(roadBottomRight, BASE_H + 60);
    ctx.lineTo(roadBottomLeft, BASE_H + 60);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = "#3e3842";
    ctx.lineWidth = 2;
    for (let i = 0; i < 18; i += 1) {
      const t = ((phase * 0.00075 + i / 18) % 1.04);
      const y = projectY(t);
      const e = depthEase(t);
      const width = lerp(18, 88, e);
      for (let j = -4; j <= 4; j += 1) {
        const x = lerp(BASE_W * 0.5 + j * 12, BASE_W * 0.5 + j * 86, e);
        roundedRect(x - width * 0.18, y - width * 0.08, width * 0.36, width * 0.16, 4);
        ctx.stroke();
      }
    }
    ctx.restore();

    drawTrackPair(0, phase);
    drawTrackPair(1, phase);
    drawTrackPair(2, phase);

    ctx.strokeStyle = "rgba(79,54,56,0.4)";
    ctx.lineWidth = 4;
    [0, 3].forEach((i) => {
      const top = lerp(roadTopLeft, roadTopRight, i / 3);
      const bottom = lerp(roadBottomLeft, roadBottomRight, i / 3);
      ctx.beginPath();
      ctx.moveTo(top, horizonY);
      ctx.lineTo(bottom, BASE_H + 60);
      ctx.stroke();
    });

    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.beginPath();
    ctx.arc(BASE_W / 2, horizonY + 70, 74 + Math.sin(game.time * 2) * 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawText(scene.name, 92, 70, 22, "#ffffff");
  }

  function drawCampusSide(side, scene, phase) {
    const isLeft = side < 0;
    const baseX = isLeft ? 0 : BASE_W;
    const dir = isLeft ? 1 : -1;
    for (let i = 0; i < 5; i += 1) {
      const t = ((phase * 0.00034 + i / 5) % 1);
      const e = depthEase(t);
      const y = lerp(96, BASE_H - 36, e);
      const w = lerp(52, 178, e);
      const h = lerp(74, 258, e);
      const x = baseX + dir * lerp(92, 255, e) - (isLeft ? w : 0);
      const hue = isLeft ? ["#d84d55", "#2e9ee8", "#9c5bd8"][i % 3] : ["#c74438", "#315fd3", "#2cae75"][i % 3];
      ctx.fillStyle = hue;
      ctx.strokeStyle = "rgba(58,41,47,0.55)";
      ctx.lineWidth = 3;
      roundedRect(x, y - h, w, h, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(255,236,145,0.9)";
      for (let r = 0; r < 3; r += 1) {
        for (let c = 0; c < 2; c += 1) {
          const wx = x + w * (0.26 + c * 0.38);
          const wy = y - h * (0.78 - r * 0.23);
          roundedRect(wx - w * 0.09, wy - h * 0.055, w * 0.18, h * 0.11, 3);
          ctx.fill();
        }
      }
      ctx.strokeStyle = scene.accent;
      ctx.lineWidth = lerp(3, 11, e);
      ctx.beginPath();
      ctx.moveTo(x + (isLeft ? w + 16 : -16), y - h * 0.9);
      ctx.bezierCurveTo(x + dir * 24, y - h * 0.58, x + dir * 42, y - h * 0.2, x + dir * 12, y + 12);
      ctx.stroke();
    }

    ctx.strokeStyle = "rgba(38,41,58,0.65)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      const x1 = isLeft ? 120 + i * 42 : BASE_W - 120 - i * 42;
      ctx.beginPath();
      ctx.moveTo(x1, 0);
      ctx.quadraticCurveTo(BASE_W / 2, 62 + i * 8, BASE_W / 2 + (i - 2) * 8, horizonY + 16);
      ctx.stroke();
    }
  }

  function drawTrackPair(lane, phase) {
    const railOffset = (z) => lerp(7, 34, depthEase(z));
    [-1, 1].forEach((side) => {
      const grad = ctx.createLinearGradient(0, horizonY, 0, BASE_H);
      grad.addColorStop(0, "#dffffb");
      grad.addColorStop(0.5, "#9bb9bd");
      grad.addColorStop(1, "#f4ffff");
      ctx.strokeStyle = grad;
      ctx.lineCap = "round";
      ctx.lineWidth = side === -1 ? 7 : 8;
      ctx.beginPath();
      for (let i = 0; i <= 28; i += 1) {
        const z = i / 28;
        const x = laneXAt(lane, z) + side * railOffset(z);
        const y = projectY(z);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.strokeStyle = "rgba(31,47,54,0.45)";
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    for (let i = 0; i < 16; i += 1) {
      const z = ((phase * 0.00155 + i / 16) % 1.1);
      const y = projectY(z);
      const e = depthEase(z);
      const x = laneXAt(lane, z);
      const w = lerp(20, 118, e);
      const h = lerp(5, 20, e);
      ctx.save();
      ctx.translate(x, y + 4);
      ctx.rotate((lane - 1) * 0.02);
      ctx.fillStyle = "#8c5526";
      ctx.strokeStyle = "rgba(58,36,26,0.55)";
      ctx.lineWidth = 2;
      roundedRect(-w / 2, -h / 2, w, h, 3);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawCabinet(x, y, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = "#47332b";
    ctx.lineWidth = 3;
    roundedRect(x, y, 90, 92, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff8d9";
    for (let i = 0; i < 3; i += 1) {
      roundedRect(x + 12, y + 13 + i * 25, 66, 16, 4);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPoster(x, y) {
    drawSticker(x, y, 100, 56, "#fff47a", -0.08);
    drawText("今日", x, y - 10, 17, "#e74343");
    drawText("要坚强", x, y + 12, 18, "#47332b");
  }

  function depthEase(z) {
    const t = clamp(z, 0, 1.12);
    return Math.pow(t, 1.55);
  }

  function laneXAt(lane, z) {
    const e = depthEase(z);
    return lerp(laneTopXs[lane], laneXs[lane], e);
  }

  function projectY(z) {
    return lerp(horizonY, groundY + 62, depthEase(z));
  }

  function projectScale(z) {
    return clamp(0.32 + Math.pow(clamp(z, 0, 1.12), 1.35) * 0.92, 0.32, 1.24);
  }

  function projectPoint(lane, z) {
    return {
      x: laneXAt(lane, z),
      y: projectY(z),
      scale: projectScale(z)
    };
  }

  function drawShadow(x, y, scale, alpha = 0.22) {
    ctx.save();
    ctx.fillStyle = `rgba(71,51,43,${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x, y + 9, 45 * scale, 11 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawMiniPaper(x, y, w, h, angle, mark = "文") {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = "#fffdf0";
    ctx.strokeStyle = "#47332b";
    ctx.lineWidth = 3;
    roundedRect(-w / 2, -h / 2, w, h, 6);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "rgba(71,51,43,0.35)";
    ctx.lineWidth = 2;
    for (let i = -1; i < 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-w * 0.28, i * 9);
      ctx.lineTo(w * 0.28, i * 9);
      ctx.stroke();
    }
    drawText(mark, 0, -h * 0.12, Math.min(18, w * 0.36), "#e74343");
    ctx.restore();
  }

  function drawConcreteObstacle(ob) {
    if (ob.visual === "homeworkMountain") {
      for (let i = 0; i < 7; i += 1) {
        drawMiniPaper((i - 3) * 22, -20 - Math.abs(i - 3) * 9, 58, 42, (i - 3) * 0.08, i % 2 ? "作" : "业");
      }
      for (let i = 0; i < 4; i += 1) {
        drawMiniPaper((i - 1.5) * 34, 16, 66, 44, (i - 1.5) * -0.05, "改");
      }
      drawText("作业山", 0, 58, 18, "#e74343");
      return;
    }

    if (ob.visual === "namelessPapers") {
      for (let i = 0; i < 5; i += 1) drawMiniPaper((i - 2) * 24, -24 + i * 5, 62, 76, (i - 2) * 0.11, "?");
      drawText("无名卷", 0, 48, 18, "#47332b");
      return;
    }

    if (ob.visual === "messageBubble") {
      ctx.fillStyle = ob.color;
      ctx.strokeStyle = "#47332b";
      ctx.lineWidth = 4;
      roundedRect(-72, -94, 144, 72, 22);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(24, -23);
      ctx.lineTo(48, 4);
      ctx.lineTo(8, -20);
      ctx.fill();
      ctx.stroke();
      drawText("老师", -22, -70, 18, "#47332b");
      drawText("在吗？", 22, -48, 24, "#e74343");
      for (let i = 0; i < 3; i += 1) {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(-28 + i * 28, -24, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    if (ob.visual === "sentenceTornado") {
      ctx.strokeStyle = ob.color;
      ctx.lineWidth = 9;
      ctx.lineCap = "round";
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.ellipse(0, -82 + i * 24, 26 + i * 10, 9, Math.sin(ob.wobble + i) * 0.3, 0, Math.PI * 1.55);
        ctx.stroke();
      }
      ["主", "谓", "宾"].forEach((word, i) => drawText(word, -42 + i * 42, -44 + Math.sin(ob.wobble + i) * 18, 22, "#7b49b7"));
      drawText("病句", 0, 36, 18, "#47332b");
      return;
    }

    if (ob.visual === "openClassSign" || ob.visual === "inspectionBoard") {
      ctx.fillStyle = ob.color;
      ctx.strokeStyle = "#47332b";
      ctx.lineWidth = 4;
      roundedRect(-58, -94, 116, 92, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fffdf0";
      roundedRect(-42, -72, 84, 44, 8);
      ctx.fill();
      drawText(ob.visual === "openClassSign" ? "公开课" : "检查", 0, -50, 22, "#e74343");
      ctx.fillStyle = "#47332b";
      ctx.fillRect(-52, 2, 104, 9);
      ctx.fillRect(-36, 10, 13, 44);
      ctx.fillRect(23, 10, 13, 44);
      ctx.fillStyle = "#fff47a";
      ctx.beginPath();
      ctx.arc(50, -84, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawText("!", 50, -83, 24, "#e74343");
      return;
    }

    if (ob.visual === "grammarBarrage") {
      ["的", "地", "得", "de"].forEach((word, i) => {
        drawSticker(-54 + i * 36, -74 + Math.sin(ob.wobble + i) * 18, 34, 30, ob.color, Math.sin(ob.wobble + i) * 0.25);
        drawText(word, -54 + i * 36, -74 + Math.sin(ob.wobble + i) * 18, 17, "#47332b");
      });
      ctx.strokeStyle = "#47332b";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-78, -24);
      ctx.quadraticCurveTo(0, 22, 78, -22);
      ctx.stroke();
      drawText("乱飞", 0, 18, 18, "#e74343");
      return;
    }

    if (ob.visual === "typoCard") {
      drawMiniPaper(0, -34, 116, 100, -0.05, "错");
      ctx.strokeStyle = "#e74343";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-38, -58);
      ctx.lineTo(34, 2);
      ctx.moveTo(34, -58);
      ctx.lineTo(-36, 2);
      ctx.stroke();
      drawText("错字", 0, 42, 18, "#47332b");
      return;
    }

    if (ob.visual === "extraClassCone") {
      ctx.fillStyle = "#ff8a4a";
      ctx.strokeStyle = "#47332b";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, -96);
      ctx.lineTo(66, 36);
      ctx.lineTo(-66, 36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fffdf0";
      ctx.fillRect(-35, -34, 70, 14);
      ctx.fillRect(-48, 6, 96, 15);
      drawText("加课", 0, -55, 24, "#47332b");
      return;
    }

    if (ob.visual === "essayScroll") {
      ctx.fillStyle = "#fff0b8";
      ctx.strokeStyle = "#47332b";
      ctx.lineWidth = 4;
      roundedRect(-58, -86, 116, 108, 12);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-58, -32, 16, Math.PI / 2, Math.PI * 1.5);
      ctx.arc(58, -32, 16, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      for (let i = 0; i < 7; i += 1) {
        drawText("春", -34 + (i % 3) * 34, -62 + Math.floor(i / 3) * 27, 18, "#8a5b4b");
      }
      drawText("没标点", 0, 42, 17, "#e74343");
      return;
    }

    if (ob.visual === "poemRain") {
      ["床", "月", "鹅", "山", "水"].forEach((word, i) => {
        drawMiniPaper(-52 + i * 26, -86 + (i % 2) * 28 + Math.sin(ob.wobble + i) * 6, 38, 48, (i - 2) * 0.2, word);
      });
      ctx.strokeStyle = "#5baee8";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-70, -22);
      ctx.quadraticCurveTo(0, 14, 70, -22);
      ctx.stroke();
      drawText("诗句乱配", 0, 26, 17, "#47332b");
      return;
    }

    drawSticker(0, -42, 120, 90, ob.color, 0);
    drawText(ob.label, 0, -52, 22, "#e74343");
    drawText(ob.sub, 0, -22, 16, "#47332b");
  }

  function drawObstacle(ob) {
    const pos = projectPoint(ob.lane, ob.z);
    const x = pos.x;
    const y = pos.y;
    const s = pos.scale;
    if (y < -120 || y > BASE_H + 180) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.rotate(Math.sin(ob.wobble) * 0.035);
    drawShadow(0, 48, 1, 0.18);
    drawConcreteObstacle(ob);
    ctx.restore();
  }

  function drawItem(item) {
    const pos = projectPoint(item.lane, item.z);
    const x = pos.x;
    const y = pos.y;
    const s = pos.scale;
    if (y < -100 || y > BASE_H + 160) return;
    ctx.save();
    ctx.translate(x, y - 44 * s);
    ctx.scale(s, s);
    ctx.rotate(Math.sin(item.spin) * 0.22);
    drawShadow(0, 62, 0.7, 0.18);

    const pulse = 1 + Math.sin(game.time * 9 + item.pathIndex) * 0.08;
    ctx.save();
    ctx.scale(pulse, pulse);
    const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, 72);
    glow.addColorStop(0, "rgba(255,255,255,0.9)");
    glow.addColorStop(0.35, "rgba(255,231,62,0.62)");
    glow.addColorStop(1, "rgba(255,183,0,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.fill();

    const coin = ctx.createRadialGradient(-16, -18, 8, 0, 0, 42);
    coin.addColorStop(0, "#fffbd1");
    coin.addColorStop(0.32, "#ffe24c");
    coin.addColorStop(0.7, "#ffad16");
    coin.addColorStop(1, "#d97d00");
    ctx.fillStyle = coin;
    ctx.strokeStyle = "#47332b";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 35, 42, Math.sin(item.spin) * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#fff06a";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 30, Math.sin(item.spin) * 0.25, 0, Math.PI * 2);
    ctx.stroke();

    const icon = item.type === "shield" ? "杯" : item.type === "coffee" ? "咖" : item.type === "pen" ? "批" : item.type === "weekend" ? "休" : "赞";
    drawText(icon, 0, 0, 25, item.type === "pen" ? "#e74343" : "#8f5200");
    ctx.restore();
    ctx.restore();
  }

  function drawPlayer() {
    const x = player.x + (game.shake ? (Math.random() - 0.5) * game.shake * 18 : 0);
    const y = groundY - player.z;
    const isSlide = player.slide > 0;
    const jumpStretch = player.z > 14 ? clamp(player.vz / 900, -0.08, 0.16) : 0;
    const squash = player.landSquash > 0 ? Math.sin((player.landSquash / 0.22) * Math.PI) * 0.16 : 0;
    const itemPop = player.itemPop > 0 ? Math.sin((player.itemPop / 0.48) * Math.PI) * 0.18 : 0;
    const hScale = (isSlide ? 0.62 : 1) * (1 + jumpStretch - squash + itemPop * 0.35);
    const wScale = 1 - jumpStretch * 0.45 + squash + itemPop;
    const bounce = Math.sin(game.time * 18) * (player.z > 0 ? 0 : 4);
    const switchLean = player.switchKick > 0 ? Math.sin((player.switchKick / 0.34) * Math.PI) * 0.12 * (player.x < laneXs[player.targetLane] ? 1 : -1) : 0;
    const run = game.time * 18;

    ctx.save();
    drawShadow(x, groundY + 18, 1 - player.z / 300, 0.3);
    ctx.translate(x, y + bounce + (isSlide ? 34 : 0));
    if (player.hit > 0) ctx.rotate(-0.32 + Math.sin(game.time * 70) * 0.18);
    else ctx.rotate(switchLean);
    if (player.invincible > 0) {
      ctx.save();
      ctx.globalAlpha = 0.35 + Math.sin(game.time * 16) * 0.12;
      const aura = ctx.createRadialGradient(0, -70, 20, 0, -70, 105);
      aura.addColorStop(0, "rgba(255,255,255,0.88)");
      aura.addColorStop(0.45, "rgba(255,214,78,0.48)");
      aura.addColorStop(1, "rgba(255,214,78,0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.ellipse(0, -62, 78, 112, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.scale(wScale, hScale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const legSwing = Math.sin(run) * 18;
    const armSwing = Math.sin(run + Math.PI) * 16;

    ctx.strokeStyle = "#2b2f39";
    ctx.lineWidth = 13;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-19, -24);
    ctx.lineTo(-30 - legSwing * 0.24, 26);
    ctx.lineTo(-42 - legSwing * 0.1, 45);
    ctx.moveTo(19, -24);
    ctx.lineTo(30 + legSwing * 0.24, 26);
    ctx.lineTo(42 + legSwing * 0.1, 45);
    ctx.stroke();

    ctx.strokeStyle = "#f5d5b8";
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(-36, -88);
    ctx.lineTo(-62 - armSwing * 0.2, -58 + armSwing * 0.18);
    ctx.moveTo(36, -88);
    ctx.lineTo(62 + armSwing * 0.2, -58 - armSwing * 0.18);
    ctx.stroke();

    const bodyGrad = ctx.createLinearGradient(0, -118, 0, -18);
    bodyGrad.addColorStop(0, "#4ed7ff");
    bodyGrad.addColorStop(0.55, "#1b8fe6");
    bodyGrad.addColorStop(1, "#1161a8");
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = "#243144";
    ctx.lineWidth = 5;
    roundedRect(-43, -118, 86, 102, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#fff05e";
    ctx.strokeStyle = "#243144";
    ctx.lineWidth = 4;
    roundedRect(-28, -86, 56, 46, 8);
    ctx.fill();
    ctx.stroke();
    drawText("作业", 0, -64, 17, "#e74343");

    ctx.save();
    ctx.translate(-46, -96);
    ctx.rotate(-0.22 + Math.sin(run) * 0.08);
    ctx.fillStyle = "#fffdf0";
    ctx.strokeStyle = "#243144";
    ctx.lineWidth = 4;
    for (let i = 0; i < 5; i += 1) {
      roundedRect(-26 + i * 3, -17 - i * 8, 52, 60, 7);
      ctx.fill();
      ctx.stroke();
    }
    drawText("文", 0, 3, 18, "#e74343");
    ctx.restore();

    ctx.fillStyle = "#fff7dc";
    ctx.strokeStyle = "#243144";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, -152, 42, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const hair = ctx.createLinearGradient(0, -188, 0, -142);
    hair.addColorStop(0, "#724127");
    hair.addColorStop(1, "#3b231b");
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(0, -165, 43, Math.PI * 1.05, Math.PI * 1.95);
    ctx.lineTo(38, -145);
    ctx.quadraticCurveTo(0, -130, -38, -145);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#5dd8ff";
    ctx.strokeStyle = "#243144";
    ctx.lineWidth = 3;
    roundedRect(-24, 38, 28, 14, 6);
    ctx.fill();
    ctx.stroke();
    roundedRect(20, 38, 30, 14, 6);
    ctx.fill();
    ctx.stroke();

    if (player.hit > 0) {
      drawText("!", 0, -205, 42, "#e74343");
    } else if (player.cheer > 0) {
      drawText("赞", 0, -205, 28, "#ffde22");
    }
    ctx.restore();
  }

  function drawFace(mode) {
    ctx.save();
    ctx.strokeStyle = "#47332b";
    ctx.fillStyle = "#47332b";
    ctx.lineWidth = 3;
    if (mode === "hit") {
      drawText("×", -17, -128, 22);
      drawText("×", 17, -128, 22);
      drawText("哎呀", 0, -107, 17, "#e74343");
    } else if (mode === "happy" || mode === "power") {
      ctx.beginPath();
      ctx.arc(-17, -130, 5, 0, Math.PI * 2);
      ctx.arc(17, -130, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -115, 16, 0.1, Math.PI - 0.1);
      ctx.stroke();
      if (mode === "power") drawText("燃", 0, -167, 18, "#e74343");
    } else if (mode === "slide") {
      drawText(">", -17, -128, 18);
      drawText("<", 17, -128, 18);
      ctx.fillRect(-12, -113, 24, 4);
    } else if (mode === "jump") {
      ctx.beginPath();
      ctx.arc(-17, -130, 5, 0, Math.PI * 2);
      ctx.arc(17, -130, 5, 0, Math.PI * 2);
      ctx.fill();
      drawText("冲", 0, -111, 17, "#e74343");
    } else {
      ctx.beginPath();
      ctx.arc(-17, -130, 5, 0, Math.PI * 2);
      ctx.arc(17, -130, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -113, 10, 0, Math.PI);
      ctx.stroke();
      drawText("撑住", 0, -166, 16, "#e74343");
    }
    ctx.restore();
  }

  function drawParticles() {
    game.particles.forEach((p) => {
      ctx.save();
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function drawEffects() {
    if (game.clearSlash > 0) {
      ctx.save();
      ctx.globalAlpha = game.clearSlash;
      ctx.strokeStyle = "#ef3e4a";
      ctx.lineWidth = 12;
      ctx.lineCap = "round";
      for (let i = 0; i < 6; i += 1) {
        ctx.beginPath();
        ctx.moveTo(220 + i * 75, 180 + Math.sin(i) * 34);
        ctx.lineTo(330 + i * 75, 120 + Math.cos(i) * 42);
        ctx.stroke();
      }
      drawText("刷刷刷！红笔风暴", BASE_W / 2, 105, 28, "#ef3e4a");
      ctx.restore();
    }
    if (game.flash > 0) {
      ctx.save();
      ctx.globalAlpha = game.flash * 1.6;
      ctx.fillStyle = "#fff4a7";
      ctx.fillRect(0, 0, BASE_W, BASE_H);
      ctx.restore();
    }
  }

  function drawIntroHint() {
    if (game.mode !== "playing" || game.time > 7) return;
    ctx.save();
    ctx.globalAlpha = clamp(1 - Math.max(0, game.time - 5) / 2, 0, 1);
    drawSticker(BASE_W / 2, 98, 500, 72, "#fffdf0", -0.015);
    drawText("左右换道 · 上跳跃 · 下滑铲 · 手机滑动", BASE_W / 2, 90, 24, "#47332b");
    drawText("先别慌，作业山还在热身", BASE_W / 2, 119, 16, "#e74343");
    ctx.restore();
  }

  function render() {
    ctx.save();
    if (game.shake > 0) {
      ctx.translate((Math.random() - 0.5) * game.shake * 20, (Math.random() - 0.5) * game.shake * 12);
    }
    drawBackground();
    const drawables = [
      ...game.items.map((item) => ({ z: item.z, type: "item", ref: item })),
      ...game.obstacles.map((ob) => ({ z: ob.z, type: "ob", ref: ob })),
      { z: 0.93, type: "player" }
    ].sort((a, b) => a.z - b.z);
    drawables.forEach((entry) => {
      if (entry.type === "item") drawItem(entry.ref);
      else if (entry.type === "ob") drawObstacle(entry.ref);
      else drawPlayer();
    });
    drawParticles();
    drawEffects();
    drawIntroHint();
    if (game.paused) {
      ctx.save();
      ctx.fillStyle = "rgba(71,51,43,0.35)";
      ctx.fillRect(0, 0, BASE_W, BASE_H);
      drawSticker(BASE_W / 2, BASE_H / 2, 310, 92, "#fff47a", 0.02);
      drawText("暂停批改中", BASE_W / 2, BASE_H / 2 - 10, 34, "#e74343");
      drawText("按暂停按钮继续", BASE_W / 2, BASE_H / 2 + 25, 18, "#47332b");
      ctx.restore();
    }
    ctx.restore();
  }

  function loop(timestamp) {
    const dt = Math.min(0.033, (timestamp - lastTime) / 1000 || 0);
    lastTime = timestamp;
    update(dt);
    render();
    rafId = requestAnimationFrame(loop);
  }

  function bindEvents() {
    ui.startBtn.addEventListener("click", resetGame);
    ui.restartBtn.addEventListener("click", resetGame);
    ui.helpBtn.addEventListener("click", () => {
      showPanel(ui.helpPanel);
      sound("click");
    });
    ui.closeHelpBtn.addEventListener("click", () => {
      showPanel(ui.startPanel);
      sound("click");
    });
    ui.homeBtn.addEventListener("click", () => {
      game.mode = "home";
      showPanel(ui.startPanel);
      sound("click");
      updateHud();
    });
    ui.muteBtn.addEventListener("click", () => {
      muted = !muted;
      sound("click");
      updateHud();
    });
    ui.pauseBtn.addEventListener("click", () => {
      if (game.mode !== "playing") return;
      game.paused = !game.paused;
      sound("click");
      updateHud();
    });

    window.addEventListener("keydown", (event) => {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(event.key)) {
        event.preventDefault();
      }
      if (event.key === "ArrowLeft") moveLane(-1);
      if (event.key === "ArrowRight") moveLane(1);
      if (event.key === "ArrowUp" || event.key === " ") jump();
      if (event.key === "ArrowDown") slide();
      if (event.key === "Escape" && game.mode === "playing") {
        game.paused = !game.paused;
        updateHud();
      }
    }, { passive: false });

    let touchStartX = 0;
    let touchStartY = 0;
    let touchStartTime = 0;
    canvas.addEventListener("touchstart", (event) => {
      const t = event.changedTouches[0];
      touchStartX = t.clientX;
      touchStartY = t.clientY;
      touchStartTime = performance.now();
      event.preventDefault();
    }, { passive: false });
    canvas.addEventListener("touchend", (event) => {
      const t = event.changedTouches[0];
      const dx = t.clientX - touchStartX;
      const dy = t.clientY - touchStartY;
      const elapsed = performance.now() - touchStartTime;
      const threshold = elapsed < 550 ? 28 : 42;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > threshold) {
        if (Math.abs(dx) > Math.abs(dy)) moveLane(dx > 0 ? 1 : -1);
        else if (dy < 0) jump();
        else slide();
      }
      event.preventDefault();
    }, { passive: false });

    window.addEventListener("resize", resizeCanvas);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && game.mode === "playing") {
        game.paused = true;
        updateHud();
      }
    });
  }

  function init() {
    resizeCanvas();
    bindEvents();
    updateHud();
    lastTime = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  init();
})();
