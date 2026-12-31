import { sendPasswordResetEmail } from 'firebase/auth';

import { firebaseAuth } from './firebase-config';

/** What the sign-in page says after "Forgot your password?" (English keys of the translations). */
export const RESET_SENT =
  'If {0} has a Zebron account, we sent it a link to choose a new password. Look in your spam folder too.';

export interface ResetAnswer {
  sent: boolean;
  message: string;
}

/**
 * Sends the email with the link to choose a new password, the same one as
 * Profile → Settings → Change password, in the reader's language.
 *
 * An address without an account gets the same answer as one with an
 * account: the page must not tell a stranger who has a Zebron account.
 * Firebase limits how often this can be asked.
 */
export async function requestPasswordReset(email: string, language: string): Promise<ResetAnswer> {
  const address = email.trim();
  if (!address) {
    return { sent: false, message: 'Type your email address above first, then press "Forgot your password?" again.' };
  }

  try {
    firebaseAuth.languageCode = language;
    await sendPasswordResetEmail(firebaseAuth, address);
    return { sent: true, message: RESET_SENT };
  } catch (error) {
    const code = typeof error === 'object' && error !== null && 'code' in error ? String((error as { code: unknown }).code) : '';
    switch (code) {
      case 'auth/user-not-found':
        return { sent: true, message: RESET_SENT };
      case 'auth/invalid-email':
      case 'auth/missing-email':
        return { sent: false, message: 'Please enter a valid email address.' };
      case 'auth/too-many-requests':
        return { sent: false, message: 'Too many tries. Please wait a few minutes and try again.' };
      case 'auth/network-request-failed':
        return { sent: false, message: 'Network error. Please check your connection and try again.' };
      default:
        console.error('Password reset email failed:', code || error);
        return { sent: false, message: 'The email could not be sent. Try again later, or open a ticket on Help & Support.' };
    }
  }
}
