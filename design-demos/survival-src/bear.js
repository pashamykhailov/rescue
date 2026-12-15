"use strict";
(() => {
  // ../../src/config/gameConfig.ts
  var RENDER = {
    /** Потолок множителя: больше ×2 к 720 на глаз уже не видно, а видеокарте тяжелее. */
    maxScale: 2,
    /** Потолок пикселей холста (≈ экран iPhone 13–15 целиком): на планшетах и «макс»-телефонах множитель ниже. */
    maxPixels: 3e6,
    /** Множитель округляется вниз до шага (стабильные размеры текстур). */
    step: 0.125,
    /** Автоснижение качества: если медианный кадр дольше этого (мс) — телефон не тянет. */
    slowFrameMs: 1e3 / 48,
    /** Сколько кадров в окне замера и шаг снижения множителя. */
    sampleFrames: 120,
    downStep: 0.25,
    /** Сколько мс после старта/смены сцены и после снижения не мерить (запекание текстур даёт всплески). */
    settleMs: 2500
  };
  var FEEL_TIERS = {
    maxShake: { x: 0.028, y: 0.016 },
    small: { shake: 0, shakeMs: 0, hitStopMs: 0, particlesPerTile: 4 },
    medium: { shake: 0.5, shakeMs: 380, hitStopMs: 55 },
    large: { shake: 1, shakeMs: 500, hitStopMs: 120 }
  };
  var tierShake = (tier) => ({
    duration: tier.shakeMs,
    x: FEEL_TIERS.maxShake.x * tier.shake,
    y: FEEL_TIERS.maxShake.y * tier.shake
  });
  var FEEL = {
    /** Задержка старта падения на каждый следующий столбец (мс) и её потолок — полное досыпание не затягивается. */
    columnStaggerMs: 24,
    columnStaggerMaxMs: 110,
    /** После скольких шагов каскада эффекты больше не усиливаются. */
    cascadeCap: 4,
    /** На потолке каскада: «чпок» крупнее на столько (доля), частиц больше на столько, вспышка ярче на столько. */
    cascadePopBoost: 0.16,
    cascadeParticlesBoost: 6,
    cascadeFlashBoost: 0.25,
    /** Микропауза (hit-stop) перед срабатыванием спецфишки, мс: линия — средний уровень, бомба и комбо — сильный. */
    hitStopMs: FEEL_TIERS.medium.hitStopMs,
    hitStopLargeMs: FEEL_TIERS.large.hitStopMs,
    /** Ударная волна от спецфишки: радиус (в клетках), сдвиг соседей (доля клетки), время «туда» (мс; обратно — столько же). */
    shockRadius: 2.6,
    shockPush: 0.12,
    shockOutMs: 70,
    /** Победный ход: замедление времени (множитель) и его длительность в реальных мс. */
    slowMoScale: 0.4,
    slowMoMs: 520,
    /** Порог «на волоске»: угроза в начале победного хода. */
    closeCallThreat: 0.9,
    /** Таймер: последние секунды тикают. */
    timerTickSec: 10,
    /** Экран результата: набегание оставшегося времени — мс на секунду и потолок общей длительности. */
    countUpPerSecMs: 45,
    countUpMaxMs: 1400,
    /** Печать «СПАСЁН» на победе: задержка после появления экрана, время падения, во сколько раз крупнее в начале,
     *  сила сплющивания при ударе (доля) и тряска экрана (мс, доля экрана). */
    stampDelayMs: 700,
    stampDropMs: 220,
    stampFromScale: 2.4,
    stampSquash: 0.14,
    stampShake: { duration: 160, intensity: 6e-3 }
  };
  var SUPER = {
    /** Капсула в строке HUD: ширина (с «плюсиком» батарейки), радиус кнопки-лапки, число ячеек. */
    width: 300,
    buttonR: 40,
    cells: 5,
    /** Высота зоны нажатия (≥ 88 единиц — палец не промахнётся). */
    hitHeight: 112,
    /** Полёт искры заряда из поля в шкалу, мс. */
    chargeFlightMs: 480,
    /** Полная шкала: ячейки сливаются в полосу за столько мс; лапка «штампует» раз в столько мс. */
    mergeMs: 300,
    stampEveryMs: 1100,
    /** Молния вдоль корпуса: перерисовка «изломов» раз в столько мс. */
    crackleMs: 70,
    /** Режим выбора цвета: затемнение комнаты/HUD, покачивание фишек (градусы), его скорость. */
    dimAlpha: 0.38,
    wiggleDeg: 5,
    wiggleRate: 0.011,
    /** Удар: пауза после выбора (хит-стоп), промежуток между молниями, жизнь одной молнии, изломы. */
    hitStopMs: FEEL_TIERS.large.hitStopMs,
    boltStaggerMs: 38,
    boltMs: 300,
    boltSegment: 34,
    boltJitter: 15,
    /** Вспышка экрана и тряска камеры при ударе. */
    flashAlpha: 0.42,
    flashMs: 360,
    shake: tierShake(FEEL_TIERS.large),
    /** Надпись «СУПЕРХОД!»: сколько держится. */
    titleMs: 1100
  };
  var FX = {
    /** Искр на исчезнувшую фишку (уровень small; на каскаде прибавляется cascadeParticlesBoost). */
    particlesPerTile: FEEL_TIERS.small.particlesPerTile,
    particleReserve: 400,
    /**
     * Тряска камеры при срабатывании спецфишек — по уровням силы FEEL_TIERS (линия — средний, бомба — сильный).
     * Плавная, гаснет квадратично (TraumaShake).
     */
    shakeLine: tierShake(FEEL_TIERS.medium),
    shakeBomb: tierShake(FEEL_TIERS.large),
    /** Сколько лучей очистки линии держать в пуле (на луч — два: ореол и белая сердцевина). */
    beamPool: 12,
    /** Луч линии: рост от фишки к краям, общее время, вспышка лотка. */
    beamGrowMs: 120,
    beamMs: 550,
    beamTrayFlash: 0.18,
    /** Бомба цвета: короткая вспышка лотка. */
    bombFlash: 0.65,
    bombFlashMs: 320,
    /** Кольца-всплески при исчезновении фишек (пул). */
    ringPool: 24,
    ringMs: 420
  };
  var NUMERAL_THEMES = {
    water: { face: ["#FFFFFF", "#FFE8C4"], side: "#C9733A", under: "#E9FCFF", faceHot: ["#FFC2CA", "#FF8A96"], sideHot: "#C42446", underHot: "#FFD3DA", underEdge: "#0B6FA6", underEdgeHot: "#B0284F" },
    lava: { face: ["#FFF4EA", "#F6CFC0"], side: "#8E3350", under: "#FFF1B8", faceHot: ["#FFD9BE", "#FFA071"], sideHot: "#B8340F", underHot: "#FFE29A", underEdge: "#A3261A", underEdgeHot: "#C2300E" },
    sand: { face: ["#FFFFFF", "#FFF0D0"], side: "#C98A3E", under: "#FFF6DC", faceHot: ["#FFC2CA", "#FF8A96"], sideHot: "#C42446", underHot: "#FFD3DA", underEdge: "#8E6428", underEdgeHot: "#B0284F" },
    snow: { face: ["#FFFFFF", "#E6F4FF"], side: "#5C8CC8", under: "#F2FAFF", faceHot: ["#FFC2CA", "#FF8A96"], sideHot: "#C42446", underHot: "#FFD3DA", underEdge: "#3A6AB0", underEdgeHot: "#B0284F" },
    vines: { face: ["#FFFFFF", "#F0FFE0"], side: "#3A9258", under: "#F4FFEA", faceHot: ["#FFC2CA", "#FF8A96"], sideHot: "#C42446", underHot: "#FFD3DA", underEdge: "#1F6B2A", underEdgeHot: "#B0284F" },
    air: { face: ["#FFFFFF", "#E8E0FF"], side: "#5A4CB8", under: "#FFFFFF", faceHot: ["#FFC2CA", "#FF8A96"], sideHot: "#C42446", underHot: "#FFD3DA", underEdge: "#5A4CB8", underEdgeHot: "#B0284F" }
  };
  var TILE_PALETTE = [
    { base: 16733288, dark: 12854342, light: 16751272 },
    // red
    { base: 3116287, dark: 1725892, light: 9224447 },
    // blue
    { base: 6016826, dark: 2920226, light: 11071112 },
    // green
    { base: 16763194, dark: 13927950, light: 16770976 },
    // yellow
    { base: 10902783, dark: 6958800, light: 13937407 }
    // purple
  ];
  var TILE_COLORS = TILE_PALETTE.map((p) => p.base);
  var BOARD_THEMES = {
    water: { bg: 3923376, bgStripe: 3593128, tray: 1002064, trayDark: 534829, trayLight: 2058865, cellA: 735807, cellB: 868936 },
    lava: { bg: 4855856, bgStripe: 5315381, tray: 4856374, trayDark: 2492698, trayLight: 7615578, cellA: 3083810, cellB: 3543338 },
    // Новые миры (макет worlds-a.html, «Яркий день»).
    sand: { bg: 16238707, bgStripe: 15908194, tray: 8014370, trayDark: 4860432, trayLight: 10381880, cellA: 6962714, cellB: 7554080 },
    snow: { bg: 10475775, bgStripe: 9752826, tray: 2051724, trayDark: 994390, trayLight: 3829940, cellA: 1523573, cellB: 1721469 },
    vines: { bg: 8313175, bgStripe: 7655500, tray: 2059066, trayDark: 933150, trayLight: 3838552, cellA: 1529646, cellB: 1794100 },
    air: { bg: 12101375, bgStripe: 11442938, tray: 3878794, trayDark: 1971792, trayLight: 5917880, cellA: 3155578, cellB: 3484290 }
  };
  var ROOM_THEMES = {
    water: {
      id: "water",
      dark: false,
      music: "water",
      board: BOARD_THEMES.water,
      frame: 1002064,
      frameDark: 534829,
      frameLight: 2058865,
      wall: 16761996,
      wallStripe: 16764831,
      topShade: { color: 7879700, alpha: 0.22, height: 34 },
      garland: "flags",
      garlandWire: 732723,
      garlandColors: [3923376, 16774106, 16731486, 2275552],
      numeral: NUMERAL_THEMES.water,
      numeralUnder: "ripple",
      trayGlow: 0,
      hud: { pill: 1002064, pillDark: 534829, alarm: 12854342, alarmDark: 8262185, alarmFill: 16731486, track: 15260868, flaskDark: 534829, gaugeLight: 4638954, gauge: 886463, panicLine: 12854342, panicLineAlpha: 0.6 }
    },
    // Вечер: винные стены и рамка, гирлянда-лампочки; единственный сильный свет — от лавы.
    lava: {
      id: "lava",
      dark: true,
      music: "lava",
      board: BOARD_THEMES.lava,
      frame: 5906752,
      frameDark: 3018015,
      frameLight: 9060712,
      wall: 5119291,
      wallStripe: 5578815,
      topShade: { color: 1311500, alpha: 0.5, height: 130 },
      garland: "lights",
      garlandWire: 1968148,
      garlandColors: [16769658, 16759178, 16765562, 16752543],
      numeral: NUMERAL_THEMES.lava,
      numeralUnder: "melt",
      trayGlow: 0.35,
      hud: { pill: 5906752, pillDark: 3018015, alarm: 12071951, alarmDark: 7215624, alarmFill: 16738858, track: 15126722, flaskDark: 3018015, gaugeLight: 16761418, gauge: 14827550, panicLine: 16742958, panicLineAlpha: 0.92 }
    },
    // Пустыня: солнечная песочная коробка, окно с барханами; песок сыплется из потолка.
    sand: {
      id: "sand",
      dark: false,
      music: "sand",
      board: BOARD_THEMES.sand,
      frame: 10115620,
      frameDark: 6173712,
      frameLight: 12614204,
      wall: 16767374,
      wallStripe: 16769702,
      topShade: { color: 8010772, alpha: 0.2, height: 34 },
      garland: "flags",
      garlandWire: 6173712,
      garlandColors: [3923376, 16774106, 16738877, 3116287],
      numeral: NUMERAL_THEMES.sand,
      numeralUnder: "still",
      trayGlow: 0,
      hud: { pill: 10115620, pillDark: 6173712, alarm: 12854342, alarmDark: 8262185, alarmFill: 16731486, track: 15260868, flaskDark: 6173712, gaugeLight: 16765562, gauge: 14719550, panicLine: 12854342, panicLineAlpha: 0.6 }
    },
    // Мороз: голубая коробка со снежинками, окно с горами; лавина и сугробы.
    snow: {
      id: "snow",
      dark: false,
      music: "snow",
      board: BOARD_THEMES.snow,
      frame: 2051724,
      frameDark: 994390,
      frameLight: 3829940,
      wall: 13626111,
      wallStripe: 14414079,
      topShade: { color: 994390, alpha: 0.2, height: 34 },
      garland: "flags",
      garlandWire: 994390,
      garlandColors: [16731486, 16777215, 3923376, 16763194],
      numeral: NUMERAL_THEMES.snow,
      numeralUnder: "still",
      trayGlow: 0,
      hud: { pill: 2051724, pillDark: 994390, alarm: 12854342, alarmDark: 8262185, alarmFill: 16731486, track: 15260868, flaskDark: 994390, gaugeLight: 12574975, gauge: 3834064, panicLine: 12854342, panicLineAlpha: 0.6 }
    },
    // Джунгли: салатовая коробка с резными листьями; лианы растут от пола и свисают с потолка.
    vines: {
      id: "vines",
      dark: false,
      music: "vines",
      board: BOARD_THEMES.vines,
      frame: 2059066,
      frameDark: 933150,
      frameLight: 3838552,
      wall: 14218677,
      wallStripe: 14874822,
      topShade: { color: 933150, alpha: 0.2, height: 34 },
      garland: "leaves",
      garlandWire: 933150,
      garlandColors: [6016826, 3910218, 16763194, 16738954],
      numeral: NUMERAL_THEMES.vines,
      numeralUnder: "still",
      trayGlow: 0,
      hud: { pill: 2059066, pillDark: 933150, alarm: 12854342, alarmDark: 8262185, alarmFill: 16731486, track: 15260868, flaskDark: 933150, gaugeLight: 11071112, gauge: 3844682, panicLine: 12854342, panicLineAlpha: 0.6 }
    },
    // Космос: лиловая каюта с иллюминатором; пузырь воздуха вокруг мишки сжимается, снаружи — открытый космос.
    air: {
      id: "air",
      dark: false,
      music: "air",
      board: BOARD_THEMES.air,
      frame: 3878794,
      frameDark: 1971792,
      frameLight: 5917880,
      wall: 15130367,
      wallStripe: 15591423,
      topShade: { color: 1971792, alpha: 0.2, height: 34 },
      garland: "stars",
      garlandWire: 1971792,
      garlandColors: [16769658, 16777215, 8382975],
      numeral: NUMERAL_THEMES.air,
      numeralUnder: "still",
      trayGlow: 0,
      hud: { pill: 3878794, pillDark: 1971792, alarm: 12854342, alarmDark: 8262185, alarmFill: 16731486, track: 15260868, flaskDark: 1971792, gaugeLight: 13944575, gauge: 10255359, panicLine: 12854342, panicLineAlpha: 0.6 }
    }
  };

  // ../../src/game/assets/heroKit.ts
  var TAU = Math.PI * 2;
  var lerp = (a, b, u) => a + (b - a) * u;
  var m = (b, l, d) => ({ b, l, d });
  function xf(p, x, y, rot = 0, sx = 1, sy = 1) {
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    return p.map(([px, py]) => [x + px * sx * c - py * sy * s, y + px * sx * s + py * sy * c]);
  }
  function ellPts(cx, cy, rx, ry, rot = 0, n = 0) {
    n = n || Math.max(24, Math.round((rx + ry) * 1.9));
    const p = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU;
      p.push([Math.cos(a) * rx, Math.sin(a) * ry]);
    }
    return xf(p, cx, cy, rot);
  }
  function sqPts(cx, cy, w, h, e = 3) {
    const n = Math.round((w + h) * 1.3);
    const p = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU;
      const c = Math.cos(a);
      const s = Math.sin(a);
      p.push([Math.sign(c) * Math.pow(Math.abs(c), 2 / e) * w / 2, Math.sign(s) * Math.pow(Math.abs(s), 2 / e) * h / 2]);
    }
    return xf(p, cx, cy);
  }
  var sqHalf = (rx, e, k) => rx * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(k), e)), 1 / e);
  function capPts(x1, y1, x2, y2, r) {
    const a = Math.atan2(y2 - y1, x2 - x1);
    const p = [];
    const n = Math.max(10, Math.round(r * 1.6));
    for (let i = 0; i <= n; i++) {
      const b = a - Math.PI / 2 + i / n * Math.PI;
      p.push([x2 + Math.cos(b) * r, y2 + Math.sin(b) * r]);
    }
    for (let i = 0; i <= n; i++) {
      const b = a + Math.PI / 2 + i / n * Math.PI;
      p.push([x1 + Math.cos(b) * r, y1 + Math.sin(b) * r]);
    }
    return p;
  }
  function rrPts(x, y, w, h, r) {
    const p = [];
    const k = 6;
    r = Math.min(r, w / 2, h / 2);
    const corners = [
      [x + w - r, y + r, -Math.PI / 2],
      [x + w - r, y + h - r, 0],
      [x + r, y + h - r, Math.PI / 2],
      [x + r, y + r, Math.PI]
    ];
    for (const [cx, cy, a0] of corners) {
      for (let i = 0; i <= k; i++) {
        const a = a0 + i / k * Math.PI / 2;
        p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
      }
    }
    return p;
  }
  function smooth(ctrl, per = 8) {
    const p = [];
    const n = ctrl.length;
    for (let i = 0; i < n; i++) {
      const p0 = ctrl[(i - 1 + n) % n];
      const p1 = ctrl[i];
      const p2 = ctrl[(i + 1) % n];
      const p3 = ctrl[(i + 2) % n];
      for (let j = 0; j < per; j++) {
        const t = j / per;
        const t2 = t * t;
        const t3 = t2 * t;
        const at = (k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
        p.push([at(0), at(1)]);
      }
    }
    return p;
  }
  function leafPts(x, y, len, wid, rot) {
    const p = [];
    const n = 14;
    for (let i = 0; i <= n; i++) {
      const s = i / n;
      p.push([wid * Math.sin(Math.PI * s) * (1 - 0.3 * s), -len * s]);
    }
    for (let i = n - 1; i > 0; i--) {
      const s = i / n;
      p.push([-wid * Math.sin(Math.PI * s) * (1 - 0.3 * s), -len * s]);
    }
    return xf(p, x, y, rot);
  }
  function heartPts(x, y, w, h) {
    const p = [];
    const n = 40;
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU;
      const s = Math.sin(a);
      p.push([16 * s * s * s, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]);
    }
    return xf(p, x, y + h * 0.06, 0, w / 32, h / 29);
  }
  function starPts(x, y, r, ri, rot = 0, k = 5) {
    const p = [];
    for (let i = 0; i < k * 2; i++) {
      const a = rot - Math.PI / 2 + i * Math.PI / k;
      const rr = i % 2 ? ri : r;
      p.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
    }
    return p;
  }
  function qPts(a, b, c, n = 12) {
    const p = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      p.push([u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]);
    }
    return p;
  }
  function pathOf(pts, closed = true) {
    const path = new Path2D();
    pts.forEach(([x, y], i) => i ? path.lineTo(x, y) : path.moveTo(x, y));
    if (closed) {
      path.closePath();
    }
    return path;
  }
  function bbox(pts) {
    let a = 1e9;
    let b = 1e9;
    let c = -1e9;
    let d = -1e9;
    for (const [x, y] of pts) {
      a = Math.min(a, x);
      b = Math.min(b, y);
      c = Math.max(c, x);
      d = Math.max(d, y);
    }
    return [a, b, c - a, d - b];
  }
  function paint(c, pts, M, o = {}) {
    const path = pathOf(pts);
    const [bx, by, bw, bh] = bbox(pts);
    const th = o.th ?? Math.min(5, bh * 0.08);
    if (th > 0) {
      c.save();
      c.translate(0, th);
      c.fillStyle = M.d;
      c.fill(path);
      c.restore();
    }
    const g = c.createLinearGradient(0, by, 0, by + bh);
    g.addColorStop(0, M.l);
    g.addColorStop(0.42, M.b);
    g.addColorStop(1, M.b);
    c.fillStyle = g;
    c.fill(path);
    c.save();
    c.clip(path);
    c.strokeStyle = M.d;
    c.globalAlpha = 0.35;
    c.lineWidth = 4;
    c.save();
    c.translate(0, 2.5);
    c.stroke(path);
    c.restore();
    if (!o.nogloss) {
      c.globalAlpha = 0.5;
      c.fillStyle = "#FFFFFF";
      c.beginPath();
      c.ellipse(bx + bw * 0.42, by + bh * 0.2, bw * 0.3, Math.max(2, bh * 0.1), -0.15, 0, TAU);
      c.fill();
      c.globalAlpha = 0.8;
      c.beginPath();
      c.arc(bx + bw * 0.2, by + bh * 0.26, Math.max(1.2, Math.min(bw, bh) * 0.045), 0, TAU);
      c.fill();
    }
    c.restore();
    c.globalAlpha = 0.6;
    c.strokeStyle = M.d;
    c.lineWidth = 1.4;
    c.stroke(path);
    c.globalAlpha = 1;
  }
  function tube(c, pts, w, M, closed = false) {
    const path = pathOf(pts, closed);
    c.lineCap = "round";
    c.lineJoin = "round";
    c.strokeStyle = M.d;
    c.lineWidth = w + 2;
    c.save();
    c.translate(0, 2);
    c.stroke(path);
    c.restore();
    c.strokeStyle = M.b;
    c.lineWidth = w;
    c.stroke(path);
    c.strokeStyle = M.l;
    c.globalAlpha = 0.7;
    c.lineWidth = Math.max(1, w * 0.3);
    c.save();
    c.translate(-w * 0.12, -w * 0.18);
    c.stroke(path);
    c.restore();
    c.globalAlpha = 1;
  }
  function flat(c, pts, col, a = 1) {
    c.globalAlpha = a;
    c.fillStyle = col;
    c.fill(pathOf(pts));
    c.globalAlpha = 1;
  }
  function paw(c, x, y, s, col) {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y + s * 0.35, s * 0.62, s * 0.5, 0, 0, TAU);
    c.fill();
    for (const [dx, dy] of [[-0.62, -0.25], [-0.22, -0.62], [0.22, -0.62], [0.62, -0.25]]) {
      c.beginPath();
      c.ellipse(x + dx * s, y + dy * s, s * 0.2, s * 0.25, dx * 0.5, 0, TAU);
      c.fill();
    }
  }
  function sparkle(c, x, y, r, col, a = 1) {
    flat(c, starPts(x, y, r, r * 0.32, 0, 4), col, a);
  }
  var RIG = {
    fur: m("#45DAB0", "#AEF4DD", "#16977A"),
    furL: m("#CFF6E4", "#F0FFF8", "#86CFB4"),
    head: { x: 0, y: -118, rx: 72, ry: 55, e: 2.35 },
    body: { x: 0, y: -40, rx: 45, ry: 33, e: 2.3 },
    ears: { dx: 51, y: -160, rx: 18, ry: 17, inner: 0.55 },
    legs: { dx: 21, y: -10, rx: 17, ry: 12 },
    sh: { x: 37, y: -58 },
    armW: 21,
    handR: 12,
    armLen: 27,
    muzzle: { y: -93, rx: 28.5, ry: 19.5 },
    eye: { dx: 33, y: -116, rx: 10.8, ry: 10.8 },
    nose: { y: -102, w: 18, h: 14, col: "#4A1D45" },
    /** Рот и его масштаб (рот в макете мелкий для игры). */
    mouth: { y: -89, k: 1.3 },
    cheek: { dx: 51, y: -96, rx: 12, ry: 7.5, a: 0.66 },
    belly: { rx: 0.56, ry: 0.58 },
    leaf: { x: 2, y: -171, s: 1.1 },
    /** Маска водолаза поднята на лоб. */
    maskY: -147
  };
  var headPts = (hy) => sqPts(RIG.head.x, hy, RIG.head.rx * 2, RIG.head.ry * 2, RIG.head.e);
  var bodyPts = () => sqPts(RIG.body.x, RIG.body.y, RIG.body.rx * 2, RIG.body.ry * 2, RIG.body.e);
  var hatY = (hy) => hy - RIG.head.ry * 0.74;
  var HERO_LINES = {
    chest: -46,
    /** Чуть ниже низа мордочки: гребни волн и кромка лавы не задевают открытый рот паники. */
    chin: RIG.muzzle.y + RIG.muzzle.ry + 6,
    /** Верх головы (без ушей и шапок), виски — для реплик и капель пота. */
    headTop: RIG.head.y - RIG.head.ry,
    headRx: RIG.head.rx,
    headY: RIG.head.y
  };
  var MT = {
    wet: m("#FFC93A", "#FFE9A0", "#C98A12"),
    coral: m("#FF4D5E", "#FF8A96", "#B81F3C"),
    fire: m("#E8483A", "#FF8A6E", "#9E2219"),
    boot: m("#2A2D3A", "#565B70", "#111219"),
    black: m("#262A38", "#4F566E", "#10121A"),
    white: m("#F2F6FA", "#FFFFFF", "#A9B8C8"),
    grey: m("#9AA8B8", "#C9D3DE", "#66768A"),
    gold: m("#FFC93A", "#FFF1B0", "#B97E0C"),
    brown: m("#8A5A34", "#B98656", "#5A3518"),
    glove: m("#FFE27A", "#FFF6C8", "#C9961E"),
    mint: m("#3BDDB0", "#A8F3DC", "#1BA584"),
    ninja: m("#30334F", "#5B6088", "#161829"),
    paper: m("#FFF3DA", "#FFFFFF", "#D9BE90"),
    hero: m("#A65CFF", "#CFA2FF", "#6A2FC4"),
    cape: m("#FFB13B", "#FFD98A", "#C46A12"),
    tri: m("#3A2238", "#6B4766", "#1C0E1B"),
    robe: m("#3D3FA8", "#6E72E8", "#20226E"),
    trench: m("#C8954D", "#EDC487", "#8A5F25"),
    fedora: m("#4E4152", "#7A6A80", "#2A2130"),
    leather: m("#2A2733", "#5A5468", "#121016"),
    red: m("#E8384F", "#FF7F8F", "#A31B32"),
    tee: m("#FFF3DA", "#FFFFFF", "#E2C79C")
  };
  var PINK_IN = m("#FFB8C6", "#FFE0E7", "#E88AA0");
  var LEAF_STEM = m("#2F9E4A", "#6BD66B", "#1E6B30");
  var LEAF_A = m("#5BCF3A", "#B5F58F", "#2E8A22");
  var LEAF_B = m("#4CC23A", "#A6EE82", "#2E8A22");

  // ../../src/game/assets/heroWorlds.ts
  var C = {
    khaki: m("#E2B86C", "#F7DDA2", "#A87C34"),
    sand: m("#C99A55", "#E8C385", "#8E6428"),
    cream: m("#FFF1D2", "#FFFFFF", "#D8BC8A"),
    straw: m("#F2CF7A", "#FFF0B8", "#B88A2E"),
    leather: m("#9A5A2E", "#C98A56", "#5E3414"),
    denim: m("#4A7BC8", "#8CB4F0", "#2A4E8E"),
    red: m("#F0444E", "#FF8C92", "#AA1F33"),
    orange: m("#FF8A2E", "#FFC07A", "#C2560E"),
    blue: m("#2F7BE8", "#86B6FF", "#1A4FA8"),
    navy: m("#2A3A7A", "#5468B8", "#141E48"),
    ice: m("#DDF2FF", "#FFFFFF", "#93BCD8"),
    snow: m("#F6FBFF", "#FFFFFF", "#B8CDE0"),
    olive: m("#6F9A3A", "#A9CF6E", "#456522"),
    olive2: m("#8DAE4C", "#C2DE85", "#5A7A26"),
    green: m("#3FAF5A", "#8EE29E", "#22743A"),
    teal: m("#1FB6B0", "#7FE6E0", "#0E7A76"),
    yellow: m("#FFD23A", "#FFF0A0", "#C9961E"),
    lilac: m("#9C7BFF", "#CDBBFF", "#5E43C2"),
    suit: m("#F4F1FF", "#FFFFFF", "#B3AACF"),
    lime: m("#A8E03A", "#DAFF8A", "#6A9A1A"),
    silver: m("#C3CCD8", "#EEF3F8", "#7E8A9C"),
    gold: m("#FFC93A", "#FFF1B0", "#B97E0C"),
    pink: m("#FF7FB0", "#FFC2D8", "#C2407A"),
    brownFur: m("#8A5A34", "#B98656", "#5A3518"),
    tank: m("#5ED6FF", "#B9EEFF", "#1E8FC0"),
    visor: m("#7FE9FF", "#E2FBFF", "#2BAFD6"),
    goggle: m("#FFB13B", "#FFE29A", "#C46A12"),
    wood: m("#B07A44", "#D8A66E", "#704418")
  };
  function dome(c, y0, rx, ry, M, th = 4) {
    const pts = [];
    for (let i = 0; i <= 30; i++) {
      const a = Math.PI + i / 30 * Math.PI;
      pts.push([Math.cos(a) * rx, y0 + Math.sin(a) * ry]);
    }
    paint(c, pts, M, { th });
  }
  function cap(c, R, hy, cuffY, M, cuff) {
    const Hd = R.head;
    const top = hy - Hd.ry;
    c.save();
    c.clip(pathOf(headPts(hy)));
    paint(c, [[-Hd.rx - 6, top - 12], [Hd.rx + 6, top - 12], [Hd.rx + 6, cuffY], [-Hd.rx - 6, cuffY]], M, { th: 0 });
    if (cuff) {
      paint(c, [[-Hd.rx - 6, cuffY - 14], [Hd.rx + 6, cuffY - 14], [Hd.rx + 6, cuffY + 2], [-Hd.rx - 6, cuffY + 2]], cuff, { th: 0, nogloss: true });
    }
    c.restore();
  }
  function goggles(c, R, hy, gy, lens, strap = "#22304A") {
    const Hd = R.head;
    const half = sqHalf(Hd.rx, Hd.e, (gy - hy) / Hd.ry) + 1;
    flat(c, rrPts(-half, gy - 3, half * 2, 6, 3), strap);
    [-1, 1].forEach((s) => {
      paint(c, rrPts(s * 24 - 19, gy - 12, 38, 22, 10), lens, { th: 2 });
      c.strokeStyle = "rgba(255,255,255,.85)";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(s * 24 - 10, gy - 6);
      c.lineTo(s * 24 - 2, gy - 6);
      c.stroke();
    });
  }
  function neckerchief(c, R, col, dots) {
    const B = R.body;
    const y = B.y - B.ry;
    paint(c, [[-B.rx * 0.7, y - 2], [B.rx * 0.7, y - 2], [0, y + B.ry * 0.95]], m(col, "#FFFFFF", "#00000055"), { th: 2, nogloss: true });
    if (dots) {
      c.fillStyle = dots;
      [[-0.3, 0.15], [0.3, 0.15], [0, 0.45], [-0.12, 0.2], [0.12, 0.62]].forEach(([x, k]) => {
        c.beginPath();
        c.arc(B.rx * x, y + B.ry * k, 2.2, 0, TAU);
        c.fill();
      });
    }
  }
  function belt(c, R, k, col, h = 8) {
    const B = R.body;
    flat(c, rrPts(B.x - B.rx * 1.2, B.y + B.ry * k, B.rx * 2.4, h, 3), col);
  }
  function boots(c, R, M) {
    const G = R.legs;
    [-1, 1].forEach((s) => paint(c, rrPts(s * G.dx - G.rx, G.y + G.ry * 0.1, G.rx * 2, 10, 4), M, { th: 2 }));
  }
  function star(c, x, y, r, M) {
    paint(c, starPts(x, y, r, r * 0.45, 0), M, { th: 1.5 });
  }
  var WORLD_OUTFIT_ART = {
    // ================= пустыня =================
    explorer: {
      body: C.khaki,
      legs: C.sand,
      sleeve: C.khaki,
      prop: "scroll",
      deco(c, R) {
        const B = R.body;
        flat(c, [[B.x - B.rx * 0.55, B.y - B.ry], [B.x + B.rx * 0.55, B.y - B.ry], [B.x, B.y - B.ry * 0.1]], "#F0444E");
        flat(c, [[B.x - B.rx * 0.2, B.y - B.ry], [B.x + B.rx * 0.2, B.y - B.ry], [B.x, B.y - B.ry * 0.55]], "#FF8C92", 0.7);
        [-1, 1].forEach((s) => {
          flat(c, rrPts(B.x + s * B.rx * 0.55 - 9, B.y + B.ry * 0.05, 18, 15, 3), "#A87C34", 0.55);
          flat(c, rrPts(B.x + s * B.rx * 0.55 - 9, B.y + B.ry * 0.05, 18, 5, 2), "#A87C34", 0.9);
        });
        belt(c, R, 0.62, "#7A5320");
      },
      // Пробковый шлем: широкие поля, купол, лента с лапкой.
      head(c, R, hy) {
        const y0 = hatY(hy) + 8;
        const rx = R.head.rx;
        paint(c, ellPts(0, y0 + 6, rx * 1.22, 13), C.cream, { th: 3 });
        dome(c, y0 + 4, rx * 0.8, R.head.ry * 0.8, C.cream);
        flat(c, rrPts(-rx * 0.8, y0 - 8, rx * 1.6, 10, 3), "#8E6428");
        paint(c, ellPts(0, y0 - R.head.ry * 0.78, 6, 4), C.cream, { th: 1 });
        paw(c, -rx * 0.4, y0 - 3, 5.5, "#FFF1D2");
      },
      leaf(R, hy) {
        return [R.head.rx * 0.62, hatY(hy) - 2, 0.55];
      }
    },
    cowboy: {
      body: C.red,
      legs: C.denim,
      sleeve: C.red,
      deco(c, R) {
        const B = R.body;
        c.strokeStyle = "rgba(120,10,30,.35)";
        c.lineWidth = 3;
        for (let k = -1; k <= 1; k += 0.4) {
          c.beginPath();
          c.moveTo(B.x + B.rx * k, B.y - B.ry);
          c.lineTo(B.x + B.rx * k, B.y + B.ry);
          c.moveTo(B.x - B.rx * 1.2, B.y + B.ry * k);
          c.lineTo(B.x + B.rx * 1.2, B.y + B.ry * k);
          c.stroke();
        }
        flat(c, rrPts(B.x - B.rx * 1.2, B.y - B.ry, B.rx * 0.78, B.ry * 2, 6), "#9A5A2E");
        flat(c, rrPts(B.x + B.rx * 0.42, B.y - B.ry, B.rx * 0.78, B.ry * 2, 6), "#9A5A2E");
        star(c, B.x - B.rx * 0.62, B.y - B.ry * 0.25, 8, C.gold);
        belt(c, R, 0.6, "#5E3414");
        flat(c, rrPts(B.x - 7, B.y + B.ry * 0.58, 14, 11, 3), "#FFC93A");
      },
      front(c, R) {
        neckerchief(c, R, "#2F7BE8", "#FFFFFF");
      },
      // Шляпа: поля загнуты вверх по краям, тулья с вмятиной.
      head(c, R, hy) {
        const y0 = hatY(hy) + 6;
        const rx = R.head.rx;
        paint(c, smooth([
          [-rx * 1.35, y0 - 14],
          [-rx * 0.9, y0 + 4],
          [0, y0 + 10],
          [rx * 0.9, y0 + 4],
          [rx * 1.35, y0 - 14],
          [rx * 1.05, y0 - 2],
          [0, y0 - 2],
          [-rx * 1.05, y0 - 2]
        ], 7), C.leather, { th: 3 });
        paint(c, smooth([[-rx * 0.62, y0], [-rx * 0.6, y0 - 30], [-rx * 0.3, y0 - 38], [0, y0 - 30], [rx * 0.3, y0 - 38], [rx * 0.6, y0 - 30], [rx * 0.62, y0]], 7), C.leather);
        flat(c, rrPts(-rx * 0.62, y0 - 10, rx * 1.24, 8, 2), "#5E3414");
        paw(c, 0, y0 - 20, 6, "#FFE0B8");
      },
      leaf(R, hy) {
        return [R.head.rx * 0.5, hatY(hy) - 4, 0.5];
      },
      // Лассо: петля верёвки.
      propDraw(c, x, y) {
        const rope = m("#E2B86C", "#FFF0C0", "#9A7230");
        tube(c, ellPts(x + 6, y - 26, 16, 12, -0.3, 40), 4, rope, true);
        tube(c, [[x, y + 4], [x - 4, y + 22], [x - 18, y + 34]], 4, rope);
      }
    },
    racer: {
      body: C.suit,
      legs: C.suit,
      sleeve: C.red,
      glove: m("#2A2D3A", "#565B70", "#111219"),
      deco(c, R) {
        const B = R.body;
        flat(c, rrPts(B.x - 9, B.y - B.ry, 18, B.ry * 2, 3), "#F0444E");
        paint(c, ellPts(B.x + B.rx * 0.55, B.y - B.ry * 0.25, 11, 11), C.cream, { th: 1, nogloss: true });
        c.fillStyle = "#0B2E33";
        c.font = "bold 14px sans-serif";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText("7", B.x + B.rx * 0.55, B.y - B.ry * 0.23);
        for (let i = 0; i < 12; i++) {
          c.fillStyle = i % 2 ? "#0B2E33" : "#FFFFFF";
          c.fillRect(B.x - B.rx * 1.2 + i * 9, B.y + B.ry * 0.5, 9, 5);
          c.fillStyle = i % 2 ? "#FFFFFF" : "#0B2E33";
          c.fillRect(B.x - B.rx * 1.2 + i * 9, B.y + B.ry * 0.5 + 5, 9, 5);
        }
      },
      feet(c, R) {
        boots(c, R, MT.boot);
      },
      // Открытый шлем с белой полосой и очки на лбу.
      head(c, R, hy) {
        cap(c, R, hy, hy - R.head.ry * 0.38, C.red);
        c.save();
        c.clip(pathOf(headPts(hy)));
        flat(c, rrPts(-8, hy - R.head.ry - 10, 16, R.head.ry * 0.7, 4), "#FFFFFF", 0.9);
        c.restore();
        goggles(c, R, hy, hy - R.head.ry * 0.45, m("#7FE9FF", "#E2FBFF", "#2BAFD6"));
      },
      leaf(R, hy) {
        return [R.head.rx * 0.7, hatY(hy) - 2, 0.7];
      },
      // Клетчатый флажок.
      propDraw(c, x, y) {
        tube(c, [[x, y + 8], [x + 4, y - 52]], 4, MT.grey);
        for (let r = 0; r < 3; r++) {
          for (let q = 0; q < 4; q++) {
            c.fillStyle = (r + q) % 2 ? "#0B2E33" : "#FFFFFF";
            c.fillRect(x + 6 + q * 8, y - 52 + r * 8 + Math.sin(q) * 2, 8, 8);
          }
        }
      }
    },
    sandboarder: {
      body: C.yellow,
      legs: C.teal,
      sleeve: C.yellow,
      // Доска для песка за спиной.
      back(c) {
        c.save();
        c.translate(-60, -66);
        c.rotate(-0.3);
        paint(c, rrPts(-15, -58, 30, 116, 15), C.orange, { th: 3 });
        flat(c, rrPts(-4, -50, 8, 100, 4), "#FFFFFF", 0.7);
        c.restore();
      },
      deco(c, R) {
        const B = R.body;
        paint(c, ellPts(B.x, B.y - B.ry * 0.15, 10, 10), C.orange, { th: 1, nogloss: true });
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * TAU;
          flat(c, capPts(B.x + Math.cos(a) * 13, B.y - B.ry * 0.15 + Math.sin(a) * 13, B.x + Math.cos(a) * 18, B.y - B.ry * 0.15 + Math.sin(a) * 18, 2), "#FF8A2E");
        }
      },
      // Кепка козырьком назад и солнечные очки на ней.
      head(c, R, hy) {
        const y0 = hatY(hy) + 12;
        cap(c, R, hy, y0, C.green);
        paint(c, smooth([[R.head.rx * 0.3, y0 - 6], [R.head.rx * 1.25, y0 - 2], [R.head.rx * 1.2, y0 + 7], [R.head.rx * 0.3, y0 + 4]], 5), C.green, { th: 2 });
        goggles(c, R, hy, y0 - 14, m("#2A2D3A", "#565B70", "#111219"), "#1E6B30");
      },
      leaf(R, hy) {
        return [-R.head.rx * 0.6, hatY(hy) - 2, -0.6];
      }
    },
    tourist: {
      body: C.teal,
      legs: C.khaki,
      sleeve: C.teal,
      deco(c, R) {
        const B = R.body;
        [[-0.6, -0.4], [0.5, -0.6], [-0.2, 0.3], [0.6, 0.4], [0.1, -0.2]].forEach(([x, y], i) => {
          const cx = B.x + B.rx * x;
          const cy = B.y + B.ry * y;
          c.fillStyle = i % 2 ? "#FFC93A" : "#FF7FB0";
          for (let k = 0; k < 5; k++) {
            const a = k / 5 * TAU;
            c.beginPath();
            c.arc(cx + Math.cos(a) * 4, cy + Math.sin(a) * 4, 3.4, 0, TAU);
            c.fill();
          }
          c.fillStyle = "#FFFFFF";
          c.beginPath();
          c.arc(cx, cy, 2.2, 0, TAU);
          c.fill();
        });
      },
      // Фотоаппарат на ремешке.
      front(c, R) {
        const B = R.body;
        c.strokeStyle = "#2A2D3A";
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(-B.rx * 0.5, B.y - B.ry);
        c.lineTo(-8, B.y - 4);
        c.moveTo(B.rx * 0.5, B.y - B.ry);
        c.lineTo(8, B.y - 4);
        c.stroke();
        paint(c, rrPts(-16, B.y - 10, 32, 22, 5), MT.black, { th: 2 });
        paint(c, ellPts(0, B.y + 1, 7, 7), MT.grey, { th: 1 });
        flat(c, ellPts(0, B.y + 1, 4, 4), "#7FE9FF");
      },
      // Соломенная панама с лентой.
      head(c, R, hy) {
        const y0 = hatY(hy) + 8;
        const rx = R.head.rx;
        paint(c, ellPts(0, y0 + 6, rx * 1.28, 14), C.straw, { th: 3 });
        dome(c, y0 + 4, rx * 0.74, R.head.ry * 0.66, C.straw);
        flat(c, rrPts(-rx * 0.74, y0 - 8, rx * 1.48, 9, 3), "#FF7FB0");
      },
      leaf(R, hy) {
        return [R.head.rx * 0.55, hatY(hy) - 4, 0.5];
      },
      // Стакан лимонада с трубочкой.
      propDraw(c, x, y) {
        paint(c, [[x - 9, y - 30], [x + 9, y - 30], [x + 7, y], [x - 7, y]], m("#FFE27A", "#FFF6C8", "#C9961E"), { th: 2 });
        flat(c, rrPts(x - 9, y - 32, 18, 5, 2), "#FFFFFF", 0.8);
        tube(c, [[x + 2, y - 30], [x + 6, y - 46], [x + 14, y - 50]], 3, C.pink);
      }
    },
    // ================= мороз =================
    skier: {
      body: C.red,
      legs: C.blue,
      sleeve: C.red,
      glove: C.blue,
      deco(c, R) {
        const B = R.body;
        c.strokeStyle = "rgba(120,10,30,.35)";
        c.lineWidth = 2.5;
        [-0.35, 0.15, 0.62].forEach((k) => {
          c.beginPath();
          c.moveTo(B.x - B.rx * 1.2, B.y + B.ry * k);
          c.quadraticCurveTo(B.x, B.y + B.ry * k + 5, B.x + B.rx * 1.2, B.y + B.ry * k);
          c.stroke();
        });
        flat(c, rrPts(B.x - 2.5, B.y - B.ry, 5, B.ry * 2, 2), "#FFFFFF", 0.8);
      },
      // Шарф в мятную полоску со свисающим концом.
      front(c, R) {
        const B = R.body;
        const y = B.y - B.ry + 4;
        paint(c, rrPts(-B.rx * 0.95, y - 8, B.rx * 1.9, 16, 8), MT.mint, { th: 2 });
        paint(c, smooth([[B.rx * 0.2, y + 2], [B.rx * 0.55, y + 4], [B.rx * 0.62, y + 34], [B.rx * 0.28, y + 36]], 4), MT.mint, { th: 2 });
        c.fillStyle = "#FFFFFF";
        [-0.6, -0.1, 0.4].forEach((k) => c.fillRect(B.rx * k, y - 7, 7, 14));
        c.fillRect(B.rx * 0.3, y + 18, B.rx * 0.3, 5);
      },
      // Вязаная шапка с помпоном и очками на отвороте.
      head(c, R, hy) {
        const Hd = R.head;
        const top = hy - Hd.ry;
        const cuff = hatY(hy) + 16;
        cap(c, R, hy, cuff, C.blue, C.ice);
        c.save();
        c.clip(pathOf(headPts(hy)));
        c.strokeStyle = "rgba(15,45,110,.35)";
        c.lineWidth = 3;
        for (let x = -Hd.rx; x <= Hd.rx; x += 11) {
          c.beginPath();
          c.moveTo(x, top - 10);
          c.lineTo(x, cuff - 14);
          c.stroke();
        }
        c.restore();
        goggles(c, R, hy, cuff - 6, C.goggle);
        paint(c, ellPts(0, top - 14, 15, 14), C.ice, { th: 2 });
      },
      leaf(R, hy) {
        return [-R.head.rx * 0.72, hatY(hy) - 4, -0.7];
      }
    },
    polar: {
      body: C.orange,
      legs: C.navy,
      sleeve: C.orange,
      glove: C.navy,
      deco(c, R) {
        const B = R.body;
        flat(c, rrPts(B.x - B.rx * 1.2, B.y + B.ry * 0.05, B.rx * 2.4, 7, 2), "#E6F0F8", 0.9);
        [-1, 1].forEach((s) => flat(c, rrPts(B.x + s * B.rx * 0.5 - 9, B.y + B.ry * 0.35, 18, 13, 3), "#C2560E", 0.6));
        flat(c, rrPts(B.x - 2, B.y - B.ry, 4, B.ry * 2, 2), "#C2560E", 0.8);
      },
      feet(c, R) {
        boots(c, R, C.brownFur);
      },
      // Капюшон с меховой опушкой вокруг лица (уши спрятаны).
      head(c, R, hy) {
        const Hd = R.head;
        dome(c, hy - Hd.ry * 0.15, Hd.rx * 1.08, Hd.ry * 1.12, C.orange, 3);
        const fur = m("#FFF6E8", "#FFFFFF", "#D8C4A8");
        for (let i = 0; i <= 16; i++) {
          const a = Math.PI * (1.02 + i / 16 * 0.96);
          const x = Math.cos(a) * Hd.rx * 0.98;
          const y = hy - 4 + Math.sin(a) * Hd.ry * 0.86;
          paint(c, ellPts(x, y, 9, 8), fur, { th: 1, nogloss: true });
        }
      },
      leaf(R, hy) {
        return [R.head.rx * 0.2, hy - R.head.ry * 1.18, 0.3];
      }
    },
    hockey: {
      body: C.blue,
      legs: C.navy,
      sleeve: C.blue,
      glove: m("#2A2D3A", "#565B70", "#111219"),
      deco(c, R) {
        const B = R.body;
        [-0.65, 0.35].forEach((k) => flat(c, rrPts(B.x - B.rx * 1.2, B.y + B.ry * k, B.rx * 2.4, 7, 2), "#FFFFFF", 0.9));
        c.fillStyle = "#FFFFFF";
        c.font = "bold 20px sans-serif";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText("9", B.x, B.y - B.ry * 0.1);
      },
      feet(c, R) {
        const G = R.legs;
        [-1, 1].forEach((s) => {
          paint(c, rrPts(s * G.dx - G.rx, G.y + G.ry * 0.05, G.rx * 2, 10, 4), MT.black, { th: 2 });
          flat(c, rrPts(s * G.dx - G.rx + 2, G.y + G.ry * 0.05 + 12, G.rx * 2 - 4, 3, 1.5), "#C9D3DE");
        });
      },
      // Шлем-купол с полосой.
      head(c, R, hy) {
        cap(c, R, hy, hy - R.head.ry * 0.42, C.blue);
        c.save();
        c.clip(pathOf(headPts(hy)));
        flat(c, rrPts(-R.head.rx - 4, hy - R.head.ry * 0.52, R.head.rx * 2 + 8, 7, 2), "#FFFFFF", 0.9);
        c.restore();
      },
      leaf(R, hy) {
        return [R.head.rx * 0.62, hatY(hy) - 4, 0.6];
      },
      // Клюшка и шайба.
      propDraw(c, x, y) {
        tube(c, [[x - 2, y - 40], [x + 6, y + 30]], 5, C.wood);
        tube(c, [[x + 6, y + 30], [x + 26, y + 34]], 7, MT.black);
        paint(c, ellPts(x + 38, y + 36, 8, 4), MT.black, { th: 2 });
      }
    },
    snowman: {
      body: C.snow,
      legs: C.snow,
      sleeve: C.snow,
      glove: C.leather,
      deco(c, R) {
        const B = R.body;
        [-0.5, 0, 0.5].forEach((k) => {
          c.fillStyle = "#2A2D3A";
          c.beginPath();
          c.arc(B.x, B.y + B.ry * k, 4.5, 0, TAU);
          c.fill();
        });
      },
      front(c, R) {
        const B = R.body;
        const y = B.y - B.ry + 4;
        paint(c, rrPts(-B.rx * 0.95, y - 8, B.rx * 1.9, 15, 7), C.red, { th: 2 });
        paint(c, smooth([[-B.rx * 0.55, y + 2], [-B.rx * 0.25, y + 4], [-B.rx * 0.3, y + 32], [-B.rx * 0.62, y + 30]], 4), C.red, { th: 2 });
      },
      // Ведёрко вместо шляпы.
      head(c, _R, hy) {
        const y0 = hatY(hy) + 6;
        c.save();
        c.translate(0, y0);
        c.rotate(-0.12);
        paint(c, [[-34, 4], [34, 4], [26, -40], [-26, -40]], m("#2F8CFF", "#8CC0FF", "#1A55C4"), { th: 3 });
        flat(c, rrPts(-36, -2, 72, 8, 3), "#1A55C4");
        c.strokeStyle = "#9AA8B8";
        c.lineWidth = 3;
        c.beginPath();
        c.arc(0, -10, 34, Math.PI * 1.1, Math.PI * 1.9);
        c.stroke();
        c.restore();
      },
      leaf(R, hy) {
        return [R.head.rx * 0.62, hatY(hy) - 2, 0.6];
      }
    },
    fisher: {
      body: C.green,
      legs: C.navy,
      sleeve: C.green,
      glove: C.red,
      deco(c, R) {
        const B = R.body;
        flat(c, rrPts(B.x - B.rx * 1.2, B.y - B.ry, B.rx * 2.4, B.ry * 0.55, 4), "#FFF3DA", 0.95);
        c.strokeStyle = "#E8384F";
        c.lineWidth = 2.5;
        for (let x = -B.rx; x <= B.rx; x += 12) {
          c.beginPath();
          c.moveTo(B.x + x - 4, B.y - B.ry + 12);
          c.lineTo(B.x + x, B.y - B.ry + 6);
          c.lineTo(B.x + x + 4, B.y - B.ry + 12);
          c.stroke();
        }
      },
      feet(c, R) {
        boots(c, R, MT.boot);
      },
      // Шапка-ушанка: мех по краю и опущенные «уши».
      head(c, R, hy) {
        const Hd = R.head;
        const cuff = hatY(hy) + 18;
        cap(c, R, hy, cuff, C.leather, C.brownFur);
        [-1, 1].forEach((s) => paint(c, rrPts(s * (Hd.rx * 0.86) - 12, cuff - 8, 24, 40, 10), C.brownFur, { th: 2 }));
        paint(c, ellPts(0, hy - Hd.ry - 4, 11, 7), C.brownFur, { th: 1 });
      },
      leaf(R, hy) {
        return [R.head.rx * 0.55, hatY(hy) - 4, 0.5];
      },
      // Удочка с рыбкой.
      propDraw(c, x, y, state) {
        tube(c, [[x - 2, y + 10], [x + 30, y - 62]], 4, C.wood);
        c.strokeStyle = "rgba(40,40,60,.6)";
        c.lineWidth = 1.4;
        c.beginPath();
        c.moveTo(x + 30, y - 62);
        c.lineTo(x + 40, y - 20);
        c.stroke();
        const fy = state === "saved" ? y - 30 : y - 16;
        paint(c, ellPts(x + 40, fy, 9, 5), m("#FF8A3D", "#FFC08A", "#C2560E"), { th: 1 });
        flat(c, [[x + 48, fy], [x + 55, fy - 5], [x + 55, fy + 5]], "#FF8A3D");
      }
    },
    // ================= джунгли =================
    ranger: {
      body: C.olive2,
      legs: C.khaki,
      sleeve: C.olive2,
      deco(c, R) {
        const B = R.body;
        flat(c, rrPts(B.x - B.rx * 1.2, B.y - B.ry, B.rx * 0.75, B.ry * 2, 6), "#456522");
        flat(c, rrPts(B.x + B.rx * 0.45, B.y - B.ry, B.rx * 0.75, B.ry * 2, 6), "#456522");
        c.strokeStyle = "#5A3518";
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(B.x - B.rx * 0.5, B.y - B.ry);
        c.lineTo(B.x + 2, B.y - B.ry * 0.05);
        c.lineTo(B.x + B.rx * 0.5, B.y - B.ry);
        c.stroke();
      },
      // Бинокль на груди.
      front(c, R) {
        const B = R.body;
        const y = B.y - B.ry * 0.05;
        [-1, 1].forEach((s) => {
          paint(c, rrPts(s * 8 - 7, y - 8, 14, 20, 5), MT.black, { th: 2 });
          flat(c, ellPts(s * 8, y + 10, 5.5, 3), "#7CF0C4", 0.9);
        });
        paint(c, rrPts(-4, y - 4, 8, 8, 2), MT.grey, { th: 1, nogloss: true });
      },
      // Панама с загнутым полем и лентой.
      head(c, R, hy) {
        const y0 = hatY(hy) + 8;
        const rx = R.head.rx;
        paint(c, smooth([
          [-rx * 1.24, y0 + 8],
          [-rx * 0.6, y0 + 14],
          [rx * 0.6, y0 + 12],
          [rx * 1.06, y0 + 2],
          [rx * 1.12, y0 - 26],
          [rx * 0.86, y0 - 12],
          [0, y0 - 2],
          [-rx * 1, y0 - 2]
        ], 7), C.olive, { th: 3 });
        paint(c, smooth([[-rx * 0.7, y0 + 2], [-rx * 0.62, y0 - 30], [0, y0 - 40], [rx * 0.62, y0 - 30], [rx * 0.7, y0 + 2]], 7), C.olive);
        flat(c, rrPts(-rx * 0.7, y0 - 10, rx * 1.4, 9, 2), "#E2B86C");
        paw(c, rx * 0.92, y0 - 14, 5, "#FFF1D2");
      },
      leaf(R, hy) {
        return [-R.head.rx * 0.45, hatY(hy) - 2, -0.5];
      }
    },
    botanist: {
      body: C.cream,
      legs: C.khaki,
      sleeve: C.cream,
      deco(c, R) {
        const B = R.body;
        flat(c, rrPts(B.x - B.rx * 0.72, B.y - B.ry * 0.7, B.rx * 1.44, B.ry * 1.8, 8), "#3FAF5A");
        flat(c, rrPts(B.x - B.rx * 0.4, B.y + B.ry * 0.15, B.rx * 0.8, B.ry * 0.5, 4), "#22743A", 0.7);
        c.strokeStyle = "#22743A";
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(B.x - B.rx * 0.72, B.y - B.ry * 0.6);
        c.lineTo(B.x - B.rx * 0.3, B.y - B.ry);
        c.moveTo(B.x + B.rx * 0.72, B.y - B.ry * 0.6);
        c.lineTo(B.x + B.rx * 0.3, B.y - B.ry);
        c.stroke();
      },
      // Соломенная шляпа с цветком.
      head(c, R, hy) {
        const y0 = hatY(hy) + 8;
        const rx = R.head.rx;
        paint(c, ellPts(0, y0 + 6, rx * 1.3, 14), C.straw, { th: 3 });
        dome(c, y0 + 4, rx * 0.72, R.head.ry * 0.62, C.straw);
        flat(c, rrPts(-rx * 0.72, y0 - 8, rx * 1.44, 8, 3), "#3FAF5A");
        const fx = -rx * 0.5;
        const fy = y0 - 10;
        c.fillStyle = "#FF7FB0";
        for (let k = 0; k < 5; k++) {
          const a = k / 5 * TAU;
          c.beginPath();
          c.arc(fx + Math.cos(a) * 6, fy + Math.sin(a) * 6, 5, 0, TAU);
          c.fill();
        }
        c.fillStyle = "#FFE27A";
        c.beginPath();
        c.arc(fx, fy, 3.6, 0, TAU);
        c.fill();
      },
      leaf(R, hy) {
        return [R.head.rx * 0.5, hatY(hy) - 4, 0.5];
      },
      // Лейка.
      propDraw(c, x, y, state) {
        const can = m("#2F8CFF", "#8CC0FF", "#1A55C4");
        paint(c, rrPts(x - 12, y - 28, 24, 26, 6), can, { th: 2 });
        tube(c, [[x + 10, y - 16], [x + 26, y - 32]], 5, can);
        tube(c, ellPts(x, y - 32, 9, 7, 0, 30), 3, can, true);
        if (state === "saved") {
          c.fillStyle = "rgba(95,214,240,.9)";
          [0, 1, 2].forEach((i) => {
            c.beginPath();
            c.arc(x + 30 + i * 4, y - 30 + i * 8, 2.4, 0, TAU);
            c.fill();
          });
        }
      }
    },
    pilot: {
      body: C.leather,
      legs: C.khaki,
      sleeve: C.leather,
      deco(c, R) {
        const B = R.body;
        flat(c, rrPts(B.x - 2, B.y - B.ry, 4, B.ry * 2, 2), "#5E3414");
        [-1, 1].forEach((s) => flat(c, rrPts(B.x + s * B.rx * 0.5 - 9, B.y + B.ry * 0.2, 18, 12, 3), "#5E3414", 0.5));
      },
      front(c, R) {
        const B = R.body;
        const y = B.y - B.ry;
        const fur = m("#FFF3DA", "#FFFFFF", "#D8BC8A");
        paint(c, rrPts(-B.rx * 0.9, y - 6, B.rx * 1.8, 14, 7), fur, { th: 1, nogloss: true });
        paint(c, smooth([[B.rx * 0.4, y + 2], [B.rx * 1.2, y - 6], [B.rx * 1.9, y + 2], [B.rx * 1.5, y + 10], [B.rx * 0.6, y + 10]], 5), C.cream, { th: 2 });
      },
      // Лётный шлем с очками на лбу и ремешками.
      head(c, R, hy) {
        const Hd = R.head;
        cap(c, R, hy, hatY(hy) + 22, C.leather);
        [-1, 1].forEach((s) => paint(c, rrPts(s * (Hd.rx * 0.84) - 11, hatY(hy) + 8, 22, 34, 9), C.leather, { th: 2 }));
        goggles(c, R, hy, hatY(hy) + 14, C.goggle, "#5E3414");
      },
      leaf(R, hy) {
        return [R.head.rx * 0.4, hy - R.head.ry * 1.1, 0.4];
      }
    },
    scout: {
      body: C.khaki,
      legs: C.olive,
      sleeve: C.khaki,
      deco(c, R) {
        const B = R.body;
        [[-0.55, -0.2, "#FF7FB0"], [-0.55, 0.3, "#2F8CFF"], [0.55, -0.2, "#FFC93A"], [0.55, 0.3, "#3BDDB0"]].forEach(([x, y, col]) => {
          c.fillStyle = "#A87C34";
          c.beginPath();
          c.arc(B.x + B.rx * x, B.y + B.ry * y, 7, 0, TAU);
          c.fill();
          c.fillStyle = col;
          c.beginPath();
          c.arc(B.x + B.rx * x, B.y + B.ry * y, 5, 0, TAU);
          c.fill();
        });
        belt(c, R, 0.62, "#456522");
      },
      front(c, R) {
        neckerchief(c, R, "#FFC93A");
      },
      // Кепка с козырьком вперёд и лапкой.
      head(c, R, hy) {
        const y0 = hatY(hy) + 14;
        cap(c, R, hy, y0, C.olive);
        paint(c, smooth([[-R.head.rx * 0.7, y0 - 3], [R.head.rx * 0.7, y0 - 3], [R.head.rx * 0.8, y0 + 8], [0, y0 + 13], [-R.head.rx * 0.8, y0 + 8]], 5), C.olive, { th: 2 });
        paw(c, 0, y0 - 18, 7, "#FFE27A");
      },
      leaf(R, hy) {
        return [R.head.rx * 0.7, hatY(hy) - 2, 0.7];
      },
      // Компас.
      propDraw(c, x, y) {
        paint(c, ellPts(x + 4, y - 16, 14, 14), C.gold, { th: 2 });
        flat(c, ellPts(x + 4, y - 16, 10, 10), "#FFF3DA");
        flat(c, [[x + 4, y - 25], [x + 7, y - 16], [x + 4, y - 7], [x + 1, y - 16]], "#E8384F");
      }
    },
    bugcatcher: {
      body: C.yellow,
      legs: C.green,
      sleeve: C.yellow,
      deco(c, R) {
        const B = R.body;
        [-0.55, -0.05, 0.45].forEach((k) => flat(c, rrPts(B.x - B.rx * 1.2, B.y + B.ry * k, B.rx * 2.4, 8, 2), "#3FAF5A", 0.85));
      },
      // Баночка со светлячком на поясе.
      front(c, R) {
        const B = R.body;
        const x = -B.rx * 0.7;
        const y = B.y + B.ry * 0.35;
        c.save();
        c.globalAlpha = 0.55;
        paint(c, rrPts(x - 9, y - 10, 18, 20, 5), m("#CFF6FF", "#FFFFFF", "#7AB6CC"), { th: 1 });
        c.restore();
        flat(c, rrPts(x - 10, y - 13, 20, 5, 2), "#B97E0C");
        sparkle(c, x, y, 5, "#FFF07A");
      },
      // Панамка с антеннками-пружинками.
      head(c, R, hy) {
        const y0 = hatY(hy) + 10;
        const rx = R.head.rx;
        paint(c, ellPts(0, y0 + 6, rx * 1.15, 11), C.green, { th: 3 });
        dome(c, y0 + 4, rx * 0.76, R.head.ry * 0.66, C.green);
        [-1, 1].forEach((s) => {
          tube(c, [[s * 16, y0 - 28], [s * 24, y0 - 46], [s * 30, y0 - 54]], 3, MT.black);
          paint(c, ellPts(s * 31, y0 - 57, 6, 6), C.red, { th: 1 });
        });
      },
      leaf(R, hy) {
        return [R.head.rx * 0.62, hatY(hy), 0.6];
      },
      // Сачок.
      propDraw(c, x, y) {
        tube(c, [[x - 4, y + 16], [x + 14, y - 46]], 4, C.wood);
        tube(c, ellPts(x + 18, y - 62, 15, 11, 0.3, 40), 3, MT.grey, true);
        c.save();
        c.globalAlpha = 0.5;
        flat(c, smooth([[x + 4, y - 64], [x + 32, y - 58], [x + 26, y - 34], [x + 16, y - 30]], 5), "#FFFFFF");
        c.restore();
      }
    },
    // ================= космос =================
    cadet: {
      body: C.suit,
      legs: C.suit,
      sleeve: C.suit,
      glove: C.lilac,
      // Маленькие баллоны с воздухом за плечами.
      back(c, R) {
        const B = R.body;
        [-1, 1].forEach((s) => paint(c, rrPts(s * B.rx * 0.78 - 9, B.y - B.ry * 1.45, 18, B.ry * 0.9, 8), C.tank));
      },
      deco(c, R) {
        const B = R.body;
        flat(c, rrPts(B.x - B.rx * 1.2, B.y - B.ry, B.rx * 2.4, B.ry * 0.5, 4), "#9C7BFF");
        star(c, B.x, B.y - B.ry * 0.05, 13, C.gold);
        paw(c, B.x, B.y - B.ry * 0.02, 5, "#5E43C2");
        belt(c, R, 0.55, "#5E43C2");
      },
      feet(c, R) {
        boots(c, R, C.lilac);
      },
      // Ободок-гарнитура с антенной-звёздочкой и поднятый на лоб визор.
      head(c, R, hy) {
        const Hd = R.head;
        const vy = hy - Hd.ry * 0.5;
        const half = sqHalf(Hd.rx, Hd.e, (vy - hy) / Hd.ry) + 2;
        c.save();
        c.globalAlpha = 0.75;
        paint(c, rrPts(-half, vy - 11, half * 2, 20, 9), C.visor, { th: 2 });
        c.restore();
        c.strokeStyle = "rgba(255,255,255,.9)";
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(-half + 12, vy - 5);
        c.lineTo(-half + 30, vy - 5);
        c.stroke();
        const ex = Hd.rx * 0.96;
        const ey = hy + 6;
        paint(c, ellPts(ex, ey, 10, 13), C.lilac, { th: 2 });
        tube(c, [[ex - 2, ey + 10], [ex - 14, ey + 26], [ex - 34, ey + 30]], 3.5, MT.grey);
        paint(c, ellPts(ex - 36, ey + 30, 5, 4), MT.black, { th: 1 });
        tube(c, [[ex - 2, ey - 12], [ex + 6, hy - Hd.ry - 14]], 3, MT.grey);
        star(c, ex + 7, hy - Hd.ry - 20, 10, C.gold);
        sparkle(c, ex + 22, hy - Hd.ry - 30, 4, "#FFFFFF");
      }
    },
    alien: {
      body: C.lime,
      legs: C.lime,
      sleeve: C.lime,
      glove: C.silver,
      deco(c, R) {
        const B = R.body;
        belt(c, R, 0.45, "#C3CCD8", 10);
        c.strokeStyle = "rgba(70,110,20,.55)";
        c.lineWidth = 2.5;
        [-0.5, 0.5].forEach((k) => {
          c.beginPath();
          for (let a = 0; a < TAU * 1.5; a += 0.3) {
            c.lineTo(B.x + B.rx * k + Math.cos(a) * a * 1.4, B.y - B.ry * 0.3 + Math.sin(a) * a * 1.4);
          }
          c.stroke();
        });
      },
      feet(c, R) {
        boots(c, R, C.silver);
      },
      // Ободок с антеннами-шариками (светятся).
      head(c, R, hy) {
        const Hd = R.head;
        const by = hy - Hd.ry * 0.78;
        const half = sqHalf(Hd.rx, Hd.e, (by - hy) / Hd.ry) + 2;
        paint(c, rrPts(-half, by - 5, half * 2, 10, 5), C.silver, { th: 2 });
        [-1, 1].forEach((s) => {
          tube(c, [[s * 26, by - 2], [s * 34, by - 30], [s * 44, by - 46]], 3.5, C.silver);
          c.save();
          c.globalAlpha = 0.35;
          flat(c, ellPts(s * 45, by - 50, 14, 14), "#FF7FD0");
          c.restore();
          paint(c, ellPts(s * 45, by - 50, 8, 8), C.pink, { th: 1 });
        });
      },
      leaf(R, hy) {
        return [0, hy - R.head.ry * 1.06, 0];
      }
    },
    robot: {
      body: C.silver,
      legs: C.silver,
      sleeve: C.silver,
      glove: m("#9AA8B8", "#C9D3DE", "#66768A"),
      deco(c, R) {
        const B = R.body;
        paint(c, rrPts(B.x - B.rx * 0.6, B.y - B.ry * 0.7, B.rx * 1.2, B.ry * 1.1, 6), m("#2A3A5A", "#4A5A80", "#141E30"), { th: 1, nogloss: true });
        [[-0.35, "#FF4D5E"], [0, "#FFC93A"], [0.35, "#3BDDB0"]].forEach(([k, col]) => {
          c.fillStyle = col;
          c.beginPath();
          c.arc(B.x + B.rx * k, B.y - B.ry * 0.4, 4.2, 0, TAU);
          c.fill();
        });
        flat(c, rrPts(B.x - B.rx * 0.45, B.y - B.ry * 0.05, B.rx * 0.9, 6, 3), "#7FE9FF");
        c.fillStyle = "#7E8A9C";
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
          c.beginPath();
          c.arc(B.x + sx * B.rx * 0.85, B.y + sy * B.ry * 0.6, 3, 0, TAU);
          c.fill();
        });
      },
      feet(c, R) {
        boots(c, R, m("#7E8A9C", "#C3CCD8", "#4A5466"));
      },
      // «Болты» на висках и антенна с лампочкой.
      head(c, R, hy) {
        const Hd = R.head;
        [-1, 1].forEach((s) => {
          paint(c, rrPts(s * (Hd.rx + 4) - 9, hy - 14, 18, 26, 6), C.silver, { th: 2 });
          flat(c, ellPts(s * (Hd.rx + 4), hy - 1, 4, 4), "#7E8A9C");
        });
        tube(c, [[26, hy - Hd.ry + 4], [30, hy - Hd.ry - 26]], 3.5, C.silver);
        c.save();
        c.globalAlpha = 0.35;
        flat(c, ellPts(31, hy - Hd.ry - 31, 12, 12), "#FF4D5E");
        c.restore();
        paint(c, ellPts(31, hy - Hd.ry - 31, 7, 7), C.red, { th: 1 });
      }
    },
    captain: {
      body: C.navy,
      legs: C.navy,
      sleeve: C.navy,
      glove: m("#F2F6FA", "#FFFFFF", "#A9B8C8"),
      deco(c, R) {
        const B = R.body;
        [-1, 1].forEach((s) => {
          [-0.5, 0, 0.5].forEach((k) => {
            c.fillStyle = "#FFC93A";
            c.beginPath();
            c.arc(B.x + s * 10, B.y + B.ry * k, 3.2, 0, TAU);
            c.fill();
          });
        });
        star(c, B.x + B.rx * 0.6, B.y - B.ry * 0.45, 8, C.gold);
        flat(c, rrPts(B.x - B.rx * 1.2, B.y + B.ry * 0.75, B.rx * 2.4, 6, 2), "#FFC93A");
      },
      back(c, R) {
        const S = R.sh;
        [-1, 1].forEach((s) => paint(c, rrPts(s * S.x - 14, S.y - 9, 28, 10, 4), C.gold, { th: 2 }));
      },
      feet(c, R) {
        boots(c, R, MT.boot);
      },
      // Фуражка с золотой лентой и звездой.
      head(c, R, hy) {
        const y0 = hatY(hy) + 10;
        const rx = R.head.rx;
        paint(c, smooth([[-rx * 0.68, y0 + 2], [-rx * 0.95, y0 - 22], [0, y0 - 34], [rx * 0.95, y0 - 22], [rx * 0.68, y0 + 2]], 7), C.navy, { th: 3 });
        flat(c, rrPts(-rx * 0.68, y0 - 8, rx * 1.36, 9, 3), "#FFC93A");
        paint(c, smooth([[-rx * 0.6, y0], [rx * 0.6, y0], [rx * 0.7, y0 + 9], [0, y0 + 14], [-rx * 0.7, y0 + 9]], 5), MT.black, { th: 2 });
        star(c, 0, y0 - 20, 9, C.gold);
      },
      leaf(R, hy) {
        return [R.head.rx * 0.72, hatY(hy) - 2, 0.7];
      }
    },
    mechanic: {
      body: C.orange,
      legs: C.orange,
      sleeve: C.orange,
      glove: MT.grey,
      deco(c, R) {
        const B = R.body;
        [-1, 1].forEach((s) => flat(c, rrPts(B.x + s * B.rx * 0.45 - 5, B.y - B.ry, 10, B.ry * 0.8, 3), "#C2560E"));
        flat(c, rrPts(B.x - B.rx * 0.45, B.y - B.ry * 0.2, B.rx * 0.9, B.ry * 0.6, 4), "#C2560E", 0.7);
        flat(c, ellPts(B.x + B.rx * 0.55, B.y + B.ry * 0.5, 6, 4), "#2A2D3A", 0.6);
        paw(c, B.x, B.y + B.ry * 0.08, 6, "#FFF3DA");
      },
      feet(c, R) {
        boots(c, R, MT.boot);
      },
      // Бандана и очки-гогглы.
      head(c, R, hy) {
        const y0 = hatY(hy) + 18;
        cap(c, R, hy, y0, m("#2F7BE8", "#86B6FF", "#1A4FA8"));
        c.save();
        c.clip(pathOf(headPts(hy)));
        c.fillStyle = "rgba(255,255,255,.8)";
        for (let x = -R.head.rx; x < R.head.rx; x += 16) {
          c.beginPath();
          c.arc(x, y0 - 18, 2.2, 0, TAU);
          c.fill();
        }
        c.restore();
        const kx = -R.head.rx * 0.95;
        paint(c, smooth([[kx, y0 - 8], [kx - 22, y0 - 2], [kx - 18, y0 + 10], [kx + 2, y0 + 2]], 5), m("#2F7BE8", "#86B6FF", "#1A4FA8"), { th: 2 });
        goggles(c, R, hy, y0 - 2, C.goggle);
      },
      leaf(R, hy) {
        return [R.head.rx * 0.45, hy - R.head.ry * 1.06, 0.4];
      },
      // Гаечный ключ.
      propDraw(c, x, y, state) {
        c.save();
        c.translate(x + 4, y - 10);
        c.rotate(state === "saved" ? -0.2 : -0.6);
        paint(c, rrPts(-4, -6, 8, 36, 3), MT.grey, { th: 2 });
        paint(c, smooth([[-11, -6], [-11, -22], [-4, -26], [-4, -16], [4, -16], [4, -26], [11, -22], [11, -6]], 3), MT.grey, { th: 2 });
        c.restore();
      }
    }
  };

  // ../../src/game/assets/heroArt.ts
  var OUTFITS = {
    ...WORLD_OUTFIT_ART,
    // ---------- вода ----------
    diver: {
      body: MT.wet,
      legs: MT.wet,
      sleeve: MT.wet,
      back(c, R) {
        const B = R.body;
        [-1, 1].forEach((s) => tube(c, [[s * B.rx * 0.45, B.y - B.ry * 0.7], [s * B.rx * 0.45, B.y + B.ry * 0.2]], 20, MT.coral));
      },
      deco(c, R) {
        const B = R.body;
        flat(c, rrPts(B.x - B.rx * 1.1, B.y - B.ry * 0.05, B.rx * 2.2, B.ry * 0.24, 4), "#0F4A50", 0.9);
        c.strokeStyle = "rgba(11,46,51,.55)";
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(B.x, B.y - B.ry);
        c.lineTo(B.x, B.y - B.ry * 0.1);
        c.stroke();
      },
      feet(c, R) {
        const G = R.legs;
        [-1, 1].forEach((s) => paint(c, smooth([
          [s * G.dx - 13, G.y - 3],
          [s * G.dx + 13, G.y - 3],
          [s * G.dx + s * 30, G.y + 12],
          [s * G.dx - 16 + s * 6, G.y + 14]
        ], 6), MT.coral, { th: 3 }));
      },
      // Маска поднята на лоб — лицо читается.
      head(c, R, hy) {
        const E = R.eye;
        const H = R.head;
        const ey = R.maskY + (hy - H.y);
        const w = Math.max((E.dx + E.rx) * 2 + 18, 86);
        const h = 22;
        const hw = sqHalf(H.rx, H.e, (ey - hy) / H.ry) + 1;
        c.fillStyle = "rgba(15,74,80,.9)";
        c.fillRect(-hw, ey - 4, hw * 2, 8);
        const frame = rrPts(-w / 2, ey - h / 2, w, h, 10);
        flat(c, frame, "#BDEFFF", 0.45);
        tube(c, frame, 7, MT.coral, true);
        c.strokeStyle = "rgba(255,255,255,.85)";
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(-w / 2 + 10, ey - h / 2 + 7);
        c.lineTo(-w / 2 + 22, ey - h / 2 + 7);
        c.stroke();
        const sx = w / 2 + 4;
        tube(c, [[sx - 8, ey + 6], [sx + 2, ey + 6], [sx + 7, ey - 14], [sx + 5, ey - 34]], 7, MT.wet);
        c.fillStyle = "#FF4D5E";
        c.beginPath();
        c.arc(sx + 5, ey - 36, 4.5, 0, TAU);
        c.fill();
      }
    },
    pirate: {
      body: MT.white,
      legs: MT.tri,
      sleeve: MT.white,
      prop: "spyglass",
      deco(c, R) {
        const B = R.body;
        c.fillStyle = "#E8384F";
        for (let k = -1; k < 1.1; k += 0.32) {
          c.fillRect(B.x - B.rx * 1.2, B.y + B.ry * k, B.rx * 2.4, 6);
        }
        flat(c, rrPts(B.x - B.rx * 1.2, B.y - B.ry, B.rx * 0.62, B.ry * 2, 6), "#3A2238");
        flat(c, rrPts(B.x + B.rx * 0.58, B.y - B.ry, B.rx * 0.62, B.ry * 2, 6), "#3A2238");
        flat(c, rrPts(B.x - B.rx * 1.1, B.y + B.ry * 0.28, B.rx * 2.2, 11, 4), "#FFB13B");
      },
      head(c, R, hy) {
        const E = R.eye;
        const ey = E.y + (hy - R.head.y);
        const y0 = hatY(hy) + 4;
        const rx = R.head.rx;
        c.strokeStyle = "#1C0E1B";
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(-rx * 0.98, ey - 16);
        c.lineTo(rx * 0.9, y0 + 8);
        c.stroke();
        paint(c, ellPts(-E.dx, ey + 1, E.rx + 6, E.ry + 4), MT.tri, { th: 0, nogloss: true });
        const hat = smooth([
          [-rx * 1.12, y0 + 2],
          [-rx * 0.5, y0 - 30],
          [0, y0 - 40],
          [rx * 0.5, y0 - 30],
          [rx * 1.12, y0 + 2],
          [rx * 0.5, y0 - 4],
          [0, y0 + 6],
          [-rx * 0.5, y0 - 4]
        ], 7);
        paint(c, hat, MT.tri);
        c.strokeStyle = "#FFC93A";
        c.lineWidth = 3;
        c.beginPath();
        qPts([-rx * 1.05, y0], [0, y0 + 10], [rx * 1.05, y0], 12).forEach(([x, y], i) => i ? c.lineTo(x, y - 4) : c.moveTo(x, y - 4));
        c.stroke();
        paw(c, 0, y0 - 16, 8, "#FFF3DA");
      },
      leaf(R, hy) {
        return [R.head.rx * 0.62, hatY(hy) - 18, 0.6];
      }
    },
    astronaut: {
      body: MT.white,
      legs: MT.white,
      sleeve: MT.white,
      glove: MT.grey,
      back(c, R) {
        const B = R.body;
        paint(c, rrPts(B.x - B.rx * 1.05, B.y - B.ry * 1.05, B.rx * 2.1, B.ry * 1.6, 14), MT.grey);
      },
      deco(c, R) {
        const B = R.body;
        flat(c, rrPts(B.x - B.rx * 0.4, B.y - B.ry * 0.5, B.rx * 0.8, B.ry * 0.55, 6), "#D4DDE6");
        [["#FF4D5E", -0.2], ["#3BDDB0", 0], ["#FFC93A", 0.2]].forEach(([col, k]) => {
          c.fillStyle = col;
          c.beginPath();
          c.arc(B.x + B.rx * k * 1.4, B.y - B.ry * 0.22, 3.6, 0, TAU);
          c.fill();
        });
        flat(c, rrPts(B.x - B.rx * 1.1, B.y + B.ry * 0.4, B.rx * 2.2, 7, 3), "#3BDDB0");
      },
      feet(c, R) {
        const G = R.legs;
        [-1, 1].forEach((s) => paint(c, rrPts(s * G.dx - G.rx, G.y + G.ry * 0.2, G.rx * 2, 9, 4), MT.grey, { th: 2 }));
      },
      // Прозрачный шлем-пузырь поверх головы.
      over(c, R, hy) {
        const H = R.head;
        const r = Math.max(H.rx, H.ry) * 1.24;
        const cy = hy + 2;
        tube(c, ellPts(0, cy + r * 0.84, r * 0.5, 7, 0, 40), 7, MT.grey, true);
        c.save();
        c.globalAlpha = 0.16;
        c.fillStyle = "#BFF2FF";
        c.beginPath();
        c.arc(0, cy, r, 0, TAU);
        c.fill();
        c.restore();
        c.lineWidth = 3.5;
        c.strokeStyle = "rgba(255,255,255,.9)";
        c.beginPath();
        c.arc(0, cy, r, 0, TAU);
        c.stroke();
        c.strokeStyle = "rgba(255,255,255,.85)";
        c.lineWidth = 6;
        c.lineCap = "round";
        c.beginPath();
        c.arc(0, cy, r - 9, Math.PI * 1.08, Math.PI * 1.38);
        c.stroke();
        c.lineWidth = 3.5;
        c.beginPath();
        c.arc(0, cy, r - 9, Math.PI * 1.46, Math.PI * 1.52);
        c.stroke();
        tube(c, [[r * 0.55, cy - r * 0.8], [r * 0.7, cy - r * 1.06]], 3, MT.grey);
        c.fillStyle = "#FF4D5E";
        c.beginPath();
        c.arc(r * 0.72, cy - r * 1.1, 5, 0, TAU);
        c.fill();
      }
    },
    agent: {
      body: MT.black,
      legs: MT.black,
      sleeve: MT.black,
      prop: "walkie",
      deco(c, R) {
        const B = R.body;
        const top = B.y - B.ry;
        flat(c, [[B.x - B.rx * 0.42, top], [B.x + B.rx * 0.42, top], [B.x, top + B.ry * 1.05]], "#FFFFFF");
        flat(c, [[B.x - 5, top + 4], [B.x + 5, top + 4], [B.x + 7, top + B.ry * 0.7], [B.x, top + B.ry * 0.9], [B.x - 7, top + B.ry * 0.7]], "#11131B");
        c.strokeStyle = "rgba(255,255,255,.22)";
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(B.x - B.rx * 0.42, top + 2);
        c.lineTo(B.x - 4, top + B.ry * 1.08);
        c.moveTo(B.x + B.rx * 0.42, top + 2);
        c.lineTo(B.x + 4, top + B.ry * 1.08);
        c.stroke();
      },
      // Тёмные очки; в панике сползают — видны глаза-«блюдца».
      head(c, R, hy, state) {
        const E = R.eye;
        const slip = state === "panic" ? 11 : 0;
        const ey = E.y + (hy - R.head.y) + slip;
        const lw = Math.max(E.rx * 2 + 16, 31);
        const lh = Math.max(E.ry * 1.7 + 8, 21);
        const half = sqHalf(R.head.rx, R.head.e, (ey - hy) / R.head.ry);
        c.strokeStyle = "#10121A";
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(-half, ey - 2);
        c.lineTo(half, ey - 2);
        c.stroke();
        [-1, 1].forEach((s) => {
          const lens = smooth([
            [s * (E.dx - lw / 2), ey - lh / 2],
            [s * (E.dx + lw / 2), ey - lh / 2],
            [s * (E.dx + lw / 2 - 2), ey + lh * 0.2],
            [s * E.dx, ey + lh / 2],
            [s * (E.dx - lw / 2 + 3), ey + lh * 0.25]
          ], 6);
          flat(c, lens, "#0E1018");
          c.save();
          c.clip(pathOf(lens));
          c.strokeStyle = "rgba(255,255,255,.35)";
          c.lineWidth = 5;
          c.beginPath();
          c.moveTo(s * E.dx - 10, ey + 8);
          c.lineTo(s * E.dx + 4, ey - 12);
          c.stroke();
          c.restore();
        });
        const ex = -R.head.rx * 0.9;
        const ey2 = hy + 10;
        c.fillStyle = "#10121A";
        c.beginPath();
        c.arc(ex, ey2, 5, 0, TAU);
        c.fill();
        c.strokeStyle = "#DCE6EE";
        c.lineWidth = 2;
        c.beginPath();
        for (let i = 0; i <= 20; i++) {
          const k = i / 20;
          c.lineTo(ex + 3 + Math.sin(k * 18) * 3, ey2 + 4 + k * 26);
        }
        c.stroke();
      }
    },
    superhero: {
      body: MT.hero,
      legs: MT.hero,
      sleeve: MT.hero,
      glove: MT.cape,
      // Плащ развевается в сторону — читается в силуэте; высокий воротник торчит из-за головы
      // (в комнате туловище часто под водой — образ узнаётся по маске и воротнику).
      back(c, R) {
        const B = R.body;
        const w = 3;
        [-1, 1].forEach((s) => paint(c, smooth([[s * 30, -56], [s * 62, -64], [s * 86, -104], [s * 70, -98], [s * 40, -84]], 6), MT.cape, { th: 3 }));
        paint(c, smooth([
          [-B.rx * 0.7, B.y - B.ry * 0.98],
          [B.rx * 0.7, B.y - B.ry * 0.98],
          [B.rx * 1.55 + w, B.y + B.ry * 0.2],
          [B.rx * 1.95 + w * 1.4, B.y + B.ry * 0.95],
          [B.rx * 0.6, B.y + B.ry * 1.2],
          [-B.rx * 0.9, B.y + B.ry * 1.15],
          [-B.rx * 1.4 - w * 0.5, B.y + B.ry * 0.55]
        ], 8), MT.cape);
      },
      // Своя эмблема: мятный щит с лапкой.
      deco(c, R) {
        const B = R.body;
        const ey = B.y - B.ry * 0.35;
        paint(c, smooth([[0, ey - 17], [17, ey - 10], [14, ey + 8], [0, ey + 18], [-14, ey + 8], [-17, ey - 10]], 5), MT.mint, { th: 2 });
        paw(c, 0, ey, 8.5, "#0B2E33");
        flat(c, rrPts(B.x - B.rx * 1.1, B.y + B.ry * 0.32, B.rx * 2.2, 9, 3), "#FFC93A");
      },
      // Маска-«очки» под глазами.
      faceUnder(c, R, hy) {
        const E = R.eye;
        const ey = E.y + (hy - R.head.y);
        const ox = E.dx + E.rx + 13;
        paint(c, smooth([
          [-ox, ey - 3],
          [-E.dx, ey - E.ry - 9],
          [0, ey - 7],
          [E.dx, ey - E.ry - 9],
          [ox, ey - 3],
          [E.dx + 4, ey + E.ry + 7],
          [0, ey + 4],
          [-E.dx - 4, ey + E.ry + 7]
        ], 6), MT.coral, { th: 2 });
      }
    },
    // ---------- лава ----------
    firefighter: {
      body: MT.fire,
      legs: MT.boot,
      sleeve: MT.fire,
      glove: MT.glove,
      prop: "hose",
      deco(c, R) {
        const B = R.body;
        [0, 0.45].forEach((k) => flat(c, rrPts(B.x - B.rx * 1.1, B.y + B.ry * k, B.rx * 2.2, 8, 2), "#FFE27A"));
        [0, 0.45].forEach((k) => flat(c, rrPts(B.x - B.rx * 1.1, B.y + B.ry * k + 3, B.rx * 2.2, 2, 1), "#FFFFFF", 0.7));
        c.fillStyle = "#2A2D3A";
        [-0.6, -0.3].forEach((k) => c.fillRect(B.x - 4, B.y + B.ry * k, 8, 5));
      },
      head(c, R, hy) {
        const y0 = hatY(hy) + 6;
        const rx = R.head.rx;
        paint(c, ellPts(0, y0 + 10, rx * 1.1, 12), MT.fire, { th: 3 });
        const dome2 = [];
        for (let i = 0; i <= 30; i++) {
          const a = Math.PI + i / 30 * Math.PI;
          dome2.push([Math.cos(a) * rx * 0.8, y0 + 8 + Math.sin(a) * R.head.ry * 0.72]);
        }
        paint(c, dome2, MT.fire);
        paint(c, capPts(0, y0 - R.head.ry * 0.62, 0, y0 + 2, 5), MT.fire, { th: 0, nogloss: true });
        flat(c, rrPts(rx * 0.5, y0 + 1, 18, 9, 3), "#2A2D3A");
        paint(c, smooth([[0, y0 - 22], [13, y0 - 16], [12, y0 + 2], [0, y0 + 9], [-12, y0 + 2], [-13, y0 - 16]], 5), MT.gold, { th: 2 });
        paw(c, 0, y0 - 8, 8, "#8A1E1A");
      },
      leaf(R, hy) {
        return [R.head.rx * 0.66, hatY(hy) + 8, 0.75];
      }
    },
    wizard: {
      body: MT.robe,
      legs: MT.robe,
      sleeve: MT.robe,
      prop: "wand",
      deco(c, R) {
        const B = R.body;
        [[-0.45, -0.4, 7], [0.4, -0.1, 6], [-0.2, 0.35, 5], [0.5, 0.55, 6], [0.05, -0.75, 4]].forEach(([x, y, r]) => sparkle(c, B.x + B.rx * x, B.y + B.ry * y, r, "#FFE27A", 0.9));
        flat(c, rrPts(B.x - B.rx * 1.1, B.y + B.ry * 0.78, B.rx * 2.2, 8, 3), "#FFC93A");
      },
      // Подол мантии до пят.
      feet(c, R) {
        const B = R.body;
        const G = R.legs;
        paint(c, smooth([
          [-B.rx * 0.85, B.y + B.ry * 0.3],
          [B.rx * 0.85, B.y + B.ry * 0.3],
          [B.rx * 1.08, G.y + G.ry * 0.55],
          [0, G.y + G.ry * 0.8],
          [-B.rx * 1.08, G.y + G.ry * 0.55]
        ], 6), MT.robe, { th: 3 });
      },
      head(c, R, hy) {
        const y0 = hatY(hy) + 4;
        const rx = R.head.rx;
        const w = 2;
        const cone = smooth([
          [-rx * 0.66, y0],
          [-rx * 0.3, y0 - 46],
          [8 + w, y0 - 80],
          [32 + w, y0 - 84],
          [14 + w * 0.6, y0 - 70],
          [rx * 0.28, y0 - 38],
          [rx * 0.66, y0]
        ], 8);
        paint(c, cone, MT.robe);
        paint(c, ellPts(0, y0 + 2, rx * 1.12, 11), MT.robe, { th: 3 });
        flat(c, rrPts(-rx * 0.64, y0 - 13, rx * 1.28, 9, 3), "#FFC93A");
        sparkle(c, -10, y0 - 34, 8, "#FFE27A");
        sparkle(c, 12, y0 - 54, 5, "#FFE27A");
        sparkle(c, 32 + w, y0 - 84, 6, "#FFE27A");
      },
      leaf(R, hy) {
        return [-R.head.rx * 0.78, hatY(hy) + 2, -0.7];
      }
    },
    detective: {
      body: MT.trench,
      legs: MT.trench,
      sleeve: MT.trench,
      prop: "magnifier",
      deco(c, R) {
        const B = R.body;
        const top = B.y - B.ry;
        flat(c, [[B.x - B.rx * 0.6, top + 2], [B.x, top + B.ry * 0.7], [B.x + B.rx * 0.6, top + 2]], "#8A5F25", 0.55);
        flat(c, [[B.x - B.rx * 0.3, top + 2], [B.x, top + B.ry * 0.5], [B.x + B.rx * 0.3, top + 2]], "#FFF3DA");
        flat(c, rrPts(B.x - B.rx * 1.1, B.y + B.ry * 0.18, B.rx * 2.2, 10, 3), "#8A5F25");
        c.fillStyle = "#5A3518";
        [[-0.3, -0.2], [0.3, -0.2], [-0.3, 0.5], [0.3, 0.5]].forEach(([x, y]) => {
          c.beginPath();
          c.arc(B.x + B.rx * x, B.y + B.ry * y, 3.4, 0, TAU);
          c.fill();
        });
      },
      head(c, R, hy) {
        const y0 = hatY(hy) + 6;
        const rx = R.head.rx;
        c.save();
        c.translate(0, y0);
        c.rotate(-0.07);
        paint(c, ellPts(0, 2, rx * 1.18, 11), MT.fedora, { th: 3 });
        paint(c, smooth([[-rx * 0.62, 2], [-rx * 0.55, -26], [-rx * 0.2, -36], [0, -30], [rx * 0.2, -36], [rx * 0.55, -26], [rx * 0.62, 2]], 6), MT.fedora);
        flat(c, rrPts(-rx * 0.62, -10, rx * 1.24, 9, 2), "#2A2130");
        c.restore();
      },
      // Листик заткнут за ленту шляпы.
      leaf(R, hy) {
        return [R.head.rx * 0.5, hatY(hy) + 2, 0.45];
      }
    },
    rockstar: {
      body: MT.tee,
      legs: MT.black,
      sleeve: MT.leather,
      hold(R) {
        return [[-R.sh.x * 0.35, R.body.y + R.body.ry * 0.2], [50, -71]];
      },
      deco(c, R) {
        const B = R.body;
        flat(c, [
          [B.x - 6, B.y - B.ry * 0.55],
          [B.x + 8, B.y - B.ry * 0.55],
          [B.x + 1, B.y - B.ry * 0.15],
          [B.x + 10, B.y - B.ry * 0.15],
          [B.x - 8, B.y + B.ry * 0.35],
          [B.x - 2, B.y - B.ry * 0.02],
          [B.x - 10, B.y - B.ry * 0.02]
        ], "#FF4D5E");
        flat(c, rrPts(B.x - B.rx * 1.2, B.y - B.ry, B.rx * 0.75, B.ry * 2, 6), "#2A2733");
        flat(c, rrPts(B.x + B.rx * 0.45, B.y - B.ry, B.rx * 0.75, B.ry * 2, 6), "#2A2733");
        c.fillStyle = "#DCE6EE";
        [[-0.75, -0.5], [-0.6, -0.1], [0.75, -0.5], [0.6, -0.1]].forEach(([x, y]) => {
          c.beginPath();
          c.arc(B.x + B.rx * x, B.y + B.ry * y, 2.6, 0, TAU);
          c.fill();
        });
      },
      // Гитара с молнией; гриф поднят, чтобы торчать над водой рядом с головой.
      front(c, R) {
        const B = R.body;
        c.save();
        c.translate(B.x + 4, B.y + B.ry * 0.25);
        c.rotate(-0.7);
        paint(c, rrPts(4, -5, 84, 10, 3), MT.brown, { th: 2 });
        paint(c, rrPts(84, -8, 18, 16, 4), MT.black, { th: 2 });
        paint(c, smooth([[-30, -20], [-6, -24], [6, -10], [8, 12], [-6, 24], [-32, 22], [-40, 0]], 6), MT.red);
        c.fillStyle = "#FFE27A";
        c.beginPath();
        c.moveTo(-26, -8);
        c.lineTo(-14, -8);
        c.lineTo(-20, 2);
        c.lineTo(-10, 2);
        c.lineTo(-28, 16);
        c.lineTo(-22, 5);
        c.lineTo(-30, 5);
        c.fill();
        c.strokeStyle = "rgba(255,255,255,.75)";
        c.lineWidth = 1;
        for (let k = -3; k <= 3; k += 2) {
          c.beginPath();
          c.moveTo(-4, k);
          c.lineTo(96, k * 0.6);
          c.stroke();
        }
        c.restore();
      },
      // Очки-звёзды (полупрозрачные, глаза видны).
      head(c, R, hy) {
        const E = R.eye;
        const ey = E.y + (hy - R.head.y);
        [-1, 1].forEach((s) => {
          const star2 = starPts(s * E.dx, ey + 1, E.ry + 9, (E.ry + 9) * 0.55, s * 0.15);
          c.lineJoin = "round";
          c.strokeStyle = "#FF5BA8";
          c.lineWidth = 4;
          c.stroke(pathOf(star2));
        });
        c.strokeStyle = "#FF5BA8";
        c.lineWidth = 3.5;
        c.beginPath();
        c.moveTo(-E.dx + 12, ey - 3);
        c.quadraticCurveTo(0, ey - 8, E.dx - 12, ey - 3);
        c.stroke();
      }
    },
    ninja: {
      body: MT.ninja,
      legs: MT.ninja,
      sleeve: MT.ninja,
      prop: "scroll",
      deco(c, R) {
        const B = R.body;
        const top = B.y - B.ry;
        c.strokeStyle = "rgba(160,170,220,.5)";
        c.lineWidth = 5;
        c.lineCap = "round";
        c.beginPath();
        c.moveTo(B.x - B.rx * 0.5, top);
        c.lineTo(B.x + B.rx * 0.25, B.y + B.ry * 0.15);
        c.moveTo(B.x + B.rx * 0.5, top);
        c.lineTo(B.x - B.rx * 0.05, B.y - B.ry * 0.2);
        c.stroke();
        paint(c, rrPts(B.x - B.rx * 1.1, B.y + B.ry * 0.14, B.rx * 2.2, Math.max(9, B.ry * 0.3), 3), MT.mint, { th: 0, nogloss: true });
      },
      front(c, R) {
        const B = R.body;
        const y = B.y + B.ry * 0.3;
        const x = B.x + B.rx * 0.45;
        paint(c, smooth([[x, y - 6], [x + 6, y - 2], [x + 3, y + 16], [x - 3, y + 15], [x - 4, y]], 5), MT.mint, { th: 1, nogloss: true });
        paint(c, ellPts(x, y, 6, 6), MT.mint, { th: 1 });
      },
      head(c, R, hy) {
        const H = R.head;
        const top = hy - H.ry;
        const E = R.eye;
        const eyT = E.y + (hy - H.y) - E.ry;
        const band = eyT - 9;
        const W = H.rx + 8;
        c.save();
        c.clip(pathOf(headPts(hy)));
        const arc = (dy) => Array.from({ length: 13 }, (_, i) => {
          const u = i / 12;
          return [lerp(W, -W, u), dy + Math.sin(u * Math.PI) * 5];
        });
        paint(c, [[-W, top - 10], [W, top - 10], [W, band - 2]].concat(arc(band - 2)), MT.ninja, { th: 0 });
        paint(c, [[-W, band - 13], [W, band - 13], [W, band]].concat(arc(band)), MT.mint, { th: 0, nogloss: true });
        c.restore();
        const kx = sqHalf(H.rx, H.e, (band - 7 - hy) / H.ry) - 2;
        const ky = band - 6;
        const f = 0.3;
        const g = 0.8;
        paint(c, smooth([[kx, ky - 4], [kx + 22, ky - 12 + f * 3], [kx + 40, ky - 10 + f * 6], [kx + 34, ky - 3 + f * 5], [kx + 18, ky - 2 + f * 2], [kx, ky + 3]], 5), MT.mint, { th: 2 });
        paint(c, smooth([[kx, ky], [kx + 20, ky + 6 + g * 2], [kx + 34, ky + 16 + g * 5], [kx + 26, ky + 19 + g * 4], [kx + 14, ky + 11 + g * 2], [kx - 1, ky + 5]], 5), MT.mint, { th: 2 });
        paint(c, ellPts(kx, ky, 7, 6.5), MT.mint, { th: 2 });
      }
    }
  };
  function hands(R, state, hy, O) {
    const S = R.sh;
    const L = R.armLen;
    if (state === "panic") {
      const y = R.cheek.y + (hy - R.head.y) + 4;
      return [[-(R.head.rx * 0.8), y], [R.head.rx * 0.8, y]];
    }
    if (state === "saved") {
      const Ls = Math.max(L, 32);
      return [[-(S.x + 26), S.y - Ls * 0.95], [S.x + 26, S.y - Ls * 0.95]];
    }
    if (O.hold) {
      return O.hold(R);
    }
    const left = [-(S.x + 9), S.y + L * 0.86];
    const right = O.prop || O.propDraw ? [S.x + 16, S.y + L * 0.2] : [S.x + 9, S.y + L * 0.86];
    return [left, right];
  }
  function drawLeaf(c, x, y, s, rot = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.scale(s, s);
    tube(c, [[0, 6], [1, -6]], 3, LEAF_STEM);
    paint(c, leafPts(0, -5, 24, 9, -0.75), LEAF_A, { th: 2 });
    paint(c, leafPts(0, -5, 19, 7.5, 0.85), LEAF_B, { th: 2 });
    c.restore();
  }
  function drawProp(c, kind, x, y, state) {
    switch (kind) {
      case "walkie":
        paint(c, rrPts(x - 9, y - 26, 18, 30, 5), MT.black, { th: 2 });
        tube(c, [[x + 4, y - 26], [x + 4, y - 42]], 3, MT.black);
        flat(c, rrPts(x - 5.5, y - 21, 11, 8, 2), "#7CF0C4");
        c.fillStyle = "#FF4D5E";
        c.beginPath();
        c.arc(x - 3, y - 6, 2.4, 0, TAU);
        c.fill();
        break;
      case "hose":
        tube(c, [[x - 2, y + 6], [x - 8, y + 30], [x - 28, y + 42], [x - 58, y + 52]], 8, m("#3A3F52", "#6B7290", "#1A1D28"));
        paint(c, smooth([[x - 6, y - 4], [x + 6, y - 4], [x + 9, y - 24], [x + 4, y - 30], [x - 4, y - 30], [x - 9, y - 24]], 4), MT.gold, { th: 2 });
        if (state === "saved") {
          for (let i = 0; i < 6; i++) {
            const k = i / 6;
            c.fillStyle = `rgba(95,214,240,${1 - k * 0.7})`;
            c.beginPath();
            c.arc(x + k * 30 * Math.cos(-1.2 + i * 0.1), y - 30 - k * 40, 3.2 - k * 1.5, 0, TAU);
            c.fill();
          }
        }
        break;
      case "scroll":
        c.save();
        c.translate(x, y - 8);
        c.rotate(-0.35);
        paint(c, rrPts(-8, -20, 16, 34, 4), MT.paper, { th: 2 });
        paint(c, rrPts(-10, -24, 20, 7, 3), MT.brown, { th: 1, nogloss: true });
        paint(c, rrPts(-10, 11, 20, 7, 3), MT.brown, { th: 1, nogloss: true });
        flat(c, rrPts(-8, -6, 16, 5, 1), "#3BDDB0");
        c.restore();
        break;
      case "spyglass":
        c.save();
        c.translate(x, y);
        c.rotate(-0.9);
        paint(c, rrPts(-6, -6, 34, 12, 4), MT.brown, { th: 2 });
        paint(c, rrPts(24, -8, 22, 16, 4), MT.gold, { th: 2 });
        paint(c, rrPts(-14, -5, 10, 10, 3), MT.gold, { th: 1 });
        c.restore();
        break;
      case "wand":
        tube(c, [[x - 4, y + 10], [x + 10, y - 34]], 5, MT.brown);
        paint(c, starPts(x + 11, y - 42, 13, 6, 0.1), MT.gold, { th: 2 });
        sparkle(c, x + 26, y - 52, 4, "#FFF1B0");
        sparkle(c, x - 2, y - 58, 3, "#FFF1B0");
        break;
      case "magnifier": {
        tube(c, [[x - 2, y + 10], [x + 8, y - 16]], 7, MT.brown);
        const cx = x + 16;
        const cy = y - 34;
        c.save();
        c.globalAlpha = 0.4;
        c.fillStyle = "#CFF6FF";
        c.beginPath();
        c.arc(cx, cy, 16, 0, TAU);
        c.fill();
        c.restore();
        tube(c, ellPts(cx, cy, 16, 16, 0, 40), 5, MT.gold, true);
        c.strokeStyle = "rgba(255,255,255,.9)";
        c.lineWidth = 3;
        c.lineCap = "round";
        c.beginPath();
        c.arc(cx, cy, 10, Math.PI * 1.1, Math.PI * 1.45);
        c.stroke();
        break;
      }
    }
  }
  function drawFace(c, R, state, hy, eyesClosed) {
    const E = R.eye;
    const dyH = hy - R.head.y;
    const ey = E.y + dyH;
    const ink = "#0B2E33";
    const ca = state === "panic" ? Math.min(0.95, R.cheek.a + 0.15) : R.cheek.a;
    [-1, 1].forEach((s) => {
      c.save();
      c.translate(s * R.cheek.dx, R.cheek.y + dyH);
      c.scale(1, R.cheek.ry / R.cheek.rx);
      const bg = c.createRadialGradient(0, 0, 0, 0, 0, R.cheek.rx * 1.25);
      bg.addColorStop(0, `rgba(255,105,140,${ca})`);
      bg.addColorStop(0.55, `rgba(255,120,150,${ca * 0.7})`);
      bg.addColorStop(1, "rgba(255,140,160,0)");
      c.fillStyle = bg;
      c.beginPath();
      c.arc(0, 0, R.cheek.rx * 1.25, 0, TAU);
      c.fill();
      c.restore();
    });
    c.lineCap = "round";
    if (state === "saved") {
      c.strokeStyle = ink;
      c.lineWidth = 5;
      [-1, 1].forEach((s) => {
        c.beginPath();
        c.arc(s * E.dx, ey + E.ry * 0.5, E.rx * 1.25, Math.PI * 1.12, Math.PI * 1.88);
        c.stroke();
      });
    } else if (state === "panic") {
      [-1, 1].forEach((s) => {
        const r = E.ry * 1.4;
        c.fillStyle = "#FFFFFF";
        c.beginPath();
        c.ellipse(s * E.dx, ey, r * 0.92, r, 0, 0, TAU);
        c.fill();
        c.strokeStyle = ink;
        c.lineWidth = 3;
        c.stroke();
        c.fillStyle = ink;
        c.beginPath();
        c.arc(s * E.dx + s * 0.6, ey + 1, r * 0.45, 0, TAU);
        c.fill();
        c.fillStyle = "#FFFFFF";
        c.beginPath();
        c.arc(s * E.dx - r * 0.12, ey - r * 0.1, r * 0.13, 0, TAU);
        c.fill();
      });
    } else if (eyesClosed) {
      c.strokeStyle = ink;
      c.lineWidth = 3.6;
      [-1, 1].forEach((s) => {
        const x = s * E.dx;
        c.beginPath();
        c.moveTo(x - E.rx, ey + 1);
        c.quadraticCurveTo(x, ey + 5, x + E.rx, ey + 1);
        c.stroke();
      });
    } else {
      [-1, 1].forEach((s) => {
        c.save();
        c.translate(s * E.dx, ey);
        const g = c.createRadialGradient(-E.rx * 0.3, -E.ry * 0.4, 1, 0, 0, E.ry * 1.1);
        g.addColorStop(0, "#2E5866");
        g.addColorStop(1, "#061519");
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(0, 0, E.rx, E.ry, 0, 0, TAU);
        c.fill();
        c.fillStyle = "rgba(80,235,190,.6)";
        c.beginPath();
        c.ellipse(0, E.ry * 0.58, E.rx * 0.6, E.ry * 0.24, 0, 0, TAU);
        c.fill();
        c.fillStyle = "#FFFFFF";
        c.beginPath();
        c.arc(-E.rx * 0.3, -E.ry * 0.32, E.rx * 0.4, 0, TAU);
        c.fill();
        c.beginPath();
        c.arc(E.rx * 0.38, E.ry * 0.12, E.rx * 0.15, 0, TAU);
        c.fill();
        c.restore();
      });
    }
    if (state === "panic") {
      const by = ey - E.ry * 1.4 - 7;
      c.strokeStyle = ink;
      c.lineWidth = 3.6;
      c.lineCap = "round";
      [-1, 1].forEach((s) => {
        const x = s * E.dx;
        c.beginPath();
        c.moveTo(x - s * 9, by - 5);
        c.lineTo(x + s * 8, by + 2);
        c.stroke();
      });
    }
    const N = R.nose;
    const ny = N.y + dyH;
    const heart = pathOf(heartPts(0, ny, N.w, N.h));
    c.lineJoin = "round";
    c.fillStyle = N.col;
    c.fill(heart);
    c.strokeStyle = N.col;
    c.lineWidth = 2.2;
    c.stroke(heart);
    c.fillStyle = "rgba(255,255,255,.8)";
    c.beginPath();
    c.ellipse(-N.w * 0.2, ny - N.h * 0.18, N.w * 0.14, N.h * 0.11, -0.5, 0, TAU);
    c.fill();
    const my = R.mouth.y + dyH;
    c.save();
    c.translate(0, my);
    c.scale(R.mouth.k, R.mouth.k);
    c.strokeStyle = ink;
    c.lineWidth = 2.4;
    c.lineCap = "round";
    c.lineJoin = "round";
    if (state === "panic") {
      const w = 7;
      const h = 8.5;
      c.fillStyle = "#3A1020";
      c.beginPath();
      c.ellipse(0, h * 0.5, w, h, 0, 0, TAU);
      c.fill();
      c.save();
      c.beginPath();
      c.ellipse(0, h * 0.5, w, h, 0, 0, TAU);
      c.clip();
      c.fillStyle = "#FF6F86";
      c.beginPath();
      c.ellipse(0, h * 1.4, w * 0.8, h * 0.55, 0, 0, TAU);
      c.fill();
      c.restore();
    } else if (state === "saved") {
      const w = 10;
      const h = 9;
      c.fillStyle = "#3A1020";
      c.beginPath();
      c.moveTo(-w, -1);
      c.quadraticCurveTo(0, 3, w, -1);
      c.quadraticCurveTo(w * 0.8, h * 1.3, 0, h * 1.2);
      c.quadraticCurveTo(-w * 0.8, h * 1.3, -w, -1);
      c.fill();
      c.save();
      c.clip();
      c.fillStyle = "#FF6F86";
      c.beginPath();
      c.ellipse(0, h * 1.15, w * 0.6, h * 0.45, 0, 0, TAU);
      c.fill();
      c.restore();
    } else {
      c.beginPath();
      c.moveTo(0, -5);
      c.lineTo(0, -1.5);
      c.stroke();
      c.beginPath();
      c.moveTo(-6.5, -2.5);
      c.quadraticCurveTo(0, 5, 6.5, -2.5);
      c.stroke();
    }
    c.restore();
  }
  function drawHeroFigure(c, outfit, state, opts = {}) {
    const R = RIG;
    const O = OUTFITS[outfit];
    const hy = R.head.y;
    O.back?.(c, R);
    const G = R.legs;
    [-1, 1].forEach((s) => paint(c, ellPts(s * G.dx, G.y, G.rx, G.ry), O.legs ?? R.fur));
    if (!O.legs) {
      [-1, 1].forEach((s) => flat(c, ellPts(s * G.dx, G.y + G.ry * 0.3, G.rx * 0.55, G.ry * 0.4), R.furL.b, 0.95));
    }
    O.feet?.(c, R);
    const B = R.body;
    const bp = bodyPts();
    paint(c, bp, O.body ?? R.fur);
    if (!O.body) {
      paint(c, ellPts(0, B.y + B.ry * 0.2, B.rx * R.belly.rx, B.ry * R.belly.ry), R.furL, { th: 0 });
    }
    if (O.deco) {
      c.save();
      c.clip(pathOf(bp));
      O.deco(c, R);
      c.restore();
    }
    O.front?.(c, R);
    const HP = hands(R, state, hy, O);
    const armsAfterHead = state === "panic" || state === "saved";
    const drawArms = () => {
      [-1, 1].forEach((s, i) => {
        const sx = s * R.sh.x;
        const sy = R.sh.y;
        const [hx, hy2] = HP[i];
        paint(c, capPts(sx, sy, hx, hy2, R.armW / 2), O.sleeve ?? R.fur, { th: 2 });
        paint(c, ellPts(hx, hy2, R.handR, R.handR * 0.95), O.glove ?? R.fur, { th: 2 });
        if (!O.glove) {
          c.globalAlpha = 0.6;
          c.fillStyle = R.furL.l;
          c.beginPath();
          c.ellipse(hx, hy2 + 3, R.handR * 0.45, R.handR * 0.35, 0, 0, TAU);
          c.fill();
          c.globalAlpha = 1;
        }
      });
    };
    if (!armsAfterHead) {
      drawArms();
    }
    const E = R.ears;
    [-1, 1].forEach((s) => {
      const ex = s * E.dx;
      paint(c, ellPts(ex, E.y, E.rx, E.ry), R.fur, { th: 3 });
      paint(c, ellPts(ex + s * 1.5, E.y + 2, E.rx * E.inner, E.ry * E.inner), PINK_IN, { th: 0, nogloss: true });
    });
    paint(c, headPts(hy), R.fur, { th: 6 });
    paint(c, ellPts(0, R.muzzle.y, R.muzzle.rx, R.muzzle.ry), R.furL, { th: 1.5, nogloss: true });
    O.faceUnder?.(c, R, hy);
    drawFace(c, R, state, hy, opts.eyesClosed === true);
    O.head?.(c, R, hy, state);
    if (O.leaf) {
      const [lx, ly, rot] = O.leaf(R, hy);
      drawLeaf(c, lx, ly, R.leaf.s * 0.9, rot ?? 0);
    } else {
      drawLeaf(c, R.leaf.x, R.leaf.y + 6, R.leaf.s);
    }
    O.over?.(c, R, hy);
    if (armsAfterHead) {
      drawArms();
    }
    if (O.prop && state !== "panic") {
      const [hx, hy2] = HP[1];
      drawProp(c, O.prop, hx, hy2 - 4, state);
    } else if (O.propDraw && state !== "panic") {
      const [hx, hy2] = HP[1];
      O.propDraw(c, hx, hy2 - 4, state);
    }
    if (state === "panic") {
      c.strokeStyle = "#0B2E33";
      c.lineWidth = 3.4;
      c.lineCap = "round";
      [-1, 1].forEach((s) => {
        [0, 1].forEach((j) => {
          const x = s * (R.head.rx + 14 + j * 8);
          const y = hy - R.head.ry - 2 + j * 11;
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x + s * 8, y - 7);
          c.stroke();
        });
      });
    }
    if (state === "saved") {
      [[-92, -150, 8, "#FFE27A"], [96, -170, 7, "#FFFFFF"], [-100, -78, 6, "#FFFFFF"], [98, -92, 8, "#FFE27A"]].forEach(([x, y, r, col]) => sparkle(c, x, y, r, col, 0.95));
    }
  }

  // bear-entry.ts
  window.Bear = {
    draw(c, outfit, state, x, y, s, closed = false) {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      drawHeroFigure(c, outfit, state, { eyesClosed: closed });
      c.restore();
    }
  };
})();
