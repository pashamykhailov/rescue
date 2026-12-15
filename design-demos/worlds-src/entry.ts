import { drawHeroFigure } from './heroMock';
(window as any).Bear = {
  draw (c: CanvasRenderingContext2D, outfit: string, state: 'calm'|'panic'|'saved', x: number, y: number, s: number) {
    c.save(); c.translate(x, y); c.scale(s, s); drawHeroFigure(c, outfit as any, state); c.restore();
  }
};
