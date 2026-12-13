import { XMarkIcon } from '@heroicons/react/24/outline';

interface Props {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

/** Shared modal shell: header with close button, scrollable body, optional footer. */
export default function Modal({ title, onClose, children, footer }: Props) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        className="bg-white dark:bg-slate-800 rounded-lg shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="flex justify-between items-center p-4 border-b dark:border-slate-700">
          <h2 className="text-xl font-bold text-brand-blue-gray dark:text-slate-200">{title}</h2>
          <button onClick={onClose} className="p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full" aria-label="Close">
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>
        <div className="p-6 space-y-4 overflow-y-auto">{children}</div>
        {footer && <div className="flex justify-between items-center gap-2 p-4 border-t dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">{footer}</div>}
      </div>
    </div>
  );
}

export const btnSecondary =
  'px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-200 dark:bg-slate-600 hover:bg-slate-300 dark:hover:bg-slate-500 rounded-lg';
export const btnPrimary = 'px-4 py-2 text-sm font-semibold text-white bg-brand-orange hover:opacity-90 rounded-lg disabled:bg-slate-400 disabled:cursor-not-allowed';
export const btnDark = 'px-4 py-2 text-sm font-semibold text-white bg-brand-blue-gray hover:opacity-90 rounded-lg disabled:bg-slate-400 disabled:cursor-not-allowed';
export const textInput =
  'w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-blue-gray bg-white dark:bg-slate-900 text-black dark:text-white placeholder:text-slate-400';
export const label = 'block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1';
