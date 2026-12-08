import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { logOut } from '../api/client.js';

export default function Navbar({ user, onSignedOut }) {
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState('');
  const location = useLocation();
  const close = () => setOpen(false);

  useEffect(() => {
    close();
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') close();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  const handleSignOut = async () => {
    setSigningOut(true);
    setError('');
    try {
      await logOut();
      onSignedOut();
    } catch (err) {
      setError(err.message);
      setSigningOut(false);
    }
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        {user && user.hasCompletedOnboarding && (
          <button
            type="button"
            className="menu-toggle"
            aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={open}
            aria-controls="app-drawer"
            onClick={() => setOpen((value) => !value)}
          >
            <span className={`hamburger-icon ${open ? 'is-open' : ''}`} aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </button>
        )}
        <Link to={user ? '/' : '/login'} className="brand" onClick={close} aria-label="Taskify home">
          Task<span>ify</span>
        </Link>
      </div>
      {user && open && (
        <div className="drawer-backdrop" onClick={close}>
          <nav
            id="app-drawer"
            className="app-drawer"
            aria-label="Main navigation"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="drawer-user">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="avatar" />
              ) : (
                <div className="avatar">{user.name.charAt(0).toUpperCase()}</div>
              )}
              <div className="drawer-user-copy">
                <strong>{user.name}</strong>
                <span>{user.username ? `@${user.username}` : user.email}</span>
              </div>
            </div>
            <div className="drawer-links">
              <NavLink to="/" end onClick={close}><span aria-hidden="true">⌂</span>Dashboard</NavLink>
              <NavLink to="/habits" onClick={close}><span aria-hidden="true">🔥</span>Habits</NavLink>
              <NavLink to="/accomplished" onClick={close}><span aria-hidden="true">✓</span>History &amp; XP</NavLink>
              <NavLink to="/statistics" onClick={close}><span aria-hidden="true">◔</span>Statistics</NavLink>
              <NavLink to="/categories" onClick={close}><span aria-hidden="true">◈</span>Categories</NavLink>
              <NavLink to="/profile" onClick={close}><span aria-hidden="true">◉</span>Profile</NavLink>
              <NavLink to="/settings" onClick={close}><span aria-hidden="true">⚙</span>Settings</NavLink>
            </div>
            <div className="drawer-bottom">
              {error && <div className="alert alert-error" role="alert">{error}</div>}
              <button type="button" className="drawer-signout" onClick={handleSignOut} disabled={signingOut}>
                <span aria-hidden="true">↪</span>
                {signingOut ? 'Signing out...' : 'Sign out'}
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
