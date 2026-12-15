import Phaser from 'phaser';
import { FEEL, HERO_ART, ROOM, roomThemeFor, SAFE_AREA, STYLE_COLORS, TILE_COLORS } from '../../config/gameConfig';
import type { WorldId } from '../../core/chapters';
import { starsFor } from '../../core/chapters';
import { STRINGS } from '../../config/strings';
import { redrawCanvasTexture } from '../assets/loadTextures';
import { drawPawStampTexture, PAW_STAMP_TEX } from '../assets/pawArt';
import { HERO_LINES } from '../assets/heroArt';
import { TEX } from '../assets/textureKeys';
import { getLevel, getNextLevel } from '../levelRegistry';
import { audio, haptics } from '../services';
import { HeroView } from '../view/HeroView';
import { sceneShaker } from '../view/TraumaShake';
import type { ThreatArea, ThreatRenderer } from '../view/threats';
import { createThreatRenderer } from '../view/threats';
import { fitCameraToSafeArea, safeInsets, visibleRect } from '../view/safeArea';
import { CREAM_CSS, drawWorldBackground, fadeIn, fadeTo, makeHeavyText, makeJellyButton, makeJellyPill, makeToyText } from '../view/ui';
import type { ResultSceneData } from './keys';
import { SceneKeys } from './keys';

/**
 * Раскладка экрана результата «Кадр из сцены» (координаты безопасной области 720×1280):
 * сверху во весь экран — финальный кадр сцены мира, снизу — «лист» мира с итогом и кнопками.
 * Отступы на листе — от его верха.
 */
const R = {
    /** Высота листа (без полосы «домой»): победа и провал. */
    sheetWon: 600,
    sheetLost: 480,
    titleY: 84,
    titleSize: 58,
    subY: 140,
    starsY: 206,
    starGap: 78,
    starScale: 1.25,
    timeY: 278,
    noteY: 196,
    primaryWon: 390,
    primaryLost: 286,
    secondaryGap: 112,
    /** Мишка в кадре чуть крупнее, чем в комнате уровня. */
    heroScale: 1.05,
    /** Печать «СПАСЁН • УРОВЕНЬ N» — в правом верхнем углу кадра, над мишкой (от правого края и от верха видимой области). */
    stampDX: 104,
    stampDY: 150,
    stampR: 70,
    stampAngle: -14
} as const;

/** Глубины: фон сцены и задний слой, мишка, передний слой, лист, эффекты. */
const D = { wall: 0.3, back: 1, hero: 2, front: 3, sheet: 5, fx: 6 } as const;

/** Лист мира: цвет, тёмный ли (подписи кремовые). */
const SHEET: Record<WorldId, { body: number; dark: boolean }> = {
    water: { body: 0xfff3da, dark: false },
    lava: { body: 0x3a1530, dark: true },
    sand: { body: 0xe3ae7c, dark: false },
    snow: { body: 0xe6f3ff, dark: false },
    vines: { body: 0xb97a47, dark: false },
    air: { body: 0x4b3f8f, dark: true }
};

/**
 * Экран результата «Кадр из сцены» (направление А, design-demos/results.html): сцена мира уровня (та же, что
 * в игре) показывает финал — победа: угроза ушла, мишка рад, сцена изредка повторяет ответ на сбор
 * (насос, ведро, скотч…); провал: угроза дошла до конца, смешная беда своего мира. Снизу — лист мира
 * (волна, лава, орнамент майя, сугроб, доски, металл) с заголовком, звёздами, временем и кнопками.
 */
export class Result extends Phaser.Scene
{
    private data_!: ResultSceneData;
    private hero: HeroView | null = null;
    private threat: ThreatRenderer | null = null;

    constructor ()
    {
        super(SceneKeys.Result);
    }

    init (data: ResultSceneData): void
    {
        this.data_ = data;
    }

    create (): void
    {
        fitCameraToSafeArea(this);
        fadeIn(this);
        audio.music.stop();

        const { levelId, won, timeLeftSec, reason } = this.data_;
        const level = getLevel(levelId);
        const theme = roomThemeFor(level.threatType);
        const world = theme.id;
        const cx = SAFE_AREA.width / 2;
        // Уровни бесконечные: после победы следующий уровень есть всегда.
        const next = getNextLevel(levelId);
        const vis = visibleRect(this);
        const insets = safeInsets(this);
        const bottom = vis.bottom - insets.bottom;
        const sheetTop = Math.round(bottom - (won ? R.sheetWon : R.sheetLost));

        drawWorldBackground(this, theme.board, vis);

        // ---------- кадр сцены во весь экран над листом ----------
        const floorY = sheetTop + 18;
        const hero = new HeroView(this, level.hero, ROOM.heroX, floorY, D.hero, HERO_ART.scale * R.heroScale);
        this.hero = hero;
        const area: ThreatArea = {
            left: vis.left,
            right: vis.right,
            bottomY: floorY,
            topY: hero.chinY,
            panicY: hero.chestY,
            ceilingY: vis.top,
            heroX: hero.artX(0),
            headY: hero.artY(HERO_LINES.headY),
            headR: hero.artX(72) - hero.artX(0),
            depthWall: D.wall,
            depthBack: D.back,
            depthFront: D.front
        };
        const threat = createThreatRenderer(level.threatType, this, area, hero);
        this.threat = threat;

        if (threat.finale)
        {
            threat.finale(won);
        }
        else
        {
            threat.setLevel(won ? 0 : 1);
            hero.setState(won ? 'saved' : 'panic');
        }

        makeJellyPill(this, cx, vis.top + insets.top + 46, STRINGS.level(levelId), { kind: theme.id, faceHeight: 52, fontSize: 28, minWidth: 220 })
            .setDepth(D.fx);

        // ---------- лист мира ----------
        const look = SHEET[world];
        const sheet = this.add.graphics().setDepth(D.sheet);
        drawSheet(sheet, world, vis.left - 4, vis.right + 4, sheetTop, vis.bottom + 4);
        const textColor = look.dark ? CREAM_CSS : STYLE_COLORS.inkCss;
        const words = STRINGS.resultWorld[world];

        makeToyText(this, cx, sheetTop + R.titleY, won ? words.win : words.lose, { size: R.titleSize }).setDepth(D.fx);
        makeHeavyText(this, cx, sheetTop + R.subY, won ? words.winSub : words.loseSub, 28, textColor).setDepth(D.fx);

        if (won)
        {
            this.celebrate(sheetTop - 260);
            this.starsRow(cx, sheetTop + R.starsY, starsFor(timeLeftSec, level.timeLimitSec));
            const timePill = makeJellyPill(this, cx, sheetTop + R.timeY, STRINGS.timeLeft(timeLeftSec), { kind: 'cream', faceHeight: 56, fontSize: 30 })
                .setDepth(D.fx);
            this.countUp(timePill, timeLeftSec);
            this.stampWin(levelId, vis.right - R.stampDX, vis.top + insets.top + R.stampDY);
            // Сцена изредка повторяет «ответ на сбор» (насос, ведро, скотч…) — кадр живой.
            this.time.addEvent({ delay: 2600, startAt: 1600, loop: true, callback: () => threat.pulse(1) });
        }
        else
        {
            if (world === 'lava')
            {
                this.sooty(hero);
            }

            makeHeavyText(this, cx, sheetTop + R.noteY, reason === 'time' ? STRINGS.lostTime : STRINGS.lostThreat, 24, textColor)
                .setAlpha(0.8).setDepth(D.fx);
        }

        const primaryY = sheetTop + (won ? R.primaryWon : R.primaryLost);

        if (won)
        {
            makeJellyButton(this, cx, primaryY, STRINGS.next, () => this.go(SceneKeys.Level, { levelId: next.id }),
                { kind: 'mint', width: 420, name: 'btn-primary' }).setDepth(D.fx);
        }
        else
        {
            makeJellyButton(this, cx, primaryY, STRINGS.retry, () => this.go(SceneKeys.Level, { levelId }),
                { kind: 'mint', width: 420, name: 'btn-primary' }).setDepth(D.fx);
        }

        makeJellyButton(this, cx, primaryY + R.secondaryGap, STRINGS.menu, () => this.go(SceneKeys.Menu, {}),
            { kind: 'cream', width: 320, faceHeight: 76, fontSize: 34, name: 'btn-menu' }).setDepth(D.fx);

        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
        {
            // Объекты сцены Phaser уберёт сам — только забываем ссылки (камеры здесь не трогаем).
            this.hero = null;
            this.threat = null;
        });
    }

    override update (time: number, delta: number): void
    {
        this.threat?.update(time, delta);
        this.hero?.update(delta);
    }

    /** Звёзды за этот забег: заработанные вылетают по очереди с «тиком», пустые — бледные. */
    private starsRow (cx: number, y: number, stars: number): void
    {
        for (let i = 0; i < 3; i++)
        {
            const x = cx + (i - 1) * R.starGap;
            const lit = i < stars;
            const star = this.add.image(x, y, TEX.mapStar).setDepth(D.fx).setScale(R.starScale);

            if (!lit)
            {
                star.setTint(0x000000).setAlpha(0.22);
                continue;
            }

            star.setScale(0).setAngle(-30);
            this.tweens.add({
                targets: star,
                scale: R.starScale,
                angle: 0,
                delay: 500 + i * 260,
                duration: 360,
                ease: 'Back.easeOut',
                onStart: () =>
                {
                    audio.sfx.countTick(0.5 + i * 0.25);
                    haptics.tick();
                }
            });
        }
    }

    /**
     * Оставшееся время «набегает» от 0 до итога с тиканьем (тон растёт к концу); плашка подпрыгивает в конце.
     * Ширина плашки — по итоговому тексту (задана при создании).
     */
    private countUp (pill: ReturnType<typeof makeJellyPill>, total: number): void
    {
        if (total <= 0)
        {
            return;
        }

        const duration = Math.min(FEEL.countUpMaxMs, total * FEEL.countUpPerSecMs);
        let shown = -1;
        let lastTick = -1e9;
        pill.setLabel(STRINGS.timeLeft(0));

        this.tweens.addCounter({
            from: 0,
            to: total,
            delay: 350,
            duration,
            ease: 'Quad.easeOut',
            onUpdate: (tween) =>
            {
                const v = Math.round(tween.getValue() ?? total);

                if (v === shown)
                {
                    return;
                }

                shown = v;
                pill.setLabel(STRINGS.timeLeft(v));

                // Тиканье не чаще раза в 40 мс — на быстром счёте звук не сливается в гул.
                const now = this.time.now;

                if (now - lastTick >= 40)
                {
                    lastTick = now;
                    audio.sfx.countTick(v / total);
                }
            },
            onComplete: () =>
            {
                pill.setLabel(STRINGS.timeLeft(total));
                haptics.tick();
                this.tweens.add({ targets: pill, scale: { from: 1.12, to: 1 }, duration: 260, ease: 'Back.easeOut' });
            }
        });
    }

    /**
     * Большая печать-лапка «СПАСЁН • УРОВЕНЬ N» штампуется на коробку: падает сверху (уменьшаясь),
     * сплющивается при ударе, экран чуть вздрагивает, звучит «чпок» и вибрация. Тайминги — FEEL.stamp*.
     */
    private stampWin (levelId: number, x: number, y: number): void
    {
        const t = PAW_STAMP_TEX.ring;
        redrawCanvasTexture(this, TEX.pawStampRing, t.width, t.height, (c) => drawPawStampTexture(c, 'ring', STRINGS.stampRing(levelId)));
        const s = R.stampR / (58 * t.scale);
        const stamp = this.add.image(x, y, TEX.pawStampRing)
            .setOrigin(t.cx / t.width, t.cy / t.height)
            .setAngle(R.stampAngle + 10)
            .setScale(s * FEEL.stampFromScale)
            .setAlpha(0)
            .setDepth(D.fx + 2)
            .setName('win-stamp');

        this.tweens.chain({
            targets: stamp,
            tweens: [
                { scale: s, angle: R.stampAngle, alpha: 1, delay: FEEL.stampDelayMs, duration: FEEL.stampDropMs, ease: 'Quad.easeIn', onComplete: () => this.stampHit(x, y) },
                { scaleX: s * (1 + FEEL.stampSquash), scaleY: s * (1 - FEEL.stampSquash), duration: 70, ease: 'Quad.easeOut' },
                { scaleX: s, scaleY: s, duration: 280, ease: 'Back.easeOut' }
            ]
        });
    }

    /** Удар печати: кольцо-всплеск, лёгкая тряска, звук и вибрация. */
    private stampHit (x: number, y: number): void
    {
        const ring = this.add.image(x, y, TEX.fxRing).setTint(STYLE_COLORS.mint).setDepth(D.fx + 0.4).setScale(1.2);
        this.tweens.add({ targets: ring, scale: 3.2, alpha: 0, duration: 420, ease: 'Quad.easeOut', onComplete: () => ring.destroy() });
        // Плавная тряска (TraumaShake; в спокойном режиме её нет).
        sceneShaker(this).add(FEEL.stampShake.duration, FEEL.stampShake.intensity, FEEL.stampShake.intensity);
        audio.sfx.click();
        haptics.special();
    }

    private celebrate (y: number): void
    {
        const confetti = this.add.particles(0, 0, TEX.particleStar, {
            emitting: false,
            speed: { min: 250, max: 620 },
            angle: { min: 235, max: 305 },
            gravityY: 700,
            lifespan: 2400,
            scale: { start: 0.9, end: 0.4 },
            rotate: { start: 0, end: 540 },
            tint: [ ...TILE_COLORS ]
        }).setDepth(D.fx + 1);

        confetti.explode(70, SAFE_AREA.width / 2, y);
        this.time.delayedCall(450, () => confetti.explode(40, SAFE_AREA.width * 0.25, y + 40));
        this.time.delayedCall(800, () => confetti.explode(40, SAFE_AREA.width * 0.75, y + 40));
    }

    /** Лава: мишка закопчён и дымится. */
    private sooty (hero: HeroView): void
    {
        const cx = hero.artX(0);
        hero.sprite.setTint(0x7c6c6e);
        hero.setSweatTint(0x3a2a30);
        this.add.particles(0, 0, TEX.uiPuff, {
            x: { min: cx - 40, max: cx + 40 },
            y: hero.artY(-185),
            speedY: { min: -70, max: -40 },
            speedX: { min: -20, max: 20 },
            lifespan: 1500,
            frequency: 170,
            scale: { start: 0.7, end: 1.9 },
            alpha: { start: 0.65, end: 0 },
            tint: 0x4a3a44
        }).setDepth(D.front + 0.5);
    }

    private go (key: string, data: object): void
    {
        fadeTo(this, () => this.scene.start(key, data));
    }
}

/**
 * Лист мира под кадром: верхний край свой у каждого мира — волна (вода), рваный камень с огненной каймой (лава),
 * орнамент майя (пустыня), сугроб-фестоны (мороз), доски с листьями (джунгли), металл с заклёпками (космос).
 */
function drawSheet (g: Phaser.GameObjects.Graphics, world: WorldId, left: number, right: number, top: number, bottom: number): void
{
    const body = SHEET[world].body;
    const pts: Phaser.Math.Vector2[] = [];
    const edge = (f: (x: number) => number, step: number): void =>
    {
        pts.length = 0;
        pts.push(new Phaser.Math.Vector2(left, bottom));

        for (let x = left; x < right; x += step)
        {
            pts.push(new Phaser.Math.Vector2(x, f(x)));
        }

        pts.push(new Phaser.Math.Vector2(right, f(right)), new Phaser.Math.Vector2(right, bottom));
    };
    const shadow = (dy: number, alpha: number): void =>
    {
        g.fillStyle(0x000000, alpha);
        g.fillPoints(pts.map((p, i) => (i === 0 || i === pts.length - 1 ? p : new Phaser.Math.Vector2(p.x, p.y - dy))), true);
    };

    switch (world)
    {
        case 'water':
        {
            edge((x) => top + Math.sin(x / 40) * 9, 8);
            shadow(6, 0.12);
            g.fillStyle(0x7fd8f0, 1);
            g.fillPoints(pts.map((p, i) => (i === 0 || i === pts.length - 1 ? p : new Phaser.Math.Vector2(p.x, p.y - 4))), true);
            g.fillStyle(body, 1);
            g.fillPoints(pts.map((p, i) => (i === 0 || i === pts.length - 1 ? p : new Phaser.Math.Vector2(p.x, p.y + 8))), true);
            g.lineStyle(5, 0xffffff, 1);
            g.strokePoints(pts.slice(1, -1).map((p) => new Phaser.Math.Vector2(p.x, p.y + 8)), false);
            break;
        }
        case 'lava':
        {
            edge((x) => top + ((Math.floor(x / 34) * 7919) % 5) * 4 - 4 + (x % 34) * 0.18, 17);
            g.fillStyle(0xff8a2a, 1);
            g.fillPoints(pts.map((p, i) => (i === 0 || i === pts.length - 1 ? p : new Phaser.Math.Vector2(p.x, p.y - 6))), true);
            g.fillStyle(0xffd23f, 0.9);
            g.fillPoints(pts.map((p, i) => (i === 0 || i === pts.length - 1 ? p : new Phaser.Math.Vector2(p.x, p.y - 2))), true);
            g.fillStyle(body, 1);
            g.fillPoints(pts.map((p, i) => (i === 0 || i === pts.length - 1 ? p : new Phaser.Math.Vector2(p.x, p.y + 4))), true);
            break;
        }
        case 'sand':
        {
            g.fillStyle(0x000000, 0.12);
            g.fillRect(left, top - 6, right - left, bottom - top + 6);
            g.fillStyle(0x2fa58a, 1);
            g.fillRect(left, top, right - left, 34);
            // Орнамент «меандр»: кремовые ступеньки на нефритовой ленте.
            g.fillStyle(0xfff3da, 1);

            for (let x = left - 10; x < right; x += 40)
            {
                g.fillRect(x, top + 6, 24, 5);
                g.fillRect(x + 19, top + 6, 5, 22);
                g.fillRect(x + 8, top + 23, 16, 5);
                g.fillRect(x + 8, top + 15, 5, 13);
            }

            g.fillStyle(0x1d7a64, 1);
            g.fillRect(left, top + 34, right - left, 5);
            g.fillStyle(body, 1);
            g.fillRect(left, top + 39, right - left, bottom - top - 39);
            break;
        }
        case 'snow':
        {
            g.fillStyle(body, 1);
            g.fillRect(left, top + 10, right - left, bottom - top - 10);
            g.fillStyle(0xb9d8f2, 1);

            for (let x = left; x < right + 40; x += 64)
            {
                g.fillCircle(x, top + 16, 38);
            }

            g.fillStyle(0xffffff, 1);

            for (let x = left; x < right + 40; x += 64)
            {
                g.fillCircle(x, top + 12, 36);
            }

            g.fillRect(left, top + 12, right - left, 30);
            g.fillStyle(body, 1);
            g.fillRect(left, top + 42, right - left, bottom - top - 42);
            break;
        }
        case 'vines':
        {
            g.fillStyle(0x000000, 0.18);
            g.fillRect(left, top - 6, right - left, bottom - top + 6);
            g.fillStyle(body, 1);
            g.fillRect(left, top, right - left, bottom - top);
            // Доски: тёмные стыки и сучки.
            g.fillStyle(0x8a5530, 1);

            for (let y = top; y < bottom; y += 64)
            {
                g.fillRect(left, y, right - left, 4);
            }

            for (let y = top + 18; y < bottom; y += 64)
            {
                for (let x = left + ((y * 7) % 90) + 40; x < right; x += 230)
                {
                    g.fillRect(x, y + 4, 4, 42);
                    g.fillEllipse(x + 60, y + 22, 12, 7);
                }
            }

            // Листья по краю.
            for (let x = left + 10; x < right; x += 58)
            {
                const a = ((x * 31) % 7) / 7 - 0.5;
                g.fillStyle(x % 3 ? 0x3bb86a : 0x2e9a55, 1);
                g.fillEllipse(x, top - 2 + a * 6, 46, 18);
            }

            break;
        }
        case 'air':
        {
            g.fillStyle(0x000000, 0.2);
            g.fillRect(left, top - 6, right - left, bottom - top + 6);
            g.fillStyle(0x8f86c9, 1);
            g.fillRect(left, top, right - left, 14);
            g.fillStyle(body, 1);
            g.fillRect(left, top + 14, right - left, bottom - top - 14);
            g.fillStyle(0xd8d2ff, 1);

            for (let x = left + 24; x < right; x += 56)
            {
                g.fillCircle(x, top + 7, 4);
            }

            g.lineStyle(2, 0x2c245e, 0.6);

            for (let y = top + 140; y < bottom; y += 180)
            {
                g.lineBetween(left, y, right, y);
            }

            break;
        }
    }
}
