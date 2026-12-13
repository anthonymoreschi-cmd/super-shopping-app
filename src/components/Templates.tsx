import { useState } from 'react';
import { ArrowDownTrayIcon, DocumentDuplicateIcon, TrashIcon } from '@heroicons/react/24/outline';
import Panel from './Panel';
import { TYPICAL_WEEK } from '../constants';
import type { SavedList } from '../types';

interface Props {
  templates: SavedList[];
  isListEmpty: boolean;
  onLoad: (id: string) => void;
  onSaveCurrent: (name: string) => void;
  onDelete: (id: string) => void;
}

export default function Templates({ templates, isListEmpty, onLoad, onSaveCurrent, onDelete }: Props) {
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState('');
  const save = () => {
    if (!name.trim()) return;
    onSaveCurrent(name.trim());
    setName('');
    setNaming(false);
  };

  return (
    <Panel id="templates" title="Templates" icon={<DocumentDuplicateIcon className="w-6 h-6" />}>
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">Loading a template replaces the items in the current list.</p>
      <div className="flex flex-wrap items-center gap-2">
        {templates.map((t) => (
          <div key={t.id} className="flex items-center rounded-full bg-slate-100 dark:bg-slate-700">
            <button onClick={() => onLoad(t.id)} className="px-4 py-2 text-sm font-medium text-brand-blue-gray dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-l-full">
              Load "{t.name}" <span className="text-slate-400">({t.items.length})</span>
            </button>
            {t.id !== TYPICAL_WEEK.id && (
              <button onClick={() => onDelete(t.id)} className="p-2 text-slate-500 dark:text-slate-400 hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900/50 dark:hover:text-red-400 rounded-r-full" aria-label={`Delete ${t.name} template`}>
                <TrashIcon className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
      </div>
      <div className="mt-4">
        {naming ? (
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="New template name..."
              className="flex-grow px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-blue-gray bg-white dark:bg-slate-900 text-black dark:text-white placeholder:text-slate-400"
            />
            <button type="submit" className="bg-brand-blue-gray text-white px-4 py-2 rounded-lg hover:opacity-90 font-semibold text-sm">Save</button>
            <button type="button" onClick={() => setNaming(false)} className="bg-slate-200 dark:bg-slate-600 text-slate-700 dark:text-slate-200 px-4 py-2 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-500 font-semibold text-sm">Cancel</button>
          </form>
        ) : (
          <button
            onClick={() => setNaming(true)}
            disabled={isListEmpty}
            className="flex items-center gap-2 bg-brand-light-blue text-brand-blue-gray px-4 py-2 rounded-lg hover:opacity-80 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed dark:disabled:bg-slate-700 dark:disabled:text-slate-500 font-semibold text-sm"
          >
            <ArrowDownTrayIcon className="w-5 h-5" />
            Save Current List as Template
          </button>
        )}
      </div>
    </Panel>
  );
}
