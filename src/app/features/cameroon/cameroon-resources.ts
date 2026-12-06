import { Resource } from '../../core/models/resource.model';
import { ResourceType } from '../../core/models/resource-type.model';

/**
 * Grouping and search for the Cameroon resources page (/cm/ressources),
 * kept apart from the component so they can be tested on their own.
 */

/** A resource type as the page shows it, with its Cameroon resources. */
export interface TypeGroup {
  id: string;
  name: string;
  description: string;
  icon: string;
  resources: Resource[];
}

/** Lower case, without accents, for searching. */
export function plain(text: string): string {
  return text.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');
}

/**
 * Group resources by type, in the types' order. Active types with resources
 * are listed, and those without when keepEmpty says so (the standard types,
 * shown as coming soon; old or test types stay hidden); resources of a type
 * that is missing or inactive go in a last "other" group.
 */
export function groupByType(
  resources: Resource[],
  types: ResourceType[],
  describe: (type: ResourceType) => { name: string; description: string; icon: string },
  other: { name: string; description: string; icon: string },
  keepEmpty: (type: ResourceType) => boolean = () => true,
): TypeGroup[] {
  const active = types.filter((type) => type.active !== false && type.id);
  const known = new Set(active.map((type) => type.id));
  const byName = (a: Resource, b: Resource) => a.name.localeCompare(b.name, 'fr');
  const groups: TypeGroup[] = active.map((type) => ({
    id: type.id!,
    ...describe(type),
    keep: keepEmpty(type),
    resources: resources.filter((resource) => resource.resourceType === type.id).sort(byName),
  }))
    .filter(({ keep, resources: list }) => keep || list.length)
    .map(({ keep: _keep, ...group }) => group);
  const rest = resources.filter((resource) => !known.has(resource.resourceType)).sort(byName);
  if (rest.length) groups.push({ id: '', ...other, resources: rest });
  return groups;
}
