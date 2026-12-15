// Мишка для макетов — настоящий рисунок из игры (src/game/assets/heroArt.ts).
import { drawHeroFigure } from '../../src/game/assets/heroArt';
(window as unknown as { Bear: unknown }).Bear = {
    draw (c: CanvasRenderingContext2D, outfit: string, state: 'calm' | 'panic' | 'saved', x: number, y: number, s: number, closed = false)
    {
        c.save();
        c.translate(x, y);
        c.scale(s, s);
        drawHeroFigure(c, outfit as never, state, { eyesClosed: closed });
        c.restore();
    }
};
