import Phaser from 'phaser';
import type { ThreatType } from '../../../core/level';
import { FONT_FAMILY } from '../ui';
import type { ThreatArea, ThreatRenderer } from './ThreatRenderer';
import { threatLineY } from './ThreatRenderer';

/**
 * Заглушка для ещё не нарисованных типов угроз: плоский полупрозрачный прямоугольник
 * с подписью. Уровни с такими угрозами играбельны, просто выглядят временно.
 */
export abstract class PlaceholderThreatRenderer implements ThreatRenderer
{
    abstract readonly type: ThreatType;

    private readonly area: ThreatArea;
    private readonly rect: Phaser.GameObjects.Rectangle;
    private readonly label: Phaser.GameObjects.Text;
    private level: number;

    protected constructor (scene: Phaser.Scene, area: ThreatArea, color: number, title: string, initialLevel = 0)
    {
        this.area = area;
        this.level = initialLevel;
        this.rect = scene.add.rectangle(area.left, area.bottomY, area.right - area.left, 0, color, 0.6)
            .setOrigin(0, 1)
            .setDepth(area.depthFront);
        this.label = scene.add.text((area.left + area.right) / 2, area.bottomY - 16, `${title} (заглушка)`, {
            fontFamily: FONT_FAMILY,
            fontSize: '22px',
            color: '#ffffff'
        }).setOrigin(0.5, 1).setDepth(area.depthFront);

        console.warn(`Threat renderer "${title}" is a placeholder`);
    }

    setLevel (level: number): void
    {
        this.level = Phaser.Math.Clamp(level, 0, 1);
    }

    update (): void
    {
        const top = threatLineY(this.area, this.level);
        this.rect.setSize(this.area.right - this.area.left, this.area.bottomY - top);
    }

    pulse (): void
    {
        // У заглушки нет отклика.
    }

    destroy (): void
    {
        this.rect.destroy();
        this.label.destroy();
    }
}
