import { describe, expect, it } from 'vitest';
import { en } from '../src/config/lang/en';
import { ru } from '../src/config/lang/ru';
import { uk } from '../src/config/lang/uk';
import { detectLanguage, language, setLanguage, STRINGS } from '../src/config/strings';

/** Все тексты языка: путь → строка (функции вызываем с числами — они терпят и число вместо имени). */
function texts (s: object, path = ''): Map<string, string>
{
    const out = new Map<string, string>();

    for (const [ key, v ] of Object.entries(s))
    {
        const at = path ? `${path}.${key}` : key;

        if (typeof v === 'object')
        {
            texts(v as object, at).forEach((t, k) => out.set(k, t));
        }
        else if (typeof v === 'function')
        {
            const call = v as (...args: unknown[]) => string;
            let t: string;
            try { t = call(2, 1); }
            catch { t = call('Имя', 1); }
            out.set(at, t);
        }
        else
        {
            out.set(at, String(v));
        }
    }

    return out;
}

describe('языки', () =>
{
    const R = texts(ru);

    it.each([ [ 'uk', uk ], [ 'en', en ] ])('%s: те же ключи, что в русском, пустое — там же', (_name, s) =>
    {
        const t = texts(s);
        expect([ ...t.keys() ].sort()).toEqual([ ...R.keys() ].sort());
        R.forEach((v, k) => expect(t.get(k) === '', k).toBe(v === ''));
    });

    it('в украинском нет русских букв, в английском — кириллицы', () =>
    {
        texts(uk).forEach((v, k) => expect(v.replace('Имя', '').replace('имя', ''), k).not.toMatch(/[ыэъё]/i));
        texts(en).forEach((v, k) => expect(v.replace('Имя', '').replace('имя', ''), k).not.toMatch(/[а-яёіїєґ]/i));
    });

    it('язык телефона: украинский, русский, английский; незнакомый — английский', () =>
    {
        expect(detectLanguage([ 'uk-UA', 'ru' ])).toBe('uk');
        expect(detectLanguage([ 'ru-RU' ])).toBe('ru');
        expect(detectLanguage([ 'pl-PL', 'uk' ])).toBe('uk');
        expect(detectLanguage([ 'de-DE' ])).toBe('en');
        expect(detectLanguage([])).toBe('en');
    });

    it('смена языка видна и там, где запомнили часть текстов', () =>
    {
        const part = STRINGS.social;
        setLanguage('uk');
        expect(language()).toBe('uk');
        expect(part.you).toBe(uk.social.you);
        setLanguage('ru');
        expect(part.you).toBe(ru.social.you);
        expect(uk.social.you).toBe('Ти');
    });
});
