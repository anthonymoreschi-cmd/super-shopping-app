import { useEffect, useState } from 'react';
import { GoogleAuthProvider, getRedirectResult, signInWithPopup, signInWithRedirect } from 'firebase/auth';
import { auth } from '../firebase';

export default function Login() {
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    getRedirectResult(auth!)
      .catch((e) => setError(describe(e)))
      .finally(() => setChecking(false));
  }, []);

  const signIn = async () => {
    setError(null);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      await signInWithPopup(auth!, provider);
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === 'auth/popup-blocked' || code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        await signInWithRedirect(auth!, provider).catch((err) => setError(describe(err)));
      } else setError(describe(e));
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900 p-4">
      <div className="max-w-md w-full bg-white dark:bg-slate-800 shadow-lg rounded-lg p-8 text-center">
        <h1 className="text-2xl font-bold text-brand-blue-gray dark:text-slate-200 mb-4">Welcome to Super Shopping App</h1>
        <p className="text-slate-600 dark:text-slate-400 mb-8">Sign in with your Google account to save your lists and access them from anywhere.</p>
        {checking ? (
          <p className="text-sm text-slate-500">Checking authentication...</p>
        ) : (
          <button
            onClick={signIn}
            className="w-full flex items-center justify-center gap-3 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 font-semibold py-3 px-4 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-600"
          >
            <svg className="w-5 h-5" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.2C12.4 13.7 17.7 9.5 24 9.5z" />
              <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z" />
              <path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.9-6.2z" />
              <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.2-13.5-10l-7.9 6.2C6.6 42.6 14.6 48 24 48z" />
            </svg>
            Sign in with Google
          </button>
        )}
        {error && (
          <div className="mt-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded text-sm text-left break-words">
            <p className="font-bold">Login Error:</p>
            <p>{error}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function describe(e: unknown) {
  const err = e as { code?: string; message?: string };
  if (err.code === 'auth/operation-not-allowed') return 'Google Sign-In is not enabled. Enable it in the Firebase Console under Authentication > Sign-in method.';
  if (err.code === 'auth/unauthorized-domain') return `This domain (${location.hostname}) is not authorized. Add it in the Firebase Console under Authentication > Settings > Authorized domains.`;
  return `Error (${err.code}): ${err.message}`;
}
