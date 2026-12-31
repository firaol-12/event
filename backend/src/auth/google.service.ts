import { Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { InjectEnv } from '../config/env.module.js';
import type { Env } from '../config/env.js';

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];

export interface GoogleProfile {
  sub: string;
  email: string;
  emailVerified: boolean;
  name: string;
  picture?: string;
}

export class GoogleAuthError extends Error {}

/** OpenID Connect "authorization code" flow with PKCE, talking to Google directly. */
@Injectable()
export class GoogleService {
  constructor(@InjectEnv() private readonly env: Env) {}

  get enabled() {
    return !!(this.env.GOOGLE_CLIENT_ID && this.env.GOOGLE_CLIENT_SECRET);
  }

  get redirectUri() {
    return this.env.GOOGLE_REDIRECT_URI ?? `${this.env.FRONTEND_URL}/api/auth/google/callback`;
  }

  authorizeUrl(p: { state: string; nonce: string; verifier: string }) {
    const challenge = createHash('sha256').update(p.verifier).digest('base64url');
    const url = new URL(AUTH_URL);
    url.search = new URLSearchParams({
      client_id: this.env.GOOGLE_CLIENT_ID!,
      redirect_uri: this.redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state: p.state,
      nonce: p.nonce,
      code_challenge: challenge,
      code_challenge_method: 'S256',
      prompt: 'select_account',
    }).toString();
    return url.toString();
  }

  /** Swaps the code for an ID token and verifies it (signature, issuer, audience, expiry, nonce). */
  async exchange(code: string, verifier: string, nonce: string): Promise<GoogleProfile> {
    const res = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: this.env.GOOGLE_CLIENT_ID!,
        client_secret: this.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: this.redirectUri,
        grant_type: 'authorization_code',
        code_verifier: verifier,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const body = (await res.json().catch(() => ({}))) as { id_token?: string };
    if (!res.ok || !body.id_token) throw new GoogleAuthError(`Token exchange failed (${res.status})`);

    const { payload } = await jwtVerify(body.id_token, JWKS, { issuer: ISSUERS, audience: this.env.GOOGLE_CLIENT_ID! });
    if (payload.nonce !== nonce) throw new GoogleAuthError('Nonce mismatch');
    if (typeof payload.sub !== 'string' || typeof payload.email !== 'string') throw new GoogleAuthError('Missing claims');
    return {
      sub: payload.sub,
      email: payload.email.toLowerCase(),
      emailVerified: payload.email_verified === true,
      name: (typeof payload.name === 'string' && payload.name.trim()) || payload.email.split('@')[0],
      picture: typeof payload.picture === 'string' ? payload.picture : undefined,
    };
  }
}
