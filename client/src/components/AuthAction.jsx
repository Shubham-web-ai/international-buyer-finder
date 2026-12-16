import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Wraps an action that needs an account.
 *
 * Signed-in users get the normal control. Visitors get the same control, but
 * clicking it opens /login with the original page in navigation state so they
 * are returned to what they were trying to do after signing in.
 */
export function AuthAction({ children, className = '', as: Component = 'button', ...props }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  const loginState = {
    from: location,
    authMessage: 'Please sign in to continue.',
  };

  if (Component === Link) {
    return (
      <Link
        {...props}
        to={isAuthenticated ? props.to : '/login'}
        state={isAuthenticated ? props.state : loginState}
        className={className}
      >
        {children}
      </Link>
    );
  }

  const { onClick, onNavigateToLogin, state: _ignoredState, to: _ignoredTo, ...rest } = props;

  return (
    <Component
      {...rest}
      className={className}
      onClick={(event) => {
        if (!isAuthenticated) {
          event.preventDefault();
          if (typeof onNavigateToLogin === 'function') onNavigateToLogin(loginState);
          else window.dispatchEvent(new CustomEvent('bf:auth-required', { detail: loginState }));
          return;
        }
        if (typeof onClick === 'function') onClick(event);
      }}
    >
      {children}
    </Component>
  );
}

/** Visual cue shown on public pages so visitors know actions are restricted. */
export function SignInPrompt({ message = 'Please sign in to continue.', className = '' }) {
  const location = useLocation();

  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border border-brand-200 bg-brand-50 px-4 py-3 ${className}`}>
      <p className="text-sm text-brand-900">{message}</p>
      <Link
        to="/login"
        state={{ from: location, authMessage: message }}
        className="inline-flex items-center rounded-md bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700"
      >
        Sign in
      </Link>
    </div>
  );
}
