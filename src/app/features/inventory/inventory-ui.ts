/** Styles shared by the pages and dialogs of Assets & Inventory. */
export const FIELD_STYLES = `
  .field { display: flex; flex-direction: column; gap: 4px; font-size: 0.8125rem; font-weight: 600; min-width: 0; }
  .field input:not([type=checkbox]):not([type=file]), .field select, .field textarea {
    width: 100%; min-height: 2.5rem; border-radius: 0.5rem; border: 1px solid var(--zb-line-color, rgb(203 213 225));
    padding: 0 0.75rem; font-size: 0.875rem; font-weight: 400; background: var(--zb-card-color, white); color: inherit;
  }
  .field textarea { padding: 0.5rem 0.75rem; }
  .hint { font-size: 0.75rem; font-weight: 400; color: var(--text-color-slate-500); }
  .card { border-radius: 1rem; border: 1px solid var(--border-color-slate-200); background: var(--background-color-white); }
  .btn { display: inline-flex; align-items: center; justify-content: center; gap: 0.25rem; min-height: 2.5rem; padding: 0 1rem; border-radius: 9999px; font-size: 0.875rem; font-weight: 600; border: 1px solid var(--border-color-slate-300); }
  .btn:hover:not(:disabled) { background: var(--background-color-slate-50); }
  .btn-main { border-color: transparent; background: var(--color-brand); color: #fff; }
  .btn-main:hover:not(:disabled) { background: var(--color-brand-dark); }
  .btn-line { border-color: var(--border-color-brand); color: var(--text-color-brand); }
  .btn-risk { border-color: var(--border-color-red-300, #fca5a5); color: var(--text-color-red-700, #b91c1c); }
  .btn:disabled { opacity: 0.6; }
  .btn mat-icon { width: 1.25rem; height: 1.25rem; font-size: 20px; line-height: 1; }
  .btn-small { min-height: 2.25rem; padding: 0 0.75rem; font-size: 0.8125rem; }
  .pill { display: inline-block; border-radius: 9999px; padding: 0.125rem 0.5rem; font-size: 0.75rem; font-weight: 600; white-space: nowrap; }
  .error { margin: 0; font-size: 0.875rem; color: var(--text-color-red-700, #b91c1c); }
`;
