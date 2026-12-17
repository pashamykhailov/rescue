import { Capacitor } from '@capacitor/core';
import { CONTACT, SITE_URL } from '../../config/app';
import type { Lang } from '../../config/strings';
import { language, LANGUAGES, STRINGS } from '../../config/strings';
import { analytics, setStatsConsent, settings } from '../services';

/*
 * Окна поверх игры: вопрос о статистике и «Об игре». Обычный HTML, а не Phaser: настоящие ссылки, крупный текст,
 * экранный диктор. Стиль — в public/style.css (.dialog).
 */

type Attrs = Partial<{ id: string; className: string; href: string }>;

function el<K extends keyof HTMLElementTagNameMap> (tag: K, text = '', attrs: Attrs = {}): HTMLElementTagNameMap[K]
{
    const node = document.createElement(tag);
    node.textContent = text;
    Object.assign(node, attrs);

    return node;
}

function button (id: string, text: string, className: string, onClick: () => void): HTMLButtonElement
{
    const b = el('button', text, { id, className });
    b.type = 'button';
    b.addEventListener('click', onClick);

    return b;
}

/** Документ на языке игры. Из приложения открываем сайт в браузере: из самой игры с такой страницы не вернуться. */
function docLink (id: string, text: string, doc: 'privacy' | 'terms'): HTMLAnchorElement
{
    const lang = language();
    const page = `${doc}${lang === 'ru' ? '' : `-${lang}`}.html`;
    const a = el('a', text, { id, href: Capacitor.isNativePlatform() ? SITE_URL + page : page });
    a.target = '_blank';
    a.rel = 'noopener';

    return a;
}

function openDialog (id: string, title: string, content: readonly HTMLElement[]): HTMLElement
{
    const plate = el('div', '', { id, className: 'dialog' });
    const box = el('div');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', title);
    box.append(el('h1', title), ...content);
    plate.append(box);
    document.body.append(plate);

    return plate;
}

let consent: Promise<void> | null = null;

/** Вопрос о статистике. Обе кнопки одинаково заметны; пока не ответил — ничего не собираем. */
export function askStatsConsent (): Promise<void>
{
    consent ??= new Promise<void>((resolve) =>
    {
        const S = STRINGS.consent;
        const answer = (allowed: boolean) => (): void =>
        {
            setStatsConsent(allowed);
            plate.remove();
            consent = null;
            resolve();
        };
        const buttons = el('div', '', { className: 'dialog-row' });
        buttons.append(button('consent-no', S.no, 'cream', answer(false)), button('consent-yes', S.yes, 'cream', answer(true)));
        const plate = openDialog('consent', S.title, [
            el('p', S.text), el('p', S.note, { className: 'small' }), buttons, docLink('consent-policy', STRINGS.about.policy, 'privacy')
        ]);
    });

    return consent;
}

/** «Об игре»: язык, статистика, документы, почта. */
export function openAbout (): void
{
    if (document.getElementById('about'))
    {
        return;
    }

    const S = STRINGS.about;

    const langs = el('div', '', { className: 'dialog-row' });

    for (const [ lang, name ] of Object.entries(LANGUAGES) as [Lang, string][])
    {
        const on = lang === language();
        const b = button(`lang-${lang}`, name, on ? 'mint' : 'cream', () =>
        {
            if (!on)
            {
                // Надписи запечены в картинки — проще и надёжнее запустить игру заново.
                void settings.setLanguage(lang).then(() => window.location.reload());
            }
        });
        b.lang = lang;
        b.setAttribute('aria-pressed', String(on));
        langs.append(b);
    }

    const state = el('p', '', { id: 'stats-state', className: 'small' });
    const number = el('p', '', { id: 'stats-number', className: 'small' });
    const toggle = button('stats-toggle', '', '', () =>
    {
        const on = settings.statsConsent !== true;
        // Номер стирается при выключении — показываем его до закрытия окна, чтобы можно было попросить удалить данные.
        const id = analytics.playerId();
        setStatsConsent(on);
        show(on ? S.statsOn : id ? S.statsStopped : S.statsOff, on ? null : id);
    });
    toggle.setAttribute('role', 'switch');
    const show = (text: string, id: string | null): void =>
    {
        const on = settings.statsConsent === true;
        toggle.className = `switch${on ? ' on' : ''}`;
        toggle.setAttribute('aria-checked', String(on));
        toggle.setAttribute('aria-label', S.stats);
        state.textContent = text;
        number.replaceChildren();

        if (id)
        {
            const copy = button('stats-copy', S.copy, 'link', () =>
            {
                void navigator.clipboard.writeText(id).then(() => { copy.textContent = S.copied; }, () => undefined);
            });
            number.append(`${S.number}: `, el('code', id), ' ', copy);
        }
    };
    show(settings.statsConsent === true ? S.statsOn : S.statsOff, analytics.playerId());

    const stats = el('div', '', { className: 'dialog-line' });
    stats.append(el('h2', S.stats), toggle);

    const mail = el('a', `${S.contact}: ${CONTACT.email}`, { id: 'about-mail', href: `mailto:${CONTACT.email}` });
    const links = el('div', '', { className: 'dialog-links' });
    links.append(docLink('about-policy', S.policy, 'privacy'), docLink('about-terms', S.terms, 'terms'), mail);

    openDialog('about', S.title, [
        el('h2', S.language), langs, stats, state, number, links,
        el('p', `${S.maker}: ${CONTACT.developer}`, { className: 'small' }),
        button('about-close', S.close, 'mint', closeAbout)
    ]).addEventListener('click', (e) =>
    {
        // Нажали мимо окна.
        if (e.target === e.currentTarget)
        {
            closeAbout();
        }
    });
}

function closeAbout (): void
{
    document.getElementById('about')?.remove();
}

/** «Назад» на телефоне: закрывает «Об игре»; вопрос о статистике не закрывает и ответом не считается. true — окно было. */
export function backFromDialog (): boolean
{
    if (document.getElementById('consent'))
    {
        return true;
    }

    const open = document.getElementById('about') !== null;
    closeAbout();

    return open;
}
