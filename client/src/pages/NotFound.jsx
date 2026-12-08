import { Link } from 'react-router-dom';

export default function NotFound({ message = 'We could not find this page.' }) {
  return (
    <div className="state-box">
      <h1>404</h1>
      <p>{message}</p>
      <Link to="/" className="btn btn-primary">
        Back to dashboard
      </Link>
    </div>
  );
}
