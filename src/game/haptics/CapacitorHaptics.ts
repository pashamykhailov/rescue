import { Haptics as Device, ImpactStyle, NotificationType } from '@capacitor/haptics';
import type { HapticKind } from './Haptics';
import { PatternHaptics } from './Haptics';

/** Отклик iPhone: готовые толчки системы вместо рисунка в миллисекундах. */
const PLAY: Readonly<Record<HapticKind, () => Promise<void>>> = {
    tick: () => Device.impact({ style: ImpactStyle.Light }),
    select: () => Device.impact({ style: ImpactStyle.Light }),
    match: () => Device.impact({ style: ImpactStyle.Light }),
    special: () => Device.impact({ style: ImpactStyle.Medium }),
    invalid: () => Device.notification({ type: NotificationType.Warning }),
    win: () => Device.notification({ type: NotificationType.Success }),
    lose: () => Device.notification({ type: NotificationType.Error }),
    superReady: () => Device.impact({ style: ImpactStyle.Medium }),
    superStrike: () => Device.impact({ style: ImpactStyle.Heavy })
};

/** Вибрация в приложении для iPhone (navigator.vibrate там нет). */
export class CapacitorHaptics extends PatternHaptics
{
    constructor (isEnabled: () => boolean)
    {
        super((_pattern, kind) => void PLAY[kind]().catch(() => undefined), isEnabled, () => performance.now());
    }
}
