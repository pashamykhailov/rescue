import type { WearSlot, Worn } from '../../core/wear';
import { wearItem } from '../../core/wear';
import { OUTFITS } from './heroArt';
import type { Ctx, Outfit } from './heroKit';
import { bodyPts, capPts, MT, paint, pathOf, RIG, rrPts } from './heroKit';

// Одежда мишки: вещь — это слой готового образа (шапка пирата, костюм агента…), поэтому вещи сочетаются свободно.

/** Методы образа могут обращаться друг к другу через this — берём их привязанными. */
function layers (src: Outfit, keys: readonly (keyof Outfit)[]): Partial<Outfit>
{
    return Object.fromEntries(keys.filter((k) => src[k] !== undefined).map((k) =>
    {
        const v = src[k];

        return [ k, typeof v === 'function' ? v.bind(src) : v ];
    }));
}

const SLOT_LAYERS: Readonly<Record<WearSlot, readonly (keyof Outfit)[]>> = {
    hat: [ 'head', 'leaf' ],
    suit: [ 'body', 'legs', 'sleeve', 'glove', 'deco', 'feet', 'front' ],
    back: [ 'back' ],
    hand: [ 'propDraw' ]
};

/** Пара баллонов по бокам спины: у мишки на виду, а не за животом. flame — ранец с огоньком. */
function drawPack (c: Ctx, color: typeof MT.mint, flame: boolean): void
{
    const B = RIG.body;
    const top = B.y - B.ry * 1.05;
    const h = B.ry * 1.45;
    paint(c, rrPts(B.x - B.rx, B.y - B.ry * 0.7, B.rx * 2, B.ry * 0.7, 10), MT.grey);
    [ -1, 1 ].forEach((s) =>
    {
        const x = B.x + s * B.rx * 1.12;

        if (flame)
        {
            ([ [ '#FF8A1F', 10, 24 ], [ '#FFE27A', 5, 14 ] ] as const).forEach(([ fill, r, len ]) =>
            {
                c.beginPath();
                c.moveTo(x - r, top + h);
                c.quadraticCurveTo(x - r, top + h + len * 0.6, x, top + h + len);
                c.quadraticCurveTo(x + r, top + h + len * 0.6, x + r, top + h);
                c.closePath();
                c.fillStyle = fill;
                c.fill();
            });
        }

        paint(c, rrPts(x - 13, top, 26, h, 12), color);
        paint(c, rrPts(x - 14, top + h * 0.55, 28, 8, 4), MT.grey);
    });
}

const OWN_BACK: Readonly<Record<string, (c: Ctx) => void>> = {
    tanks: (c) => drawPack(c, MT.coral, false),
    jetpack: (c) => drawPack(c, MT.white, true)
};

/** Наряд из надетых вещей; пустые места — просто мишка. */
export function wornOutfit (worn: Worn): Outfit
{
    const part = (slot: WearSlot): Partial<Outfit> =>
    {
        const it = wearItem(slot, worn[slot]);

        return it ? layers(OUTFITS[it.outfit], SLOT_LAYERS[slot]) : {};
    };

    const own = OWN_BACK[worn.back ?? ''];

    return { ...part('suit'), ...(own ? { back: own } : part('back')), ...part('hat'), ...part('hand') };
}

/** Одна вещь без мишки, в его единицах (для кнопок гардероба). */
export function drawWearItem (c: Ctx, slot: WearSlot, id: string): void
{
    const it = wearItem(slot, id);

    if (!it)
    {
        return;
    }

    const o = OUTFITS[it.outfit];

    switch (slot)
    {
        case 'hat':
            o.head?.(c, RIG, RIG.head.y, 'calm');
            break;
        case 'suit':
            [ -1, 1 ].forEach((q) => paint(c, capPts(q * RIG.sh.x, RIG.sh.y, q * (RIG.sh.x + 18), RIG.sh.y + 24, RIG.armW / 2), o.sleeve ?? MT.mint, { th: 2 }));
            paint(c, bodyPts(), o.body ?? MT.mint);
            c.save();
            c.clip(pathOf(bodyPts()));
            o.deco?.(c, RIG);
            c.restore();
            o.front?.(c, RIG);
            break;
        case 'back':
            OWN_BACK[id] ? OWN_BACK[id](c) : o.back?.(c, RIG);
            break;
        case 'hand':
            o.propDraw?.(c, 0, 0, 'calm');
            break;
    }
}
