/**
 * Automatic rules, "when … then …" (ZEB-INV-ARC-001 section 12), in the
 * browser: the same lists as functions/src/inventory/automation-core.ts
 * (tests/unit/inventory-automation.test.ts checks that they agree).
 */
export const MAX_AUTO_RULES = 20;
export const MAX_CONDITIONS = 5;
export const MAX_ACTIONS = 5;

export type Field = 'class' | 'typeId' | 'storeId' | 'status' | 'value' | 'dependents' | 'relType';
export type Op = 'is' | 'is_not' | 'above' | 'below';
export type ActionName = 'notify' | 'notify_dependents' | 'draft_request';
export const NUMBER_FIELDS: readonly Field[] = ['value', 'dependents'];
export const RULE_ROLES = ['manager', 'admin', 'owner'] as const;

const ITEM: Field[] = ['class', 'typeId', 'storeId', 'status', 'value', 'dependents'];
const DATED: Field[] = ['typeId', 'storeId', 'value'];

export const EVENTS: Record<string, { fields: Field[]; extra: ActionName[] }> = {
  status: { fields: ITEM, extra: ['notify_dependents'] },
  assigned: { fields: ITEM, extra: [] },
  link_added: { fields: ['class', 'typeId', 'relType'], extra: [] },
  link_ended: { fields: ['class', 'typeId', 'relType'], extra: [] },
  request_submitted: { fields: ['storeId', 'value'], extra: [] },
  request_approved: { fields: ['storeId', 'value'], extra: [] },
  request_rejected: { fields: ['storeId', 'value'], extra: [] },
  delivery_short: { fields: ['storeId', 'value'], extra: [] },
  count_submitted: { fields: ['storeId'], extra: [] },
  found: { fields: [], extra: [] },
  low: { fields: ['storeId'], extra: ['draft_request'] },
  batch: { fields: ['storeId'], extra: [] },
  service: { fields: DATED, extra: [] },
  warranty: { fields: DATED, extra: [] },
  insurance: { fields: DATED, extra: [] },
  licence: { fields: ['typeId', 'value'], extra: [] },
  contract: { fields: ['typeId', 'value'], extra: [] },
  return: { fields: DATED, extra: [] },
  employment_return: { fields: [], extra: [] },
  unconfirmed: { fields: DATED, extra: [] },
  order: { fields: ['storeId'], extra: [] },
  verify: { fields: ['storeId'], extra: [] },
};
/** Noticed in the morning; the others when they happen. */
export const MORNING_EVENTS = ['low', 'batch', 'service', 'warranty', 'insurance', 'licence', 'contract', 'return', 'employment_return', 'unconfirmed', 'order', 'verify'];

export const EVENT_LABELS: Record<string, string> = {
  status: 'An item changes status',
  assigned: 'An item is assigned',
  link_added: 'A link between items is added',
  link_ended: 'A link between items ends',
  request_submitted: 'A purchase request is sent',
  request_approved: 'A purchase request is approved',
  request_rejected: 'A purchase request is rejected',
  delivery_short: 'A delivery is not complete',
  count_submitted: 'A count is ready to check',
  found: 'Somebody found an item',
  low: 'A product is below its minimum',
  batch: 'A batch is close to its expiry date',
  service: 'An item is due for service',
  warranty: 'A warranty is ending',
  insurance: 'An insurance is ending',
  licence: 'A licence is ending',
  contract: 'A contract is ending',
  return: 'An item is not given back in time',
  employment_return: 'A former employee still has items',
  unconfirmed: 'A receipt is not confirmed',
  order: 'A delivery is late',
  verify: 'A location is due for verification',
};
export const CONDITION_LABELS: Record<Field, string> = {
  class: 'Kind of item',
  typeId: 'Item type',
  storeId: 'Location',
  status: 'New status',
  value: 'Amount',
  dependents: 'Number of things that need it',
  relType: 'Kind of link',
};
export const OP_LABELS: Record<Op, string> = { is: 'is', is_not: 'is not', above: 'is above', below: 'is below' };
export const ACTION_LABELS: Record<ActionName, string> = {
  notify: 'Tell people in Zebron',
  notify_dependents: 'Tell the people responsible for what needs it',
  draft_request: 'Prepare a purchase request',
};

export interface Condition {
  field: Field;
  op: Op;
  value: string | number | null;
}
export interface RuleAction {
  action: ActionName;
  roles: string[];
  people: { uid: string; name: string }[];
  responsible: boolean;
  message: string;
}
export interface AutoRule {
  id: string;
  name: string;
  active: boolean;
  when: string;
  if: Condition[];
  then: RuleAction[];
  by: { uid: string; name: string };
}

export const newAction = (action: ActionName = 'notify'): RuleAction => ({ action, roles: action === 'notify' ? ['manager'] : [], people: [], responsible: false, message: '' });
export const newRule = (): AutoRule => ({ id: '', name: '', active: true, when: 'status', if: [], then: [newAction()], by: { uid: '', name: '' } });

/** As saved, with every field the form needs. */
export const openRule = (rule: AutoRule): AutoRule => ({ ...rule, if: rule.if.map((item) => ({ ...item })), then: rule.then.map((item) => ({ ...newAction(item.action), ...item })) });

/** After another event is chosen: what cannot be used with it goes. */
export function changeEvent(rule: AutoRule, when: string): AutoRule {
  const { fields, extra } = EVENTS[when];
  const then = rule.then.filter((item) => item.action === 'notify' || extra.includes(item.action));
  return { ...rule, when, if: rule.if.filter((item) => fields.includes(item.field)), then: then.length ? then : [newAction()] };
}

export interface RunLog {
  day: string;
  runs: number;
  paused: boolean;
  last: { ruleId: string; when: string; name: string; count: number; result: string; at: number }[];
}
