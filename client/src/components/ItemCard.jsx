import { Link } from 'react-router-dom';
import { TypeBadge, StatusBadge } from './StatusBadge.jsx';
import { CATEGORIES, labelOf } from '../utils/constants.js';
import { formatDate } from '../utils/format.js';

export default function ItemCard({ item }) {
  return (
    <article className="card">
      <div className="card-badges">
        <TypeBadge type={item.type} />
        <StatusBadge status={item.status} />
      </div>
      <h3 className="card-title">{item.title}</h3>
      <p className="card-meta">
        {item.location} &middot; {formatDate(item.dateReported)}
      </p>
      <p className="card-meta">{labelOf(CATEGORIES, item.category)}</p>
      <Link to={`/items/${item._id}`} className="btn btn-outline btn-block">
        View details
      </Link>
    </article>
  );
}
