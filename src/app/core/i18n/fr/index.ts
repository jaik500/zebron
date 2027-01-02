/**
 * French translations, keyed by the English text.
 *
 * Loaded on demand when French is selected (see I18nService).
 * One file per area keeps reviews manageable.
 */
import { FR_ABOUT } from './about';
import { FR_WORK } from './work';
import { FR_APPOINTMENTS } from './appointments';
import { FR_APPS } from './apps';
import { FR_BLOG } from './blog';
import { FR_COMMON } from './common';
import { FR_COMMUNITIES } from './communities';
import { FR_COURSES } from './courses';
import { FR_DEMO } from './demo';
import { FR_DOCUMENTS } from './documents';
import { FR_EDUCORE } from './educore';
import { FR_GROUPS } from './groups';
import { FR_INSIGHTS } from './insights';
import { FR_INVENTORY } from './inventory';
import { FR_LEARNING } from './learning';
import { FR_MAILBOX } from './mailbox';
import { FR_MARKET } from './market';
import { FR_MEMBER } from './member';
import { FR_MESSAGES } from './messages';
import { FR_NETWORK } from './network';
import { FR_ONBOARDING } from './onboarding';
import { FR_PARTNER } from './partner';
import { FR_ORGANIZATION } from './organization';
import { FR_PAGES } from './pages';
import { FR_PARTNERSHIPS } from './partnerships';
import { FR_LADDER } from './ladder';
import { FR_QUIZ } from './quiz';
import { FR_RESOURCES } from './resources';
import { FR_REVIEWS } from './reviews';
import { FR_REWARDS } from './rewards';
import { FR_SERVICES } from './services';
import { FR_SHARED } from './shared';
import { FR_SHOP } from './shop';
import { FR_TEST_CENTER } from './test-center';

export const FRENCH: Readonly<Record<string, string>> = {
  // First, so the shared words elsewhere win.
  ...FR_SHOP,
  ...FR_ABOUT,
  ...FR_WORK,
  ...FR_EDUCORE,
  ...FR_INVENTORY,
  ...FR_INSIGHTS,
  ...FR_APPOINTMENTS,
  ...FR_MARKET,
  ...FR_APPS,
  ...FR_BLOG,
  ...FR_COMMON,
  ...FR_COMMUNITIES,
  ...FR_COURSES,
  ...FR_DEMO,
  ...FR_DOCUMENTS,
  ...FR_GROUPS,
  ...FR_LEARNING,
  ...FR_MAILBOX,
  ...FR_MEMBER,
  ...FR_MESSAGES,
  ...FR_NETWORK,
  ...FR_ONBOARDING,
  ...FR_PARTNER,
  ...FR_ORGANIZATION,
  ...FR_PAGES,
  ...FR_PARTNERSHIPS,
  ...FR_QUIZ,
  ...FR_LADDER,
  ...FR_RESOURCES,
  ...FR_REVIEWS,
  ...FR_REWARDS,
  ...FR_SERVICES,
  ...FR_SHARED,
  ...FR_TEST_CENTER,
};
