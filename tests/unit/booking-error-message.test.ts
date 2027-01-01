import { FirebaseError } from 'firebase/app';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../src/app/core/services/firebase-config', () => ({ firebaseFunctions: {} }));

import { FR_APPOINTMENTS } from '../../src/app/core/i18n/fr/appointments';
import { bookingErrorMessage } from '../../src/app/features/appointments/booking/booking.service';

describe('the error shown on booking pages and settings', () => {
  it('is the server text without the HTTP status, so that it has its French', () => {
    const message = bookingErrorMessage(new FirebaseError('functions/invalid-argument', 'Enter a full website address, such as www.example.com. [400]'));
    expect(message).toBe('Enter a full website address, such as www.example.com.');
    expect((FR_APPOINTMENTS as Record<string, string>)[message]).toContain('Saisissez');
    expect(bookingErrorMessage(new FirebaseError('functions/not-found', "This booking page doesn't exist."))).toBe("This booking page doesn't exist.");
  });

  it('is a general one for internal and unknown errors', () => {
    expect(bookingErrorMessage(new FirebaseError('functions/internal', 'INTERNAL [500]'))).toBe('Something went wrong. Please try again.');
    expect(bookingErrorMessage(new Error('x'))).toBe('Something went wrong. Please try again.');
  });
});
