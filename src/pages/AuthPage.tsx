import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SeoHead } from '../components/SeoHead';

interface AuthPageProps {
  mode: 'login' | 'signup' | 'forgot' | 'admin_login';
}

export function AuthPage({ mode }: AuthPageProps) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, isAdmin, authReady, signInWithGoogle, signInWithEmail, signUpWithEmail, sendResetPassword } =
    useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const redirectTo = searchParams.get('next') || (mode === 'admin_login' ? '/admin' : '/account');

  useEffect(() => {
    if (!authReady || !user) return;
    if (mode === 'admin_login') {
      if (isAdmin) {
        navigate('/admin', { replace: true });
      } else {
        setError('Your signed-in account does not have authorized Admin privileges.');
      }
    } else if (mode === 'login' || mode === 'signup') {
      navigate(redirectTo, { replace: true });
    }
  }, [authReady, user, isAdmin, mode, navigate, redirectTo]);

  const mapAuthError = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err);
    if (raw.includes('auth/operation-not-allowed')) {
      return 'Email/Password sign-in is not yet enabled in Firebase Console. Use "Continue with Google" below, or enable Email/Password under Firebase Console → Authentication → Sign-in method.';
    }
    if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password') || raw.includes('auth/user-not-found')) {
      return 'Incorrect email or password. Please check your credentials and try again.';
    }
    if (raw.includes('auth/email-already-in-use')) {
      return 'An account with this email already exists. Please sign in instead.';
    }
    if (raw.includes('auth/weak-password')) {
      return 'Please choose a password with at least 6 characters.';
    }
    if (raw.includes('auth/popup-closed-by-user')) {
      return 'Google sign-in popup was closed before completion.';
    }
    return raw;
  };

  const handleGoogle = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      if (mode === 'forgot') {
        await sendResetPassword(email);
        setSuccessMsg('Password reset instructions have been sent to your email address.');
      } else if (mode === 'signup') {
        if (!acceptTerms) {
          throw new Error('Please accept the Terms & Conditions to create an account.');
        }
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match.');
        }
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters.');
        }
        await signUpWithEmail({ fullName, email, password, phone });
        setSuccessMsg('Account created! A verification link has been sent to your email.');
      } else {
        await signInWithEmail(email, password);
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const title =
    mode === 'admin_login'
      ? 'Admin Console Sign In'
      : mode === 'signup'
        ? 'Create Your Account'
        : mode === 'forgot'
          ? 'Reset Your Password'
          : 'Welcome Back';

  return (
    <div className="bg-[#FAF9F7] min-h-[75vh] py-12 px-4 flex items-center justify-center">
      <SeoHead title={title} description="Secure Firebase Authentication for Petal & Crumb." />

      <div className="max-w-md w-full bg-white border border-[#E7E2DA] rounded-2xl p-7 sm:p-9 shadow-sm space-y-6">
        <div className="space-y-1.5 text-center">
          {mode === 'admin_login' && (
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F4E3D] mb-1">
              <ShieldCheck className="w-4 h-4" />
              Role-Protected Staff Access
            </div>
          )}
          <h1 className="font-display text-3xl font-semibold text-[#18211C]">{title}</h1>
          <p className="text-xs text-[#5A645E]">
            {mode === 'admin_login'
              ? 'Sign in with an authorized administrator Firebase account.'
              : mode === 'signup'
                ? 'Save addresses, manage occasion reminders, and track every celebration.'
                : mode === 'forgot'
                  ? 'Enter your registered email to receive a secure password reset link.'
                  : 'Sign in to access your orders, wishlist, saved addresses, and reminders.'}
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-lg bg-[#FBF1F3] border border-[#F0D0D8] text-xs text-[#8E2A41] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3.5 rounded-lg bg-[#EFF5F2] border border-[#CFE1D7] text-xs text-[#1F4E3D] flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        {mode !== 'forgot' && (
          <>
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogle}
              className="w-full py-2.5 px-4 text-sm font-medium border border-[#18211C] text-[#18211C] bg-white rounded-lg hover:bg-[#FAF9F7] disabled:opacity-60 transition-colors flex items-center justify-center gap-2.5"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Continue with Google
            </button>

            <div className="relative flex items-center justify-center">
              <div className="border-t border-[#E7E2DA] w-full" />
              <span className="bg-white px-3 text-[11px] text-[#5A645E] shrink-0">or with email</span>
              <div className="border-t border-[#E7E2DA] w-full" />
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-medium text-[#18211C] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Aarav Sharma"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E7E2DA] rounded-lg focus:border-[#1F4E3D] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#18211C] mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#5A645E] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-9 pr-3.5 py-2.5 text-sm border border-[#E7E2DA] rounded-lg focus:border-[#1F4E3D] focus:outline-none"
              />
            </div>
          </div>

          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-medium text-[#18211C] mb-1">Mobile Number (Optional)</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 text-sm border border-[#E7E2DA] rounded-lg focus:border-[#1F4E3D] focus:outline-none"
              />
            </div>
          )}

          {mode !== 'forgot' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-[#18211C]">Password</label>
                {mode === 'login' && (
                  <Link to="/forgot-password" className="text-xs text-[#1F4E3D] hover:underline">
                    Forgot password?
                  </Link>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#5A645E] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3.5 py-2.5 text-sm border border-[#E7E2DA] rounded-lg focus:border-[#1F4E3D] focus:outline-none"
                />
              </div>
            </div>
          )}

          {mode === 'signup' && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#18211C] mb-1">Confirm Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E7E2DA] rounded-lg focus:border-[#1F4E3D] focus:outline-none"
                />
              </div>

              <label className="flex items-start gap-2 text-xs text-[#5A645E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.target.checked)}
                  className="mt-0.5 accent-[#1F4E3D]"
                />
                <span>
                  I agree to the{' '}
                  <Link to="/page/terms-conditions" className="text-[#1F4E3D] underline">
                    Terms &amp; Conditions
                  </Link>{' '}
                  and{' '}
                  <Link to="/page/privacy-policy" className="text-[#1F4E3D] underline">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F] disabled:opacity-60 transition-colors"
          >
            {loading
              ? 'Please wait...'
              : mode === 'signup'
                ? 'Create Account'
                : mode === 'forgot'
                  ? 'Send Reset Link'
                  : 'Sign In'}
          </button>
        </form>

        <div className="text-center text-xs text-[#5A645E] pt-2 border-t border-[#F4F1EC]">
          {mode === 'login' && (
            <p>
              New to Petal &amp; Crumb?{' '}
              <Link to="/signup" className="font-semibold text-[#1F4E3D] hover:underline">
                Create an account
              </Link>
            </p>
          )}
          {mode === 'signup' && (
            <p>
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-[#1F4E3D] hover:underline">
                Sign in
              </Link>
            </p>
          )}
          {mode === 'forgot' && (
            <p>
              Remembered your password?{' '}
              <Link to="/login" className="font-semibold text-[#1F4E3D] hover:underline">
                Back to Sign In
              </Link>
            </p>
          )}
          {mode === 'admin_login' && (
            <p>
              Customer shopping?{' '}
              <Link to="/login" className="font-semibold text-[#1F4E3D] hover:underline">
                Go to Customer Login
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
