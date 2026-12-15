import Phaser from 'phaser';
import type { RoomTheme } from '../../config/gameConfig';
import { FEEL, roomThemeFor, SAFE_AREA, STYLE_COLORS, TILE_COLORS } from '../../config/gameConfig';
import { STRINGS } from '../../config/strings';
import { redrawCanvasTexture } from '../assets/loadTextures';
import { drawPawStampTexture, PAW_STAMP_TEX } from '../assets/pawArt';
import { HERO_LINES } from '../assets/heroArt';
import { TEX } from '../assets/textureKeys';
import { getLevel, getNextLevel } from '../levelRegistry';
import { audio, haptics, progress } from '../services';
import { HeroView } from '../view/HeroView';
import { sceneShaker } from '../view/TraumaShake';
import { fitCameraToSafeArea, safeInsets, visibleRect } from '../view/safeArea';
import { CREAM_CSS, drawWorldBackground, fadeIn, fadeTo, makeHeavyText, makeJellyButton, makeJellyPill, makeToyPanel, makeToyText } from '../view/ui';
import type { ResultSceneData } from './keys';
import { SceneKeys } from './keys';

/** Раскладка экрана результата в координатах безопасной области 720×1280. */
const R = {
    /** Все отступы — от верха группы (группа центрируется по видимой области с учётом вырезов). */
    groupH: 1030,
    panelW: 640,
    panelH: 600,
    titleY: 110,
    floorY: 510,
    heroScale: 0.7,
    infoY: 678,
    noteY: 746,
    primaryY: 852,
    secondaryY: 972,
    /** Печать «СПАСЁН • УРОВЕНЬ N» на победе: центр (от середины и от верха группы), радиус края, наклон. */
    stampDX: 220,
    stampY: 372,
    stampR: 100,
    stampAngle: -14
} as const;

/** Глубины внутри сцены: мишка, жидкость перед ним, эффекты. */
const D = { hero: 2, liquid: 3, fx: 4 } as const;

/**
 * Экран результата в коробке мира уровня, мишка — в образе уровня. Победа — мишка прыгает, конфетти,
 * оставшееся время и рекорд. Провал — смешной: в воде мишка промок (капли, пузыри), в лаве — закопчён и дымится.
 */
export class Result extends Phaser.Scene
{
    private data_!: ResultSceneData;
    private hero: HeroView | null = null;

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
        const cx = SAFE_AREA.width / 2;
        // Уровни бесконечные: после победы следующий уровень есть всегда.
        const next = getNextLevel(levelId);
        const vis = visibleRect(this);
        const insets = safeInsets(this);
        // Группа (коробка, подписи, кнопки) по центру между «чёлкой» и полосой «домой».
        const top = vis.top + insets.top + 24;
        const bottom = vis.bottom - insets.bottom - 24;
        const oy = Math.round(top + Math.max(0, (bottom - top - R.groupH) / 2));

        drawWorldBackground(this, theme.board, vis);

        const panel = makeToyPanel(this, cx, oy + R.panelH / 2, R.panelW, R.panelH, theme);
        const dy = oy;
        makeJellyPill(this, cx, panel.innerTop - 14, STRINGS.level(levelId), { kind: theme.id, faceHeight: 56, fontSize: 30, minWidth: 240 })
            .setDepth(D.fx);

        makeToyText(this, cx, R.titleY + dy, won ? STRINGS.won : STRINGS.lost, { size: won ? 66 : 76 }).setDepth(D.fx);

        const hero = new HeroView(this, level.hero, cx, R.floorY + dy - 4, D.hero, R.heroScale);
        this.hero = hero;
        // Подписи под коробкой — на фоне мира: на мятном тёмные, на винном кремовые.
        const noteColor = theme.dark ? CREAM_CSS : STYLE_COLORS.inkCss;

        if (won)
        {
            hero.setState('saved');
            this.celebrate(R.floorY + dy - 120);

            const timePill = makeJellyPill(this, cx, R.infoY + dy, STRINGS.timeLeft(timeLeftSec), { kind: 'cream', faceHeight: 62, fontSize: 32 }).setDepth(D.fx);
            this.countUp(timePill, timeLeftSec);
            this.stampWin(levelId, cx + R.stampDX, R.stampY + dy);
            const best = progress.bestTimeLeft(levelId);

            if (best !== null)
            {
                makeHeavyText(this, cx, R.noteY + dy, STRINGS.best(best), 26, noteColor).setDepth(D.fx);
            }
        }
        else
        {
            hero.setState('panic');

            if (theme.id === 'lava')
            {
                this.sooty(hero, R.floorY + dy, panel.innerLeft, panel.innerRight, panel.innerBottom, theme);
            }
            else if (theme.id === 'water' || theme.id === 'vines')
            {
                // Джунгли: лиана порвалась — мишка плюхнулся в реку и вынырнул с кувшинкой на голове.
                this.soaked(hero, R.floorY + dy, panel.innerLeft, panel.innerRight, panel.innerBottom, theme);

                if (theme.id === 'vines')
                {
                    this.lilyPad(hero);
                }
            }
            else if (theme.id === 'air')
            {
                this.breathless(hero);
            }
            else
            {
                this.buried(hero, R.floorY + dy, panel.innerLeft, panel.innerRight, panel.innerBottom, theme);
            }

            makeJellyPill(this, cx, R.infoY + dy, STRINGS.lostComic[theme.id], { kind: 'cream', faceHeight: 62, fontSize: 30 }).setDepth(D.fx);
            makeHeavyText(this, cx, R.noteY + dy, reason === 'time' ? STRINGS.lostTime : STRINGS.lostThreat, 26, noteColor).setDepth(D.fx);
        }

        if (won)
        {
            makeJellyButton(this, cx, R.primaryY + dy, STRINGS.next, () => this.go(SceneKeys.Level, { levelId: next.id }),
                { kind: 'mint', width: 420, name: 'btn-primary' });
        }
        else
        {
            makeJellyButton(this, cx, R.primaryY + dy, won ? STRINGS.restart : STRINGS.retry, () => this.go(SceneKeys.Level, { levelId }),
                { kind: 'mint', width: 420, name: 'btn-primary' });
        }

        makeJellyButton(this, cx, R.secondaryY + dy, STRINGS.menu, () => this.go(SceneKeys.Menu, {}),
            { kind: 'cream', width: 320, faceHeight: 80, fontSize: 36, name: 'btn-menu' });

        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
        {
            this.hero = null;
        });
    }

    override update (_time: number, delta: number): void
    {
        this.hero?.update(delta);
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

    /** Вода: мишка стоит по колено в луже, с макушки капает, всплывают пузырьки. */
    private soaked (hero: HeroView, floorY: number, left: number, right: number, bottom: number, theme: RoomTheme): void
    {
        const top = floorY - 46;
        const water = this.add.graphics().setDepth(D.liquid);
        const wave = (y0: number, amp: number, phase: number): Phaser.Math.Vector2[] =>
        {
            const pts: Phaser.Math.Vector2[] = [];

            for (let x = left - 4; x <= right + 4; x += 16)
            {
                pts.push(new Phaser.Math.Vector2(x, y0 + Math.sin(x / 38 + phase) * amp));
            }

            pts.push(new Phaser.Math.Vector2(right + 4, bottom + 4), new Phaser.Math.Vector2(left - 4, bottom + 4));

            return pts;
        };

        water.fillStyle(0x0d86bf, 0.85);
        water.fillPoints(wave(top - 6, 5, 1.3), true);
        water.fillStyle(0x22b8e0, 0.78);
        water.fillPoints(wave(top, 6, 0), true);
        water.lineStyle(4, 0xffffff, 0.85);
        water.strokePoints(wave(top, 6, 0).slice(0, -2), false);
        // Вода чуть колышется.
        this.tweens.add({ targets: water, y: 5, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

        // Капли с головы и ушей.
        this.add.particles(0, 0, TEX.fxSweat, {
            x: { min: hero.artX(-60), max: hero.artX(60) },
            y: { min: hero.artY(-170), max: hero.artY(-110) },
            speedY: { min: 40, max: 90 },
            gravityY: 520,
            lifespan: 700,
            frequency: 140,
            scale: { min: 0.7, max: 1 },
            alpha: { start: 1, end: 0.2 },
            tint: theme.id === 'vines' ? 0x7fd8f0 : theme.hud.gaugeLight
        }).setDepth(D.fx);

        this.add.particles(0, 0, TEX.waterBubble, {
            x: { min: left + 20, max: right - 20 },
            y: { min: top + 20, max: bottom - 10 },
            speedY: { min: -60, max: -30 },
            lifespan: 900,
            frequency: 260,
            scale: { start: 0.6, end: 1 },
            alpha: { start: 0.9, end: 0 }
        }).setDepth(D.liquid + 0.1);
    }

    /** Кувшинка на макушке (провал в джунглях): лист с вырезом и розовый цветок, чуть покачивается. */
    private lilyPad (hero: HeroView): void
    {
        const x = hero.artX(0);
        const y = hero.artY(-172);
        const g = this.add.graphics({ x, y }).setDepth(D.fx);
        g.fillStyle(0x2e9a55, 1);
        g.fillEllipse(0, 2, 112, 34);
        g.fillStyle(0x3bb86a, 1);
        g.fillEllipse(0, -2, 104, 26);
        g.lineStyle(2, 0x9be8a8, 1);
        g.lineBetween(0, -2, 40, -8);
        g.lineBetween(0, -2, -36, 4);
        const flower = this.add.graphics({ x: x - 14, y: y - 10 }).setDepth(D.fx + 0.1);

        for (let i = 0; i < 6; i++)
        {
            const a = (i / 6) * Math.PI * 2;
            flower.fillStyle(0xff6aa2, 1);
            flower.fillEllipse(Math.cos(a) * 8, Math.sin(a) * 5, 14, 9);
        }

        flower.fillStyle(0xffd84a, 1);
        flower.fillCircle(0, 0, 5);
        this.tweens.add({ targets: [ g, flower ], angle: { from: -5, to: 5 }, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }

    /** Лава: мишка закопчён и дымится, внизу светится остывающая лава, летят угольки. */
    private sooty (hero: HeroView, floorY: number, left: number, right: number, bottom: number, theme: RoomTheme): void
    {
        const cx = hero.artX(0);
        // Закопчён: мишка темнее, с него сыплются хлопья сажи (вместо капель пота).
        hero.sprite.setTint(0x7c6c6e);
        hero.setSweatTint(0x3a2a30);

        const top = floorY - 30;
        const lava = this.add.graphics().setDepth(D.liquid);
        const pts: Phaser.Math.Vector2[] = [];

        for (let x = left - 4; x <= right + 4; x += 16)
        {
            pts.push(new Phaser.Math.Vector2(x, top + Math.sin(x / 30) * 4 + Math.sin(x / 11) * 2));
        }

        pts.push(new Phaser.Math.Vector2(right + 4, bottom + 4), new Phaser.Math.Vector2(left - 4, bottom + 4));
        lava.fillStyle(0xe2401e, 1);
        lava.fillPoints(pts, true);
        lava.lineStyle(5, theme.hud.gaugeLight, 1);
        lava.strokePoints(pts.slice(0, -2), false);
        this.add.image(cx, top + 4, TEX.glowDot).setDisplaySize(right - left, 90).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.5).setDepth(D.liquid + 0.1);

        // Дым над макушкой: облачка поднимаются, растут и тают.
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
        }).setDepth(D.fx);

        this.add.particles(0, 0, TEX.glowDot, {
            x: { min: left + 20, max: right - 20 },
            y: top,
            speedY: { min: -120, max: -50 },
            speedX: { min: -25, max: 25 },
            lifespan: 1000,
            frequency: 120,
            scale: { start: 0.45, end: 0.1 },
            blendMode: Phaser.BlendModes.ADD
        }).setDepth(D.fx);
    }

    /** Песок, снег, лианы: мишка по колено в куче своего мира, сверху ещё сыплется (листья кружатся). */
    private buried (hero: HeroView, floorY: number, left: number, right: number, bottom: number, theme: RoomTheme): void
    {
        const top = floorY - 40;
        const pile = this.add.graphics().setDepth(D.liquid);
        const pts: Phaser.Math.Vector2[] = [];
        const snow = theme.id === 'snow';

        for (let x = left - 4; x <= right + 4; x += 12)
        {
            // Снег — буграми, песок и чаща — пологими волнами.
            const bump = snow ? -Math.abs(Math.sin(x / 26)) * 12 : Math.sin(x / 34) * 6 + Math.sin(x / 13) * 2;
            pts.push(new Phaser.Math.Vector2(x, top + bump));
        }

        pts.push(new Phaser.Math.Vector2(right + 4, bottom + 4), new Phaser.Math.Vector2(left - 4, bottom + 4));
        const body = snow ? 0xffffff : theme.hud.gauge;
        const light = snow ? 0xd6ecff : theme.hud.gaugeLight;
        pile.fillStyle(body, 1);
        pile.fillPoints(pts, true);
        pile.lineStyle(5, light, 1);
        pile.strokePoints(pts.slice(0, -2), false);

        const cx = hero.artX(0);
        const texture = theme.id === 'vines' ? TEX.threatLeaf : TEX.particleDot;
        this.add.particles(0, 0, texture, {
            x: { min: cx - 120, max: cx + 120 },
            y: hero.artY(-260),
            speedY: { min: 60, max: 140 },
            speedX: { min: -20, max: 20 },
            rotate: theme.id === 'vines' ? { min: 0, max: 360 } : 0,
            lifespan: 1400,
            frequency: theme.id === 'vines' ? 260 : 60,
            scale: theme.id === 'vines' ? { min: 0.5, max: 0.8 } : { min: 0.25, max: 0.5 },
            alpha: { start: 1, end: 0.3 },
            tint: snow ? 0xffffff : theme.id === 'vines' ? 0xffffff : theme.hud.gauge
        }).setDepth(D.fx);
    }

    /** Космос: вокруг головы мишки — крошечный пузырь воздуха, вокруг мерцают звёздочки. */
    private breathless (hero: HeroView): void
    {
        const cx = hero.artX(0);
        const cy = hero.artY(HERO_LINES.headY) + 6;
        const r = (hero.artX(72) - cx) * 1.35;
        const rim = this.add.graphics().setDepth(D.fx);
        rim.lineStyle(14, 0x7fe9ff, 0.25);
        rim.strokeCircle(cx, cy, r);
        rim.lineStyle(4, 0xbfefff, 1);
        rim.strokeCircle(cx, cy, r);
        rim.lineStyle(7, 0xffffff, 0.85);
        rim.beginPath();
        rim.arc(cx, cy, r - 12, Math.PI * 1.08, Math.PI * 1.36);
        rim.strokePath();
        // Пузырь чуть «дышит».
        this.tweens.add({ targets: rim, scale: 1.03, x: -cx * 0.03, y: -cy * 0.03, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

        this.add.particles(0, 0, TEX.particleStar, {
            x: { min: cx - 180, max: cx + 180 },
            y: { min: cy - 120, max: cy + 160 },
            lifespan: 1200,
            frequency: 160,
            scale: { start: 0, end: 0.6, ease: 'Sine.easeOut' },
            alpha: { start: 1, end: 0 },
            tint: [ 0xffe27a, 0xffffff, 0x7fe9ff ]
        }).setDepth(D.fx);
    }

    private go (key: string, data: object): void
    {
        fadeTo(this, () => this.scene.start(key, data));
    }
}
