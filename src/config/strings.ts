import { en } from './lang/en';
import { ru } from './lang/ru';
import { uk } from './lang/uk';

// Тексты интерфейса на выбранном языке. Сами тексты — в lang/ru.ts, lang/uk.ts, lang/en.ts.
export type Strings = typeof ru;
export type Lang = 'uk' | 'en' | 'ru';

/** Языки игры и как они называют себя сами. */
export const LANGUAGES: Readonly<Record<Lang, string>> = { uk: 'Українська', en: 'English', ru: 'Русский' };
const ALL: Readonly<Record<Lang, Strings>> = { uk, en, ru };

const copy = (s: Strings): Strings => fill({}, s) as Strings;

/** Переписывает тексты внутри тех же объектов: экраны запоминают части STRINGS при загрузке файла. */
function fill (to: Record<string, unknown>, from: object): object
{
    for (const [ key, value ] of Object.entries(from))
    {
        if (typeof value === 'object' && value !== null)
        {
            to[key] = fill((to[key] ?? {}) as Record<string, unknown>, value);
        }
        else
        {
            to[key] = value;
        }
    }

    return to;
}

/** Тексты на текущем языке. */
export const STRINGS: Strings = copy(ru);
let current: Lang = 'ru';

export function language (): Lang
{
    return current;
}

/** Вызывать до создания игры: часть надписей запекается в картинки (смена языка из панели перезапускает игру). */
export function setLanguage (lang: Lang): void
{
    current = lang;
    fill(STRINGS as unknown as Record<string, unknown>, ALL[lang]);
}

/** Язык по списку языков телефона: первый знакомый; ни одного — английский. */
export function detectLanguage (preferred: readonly string[]): Lang
{
    for (const tag of preferred)
    {
        const code = tag.toLowerCase().split('-')[0];

        if (code === 'uk' || code === 'ru' || code === 'en')
        {
            return code;
        }
    }

    return 'en';
}
