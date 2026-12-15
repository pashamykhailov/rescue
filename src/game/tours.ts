import { STRINGS } from '../config/strings';
import type { FeatureId, TourFacts } from '../core/tour';
import { talentCost } from '../core/talents';
import { DEFAULT_DIFFICULTY } from '../core/rescueRun';
import { isDressed } from '../core/wear';
import { player, progress, settings } from './services';
import type { TourStep } from './view/tour/TourView';

const S = STRINGS.tour;

/** Значок вкладки внутри её широкой зоны нажатия. */
const TAB = { w: 96, h: 112, dy: 6 } as const;
const tab = (id: 'shop' | 'hero' | 'talents' | 'social', text: TourStep['text']): TourStep => ({ target: `tab-${id}`, size: TAB, act: 'tap', text });

/**
 * Что показать и сказать про каждую новинку. У вкладок первый шаг — сама вкладка (его видно, только когда
 * игрока ведут с карты), остальные — внутри её экрана. target — имя объекта сцены. Когда показывать — core/tour.ts.
 */
export function featureSteps (id: FeatureId): TourStep[]
{
    switch (id)
    {
        case 'start':
            return [ { target: 'btn-play', act: 'tap', text: S.start } ];
        case 'mode':
            return [ { target: 'mode-switch', act: 'try', text: S.mode } ];
        case 'hero':
            return [
                tab('hero', S.heroTab),
                { target: 'wear-0', act: 'tap', text: S.heroHat },
                { target: 'wear-action', act: 'tap', text: S.heroWear }
            ];
        case 'talents':
        {
            const price = talentCost(player.talents.paw);
            const card = 'talent-paw';

            // Звёзд не хватает (зашёл сам и рано) — только рассказываем.
            return price !== null && price <= player.balance
                ? [ tab('talents', S.talentsTab), { target: card, act: 'tap', text: S.talentsBuy }, { target: card, act: 'look', text: S.talentsDone } ]
                : [ tab('talents', S.talentsTab), { target: card, act: 'look', text: S.talentsLook } ];
        }
        case 'shop':
            return [ tab('shop', S.shopTab), { target: 'good-plush', act: 'look', text: S.shopLook } ];
        case 'social':
            return [ tab('social', S.socialTab), { target: 'social-action', act: 'look', text: S.socialLook } ];
    }
}

export const LOST_TIP = 'lost-once';

/** Что знает об игроке обучение на карте. */
export function tourFacts (): TourFacts
{
    return {
        completed: progress.completedCount(),
        balance: player.balance,
        lost: settings.hasTip(LOST_TIP),
        modeChanged: settings.difficulty !== DEFAULT_DIFFICULTY,
        dressed: isDressed(player.worn) || player.house.length > 0,
        upgraded: Object.values(player.talents).some((lv) => lv > 0),
        shopped: player.hasGoods
    };
}
