import { isProductionEnvironment } from '../../core/environment/environments';

/** Shop orders (ZEB-PLT-ARC-012) are not on zebron.org yet: their pages, links and settings exist only in the other environments. */
export const shopOrdersOpen = (): boolean => !isProductionEnvironment();
