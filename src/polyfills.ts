/**
 * roundRect появился в Safari 16. На старых iPhone без него игра падает в обучении — дорисовываем сами.
 * Радиус — число или четыре угла по часовой стрелке от левого верхнего (других форм в игре нет).
 */
export function roundRectFallback (this: CanvasPath, x: number, y: number, w: number, h: number, radii: number | DOMPointInit | (number | DOMPointInit)[] = 0): void
{
    const list = (Array.isArray(radii) ? radii : [ radii ]).map(Number);
    const limit = Math.min(Math.abs(w), Math.abs(h)) / 2;
    const at = (i: number): number => Math.max(0, Math.min(limit, list[i] ?? list[i - 2] ?? list[0]));
    this.moveTo(x + at(0), y);
    this.arcTo(x + w, y, x + w, y + h, at(1));
    this.arcTo(x + w, y + h, x, y + h, at(2));
    this.arcTo(x, y + h, x, y, at(3));
    this.arcTo(x, y, x + w, y, at(0));
    this.closePath();
}

const proto = typeof CanvasRenderingContext2D === 'undefined' ? null : CanvasRenderingContext2D.prototype as Partial<CanvasPath>;

if (proto && typeof proto.roundRect !== 'function')
{
    proto.roundRect = roundRectFallback as CanvasPath['roundRect'];
}
