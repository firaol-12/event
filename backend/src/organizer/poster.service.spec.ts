import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Env } from '../config/env.js';
import { PosterService } from './poster.service.js';
const png = { buffer: Buffer.from('89504e470d0a1a0a0000000d4948445200000001', 'hex'), size: 20 };
const env = (key?: string) => ({ GEMINI_API_KEY: key, GEMINI_MODEL: 'gemini-2.5-flash' }) as Env;
const answer = (json: unknown) =>
  vi.fn().mockResolvedValue(new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(json) }] } }] }), { status: 200 }));
afterEach(() => vi.unstubAllGlobals());
describe('PosterService', () => {
  it('says it is off without GEMINI_API_KEY', async () => {
    const s = new PosterService(env());
    expect(s.enabled).toBe(false);
    await expect(s.read(png)).rejects.toMatchObject({ response: { errorCode: 'AI_UNAVAILABLE' } });
  });
  it('rejects files that are not images before calling Gemini', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    await expect(new PosterService(env('k')).read({ buffer: Buffer.from('<svg/>'), size: 6 })).rejects.toMatchObject({ response: { errorCode: 'BAD_FILE_TYPE' } });
    expect(fetch).not.toHaveBeenCalled();
  });
  it('keeps valid fields and drops the ones that do not fit', async () => {
    const fetch = answer({ title: 'Jazz Night', category: 'music', startsAt: '2027-02-14T19:30', endsAt: 'tomorrow', price: 500, currency: 'EUR', city: 'Addis Ababa' });
    vi.stubGlobal('fetch', fetch);
    const out = await new PosterService(env('k')).read(png);
    expect(out).toEqual({ title: 'Jazz Night', category: 'music', startsAt: '2027-02-14T19:30', price: 500, city: 'Addis Ababa' });
    const sent = JSON.parse(fetch.mock.calls[0][1].body);
    expect(sent.contents[0].parts[1].inlineData.mimeType).toBe('image/png');
  });
  it('turns a Gemini error into a friendly message', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('quota', { status: 429 })));
    await expect(new PosterService(env('k')).read(png)).rejects.toMatchObject({ response: { errorCode: 'AI_FAILED' } });
  });
});
