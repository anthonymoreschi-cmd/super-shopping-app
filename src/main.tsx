import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App, { Spinner } from './App';
import Login from './components/Login';
import { useAuthUser } from './data';

function Root() {
  const { user, loading, error } = useAuthUser();
  if (loading) return <Spinner label="Initializing..." />;
  if (error)
    return (
      <div className="min-h-screen flex items-center justify-center bg-red-50 p-4">
        <div className="bg-white p-6 rounded shadow-lg max-w-md">
          <h2 className="text-red-600 font-bold text-lg mb-2">Authentication Error</h2>
          <p className="text-slate-700">{error}</p>
          <button onClick={() => location.reload()} className="mt-4 px-4 py-2 bg-slate-800 text-white rounded hover:bg-slate-700">Reload Application</button>
        </div>
      </div>
    );
  return user ? <App key={user.uid} user={user} /> : <Login />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
