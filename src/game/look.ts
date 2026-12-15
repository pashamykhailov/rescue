import type { HeroLook, HeroOutfit } from '../core/level';
import { isDressed } from '../core/wear';
import { setCustomLook } from './assets/heroArt';
import { wornOutfit } from './assets/wearArt';
import { player } from './services';

/** В чём мишка на уровне: в одежде игрока, а если его ни разу не одевали — в образе уровня. */
export function heroLook (levelHero: HeroOutfit): HeroLook
{
    if (!isDressed(player.worn))
    {
        return levelHero;
    }

    setCustomLook(JSON.stringify(player.worn), wornOutfit(player.worn));

    return 'custom';
}
