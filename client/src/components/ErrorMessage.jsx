export default function ErrorMessage({ message, onRetry }) {
  return (
    <div className="state-box error-box" role="alert">
      <h3>Oops, something went wrong.</h3>
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-primary" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
