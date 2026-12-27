import { describe, expect, it } from 'vitest';

import { FR_QUIZ } from '../../src/app/core/i18n/fr/quiz';
import { withoutStatus } from '../../src/app/features/quiz/quiz.model';

describe('Messages of the weekly quiz', () => {
  it('lose the HTTP status Firebase adds, so that the French text is found', () => {
    const text = withoutStatus('This nickname is already taken. [409]');
    expect(text).toBe('This nickname is already taken.');
    expect(FR_QUIZ[text]).toBe('Ce pseudo est déjà pris.');
    expect(withoutStatus('Choose 1 [one] answer.')).toBe('Choose 1 [one] answer.');
  });
});
