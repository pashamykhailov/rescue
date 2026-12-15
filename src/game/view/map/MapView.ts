import Phaser from 'phaser';
import { HERO_ART, REACTIONS, STYLE_COLORS } from '../../../config/gameConfig';
import type { MapToyId } from '../../../core/goods';
import type { HeroLook } from '../../../core/level';
import { HERO_BLINK } from '../../assets/heroArt';
import { ensureHeroTextures } from '../../assets/loadTextures';
import { SPOTLIGHT_SIZE } from '../../assets/placeholders';
import { heroTextureKey, mapNodeTextureKey, TEX } from '../../assets/textureKeys';
import { FONT_HEAVY } from '../ui';
import { addHiResCanvas, renderZoom } from '../renderScale';
import type { DecorItem, MapWorld, ScrollState } from './layout';
import { decorOf, levelY, MAP_K, MAP_WIDTH, MapLayout, pathX, rubberBand, SCROLL, stepScroll, uOfY, worldOfChapter } from './layout';
import { chapterOf } from '../../../core/chapters';
import { drawChapterChunk, MAP_LOOK, MAP_NODE_TEX, NODE_COLORS } from './mapArt';

const K = MAP_K;

/** Состояние узла на карте. */
export type MapNodeState = 'done' | 'current' | 'locked';

export interface MapViewOptions
{
    /** Текущий уровень (первый непройденный). */
    readonly current: number;
    /** Образ Лапкинса на текущем уровне. */
    readonly outfit: HeroLook;
    /** Игрушки из магазина: стоят в каждой главе. */
    readonly toys: readonly MapToyId[];
    /** Пройден ли уровень и сколько у него звёзд (0 — не пройден). */
    readonly starsOf: (level: number) => number;
    /** Нажатие на узел уровня (открыт он или нет, решает сцена). */
    readonly onTapLevel: (level: number) => void;
}

/** Живой узел из пула: картинка и цифра. */
interface NodeObj
{
    readonly img: Phaser.GameObjects.Image;
    readonly text: Phaser.GameObjects.Text;
    level: number;
}

/** Порог «нажатие или прокрутка» в пикселях игры (~6 CSS-пикселей на телефоне). */
const TAP_SLOP = 14;
/** Радиус нажатия по узлу. */
const HIT_R = 40 * K;
/** Мишка рядом с текущим узлом: масштаб (как в макете 0.36 единицы на пиксель макета). */
const BEAR_SCALE = (0.36 * K) / HERO_ART.unit;
/** Пул мелких частиц (пузырьки, искры, дымок, блёстки). */
const FX_POOL = 48;
/** Сколько мс между печатью кусков заранее (чтобы не печь два в одном кадре). */
const BAKE_COOLDOWN_MS = 120;

let chunkSeq = 0;

/**
 * Бесконечная карта уровней: куски-главы (статичный фон печётся в текстуру один раз, в памяти —
 * видимые главы ± 1), живые узлы из пула, мишка у текущего уровня, немного частиц, прокрутка с инерцией.
 * Координаты карты — см. layout.ts; на экран карту переносит контейнер (y = верх экрана − прокрутка).
 */
export class MapView
{
    readonly layout: MapLayout;
    readonly root: Phaser.GameObjects.Container;
    private readonly scene: Phaser.Scene;
    private readonly opts: MapViewOptions;
    private readonly chunkLayer: Phaser.GameObjects.Container;
    private readonly nodeLayer: Phaser.GameObjects.Container;
    private readonly fxLayer: Phaser.GameObjects.Container;
    /** Слой для объектов сцены поверх карты, которые едут вместе с ней (название, сброс). */
    readonly overlay: Phaser.GameObjects.Container;
    private readonly chunks = new Map<number, { img: Phaser.GameObjects.Image; key: string }>();
    private readonly decor = new Map<number, DecorItem[]>();
    private readonly nodes = new Map<number, NodeObj>();
    private readonly freeNodes: NodeObj[] = [];
    private readonly fx: Phaser.GameObjects.Image[] = [];
    private fxUsed = 0;

    // Текущий уровень: свечение, кольца, узел, цифра, мишка.
    private readonly curGlow: Phaser.GameObjects.Image;
    private readonly curRings: Phaser.GameObjects.Image[];
    private readonly curNode: Phaser.GameObjects.Image;
    private readonly curText: Phaser.GameObjects.Text;
    private readonly bear: Phaser.GameObjects.Image;
    private readonly bearBlink: Phaser.GameObjects.Image;
    private readonly bearShadow: Phaser.GameObjects.Image;
    private readonly bearX: number;
    private readonly bearY: number;
    private readonly bearFlip: number;
    private blinkWait: number = REACTIONS.blinkMaxMs;
    private blinkLeft = 0;

    // Прокрутка.
    private readonly scroll: ScrollState = { pos: 0, vel: 0 };
    private viewTop = 0;
    private viewH = 1280;
    private glideTo: number | null = null;
    private drag: { startY: number; startPos: number; moved: boolean; samples: { t: number; y: number }[] } | null = null;
    private time = 0;
    private bakeCooldown = 0;
    private shakeLevel = 0;
    private shakeLeft = 0;

    constructor (scene: Phaser.Scene, opts: MapViewOptions)
    {
        this.scene = scene;
        this.opts = opts;
        this.layout = new MapLayout(opts.current);
        this.root = scene.add.container(0, 0).setDepth(0);
        this.chunkLayer = scene.add.container(0, 0);
        this.nodeLayer = scene.add.container(0, 0);
        this.fxLayer = scene.add.container(0, 0);
        this.overlay = scene.add.container(0, 0);
        this.root.add([ this.chunkLayer, this.nodeLayer, this.fxLayer, this.overlay ]);

        const cur = opts.current;
        const world = this.worldOfLevel(cur);
        const cx = pathX(cur);
        const cy = levelY(cur);
        const lava = MAP_LOOK[world].dark;

        // Текущий узел: мягкое свечение и два расходящихся кольца под ним.
        this.curGlow = scene.add.image(cx, cy, TEX.uiSpotlight).setTint(lava ? 0xffb238 : 0xffffff);

        if (lava)
        {
            this.curGlow.setBlendMode(Phaser.BlendModes.ADD);
        }

        this.curRings = [ 0, 1 ].map(() => scene.add.image(cx, cy + 2 * K, TEX.fxRing).setTint(lava ? 0xffd84a : 0xffffff));
        const ct = MAP_NODE_TEX.current;
        this.curNode = scene.add.image(cx, cy, mapNodeTextureKey(world, 'current')).setOrigin(ct.cx / ct.width, ct.cy / ct.height);
        this.curText = scene.add.text(cx, cy + 3 * K, String(cur), {
            fontFamily: FONT_HEAVY,
            fontSize: `${Math.round((cur > 99 ? 24 : cur > 9 ? 30 : 34) * K)}px`,
            fontStyle: '900',
            color: '#FFFFFF',
            stroke: STYLE_COLORS.inkCss,
            strokeThickness: Math.round(6 * K)
        }).setOrigin(0.5);
        this.nodeLayer.add([ this.curGlow, ...this.curRings, this.curNode, this.curText ]);

        // Мишка в образе текущего уровня стоит рядом с узлом — со стороны середины карты.
        ensureHeroTextures(scene, opts.outfit);
        const left = cx > MAP_WIDTH / 2;
        this.bearFlip = left ? 1 : -1;
        this.bearX = cx + (left ? -66 : 66) * K;
        this.bearY = cy + 30 * K;
        this.bearShadow = scene.add.image(this.bearX, this.bearY + 2 * K, TEX.uiSpotlight)
            .setTint(lava ? 0x14030c : STYLE_COLORS.ink)
            .setAlpha(lava ? 0.45 : 0.3);
        this.bear = scene.add.image(this.bearX, this.bearY, heroTextureKey(opts.outfit, 'calm'))
            .setOrigin(HERO_ART.footX / HERO_ART.width, HERO_ART.footY / HERO_ART.height)
            .setScale(BEAR_SCALE * this.bearFlip, BEAR_SCALE);
        this.bearBlink = scene.add.image(this.bearX, this.bearY, heroTextureKey(opts.outfit, 'blink'))
            .setOrigin(-HERO_BLINK.x / HERO_BLINK.width, -HERO_BLINK.y / HERO_BLINK.height)
            .setVisible(false);
        this.fxLayer.add([ this.bearShadow, this.bear, this.bearBlink ]);

        for (let i = 0; i < FX_POOL; i++)
        {
            const img = scene.add.image(0, 0, TEX.particleDot).setVisible(false);
            this.fx.push(img);
            this.fxLayer.add(img);
        }

        this.bindInput();
    }

    /** Мир главы уровня n. */
    worldOfLevel (n: number): MapWorld
    {
        return worldOfChapter(chapterOf(n).index);
    }

    /** Видимая полоса экрана (в координатах сцены): верх и высота. Вызывать при создании и смене размера. */
    setViewport (top: number, height: number): void
    {
        this.viewTop = top;
        this.viewH = height;
        this.clampHard();
        this.sync();
    }

    /** Прокрутка: y карты у верхнего края экрана. */
    get scrollPos (): number
    {
        return this.scroll.pos;
    }

    /** Мгновенно поставить уровень n на долю экрана anchor от верха (0.5 — середина: ниже переключатель и «Играть»). */
    jumpToLevel (n: number, anchor = 0.5): void
    {
        this.scroll.pos = this.targetFor(n, anchor);
        this.scroll.vel = 0;
        this.glideTo = null;
        this.sync();
    }

    /** Поставить прокрутку (y карты у верха экрана), в пределах карты. */
    setScroll (pos: number): void
    {
        this.scroll.pos = pos;
        this.scroll.vel = 0;
        this.glideTo = null;
        this.clampHard();
        this.sync();
    }

    /** Плавно прокрутить к уровню n. */
    glideToLevel (n: number, anchor = 0.5): void
    {
        this.scroll.vel = 0;
        this.glideTo = this.targetFor(n, anchor);
    }

    /** Экранный y (в координатах сцены) точки карты. */
    screenY (mapY: number): number
    {
        return mapY - this.scroll.pos + this.viewTop;
    }

    /** Глава у точки экрана (доля высоты видимой полосы от верха). */
    chapterAtView (share: number): number
    {
        return this.layout.chapterAtY(this.scroll.pos + this.viewH * share);
    }

    /** Лёгкая тряска закрытого узла. */
    shakeNode (level: number): void
    {
        this.shakeLevel = level;
        this.shakeLeft = 360;
    }

    update (delta: number): void
    {
        this.time += delta / 1000;
        const { min, max } = this.layout.scrollBounds(this.viewH);

        if (!this.drag)
        {
            if (this.glideTo !== null)
            {
                const d = this.glideTo - this.scroll.pos;
                this.scroll.pos += d * (1 - Math.exp(-delta / 110));

                if (Math.abs(d) < 1)
                {
                    this.scroll.pos = this.glideTo;
                    this.glideTo = null;
                }
            }
            else if (this.scroll.vel !== 0 || this.scroll.pos < min || this.scroll.pos > max)
            {
                stepScroll(this.scroll, delta, min, max);
            }
        }

        this.sync(delta);
        this.animate(delta);
    }

    destroy (): void
    {
        for (const { img, key } of this.chunks.values())
        {
            img.destroy();
            this.scene.textures.remove(key);
        }

        this.chunks.clear();
        this.root.destroy();
    }

    // ---------- прокрутка и ввод ----------

    private targetFor (n: number, anchor: number): number
    {
        const { min, max } = this.layout.scrollBounds(this.viewH);

        return Phaser.Math.Clamp(levelY(n) - this.viewH * anchor, min, max);
    }

    private clampHard (): void
    {
        const { min, max } = this.layout.scrollBounds(this.viewH);
        this.scroll.pos = Phaser.Math.Clamp(this.scroll.pos, min, max);
    }

    private bindInput (): void
    {
        const input = this.scene.input;
        const down = (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => this.onDown(p, over);
        const move = (p: Phaser.Input.Pointer) => this.onMove(p);
        const up = (p: Phaser.Input.Pointer) => this.onUp(p);
        const wheel = (_p: Phaser.Input.Pointer, _o: unknown, _dx: number, dy: number) => this.onWheel(dy);

        input.on(Phaser.Input.Events.POINTER_DOWN, down);
        input.on(Phaser.Input.Events.POINTER_MOVE, move);
        input.on(Phaser.Input.Events.POINTER_UP, up);
        input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, up);
        input.on(Phaser.Input.Events.POINTER_WHEEL, wheel);
        this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
        {
            input.off(Phaser.Input.Events.POINTER_DOWN, down);
            input.off(Phaser.Input.Events.POINTER_MOVE, move);
            input.off(Phaser.Input.Events.POINTER_UP, up);
            input.off(Phaser.Input.Events.POINTER_UP_OUTSIDE, up);
            input.off(Phaser.Input.Events.POINTER_WHEEL, wheel);
        });
    }

    private onDown (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]): void
    {
        // Нажатие на кнопку интерфейса — не прокрутка.
        if (over.length > 0)
        {
            return;
        }

        this.glideTo = null;
        this.scroll.vel = 0;
        this.drag = { startY: p.y, startPos: this.scroll.pos, moved: false, samples: [ { t: p.event.timeStamp, y: p.y } ] };
    }

    private onMove (p: Phaser.Input.Pointer): void
    {
        const d = this.drag;

        if (!d || !p.isDown)
        {
            return;
        }

        const k = this.inputScale();
        const dy = (p.y - d.startY) * k;

        if (!d.moved && Math.abs(dy) > TAP_SLOP)
        {
            d.moved = true;
            // Палец уже ушёл на порог — без рывка: отсчёт от текущего места.
            d.startY = p.y;
            d.startPos = this.scroll.pos;
        }

        if (!d.moved)
        {
            return;
        }

        const raw = d.startPos - (p.y - d.startY) * k;
        const { min, max } = this.layout.scrollBounds(this.viewH);
        this.scroll.pos = raw < min ? min + rubberBand(raw - min) : raw > max ? max + rubberBand(raw - max) : raw;

        const now = p.event.timeStamp;
        d.samples.push({ t: now, y: p.y });

        while (d.samples.length > 2 && now - d.samples[0].t > 100)
        {
            d.samples.shift();
        }
    }

    private onUp (p: Phaser.Input.Pointer): void
    {
        const d = this.drag;

        if (!d)
        {
            return;
        }

        this.drag = null;

        if (d.moved)
        {
            const first = d.samples[0];
            const last = d.samples[d.samples.length - 1];
            const dt = Math.max(1, last.t - first.t);
            // Палец замер перед отпусканием — без броска.
            const idle = p.event.timeStamp - last.t > 80;
            const v = idle ? 0 : -((last.y - first.y) * this.inputScale()) / dt;
            this.scroll.vel = Phaser.Math.Clamp(v, -SCROLL.maxSpeed, SCROLL.maxSpeed);

            return;
        }

        this.tapAt(p);
    }

    private onWheel (dy: number): void
    {
        const { min, max } = this.layout.scrollBounds(this.viewH);
        this.glideTo = null;
        this.scroll.vel = 0;
        this.scroll.pos = Phaser.Math.Clamp(this.scroll.pos + dy * 1.1, min, max);
    }

    /** p.y — в пикселях холста, а он крупнее координат карты в renderZoom() раз (renderScale.ts). */
    private inputScale (): number
    {
        return 1 / renderZoom();
    }

    private tapAt (p: Phaser.Input.Pointer): void
    {
        const cam = this.scene.cameras.main;
        const wp = cam.getWorldPoint(p.x, p.y);
        const mx = wp.x;
        const my = wp.y - this.viewTop + this.scroll.pos;
        const cur = this.opts.current;

        // Мишка у текущего узла — тоже «играть».
        if (Math.abs(mx - this.bearX) < 50 * K && my < this.bearY + 10 * K && my > this.bearY - 120 * K)
        {
            this.opts.onTapLevel(cur);

            return;
        }

        const u = uOfY(my);
        let best = -1;
        let bestD = Infinity;

        for (let n = Math.max(1, Math.floor(u) - 2); n <= Math.min(this.layout.lastLevel, Math.ceil(u) + 2); n++)
        {
            const dist = Math.hypot(mx - pathX(n), my - levelY(n));
            const r = n === cur ? HIT_R * 1.3 : HIT_R;

            if (dist < r && dist < bestD)
            {
                best = n;
                bestD = dist;
            }
        }

        if (best > 0)
        {
            this.opts.onTapLevel(best);
        }
    }

    // ---------- что на экране ----------

    /** Ставит карту на место, создаёт/убирает куски и узлы под видимую полосу. */
    private sync (delta = 0): void
    {
        const pos = this.scroll.pos;
        this.root.setY(this.viewTop - pos);

        const L = this.layout;
        const cTop = L.chapterAtY(pos);
        const cBot = L.chapterAtY(pos + this.viewH);

        // Видимые главы — сразу; соседние — заранее, по одной, когда есть время.
        for (let c = cTop; c <= cBot; c++)
        {
            this.ensureChunk(c);
        }

        this.bakeCooldown -= delta;

        if (this.bakeCooldown <= 0)
        {
            const ahead = this.scroll.vel > 0 ? [ cBot + 1, cTop - 1 ] : [ cTop - 1, cBot + 1 ];
            const next = ahead.find((c) => c >= 1 && c <= L.maxChapter && !this.chunks.has(c));

            if (next !== undefined)
            {
                this.ensureChunk(next);
                this.bakeCooldown = BAKE_COOLDOWN_MS;
            }
        }

        for (const [ c, chunk ] of this.chunks)
        {
            if (c < cTop - 1 || c > cBot + 1)
            {
                chunk.img.destroy();
                this.scene.textures.remove(chunk.key);
                this.chunks.delete(c);
            }
        }

        this.syncNodes(pos);
    }

    private ensureChunk (c: number): void
    {
        if (this.chunks.has(c) || c < 1 || c > this.layout.maxChapter)
        {
            return;
        }

        const top = Math.floor(this.layout.chapterTop(c));
        const bottom = Math.ceil(this.layout.chapterBottom(c));
        // Глава запекается в разрешении экрана телефона (renderScale.ts; сторона холста не больше 4096).
        const key = `map-chunk-${c}-${++chunkSeq}`;

        if (!addHiResCanvas(this.scene, key, MAP_WIDTH, bottom - top, (ctx) => drawChapterChunk(ctx, this.layout, c, this.opts.current, this.opts.toys)))
        {
            return;
        }

        const img = this.scene.add.image(0, top, key).setOrigin(0, 0);
        this.chunkLayer.add(img);
        this.chunks.set(c, { img, key });
    }

    private syncNodes (pos: number): void
    {
        const cur = this.opts.current;
        const a = Math.max(1, Math.floor(uOfY(pos + this.viewH + 120)));
        const b = Math.min(this.layout.lastLevel, Math.ceil(uOfY(pos - 120)));

        for (const [ n, node ] of this.nodes)
        {
            if (n < a || n > b)
            {
                node.img.setVisible(false);
                node.text.setVisible(false);
                this.nodes.delete(n);
                this.freeNodes.push(node);
            }
        }

        for (let n = a; n <= b; n++)
        {
            if (n === cur || this.nodes.has(n))
            {
                continue;
            }

            const node = this.freeNodes.pop() ?? this.makeNode();
            this.setupNode(node, n);
            this.nodes.set(n, node);
        }
    }

    private makeNode (): NodeObj
    {
        const sm = MAP_NODE_TEX.small;
        const img = this.scene.add.image(0, 0, mapNodeTextureKey('water', 'locked')).setOrigin(sm.cx / sm.width, sm.cy / sm.height);
        const text = this.scene.add.text(0, 0, '', {
            fontFamily: FONT_HEAVY,
            fontSize: `${Math.round(24 * K)}px`,
            fontStyle: '900',
            color: STYLE_COLORS.inkCss
        }).setOrigin(0.5);
        // Узлы — под текущим узлом и мишкой (они добавлены раньше и стоят выше по списку).
        this.nodeLayer.addAt([ img, text ], 0);

        return { img, text, level: 0 };
    }

    private setupNode (node: NodeObj, n: number): void
    {
        const world = this.worldOfLevel(n);
        const stars = this.opts.starsOf(n);
        const done = stars > 0;
        const x = pathX(n);
        const y = levelY(n);
        node.level = n;
        node.img.setTexture(done ? mapNodeTextureKey(world, 'done', stars) : mapNodeTextureKey(world, 'locked'))
            .setPosition(x, y).setVisible(true);
        const label = String(n);
        const size = `${Math.round((n > 999 ? 16 : n > 99 ? 19 : done ? 24 : 22) * K)}px`;
        const color = done ? STYLE_COLORS.inkCss : NODE_COLORS[world].lock[2];
        node.text.setText(label).setFontSize(size).setColor(color).setPosition(x, y + 2 * K).setVisible(true);
    }

    // ---------- живое ----------

    private animate (delta: number): void
    {
        const t = this.time;
        const cur = this.opts.current;
        const lava = MAP_LOOK[this.worldOfLevel(cur)].dark;

        // Текущий узел пульсирует, от него расходятся кольца, под ним дышит свечение.
        const p = (Math.sin(t * 3.2) + 1) / 2;
        const r = 35 + p * 1.6;
        this.curNode.setScale(r / 35);
        this.curText.setScale(r / 35);
        const glowR = (70 + p * 10) * K;
        this.curGlow.setScale((glowR * 2) / SPOTLIGHT_SIZE).setAlpha(lava ? 0.45 : 0.75);
        this.curRings.forEach((ring, i) =>
        {
            const k = (t * 0.7 + i / 2) % 1;
            ring.setScale(((r + 6 + k * 26) * K) / 40).setAlpha((1 - k) * 0.8);
        });

        // Мишка: подскок раз в 2.6 с, лёгкое дыхание, моргание.
        const kk = ((t + 0.4) % 2.6) / 2.6;
        const hop = kk < 0.22 ? Math.sin((kk / 0.22) * Math.PI) : 0;
        const land = kk >= 0.22 && kk < 0.3 ? Math.sin(((kk - 0.22) / 0.08) * Math.PI) : 0;
        const sq = 1 - land * 0.07 + Math.sin(t * 2.2) * 0.012;
        const by = this.bearY - hop * 12 * K;
        this.bear.setPosition(this.bearX, by).setScale(BEAR_SCALE * (2 - sq) * this.bearFlip, BEAR_SCALE * sq);
        const shadowW = 2 * 37.7 * K * (1 - hop * 0.25);
        this.bearShadow.setDisplaySize(shadowW * 1.3, 15.4 * K * 1.3);
        this.updateBlink(delta, by, sq);

        this.updateShake(delta);
        this.updateFx(t);
    }

    private updateBlink (delta: number, by: number, sq: number): void
    {
        const sx = BEAR_SCALE * (2 - sq) * this.bearFlip;
        const sy = BEAR_SCALE * sq;

        if (this.blinkLeft > 0)
        {
            this.blinkLeft -= delta;
            this.bearBlink.setPosition(this.bearX, by).setScale(sx, sy);

            if (this.blinkLeft <= 0)
            {
                this.bearBlink.setVisible(false);
            }

            return;
        }

        this.blinkWait -= delta;

        if (this.blinkWait <= 0)
        {
            this.blinkWait = Phaser.Math.Between(REACTIONS.blinkMinMs, REACTIONS.blinkMaxMs);
            this.blinkLeft = REACTIONS.blinkMs;
            this.bearBlink.setPosition(this.bearX, by).setScale(sx, sy).setVisible(true);
        }
    }

    private updateShake (delta: number): void
    {
        if (this.shakeLeft <= 0)
        {
            return;
        }

        this.shakeLeft = Math.max(0, this.shakeLeft - delta);
        const node = this.nodes.get(this.shakeLevel);

        if (!node)
        {
            return;
        }

        const k = this.shakeLeft / 360;
        const dx = Math.sin(k * Math.PI * 7) * 9 * k;
        const x = pathX(this.shakeLevel);
        node.img.setX(x + dx);
        node.text.setX(x + dx);
    }

    private decorOfChapter (c: number): DecorItem[]
    {
        let d = this.decor.get(c);

        if (!d)
        {
            d = decorOf(this.layout, c, this.opts.toys);
            this.decor.set(c, d);
        }

        return d;
    }

    private takeFx (key: string, x: number, y: number, scale: number, alpha: number, tint: number, add: boolean): void
    {
        if (this.fxUsed >= this.fx.length)
        {
            return;
        }

        const img = this.fx[this.fxUsed++];

        if (img.texture.key !== key)
        {
            img.setTexture(key);
        }

        img.setPosition(x, y).setScale(scale).setAlpha(alpha).setTint(tint).setVisible(true)
            .setBlendMode(add ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL);
    }

    /** Пузырьки над бассейнами, искры и дымок вулканов, мерцание фонариков, блёстки над пройденными узлами. */
    private updateFx (t: number): void
    {
        this.fxUsed = 0;
        const y0 = this.scroll.pos - 80;
        const y1 = this.scroll.pos + this.viewH + 80;
        const L = this.layout;

        for (let c = L.chapterAtY(y0); c <= L.chapterAtY(y1); c++)
        {
            const lava = MAP_LOOK[worldOfChapter(c)].dark;

            this.decorOfChapter(c).forEach((d, i) =>
            {
                if (d.y < y0 || d.y > y1)
                {
                    return;
                }

                if (!lava && (d.kind === 'duckPool' || d.kind === 'weedPool'))
                {
                    for (let k = 0; k < 3; k++)
                    {
                        const u = (t * 0.35 + k / 3 + i * 0.17) % 1;
                        const bx = d.x + (Math.sin(u * 7 + k * 2 + i) * 9 + (k - 1) * 8) * K;
                        const by = d.y - (6 + u * 46) * K;
                        const rr = (2.5 + k * 0.8 + u * 2) * K;
                        this.takeFx(TEX.particleBubble, bx, by, (rr * 2) / 18, (1 - u) * 0.9, 0xffffff, false);
                    }
                }

                if (lava && (d.kind === 'volcano' || d.kind === 'lavaPool'))
                {
                    const top = d.kind === 'volcano' ? -50 * d.s : -4;

                    for (let k = 0; k < 4; k++)
                    {
                        const u = (t * 0.45 + k / 4 + i * 0.23) % 1;
                        const ex = d.x + Math.sin(u * 6 + k * 3) * 10 * d.flip * K;
                        const ey = d.y + (top - u * 60) * K;
                        this.takeFx(TEX.particleDot, ex, ey, ((2.4 - u) * 2 * K) / 16, 1 - u, k % 2 ? 0xffc24a : 0xff7a22, true);
                    }

                    if (d.kind === 'volcano')
                    {
                        const u = (t * 0.25 + i * 0.3) % 1;
                        this.takeFx(TEX.particleDot, d.x + u * 14 * d.flip * K, d.y - (58 * d.s + u * 40) * K,
                            ((7 + u * 10) * 2 * K) / 16, (1 - u) * 0.35, 0xc9a9bc, false);
                    }
                }

                if (d.kind === 'lantern')
                {
                    this.takeFx(TEX.glowDot, d.x + 14 * d.s * d.flip * K, d.y - 34 * d.s * K, (52 * K) / 32,
                        0.25 + 0.15 * Math.sin(t * 5 + i * 2), 0xffb238, true);
                }
            });
        }

        // Блёстки над пройденными узлами.
        for (const node of this.nodes.values())
        {
            const n = node.level;

            if (this.opts.starsOf(n) === 0)
            {
                continue;
            }

            const k = (t * 0.6 + n * 0.37) % 1;

            if (k < 0.25)
            {
                const a = Math.sin((k / 0.25) * Math.PI);
                this.takeFx(TEX.particleStar, pathX(n) + 22 * K, levelY(n) - 20 * K, ((5 * a + 1) * K) / 15, a, 0xffffff, false);
            }
        }

        for (let i = this.fxUsed; i < this.fx.length; i++)
        {
            if (this.fx[i].visible)
            {
                this.fx[i].setVisible(false);
            }
        }
    }
}

