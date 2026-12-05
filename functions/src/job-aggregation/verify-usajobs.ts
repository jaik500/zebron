import { defineSecret } from 'firebase-functions/params';
import { onCall } from 'firebase-functions/v2/https';
import { logger } from 'firebase-functions';

import { requirePlatformAdministrator } from '../platform-admin-authorization';

const USAJOBS_API_KEY = defineSecret('USAJOBS_API_KEY');

const USAJOBS_USER_AGENT = defineSecret('USAJOBS_USER_AGENT');

export interface UsajobsVerification {
  success: boolean;
  message: string;
  returnedResults?: number;
  availableResults?: number;
  httpStatus?: number;
  checkedAt?: string;
}

/**
 * Checks the USAJOBS API key and user agent with one small search.
 *
 * Callable, platform administrators only (Admin → Jobs → ⋮ → Job providers →
 * Test Connection). It always returns a result object, so the page can show
 * USAJOBS's answer rather than a transport error.
 */
export const verifyUsajobsCredentials = onCall(
  {
    region: 'us-central1',
    secrets: [USAJOBS_API_KEY, USAJOBS_USER_AGENT],
  },

  async (request): Promise<UsajobsVerification> => {
    await requirePlatformAdministrator(request);

    const apiKey = USAJOBS_API_KEY.value();
    const userAgent = USAJOBS_USER_AGENT.value();

    if (!apiKey || !userAgent) {
      logger.error('USAJOBS secrets are missing.');
      return { success: false, message: 'One or both USAJOBS secrets are missing.' };
    }

    try {
      const response = await fetch('https://data.usajobs.gov/api/Search?ResultsPerPage=1', {
        method: 'GET',
        headers: {
          'User-Agent': userAgent,
          'Authorization-Key': apiKey,
          Accept: 'application/json',
        },
      });

      if (!response.ok) {
        logger.error('USAJOBS credential verification failed.', { status: response.status });
        return {
          success: false,
          message: `USAJOBS rejected the API request (HTTP ${response.status}).`,
          httpStatus: response.status,
        };
      }

      const data = (await response.json()) as {
        SearchResult?: { SearchResultCount?: number; SearchResultItems?: unknown[] };
      };

      const returnedResults = data.SearchResult?.SearchResultItems?.length ?? 0;
      const availableResults = data.SearchResult?.SearchResultCount ?? 0;

      logger.info('USAJOBS credentials verified successfully.', { returnedResults, availableResults });

      return {
        success: true,
        message: 'USAJOBS API credentials are working.',
        returnedResults,
        availableResults,
        checkedAt: new Date().toISOString(),
      };
    } catch (error: unknown) {
      logger.error('USAJOBS verification error.', error);
      return { success: false, message: 'Unable to connect to USAJOBS.' };
    }
  },
);
