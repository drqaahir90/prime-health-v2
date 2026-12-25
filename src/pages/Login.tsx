import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, Heart, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

function readableAuthError(error: unknown): string {
  const code = typeof error === 'object' && error !== null && 'code' in error
    ? String((error as { code: unknown }).code)
    : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This administrator account has been disabled.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'The email or password is incorrect. If this account has not yet been created in Firebase Authentication, it must be provisioned first.';
    case 'auth/too-many-requests':
      return 'Too many unsuccessful attempts. Please wait and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/password sign-in is not enabled in Firebase Authentication.';
    default:
      return 'Sign-in could not be completed. Please try again or contact the project administrator.';
  }
}

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const { login, resetPassword } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (resetMode) {
        await resetPassword(email);
        setResetSent(true);
        return;
      }

      const ok = await login(email, password);
      if (ok) {
        navigate('/admin', { replace: true });
      } else {
        setError('This account is authenticated but is not registered as an administrator. Please contact the project owner.');
      }
    } catch (err) {
      setError(resetMode
        ? readableAuthError(err)
        : readableAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-gray-50 dark:bg-gray-950">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-primary-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Heart className="w-8 h-8 text-white" fill="white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Prime Health Consultation Admin</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Dr. Qaahir · Administration</p>
        </div>

        <div className="card p-6">
          {resetSent ? (
            <div className="text-center py-4">
              <span className="text-4xl block mb-3">📧</span>
              <p className="text-gray-600 dark:text-gray-400 mb-2">
                If this email belongs to an account, Firebase has sent a password-reset link. Check your inbox and spam folder.
              </p>
              <button onClick={() => { setResetMode(false); setResetSent(false); }} className="btn-primary w-full mt-4">
                Back to Login
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 dark:bg-red-900/20 p-3 rounded-lg">
                  <AlertCircle className="w-4 h-4 shrink-0" /> {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="input-field pl-10"
                    placeholder="admin@primehealthconsult.com"
                    autoComplete="username"
                  />
                </div>
              </div>

              {!resetMode && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      className="input-field pl-10"
                      autoComplete="current-password"
                    />
                  </div>
                </div>
              )}

              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? 'Please wait...' : resetMode ? 'Send Password Reset Email' : 'Sign In'}
              </button>

              <button
                type="button"
                onClick={() => { setResetMode(!resetMode); setError(''); }}
                className="w-full text-center text-sm text-primary-600 hover:underline"
              >
                {resetMode ? 'Back to Login' : 'Forgot Password?'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
