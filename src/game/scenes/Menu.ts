import Phaser from 'phaser';
import type { LevelNodeState } from '../../config/gameConfig';
import { BOARD_THEMES, ROOM_THEMES, roomThemeFor, SAFE_AREA, STYLE_COLORS, UNLOCK_ALL_LEVELS } from '../../config/gameConfig';
import { STRINGS } from '../../config/strings';
import type { LevelData } from '../../core/level';
import { LEVEL_NODE } from '../assets/placeholders';
import { levelNodeTextureKeys, TEX } from '../assets/textureKeys';
import { LEVELS } from '../levelRegistry';
import { audio, progress } from '../services';
import { KingView } from '../view/KingView';
import { fitCameraToSafeArea, safeInsets, visibleRect } from '../view/safeArea';
import { addKingBlocks, CREAM_CSS, drawWorldBackground, fadeIn, FONT_HEAVY, fadeTo, makeHeavyText, makeJellyButton, makeJellyPill, makeSettingsToggles, makeToyPanel, makeToyText, uiPressFeedback } from '../view/ui';
import { SceneKeys } from './keys';

/** Раскладка меню в координатах безопасной области 720×1280 (на вытянутых экранах верх и низ раздвигаются). */
const M = {
    titleY: 86,
    titleGap: 94,
    taglineY: 254,
    kingFloorY: 548,
    kingScale: 0.38,
    blocksScale: 0.82,
    panelW: 664,
    panelH: 218,
    panelY: [ 704, 948 ],
    nodeSize: 100,
    nodeStep: 122,
    playY: 1158,
    resetY: 1238,
    /** Выключатели звука, музыки и вибрации: столбик справа от короля. */
    togglesX: 646,
    togglesY: 420,
    toggleSize: 62,
    toggleGap: 88
} as const;

/** Мир на карте уровней: вода (1–5) и лава (6–10) — по типу угрозы уровня. */
type World = 'water' | 'lava';

/** Главное меню: название игрушечными буквами, король, карта уровней по мирам, «Играть». */
export class Menu extends Phaser.Scene
{
    private king: KingView | null = null;

    constructor ()
    {
        super(SceneKeys.Menu);
    }

    create (): void
    {
        fitCameraToSafeArea(this);
        fadeIn(this);

        const vis = visibleRect(this);
        const insets = safeInsets(this);
        const cx = SAFE_AREA.width / 2;

        // На вытянутых экранах заголовок поднимается, кнопки опускаются (середина — по центру),
        // но не заходят под «чёлку» и полосу «домой».
        const extraTop = Math.max(0, -vis.top);
        const extraBottom = Math.max(0, vis.bottom - SAFE_AREA.height);
        const topDy = Math.max(-extraTop * 0.45, vis.top + insets.top + 30 - (M.titleY - 56));
        const bottomDy = Math.min(extraBottom * 0.45, vis.bottom - insets.bottom - 30 - (M.resetY + 20));

        drawWorldBackground(this, BOARD_THEMES.water, vis);

        // ---------- название и король ----------
        const t1 = makeToyText(this, cx, M.titleY + topDy, STRINGS.brand[0], { size: 106 });
        const t2 = makeToyText(this, cx + 18, M.titleY + M.titleGap + topDy, STRINGS.brand[1], { size: 88 });
        // Буквы чуть покачиваются, как игрушки на полке.
        this.tweens.add({ targets: t1, angle: { from: -1.5, to: 1.5 }, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.tweens.add({ targets: t2, angle: { from: 1.2, to: -1.2 }, duration: 2100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

        makeJellyPill(this, cx, M.taglineY + topDy * 0.5, STRINGS.title, { kind: 'water', faceHeight: 58, fontSize: 30 })
            .setDepth(2);

        const feetY = addKingBlocks(this, cx, M.kingFloorY, M.blocksScale);
        this.king = new KingView(this, cx, feetY, 1, M.kingScale);
        // Король покачивается на кубиках (дыхание и моргание — свои, из KingView).
        this.tweens.add({ targets: this.king.sprite, y: feetY - 10, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

        makeSettingsToggles(this, M.togglesX, M.togglesY, { size: M.toggleSize, gap: M.toggleGap, vertical: true }).setDepth(3);

        // Спокойная музыка мира воды (зазвучит после первого касания — так требует браузер).
        audio.music.play('water', 0);

        // ---------- карта уровней: два мира ----------
        const ids = LEVELS.map((l) => l.id);
        const next = this.firstPlayableLevel(ids);
        const worlds: World[] = [ 'water', 'lava' ];

        worlds.forEach((world, wi) =>
        {
            const levels = LEVELS.filter((l) => (roomThemeFor(l.threatType).id === world));
            this.createWorld(world, levels, M.panelY[wi], ids, next);
        });

        // ---------- «Играть» и сброс ----------
        makeJellyButton(this, cx, M.playY + bottomDy, next ? STRINGS.play : STRINGS.allDone, () =>
        {
            this.startLevel((next ?? LEVELS[0]).id);
        }, { kind: 'mint', minWidth: next ? 340 : 0, faceHeight: 96, fontSize: next ? 46 : 36, name: 'btn-play' });

        const reset = makeHeavyText(this, cx, M.resetY + bottomDy, STRINGS.resetProgress, 26, STYLE_COLORS.inkCss)
            .setAlpha(0.6)
            .setName('btn-reset')
            .setInteractive({ useHandCursor: true });
        // Подчёркивание «ссылки».
        this.add.rectangle(cx, M.resetY + bottomDy + 19, reset.width, 3, STYLE_COLORS.ink, 0.35);
        reset.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, async () =>
        {
            uiPressFeedback();
            await progress.reset();
            this.scene.restart();
        });

        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
        {
            this.king = null;
        });
    }

    override update (_time: number, delta: number): void
    {
        this.king?.update(delta);
    }

    /** Первый открытый, но не пройденный уровень. */
    private firstPlayableLevel (ids: number[]): LevelData | undefined
    {
        return LEVELS.find((l) => progress.isUnlocked(l.id, ids) && !progress.isCompleted(l.id));
    }

    /** Панель-коробка мира с тегом и узлами уровней на «тропинке». */
    private createWorld (world: World, levels: LevelData[], y: number, ids: number[], next: LevelData | undefined): void
    {
        if (levels.length === 0)
        {
            return;
        }

        const cx = SAFE_AREA.width / 2;
        const theme = ROOM_THEMES[world];
        const panel = makeToyPanel(this, cx, y, M.panelW, M.panelH, theme);
        const midY = (panel.innerTop + panel.innerBottom) / 2 + 12;
        const count = levels.length;
        const step = Math.min(M.nodeStep, (panel.innerRight - panel.innerLeft - M.nodeSize) / Math.max(1, count - 1));
        const x0 = cx - step * (count - 1) / 2;
        const nodeY = (i: number) => midY + (i % 2 ? -12 : 12);

        // Тропинка между узлами: пунктир цвета гирлянды мира.
        const path = this.add.graphics();
        const dot = world === 'water' ? STYLE_COLORS.ink : 0xffd27a;
        path.fillStyle(dot, world === 'water' ? 0.28 : 0.55);

        for (let i = 0; i < count - 1; i++)
        {
            for (let k = 1; k < 5; k++)
            {
                const u = k / 5;
                path.fillCircle(x0 + step * (i + u), nodeY(i) + (nodeY(i + 1) - nodeY(i)) * u, 4);
            }
        }

        levels.forEach((level, i) => this.createLevelNode(level, world, x0 + step * i, nodeY(i), ids, level === next));

        // Тег мира на верхней кромке коробки.
        makeJellyPill(this, panel.innerLeft + 92, y - M.panelH / 2 + 4, STRINGS.world[world], {
            kind: world === 'water' ? 'cream' : 'lava', faceHeight: 52, fontSize: 28, minWidth: 150
        });
    }

    private createLevelNode (level: LevelData, world: World, x: number, y: number, ids: number[], isNext: boolean): void
    {
        const done = progress.isCompleted(level.id);
        // Пройденный уровень всегда открыт (даже если прогресс по соседним сброшен вручную).
        const unlocked = UNLOCK_ALL_LEVELS || done || progress.isUnlocked(level.id, ids);
        const state: LevelNodeState = !unlocked ? 'locked' : done ? 'done' : 'open';
        const keys = levelNodeTextureKeys(world, state);
        const scale = M.nodeSize / LEVEL_NODE.size;
        const th = LEVEL_NODE.thickness * scale;

        const base = this.add.image(0, th, keys.base).setScale(scale);
        const face = this.add.image(0, 0, keys.face).setScale(scale);
        const parts: Phaser.GameObjects.GameObject[] = [ base, face ];
        const content: Phaser.GameObjects.Components.Transform[] = [ face ];

        if (state === 'locked')
        {
            const lock = this.add.image(0, -2, TEX.uiLock).setScale(0.82).setAlpha(0.95);
            parts.push(lock);
            content.push(lock);
        }
        else
        {
            const num = this.add.text(0, 1, String(level.id), {
                fontFamily: FONT_HEAVY,
                fontSize: '50px',
                fontStyle: '900',
                color: CREAM_CSS,
                stroke: STYLE_COLORS.inkCss,
                strokeThickness: 9
            }).setOrigin(0.5);
            parts.push(num);
            content.push(num);
        }

        if (done)
        {
            const check = this.add.image(34, -34, TEX.uiCheck).setScale(0.82);
            parts.push(check);
            content.push(check);
        }

        const node = this.add.container(x, y, parts).setName(`level-node-${level.id}`);
        node.setSize(M.nodeSize, M.nodeSize + th);

        // Следующий уровень зовёт: узел подпрыгивает.
        if (isNext && unlocked)
        {
            this.tweens.add({ targets: node, y: y - 8, scaleX: 1.04, scaleY: 1.04, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        }

        if (!unlocked)
        {
            return;
        }

        // Нажатие = просадка лица на толщину (без твинов).
        const rest = content.map((o) => o.y);
        const press = (on: boolean) => content.forEach((o, i) => o.setY(rest[i] + (on ? th * 0.8 : 0)));

        let down = false;
        node.setInteractive({ useHandCursor: true });
        node.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () =>
        {
            down = true;
            press(true);
            uiPressFeedback();
        });
        node.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () =>
        {
            down = false;
            press(false);
        });
        node.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () =>
        {
            press(false);

            if (down)
            {
                down = false;
                this.startLevel(level.id);
            }
        });
    }

    private startLevel (levelId: number): void
    {
        fadeTo(this, () => this.scene.start(SceneKeys.Level, { levelId }));
    }
}
