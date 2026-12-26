/** The words of "Your data" for each application whose data can be exported and deleted. French: core/i18n/fr/partner.ts. */
export const DATA_TEXTS = {
  pos: {
    name: 'Zebron POS',
    contents: 'All your POS records (stores, products, sales, stock movements, day closes and till events) in a zip file: one JSON file with everything, and one CSV file per kind of record for a spreadsheet.',
    exportButton: 'Export POS data',
    deleteTitle: 'Delete the POS data',
    scheduled: 'All Zebron POS data will be deleted on {date}. The POS is switched off until then. Export the data before that date if you need it.',
    failed: 'The deletion stopped part way and will be tried again tomorrow. The POS stays switched off.',
    running: 'The POS data is being deleted.',
    deleted: 'The POS data was deleted on {date} ({records} records).',
    offer: 'Owners can ask Zebron to delete all the POS data, for example when you stop using it. The POS is switched off at once; the data is kept 30 days so you can export it or change your mind, then deleted for good, with any exports Zebron still keeps.',
    shared: 'If your organization uses Zebron Assets & Inventory, its products and stock history stay, because both applications share them. Sales, refunds and tills are deleted.',
    deleteButton: 'Delete the POS data…',
    ownersOnly: 'Only organization owners can ask for the POS data to be deleted.',
    requested: 'The POS is switched off. Its data will be deleted in 30 days.',
  },
  'assets-inventory': {
    name: 'Zebron Assets & Inventory',
    contents: 'All your equipment and inventory records (equipment and its history, items, stock and stock movements, counts, orders, suppliers, locations) and their photos in a zip file: one JSON file with everything, and one CSV file per kind of record for a spreadsheet. Sales are in the POS export.',
    exportButton: 'Export inventory data',
    deleteTitle: 'Delete the inventory data',
    scheduled: 'All Zebron Assets & Inventory data will be deleted on {date}. The application is switched off until then. Export the data before that date if you need it.',
    failed: 'The deletion stopped part way and will be tried again tomorrow. Assets & Inventory stays switched off.',
    running: 'The inventory data is being deleted.',
    deleted: 'The inventory data was deleted on {date} ({records} records).',
    offer: 'Owners can ask Zebron to delete all the equipment and inventory data, for example when you stop using it. The application is switched off at once; the data is kept 30 days so you can export it or change your mind, then deleted for good, with the photos and any exports Zebron still keeps. The law may ask you to keep some records for years: export them first.',
    shared: 'If your organization uses Zebron POS, its stores, products, prices, stock and stock history stay, because the till works with them.',
    deleteButton: 'Delete the inventory data…',
    ownersOnly: 'Only organization owners can ask for the inventory data to be deleted.',
    requested: 'Assets & Inventory is switched off. Its data will be deleted in 30 days.',
  },
} as const;

export type DataApplicationId = keyof typeof DATA_TEXTS;

/** In the order of the page. */
export const DATA_APPLICATION_IDS = Object.keys(DATA_TEXTS) as DataApplicationId[];
