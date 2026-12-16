import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login, setup } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600 text-white font-bold">BF</div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">Sign in to Buyer Finder</h1>
          <p className="mt-1 text-sm text-slate-600">Access your international buyer dashboard.</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          {location.state?.authMessage && (
            <div className="mb-4 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-sm text-brand-900">
              {location.state.authMessage}
            </div>
          )}

          {location.state?.registered && (
            <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
              Account created successfully. Please sign in with your new credentials.
            </div>
          )}

          {setup?.needsSetup && (
            <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              No account exists yet. <Link to="/register" className="font-medium underline">Create the first admin account</Link>.
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label" htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                autoComplete="email"
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />
            </div>
            <button type="submit" className="btn-primary w-full" disabled={submitting}>
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-4 text-center text-sm text-slate-600">
            {setup?.needsSetup ? (
              <>
                First time here?{' '}
                <Link to="/register" className="font-medium text-brand-600 hover:text-brand-700">Create account</Link>
              </>
            ) : (
              <>
                Don&apos;t have an account?{' '}
                <Link
                  to="/register"
                  state={{
                    from: location.state?.from || { pathname: '/dashboard' },
                    authMessage: location.state?.authMessage,
                  }}
                  className="font-medium text-brand-600 hover:text-brand-700"
                >
                  Sign Up
                </Link>
              </>
            )}
          </p>
        </div>

        <p className="mt-4 text-center text-xs text-slate-500">
          Use a strong password. Your session is protected with a JWT token.
        </p>
      </div>
    </div>
  );
}
