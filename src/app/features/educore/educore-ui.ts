import { FIELD_STYLES } from '../inventory/inventory-ui';

/** Styles of the school application's pages: the shared fields and buttons, and a list with lines. */
export const EDUCORE_STYLES = `${FIELD_STYLES}
  .lines { margin: 0; padding: 0; list-style: none; }
  .lines > li + li { border-top: 1px solid var(--border-color-slate-200); }
  h2 { margin: 0; font-size: 1rem; font-weight: 700; }
`;
