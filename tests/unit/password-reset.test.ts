import { beforeEach, describe, expect, it, vi } from 'vitest';

const send = vi.hoisted(() => vi.fn());
const auth = vi.hoisted(() => ({ languageCode: null as string | null }));
vi.mock('firebase/auth', () => ({ sendPasswordResetEmail: send }));
vi.mock('../../src/app/core/services/firebase-config', () => ({ firebaseAuth: auth }));

import { FR_MEMBER } from '../../src/app/core/i18n/fr/member';
import { FRENCH } from '../../src/app/core/i18n/fr';
import { requestPasswordReset, RESET_SENT } from '../../src/app/core/services/password-reset';

const fails = (code: string) => send.mockRejectedValueOnce(Object.assign(new Error(code), { code }));

describe('Forgot your password?', () => {
  beforeEach(() => {
    send.mockReset().mockResolvedValue(undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('sends the link to the trimmed address, in the language of the page', async () => {
    expect(await requestPasswordReset('  awa@example.org ', 'fr')).toEqual({ sent: true, message: RESET_SENT });
    expect(send).toHaveBeenCalledWith(auth, 'awa@example.org');
    expect(auth.languageCode).toBe('fr');
  });

  it('gives the same answer for an address without an account', async () => {
    const known = await requestPasswordReset('awa@example.org', 'en');
    fails('auth/user-not-found');
    expect(await requestPasswordReset('nobody@example.org', 'en')).toEqual(known);
  });

  it('asks for the address first, and sends nothing without it', async () => {
    expect((await requestPasswordReset('   ', 'en')).sent).toBe(false);
    expect(send).not.toHaveBeenCalled();
  });

  it('says what to do when the email is not sent, in French too', async () => {
    const messages = [(await requestPasswordReset('', 'en')).message, RESET_SENT];
    for (const code of ['auth/invalid-email', 'auth/too-many-requests', 'auth/network-request-failed', 'auth/internal-error']) {
      fails(code);
      const answer = await requestPasswordReset('awa@example.org', 'en');
      expect(answer.sent).toBe(false);
      messages.push(answer.message);
    }
    expect(new Set(messages).size).toBe(6);
    for (const message of [...messages, 'Forgot your password?', 'Unable to sign in. Please check your email and password.', 'Please enter your email and password.', 'Sending...']) {
      expect(FRENCH[message], message).toBeTruthy();
    }
    expect(FR_MEMBER[RESET_SENT]).toContain('{0}');
  });
});
