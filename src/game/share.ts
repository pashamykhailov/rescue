/** Что вышло: отправили, скопировали ссылку, сохранили картинку, игрок передумал, не получилось. */
export type ShareResult = 'shared' | 'copied' | 'saved' | 'cancelled' | 'failed';

const cancelled = (e: unknown): boolean => e instanceof DOMException && e.name === 'AbortError';

/** Ссылка — через меню «Поделиться» телефона; где его нет (компьютер) — копируется в буфер. */
export async function shareLink (text: string, url: string): Promise<ShareResult>
{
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
