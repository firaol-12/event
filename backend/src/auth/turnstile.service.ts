import { BadRequestException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { InjectEnv } from '../config/env.module.js';
import type { Env } from '../config/env.js';

/** Verifies Cloudflare Turnstile tokens with siteverify. Tokens are single use. */
@Injectable()
export class TurnstileService {
  private readonly log = new Logger(TurnstileService.name);

  constructor(@InjectEnv() private readonly env: Env) {}

  async verify(token: string, ip?: string): Promise<void> {
    const body = new URLSearchParams({ secret: this.env.TURNSTILE_SECRET_KEY, response: token });
    if (ip) body.set('remoteip', ip);
    let data: { success: boolean; 'error-codes'?: string[] };
    try {
      const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        body,
        signal: AbortSignal.timeout(8_000),
      });
      data = (await res.json()) as typeof data;
    } catch (err) {
      this.log.error(`siteverify unreachable: ${(err as Error).message}`);
      throw new ServiceUnavailableException({ message: 'Human check is unavailable, try again', errorCode: 'TURNSTILE_UNAVAILABLE' });
    }
    if (!data.success) {
      throw new BadRequestException({ message: 'The human check failed, please try again', errorCode: 'TURNSTILE_FAILED' });
    }
  }
}
