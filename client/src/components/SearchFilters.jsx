import { CATEGORIES, STATUSES, TYPES } from '../utils/constants.js';

export default function SearchFilters({ filters, onChange, onClear }) {
  const set = (name) => (e) => onChange({ ...filters, [name]: e.target.value });

  return (
    <section className="filters" aria-label="Search and filters">
      <input
        type="search"
        placeholder="Search by title, description, or location..."
        value={filters.search}
        onChange={set('search')}
        aria-label="Search items"
      />
      <div className="filter-row">
        <select value={filters.type} onChange={set('type')} aria-label="Filter by type">
          <option value="">All types</option>
          {TYPES.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select value={filters.category} onChange={set('category')} aria-label="Filter by category">
          <option value="">All categories</option>
          {CATEGORIES.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select value={filters.status} onChange={set('status')} aria-label="Filter by status">
          <option value="">All statuses</option>
          {STATUSES.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <button type="button" className="btn btn-outline" onClick={onClear}>
          Clear
        </button>
      </div>
    </section>
  );
}
