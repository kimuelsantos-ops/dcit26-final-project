import { Link } from 'react-router-dom';

export default function EmptyState({ title, message, actionTo, actionLabel }) {
  return (
    <div className="state-box">
      <h3>{title}</h3>
      <p>{message}</p>
      {actionTo && (
        <Link to={actionTo} className="btn btn-primary">
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
