import { useEffect, useState } from 'react';

/**
 * In-page replacement for window.confirm (which sandboxed viewers block).
 * Mount <ConfirmHost /> once; call `ask(message)` anywhere.
 */
type Pending = { message: string; action: string; resolve: (ok: boolean) => void };
let show: ((p: Pending) => void) | null = null;

export function ask(message: string, action = 'Confirm'): Promise<boolean> {
  return new Promise((resolve) => (show ? show({ message, action, resolve }) : resolve(true)));
}

export function ConfirmHost() {
  const [pending, setPending] = useState<Pending | null>(null);
  useEffect(() => {
    show = setPending;
    return () => {
      show = null;
    };
  }, []);
  if (!pending) return null;
  const done = (ok: boolean) => {
    pending.resolve(ok);
    setPending(null);
  };
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4" onClick={() => done(false)}>
      <div role="alertdialog" aria-modal="true" className="bg-white dark:bg-slate-800 rounded-lg shadow-2xl w-full max-w-sm p-6" onClick={(e) => e.stopPropagation()}>
        <p className="text-slate-800 dark:text-slate-100 mb-6">{pending.message}</p>
        <div className="flex justify-end gap-2">
          <button autoFocus onClick={() => done(false)} className="px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-200 dark:bg-slate-600 hover:bg-slate-300 dark:hover:bg-slate-500 rounded-lg">Cancel</button>
          <button onClick={() => done(true)} className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg">{pending.action}</button>
        </div>
      </div>
    </div>
  );
}
