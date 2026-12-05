/**
 * Types of business an organization can be. Keep the keys in step with
 * BUSINESS_TYPES in functions/src/organization-country.ts.
 */
export const BUSINESS_TYPES: readonly { key: string; label: string }[] = [
  { key: 'shop', label: 'Shop or boutique' },
  { key: 'supermarket', label: 'Supermarket or mini-market' },
  { key: 'pharmacy', label: 'Pharmacy' },
  { key: 'restaurant', label: 'Restaurant or café' },
  { key: 'bar', label: 'Bar' },
  { key: 'salon', label: 'Hair or beauty salon' },
  { key: 'barber', label: 'Barbershop' },
  { key: 'garage', label: 'Garage or car service' },
  { key: 'school', label: 'School' },
  { key: 'training', label: 'Training centre or bootcamp' },
  { key: 'health', label: 'Clinic or health service' },
  { key: 'services', label: 'Professional services' },
  { key: 'nonprofit', label: 'Nonprofit or association' },
  { key: 'other', label: 'Other' },
];

export function businessTypeLabel(key: string | null | undefined): string {
  return BUSINESS_TYPES.find((type) => type.key === key)?.label ?? '';
}
