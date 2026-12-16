# Чистые кадры «плитка-сюрприз без белой подсказки»: вклеивает клетку сюрприза из кадра с подсказкой в кадр до сюрприза.
import json
from PIL import Image
pos = json.load(open('pos.json'))
for base, src, key, out in [('water', 'water-bonus', 'bonus', 'water-bonusc'), ('snow', 'snow-sticky', 'sticky', 'snow-stickyc'), ('sand', 'sand-leak', 'leak', 'sand-leakc')]:
    a = Image.open(f'img/{base}.jpg'); b = Image.open(f'img/{src}.jpg')
    p = pos[key]; h = 27
    x, y = int((p['x'] - h) * 2), int((p['y'] - h) * 2)
    a.paste(b.crop((x, y, x + h * 4, y + h * 4)), (x, y))
    a.save(f'img/{out}.jpg', quality=86)
