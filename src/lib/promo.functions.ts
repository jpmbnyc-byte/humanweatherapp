import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { keepPromoForAccount } from './account/promo.server';
import { redeemPromoOnServer } from './promo.server';

export const redeemPromo = createServerFn({ method: 'POST' })
  .inputValidator((data: { code: string; deviceKey: string; fromLink?: boolean }) => {
    if (!data?.code || typeof data.code !== 'string') {
      throw new Error('code required');
    }
    if (!data?.deviceKey || typeof data.deviceKey !== 'string') {
      throw new Error('deviceKey required');
    }
    return { code: data.code.trim(), deviceKey: data.deviceKey.trim(), fromLink: data.fromLink === true };
  })
  .handler(async ({ data }) => {
    try {
      const result = await redeemPromoOnServer(data.code, data.deviceKey, data.fromLink);
      if (result.ok) await keepPromoForAccount(getRequest(), result);
      return result;
    } catch (err) {
      console.error('Promo redemption failed:', err);
      return { ok: false as const, reason: 'unknown' as const };
    }
  });
