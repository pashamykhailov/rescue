import Phaser from 'phaser';
import { SAFE_AREA } from '../../config/gameConfig';
import { traumaOffset } from '../../core/comfort';
import { effectsEnabled } from './comfortFx';

const byScene = new WeakMap<Phaser.Scene, TraumaShake>();

/** Одна тряска на сцену (толчки из разных мест складываются в неё). */
export function sceneShaker (scene: Phaser.Scene): TraumaShake
{
    let shaker = byScene.get(scene);

    if (!shaker)
    {
        shaker = new TraumaShake(scene);
        byScene.set(scene, shaker);
    }

    return shaker;
}

/**
 * Плавная тряска камеры по «травме» (скил game-feel) вместо встроенной cam.shake:
 * у той случайный скачок каждый кадр — дребезжит, как помехи. Здесь — сумма синусов,
 * сила = травма², травма гаснет по реальному времени (замедление победы на неё не влияет).
 * Камера сдвигается прокруткой поверх раскладки safeArea; в конце возвращается точно на место.
 * Сила задаётся как раньше: доля ширины/высоты безопасной области (x, y) и длительность.
 */
export class TraumaShake
{
    private trauma = 0;
    private decayPerMs = 0;
    private ampX = 0;
    private ampY = 0;
    private t = 0;
    private applied = { x: 0, y: 0 };
    private paused = false;

    constructor (private readonly scene: Phaser.Scene)
    {
        scene.events.on(Phaser.Scenes.Events.UPDATE, this.update, this);
        scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
        {
            // Камеру не трогаем: при закрытии сцены Phaser убирает камеры раньше этого обработчика
            // (обращение к ней роняло выход из уровня). Новая сцена всё равно ставит камеру заново.
            this.trauma = 0;
            this.applied = { x: 0, y: 0 };
            byScene.delete(scene);
            scene.events.off(Phaser.Scenes.Events.UPDATE, this.update, this);
        });
    }

    /** Добавить толчок: duration мс, сила x/y — доля ширины/высоты 720×1280 (как у cam.shake). */
    add (duration: number, x: number, y: number): void
    {
        if (!effectsEnabled() || duration <= 0)
        {
            return;
        }

        // Наложение толчков: сила — наибольшая из оставшейся и новой, травма снова полная.
        const left = this.trauma * this.trauma;
        this.ampX = Math.max(this.ampX * left, x * SAFE_AREA.width);
        this.ampY = Math.max(this.ampY * left, y * SAFE_AREA.height);
        this.trauma = 1;
        this.decayPerMs = 1 / duration;
    }

    /** На паузе тряска замирает и камера возвращается на место. */
    setPaused (paused: boolean): void
    {
        this.paused = paused;

        if (paused)
        {
            this.apply(0, 0);
        }
    }

    stop (): void
    {
        this.trauma = 0;
        this.apply(0, 0);
    }

    private update (_time: number, delta: number): void
    {
        if (this.paused || this.trauma <= 0)
        {
            return;
        }

        this.trauma = Math.max(0, this.trauma - delta * this.decayPerMs);
        this.t += delta / 1000;

        if (this.trauma <= 0)
        {
            this.apply(0, 0);

            return;
        }

        const o = traumaOffset(this.t, this.trauma, this.ampX, this.ampY);
        this.apply(o.x, o.y);
    }

    private apply (x: number, y: number): void
    {
        const cam = this.scene.cameras?.main;

        // Сцена закрывается — камеры уже нет, сдвигать нечего.
        if (!cam)
        {
            this.applied = { x: 0, y: 0 };

            return;
        }

        cam.scrollX += x - this.applied.x;
        cam.scrollY += y - this.applied.y;
        this.applied = { x, y };
    }
}
