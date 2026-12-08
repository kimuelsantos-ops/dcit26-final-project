import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { getCurrentUser } from './api/client.js';
import Navbar from './components/Navbar.jsx';
import Loading from './components/Loading.jsx';
import ErrorMessage from './components/ErrorMessage.jsx';
import AddHabit from './pages/AddHabit.jsx';
import AddTask from './pages/AddTask.jsx';
import Accomplished from './pages/Accomplished.jsx';
import AuthPage from './pages/AuthPage.jsx';
import Categories from './pages/Categories.jsx';
import Dashboard from './pages/Dashboard.jsx';
import EditHabit from './pages/EditHabit.jsx';
import EditTask from './pages/EditTask.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import HabitDetail from './pages/HabitDetail.jsx';
import Habits from './pages/Habits.jsx';
import NotFound from './pages/NotFound.jsx';
import Onboarding from './pages/Onboarding.jsx';
import Profile from './pages/Profile.jsx';
import Settings from './pages/Settings.jsx';
import Statistics from './pages/Statistics.jsx';
import TaskDetail from './pages/TaskDetail.jsx';
import { applyPreferences } from './utils/preferences.js';

function RequireAuth({ user, loading, error, onRetry, allowOnboarding = false, children }) {
  const location = useLocation();
  if (loading) return <Loading text="Checking your account..." />;
  if (error) return <ErrorMessage message={error} onRetry={onRetry} />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (!user.hasCompletedOnboarding && !allowOnboarding) {
    return <Navigate to="/onboarding" replace />;
  }
  return children;
}

function AuthPageRoute({ mode, user, loading, error, onRetry, onAuthenticated }) {
  if (loading) return <Loading text="Checking your account..." />;
  if (user) return <Navigate to="/" replace />;
  return (
    <>
      {error && <ErrorMessage message={error} onRetry={onRetry} />}
      <AuthPage mode={mode} onAuthenticated={onAuthenticated} />
    </>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [authVersion, setAuthVersion] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    applyPreferences();
  }, []);

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((result) => {
        if (active) setUser(result.user);
      })
      .catch((err) => {
        if (!active) return;
        if (err.status === 401) {
          setUser(null);
          setAuthError('');
        } else {
          setAuthError(err.message);
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authVersion]);

  const retryAuth = () => {
    setAuthError('');
    setAuthLoading(true);
    setAuthVersion((version) => version + 1);
  };

  const handleAuthenticated = (nextUser, destination) => {
    setUser(nextUser);
    setAuthError('');
    setAuthLoading(false);
    navigate(nextUser.hasCompletedOnboarding ? destination : '/onboarding', { replace: true });
  };

  const handleOnboardingCompleted = (nextUser, createdCount) => {
    setUser(nextUser);
    const message =
      createdCount > 0
        ? `Welcome to Taskify! Added ${createdCount} starter ${createdCount === 1 ? 'item' : 'items'} to your dashboard.`
        : 'Welcome to Taskify! Your workspace is ready.';
    navigate('/', { replace: true, state: { message } });
  };

  const handleSignOut = () => {
    setUser(null);
    setAuthError('');
    navigate('/login', { replace: true });
  };

  const protectedPage = (page, { allowOnboarding = false } = {}) => (
    <RequireAuth user={user} loading={authLoading} error={authError} onRetry={retryAuth} allowOnboarding={allowOnboarding}>
      {page}
    </RequireAuth>
  );

  return (
    <>
      <Navbar user={user} onSignedOut={handleSignOut} />
      <main className="container">
        <Routes>
          <Route
            path="/login"
            element={
              <AuthPageRoute
                mode="login"
                user={user}
                loading={authLoading}
                error={authError}
                onRetry={retryAuth}
                onAuthenticated={handleAuthenticated}
              />
            }
          />
          <Route
            path="/signup"
            element={
              <AuthPageRoute
                mode="signup"
                user={user}
                loading={authLoading}
                error={authError}
                onRetry={retryAuth}
                onAuthenticated={handleAuthenticated}
              />
            }
          />
          <Route
            path="/forgot-password"
            element={user ? <Navigate to="/" replace /> : <ForgotPassword />}
          />
          <Route
            path="/onboarding"
            element={protectedPage(<Onboarding onCompleted={handleOnboardingCompleted} />, { allowOnboarding: true })}
          />
          <Route path="/" element={protectedPage(<Dashboard />)} />
          <Route path="/category/:categoryId" element={protectedPage(<Dashboard />)} />
          <Route path="/accomplished" element={protectedPage(<Accomplished />)} />
          <Route path="/habits" element={protectedPage(<Habits />)} />
          <Route path="/habits/new" element={protectedPage(<AddHabit />)} />
          <Route path="/habits/:id" element={protectedPage(<HabitDetail />)} />
          <Route path="/habits/:id/edit" element={protectedPage(<EditHabit />)} />
          <Route path="/statistics" element={protectedPage(<Statistics />)} />
          <Route path="/tasks/new" element={protectedPage(<AddTask />)} />
          <Route path="/tasks/:id" element={protectedPage(<TaskDetail />)} />
          <Route path="/tasks/:id/edit" element={protectedPage(<EditTask />)} />
          <Route path="/categories" element={protectedPage(<Categories />)} />
          <Route
            path="/profile"
            element={protectedPage(<Profile user={user} onUserUpdated={setUser} onSignedOut={handleSignOut} />)}
          />
          <Route path="/settings" element={protectedPage(<Settings onSignedOut={handleSignOut} />)} />
          <Route path="*" element={protectedPage(<NotFound />)} />
        </Routes>
      </main>
      <footer className="footer">Taskify &middot; DCIT 26 Final Project &middot; BSIT 3-5</footer>
    </>
  );
}
