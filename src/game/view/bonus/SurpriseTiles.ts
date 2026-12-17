import Phaser from 'phaser';
import { DEPTH, STYLE_COLORS } from '../../../config/gameConfig';
import { STRINGS } from '../../../config/strings';
import type { Board, Pos } from '../../../core';
import type { WorldId } from '../../../core/chapters';
import type { ActiveSurprise, SurpriseDirector } from '../../../core/surprises';
import { SURPRISE_RULES } from '../../../core/surprises';
import { CAPSULE } from '../../assets/bonusArt';
import { ensureSurpriseTexture } from '../../assets/loadTextures';
import { TILE_TEXTURE_SIZE } from '../../assets/placeholders';
import type { BoardView } from '../BoardView';
import { FONT_HEAVY } from '../ui';

/** Подпись над фишкой: выскакивает, держится и тает. */
interface Tag
{
    readonly box: Phaser.GameObjects.Container;
    readonly back: Phaser.GameObjects.Graphics;
    readonly label: Phaser.GameObjects.Text;
    /** Фишка, над которой висит подпись (−1 — просто место на поле). */
    id: number;
    elapsed: number;
    holdMs: number;
    active: boolean;
}

interface Drop
{
    readonly x: number;
    readonly y: number;
    readonly delay: number;
    elapsed: number;
}

const TAG_IN_MS = 180;
const TAG_OUT_MS = 260;
const TAG_HEIGHT = 50;
const SPILL_MS = 620;
const RED = 0xc42446;
const WHITE = 0xffffff;
const MINT = 0x3bddb0;
const TWINKLES = [ 0xff4d6d, 0xffe14a, 0x3b9bff ] as const;
/** Подсветка сюрприза: подпись при появлении (мс) и сколько идут волны вокруг плитки (с). */
const NAME_MS = 2000;
const TIP_MS = 3200;
const WAVES_SEC = 2;
const HOT = 0xff4d6d;

/**
 * Плитки-сюрпризы на поле: вид капсулы поверх обычной фишки, фитиль протечки, покачивания шалостей,
 * короткие подписи («прилипла!», «хи-хи!») и капли пролившейся протечки.
 */
export class SurpriseTiles
{
    private readonly scene: Phaser.Scene;
    private readonly view: BoardView;
    private readonly board: Board;
    private readonly director: SurpriseDirector;
    private readonly world: WorldId;
    private readonly fuse: Phaser.GameObjects.Graphics;
    private readonly spillG: Phaser.GameObjects.Graphics;
    private readonly tags: Tag[] = [];
    private drops: Drop[] = [];
    private clock = 0;
    /** Когда появился каждый сюрприз (по this.clock): первые секунды подсветка ярче. */
    private readonly born = new Map<number, number>();
    /** Попытка сдвинуть липучку: сколько мс идёт рывок (−1 — нет) и куда тянули. */
    private tug = -1;
    private tugId = -1;
    private tugX = 0;
    private tugY = 0;

    constructor (scene: Phaser.Scene, view: BoardView, board: Board, director: SurpriseDirector, world: WorldId)
    {
        this.scene = scene;
        this.view = view;
        this.board = board;
        this.director = director;
        this.world = world;
        this.fuse = scene.add.graphics().setDepth(DEPTH.tiles + 0.3);
        // Капли летят с поля в сцену — над комнатой, под HUD.
        this.spillG = scene.add.graphics().setDepth(DEPTH.hud - 1);
    }

    /** Надеть капсулы на фишки с сюрпризами и снять с тех, где сюрприз закончился. */
    sync (): void
    {
        const skins = new Map<number, string>();

        for (const s of this.list())
        {
            const pos = this.board.find(s.id);
            const tile = pos ? this.board.grid.get(pos) : null;

            if (tile)
            {
                skins.set(s.id, ensureSurpriseTexture(this.scene, s.kind, tile.color, this.world));
            }
        }

        this.view.setSkins(skins, this.board.grid);
    }

    /** Новый сюрприз: фишка подпрыгивает, превращаясь в капсулу. tip — подсказка при первой встрече. */
    appear (s: ActiveSurprise, tip: boolean): void
    {
        this.view.popIn(s.id);
        this.born.set(s.id, this.clock);
        const good = s.kind === 'helper' || s.kind === 'rainbow';
        const name = s.kind === 'helper' ? STRINGS.surprise.name.helper[this.world] : STRINGS.surprise.name[s.kind];
        // Каждый раз — короткое имя на 2 с; при первой встрече — подсказка подольше.
        this.tagAt(s.id, tip ? STRINGS.surprise.tip[s.kind] : name, good ? MINT : RED, tip ? TIP_MS : NAME_MS);
    }

    /** Шалость собрали: короткая похвала на её месте. */
    caught (s: ActiveSurprise, pos: Pos): void
    {
        const text = s.kind === 'leak' ? STRINGS.surprise.leakCaught : s.kind === 'bully' ? STRINGS.surprise.bullyCaught : '';

        if (text)
        {
            this.tag(this.view.cellX(pos.col), this.view.cellY(pos.row), text, MINT, 800);
        }
    }

    /** Липучка отлипла. */
    freed (s: ActiveSurprise): void
    {
        this.view.popIn(s.id);
        this.tagAt(s.id, STRINGS.surprise.stickyFree, MINT, 900);
    }

    /** Игрок потянул прилипшую фишку: она тянется и отпружинивает. */
    stuck (from: Pos, to: Pos): void
    {
        const id = this.director.prank?.id;
        const at = id === undefined ? null : this.board.find(id);

        if (id === undefined || !at)
        {
            return;
        }

        const other = at.row === from.row && at.col === from.col ? to : from;
        this.tug = 0;
        this.tugId = id;
        this.tugX = other.col - at.col;
        this.tugY = other.row - at.row;
        this.tagAt(id, STRINGS.surprise.sticky, WHITE, 700);
    }

    giggle (id: number): void
    {
        this.tagAt(id, STRINGS.surprise.bully, WHITE, 700);
    }

    /** Протечка пролилась: капли летят вверх, в сцену. percent — на сколько поднялась угроза. */
    spill (id: number, percent: number): void
    {
        const p = this.view.spritePos(id);

        if (!p)
        {
            return;
        }

        this.drops = Array.from({ length: 9 }, (_, i) => ({ x: p.homeX, y: p.homeY, delay: i * 45, elapsed: 0 }));

        if (percent > 0)
        {
            this.tagAt(id, STRINGS.surprise.leak(percent), RED, 1200);
        }
    }

    /** Уровень закончился: подписи убрать. */
    clear (): void
    {
        for (const t of this.tags)
        {
            t.active = false;
            t.box.setVisible(false);
        }
    }

    update (delta: number): void
    {
        this.clock += delta / 1000;
        this.fuse.clear();

        for (const s of this.list())
        {
            this.drawLife(s);
        }

        this.updateTug(delta);
        this.updateTags(delta);
        this.updateDrops(delta);
    }

    private list (): ActiveSurprise[]
    {
        return [ this.director.bonus, this.director.prank ].filter((s): s is ActiveSurprise => s !== null);
    }

    /** Фитиль протечки, покачивание хулигана, искорки бонуса. */
    private drawLife (s: ActiveSurprise): void
    {
        const p = this.view.spritePos(s.id);

        if (!p)
        {
            return;
        }

        const g = this.fuse;
        const t = this.clock;
        const k = p.scale;
        const cy = p.y + (CAPSULE.y - TILE_TEXTURE_SIZE / 2) * k;
        this.drawHalo(s, p.x, p.y, k);

        if (s.kind === 'leak')
        {
            const left = Phaser.Math.Clamp(s.left / SURPRISE_RULES.leakSec, 0, 1);
            const soon = left < 0.35;
            g.lineStyle(9 * k, WHITE, 0.3);
            g.strokeCircle(p.x, cy, CAPSULE.r * k);
            g.lineStyle(9 * k, soon ? 0xff4d6d : 0xffe14a, 1);
            g.beginPath();
            g.arc(p.x, cy, CAPSULE.r * k, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left);
            g.strokePath();
            // Последние секунды капля дрожит.
            this.view.tilt(s.id, soon ? Math.sin(t * 34) * 4 : 0);
        }
        else if (s.kind === 'bully')
        {
            this.view.tilt(s.id, Math.sin(t * 5) * 5);
        }
        else if (s.kind !== 'sticky')
        {
            for (let i = 0; i < 3; i++)
            {
                const phase = t * 0.45 + i / 3;
                const a = i * 2.1 + Math.floor(phase) * 1.7;
                const x = p.x + Math.cos(a) * 52 * k;
                const y = cy + Math.sin(a) * 50 * k;
                const r = Math.sin((phase % 1) * Math.PI) * 13 * k;
                g.fillStyle(s.kind === 'rainbow' ? TWINKLES[i] : WHITE, 1);
                g.fillTriangle(x - r * 0.3, y, x + r * 0.3, y, x, y - r);
                g.fillTriangle(x - r * 0.3, y, x + r * 0.3, y, x, y + r);
                g.fillTriangle(x, y - r * 0.3, x, y + r * 0.3, x - r, y);
                g.fillTriangle(x, y - r * 0.3, x, y + r * 0.3, x + r, y);
            }
        }
    }

    /** Кольцо своего цвета вокруг плитки (мята — бонус, красный — шалость); первые секунды — волны. */
    private drawHalo (s: ActiveSurprise, x: number, y: number, k: number): void
    {
        const g = this.fuse;
        const color = s.kind === 'helper' || s.kind === 'rainbow' ? MINT : HOT;
        const age = this.clock - (this.born.get(s.id) ?? -WAVES_SEC);
        // Размер фишки на экране (текстура крупнее клетки, k — её масштаб) — кольцо чуть шире фишки.
        const half = TILE_TEXTURE_SIZE * k * 0.53;
        const fresh = age < WAVES_SEC;
        const pulse = 0.5 + 0.5 * Math.sin(this.clock * (fresh ? 9 : 4));
        const grow = fresh ? 4 * pulse : 2 * pulse;
        g.lineStyle(18, color, fresh ? 0.35 : 0.2);
        g.strokeRoundedRect(x - half - grow, y - half - grow, (half + grow) * 2, (half + grow) * 2, 22);
        g.lineStyle(7, color, fresh ? 1 : 0.75);
        g.strokeRoundedRect(x - half - grow, y - half - grow, (half + grow) * 2, (half + grow) * 2, 22);

        if (!fresh)
        {
            return;
        }

        // Две волны расходятся от плитки.
        for (const shift of [ 0, 0.5 ])
        {
            const u = ((age / 0.9) + shift) % 1;
            const r = half * (1 + u * 1.3);
            g.lineStyle(6 * (1 - u) + 1, color, 1 - u);
            g.strokeRoundedRect(x - r, y - r, r * 2, r * 2, 22 + u * 30);
        }
    }

    private updateTug (delta: number): void
    {
        if (this.tug < 0)
        {
            return;
        }

        this.tug += delta;
        const t = this.tug / 1000;
        const p = this.director.prank?.id === this.tugId ? this.view.spritePos(this.tugId) : null;

        if (!p || t > 0.6)
        {
            this.tug = -1;

            if (p)
            {
                this.view.nudge(this.tugId, 0, 0);
            }

            return;
        }

        // Тянется 0,12 с, дальше пружинит. Розовые нитки держат фишку за клетку.
        const reach = t < 0.12 ? t / 0.12 : Math.exp(-(t - 0.12) * 8) * Math.cos((t - 0.12) * 30);
        const dx = this.tugX * reach * 22;
        const dy = this.tugY * reach * 22;
        this.view.nudge(this.tugId, dx, dy);
        const half = this.view.tileSize * 0.46;
        this.fuse.lineStyle(9, 0xff7ab8, 1);

        for (const side of [ -0.55, 0, 0.55 ])
        {
            const x = p.homeX - this.tugX * half + this.tugY * half * side;
            const y = p.homeY - this.tugY * half + this.tugX * half * side;
            this.fuse.lineBetween(x, y, x + dx + this.tugX * 10, y + dy + this.tugY * 10);
        }
    }

    private updateDrops (delta: number): void
    {
        const g = this.spillG;
        g.clear();

        if (this.drops.length === 0)
        {
            return;
        }

        this.drops.forEach((d, i) =>
        {
            d.elapsed += delta;
            const u = (d.elapsed - d.delay) / SPILL_MS;

            if (u <= 0 || u >= 1)
            {
                return;
            }

            const x = d.x + Math.sin(i * 2.1) * 70 * Math.sin(u * Math.PI);
            const y = d.y + (this.view.originY - 130 - d.y) * u - Math.sin(u * Math.PI) * 60;
            g.fillStyle(0x0d5e9e, 1);
            g.fillCircle(x, y + 3, 14 - u * 5);
            g.fillStyle(0x4fc3f7, 1);
            g.fillCircle(x, y, 14 - u * 5);
            g.fillStyle(WHITE, 0.8);
            g.fillCircle(x - 4, y - 4, 3);
        });

        if (this.drops.every((d) => d.elapsed - d.delay >= SPILL_MS))
        {
            this.drops = [];
            g.clear();
        }
    }

    // ---------- подписи ----------

    /** Фишку собрали: её подпись больше не нужна. */
    dismiss (id: number): void
    {
        for (const t of this.tags)
        {
            if (t.active && t.id === id)
            {
                t.elapsed = Math.max(t.elapsed, TAG_IN_MS + t.holdMs);
                t.id = -1;
            }
        }
    }

    private tagAt (id: number, text: string, color: number, holdMs: number): void
    {
        const p = this.view.spritePos(id);

        if (p)
        {
            this.tag(p.homeX, p.homeY - this.view.tileSize * 0.78, text, color, holdMs, id);
        }
    }

    /** Подпись на поле (беда на поле): good — мята, bad — красная, plain — белая. Длинная переносится на вторую строку. */
    say (x: number, y: number, text: string, tone: 'good' | 'bad' | 'plain', holdMs: number): void
    {
        this.tag(x, y, text, tone === 'good' ? MINT : tone === 'bad' ? RED : WHITE, holdMs);
    }

    private tag (x: number, y: number, text: string, color: number, holdMs: number, id = -1): void
    {
        // У одной фишки — одна подпись: новая заменяет прежнюю.
        const t = this.tags.find((q) => q.active && id >= 0 && q.id === id) ?? this.tags.find((q) => !q.active) ?? this.makeTag();
        t.id = id;
        t.label.setText(text).setColor(color === RED ? '#FFFFFF' : STYLE_COLORS.inkCss);
        t.label.setWordWrapWidth(this.view.bounds.width - 70);
        const w = t.label.width + 36;
        const h = Math.max(TAG_HEIGHT, t.label.height + 16);
        const r = Math.min(h, TAG_HEIGHT) / 2;
        t.back.clear();
        t.back.fillStyle(STYLE_COLORS.ink, 0.35);
        t.back.fillRoundedRect(-w / 2, -h / 2 + 5, w, h, r);
        t.back.fillStyle(color, 1);
        t.back.fillRoundedRect(-w / 2, -h / 2, w, h, r);
        const b = this.view.bounds;
        t.box.setPosition(Phaser.Math.Clamp(x, b.x + w / 2, Math.max(b.x + w / 2, b.x + b.width - w / 2)), y).setScale(0).setAlpha(1).setVisible(true);

        // Две подписи на одной высоте не накладываем: прежняя уходит.
        for (const other of this.tags)
        {
            if (other !== t && other.active && Math.abs(other.box.y - y) < TAG_HEIGHT)
            {
                other.elapsed = Math.max(other.elapsed, TAG_IN_MS + other.holdMs + TAG_OUT_MS / 2);
            }
        }

        t.elapsed = 0;
        t.holdMs = holdMs;
        t.active = true;
    }

    private makeTag (): Tag
    {
        const back = this.scene.add.graphics();
        const label = this.scene.add.text(0, 0, '', { fontFamily: FONT_HEAVY, fontSize: '28px', fontStyle: '900', align: 'center' }).setOrigin(0.5);
        // Над рамкой комнаты: у верхнего ряда подпись заходит на неё.
        const box = this.scene.add.container(0, 0, [ back, label ]).setDepth(DEPTH.hud - 0.5);
        const tag: Tag = { back, label, box, id: -1, elapsed: 0, holdMs: 0, active: false };
        this.tags.push(tag);

        return tag;
    }

    private updateTags (delta: number): void
    {
        for (const t of this.tags)
        {
            if (!t.active)
            {
                continue;
            }

            t.elapsed += delta;

            if (t.id >= 0)
            {
                const p = this.view.spritePos(t.id);

                if (p)
                {
                    // Фишка упала ниже — подпись едет за ней.
                    t.box.y = p.y - this.view.tileSize * 0.78;
                }
                else
                {
                    // Фишку собрали — подпись сразу тает.
                    t.elapsed = Math.max(t.elapsed, TAG_IN_MS + t.holdMs);
                    t.id = -1;
                }
            }

            const v = Math.min(1, t.elapsed / TAG_IN_MS) - 1;
            const out = Phaser.Math.Clamp((t.elapsed - TAG_IN_MS - t.holdMs) / TAG_OUT_MS, 0, 1);
            t.box.setScale(1 + 2.7 * v * v * v + 1.7 * v * v).setAlpha(1 - out);

            if (out >= 1)
            {
                t.active = false;
                t.box.setVisible(false);
            }
        }
    }
}
