import { useState } from 'react';
import { ChevronDownIcon } from '@heroicons/react/24/outline';

/** Collapsible card used for Templates, Recipes, Meal Planner and Stores. Starts collapsed. */
export default function Panel({ id, title, icon, children }: { id: string; title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm mb-6">
      <button onClick={() => setOpen((o) => !o)} className="w-full flex justify-between items-center" aria-expanded={open} aria-controls={id}>
        <h2 className="text-lg font-semibold text-brand-blue-gray dark:text-slate-200 flex items-center gap-2">
          {icon}
          {title}
        </h2>
        <ChevronDownIcon className={`w-6 h-6 transition-transform duration-200 text-brand-blue-gray dark:text-slate-300 ${open ? '' : '-rotate-90'}`} />
      </button>
      {open && (
        <div id={id} className="mt-3">
          {children}
        </div>
      )}
    </section>
  );
}
