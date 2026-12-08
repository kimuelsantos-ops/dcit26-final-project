import { STATUSES, TYPES, labelOf } from '../utils/constants.js';

export function TypeBadge({ type }) {
  return <span className={`badge badge-${type}`}>{labelOf(TYPES, type)}</span>;
}

export function StatusBadge({ status }) {
  return <span className={`badge status-${status}`}>{labelOf(STATUSES, status)}</span>;
}
