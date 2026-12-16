import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import type { ShareOptions } from '@capacitor/share';
import { Share } from '@capacitor/share';

/** Что вышло: отправили, скопировали ссылку, сохранили картинку, игрок передумал, не получилось. */
export type ShareResult = 'shared' | 'copied' | 'saved' | 'cancelled' | 'failed';

const cancelled = (e: unknown): boolean => e instanceof DOMException && e.name === 'AbortError';

/** Меню «Поделиться» в приложении. Отмену плагин сообщает ошибкой «Share canceled». */
async function shareNative (options: ShareOptions): Promise<ShareResult>
{
    try
    {
        await Share.share(options);

        return 'shared';
    }
    catch (e)
    {
        return e instanceof Error && /cancel/i.test(e.message) ? 'cancelled' : 'failed';
    }
}

/** Ссылка — через меню «Поделиться» телефона; где его нет (компьютер) — копируется в буфер. */
export async function shareLink (text: string, url: string): Promise<ShareResult>
{
    if (Capacitor.isNativePlatform())
    {
        return shareNative({ text, url });
    }

    if (typeof navigator.share === 'function')
    {
        try
        {
            await navigator.share({ text, url });

            return 'shared';
        }
        catch (e)
        {
            if (cancelled(e))
            {
                return 'cancelled';
            }
        }
    }

    try
    {
        await navigator.clipboard.writeText(`${text} ${url}`);

        return 'copied';
    }
    catch
    {
        return 'failed';
    }
}

/** Картинка — через то же меню; где нельзя отправить файл — сохраняется. */
export async function sharePicture (canvas: HTMLCanvasElement, name: string): Promise<ShareResult>
{
    if (Capacitor.isNativePlatform())
    {
        try
        {
            // Другим приложениям картинку можно передать только файлом — кладём во временную папку.
            const data = canvas.toDataURL('image/png').split(',')[1];
            const { uri } = await Filesystem.writeFile({ path: name, data, directory: Directory.Cache });

            return await shareNative({ files: [ uri ] });
        }
        catch
        {
            return 'failed';
        }
    }

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));

    if (!blob)
    {
        return 'failed';
    }

    const files = [ new File([ blob ], name, { type: 'image/png' }) ];

    if (typeof navigator.canShare === 'function' && navigator.canShare({ files }))
    {
        try
        {
            await navigator.share({ files });

            return 'shared';
        }
        catch (e)
        {
            if (cancelled(e))
            {
                return 'cancelled';
            }
        }
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);

    return 'saved';
}
