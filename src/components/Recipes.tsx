import { useState } from 'react';
import { BookOpenIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import Panel from './Panel';
import Modal, { btnDark, btnPrimary, btnSecondary, label, textInput } from './Modal';
import { useAi } from '../gemini';
import type { Recipe } from '../types';

interface Props {
  recipes: Recipe[];
  busy: boolean;
  onParse: (content: string) => void;
  onSave: (name: string, content: string) => void;
  onDelete: (id: string) => void;
}

export default function Recipes({ recipes, busy, onParse, onSave, onDelete }: Props) {
  const aiEnabled = useAi().text;
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [content, setContent] = useState('');

  const close = () => {
    setAdding(false);
    setName('');
    setContent('');
  };

  return (
    <>
      <Panel id="recipes" title="Recipes" icon={<BookOpenIcon className="w-6 h-6" />}>
        <h3 className="font-semibold text-slate-600 dark:text-slate-300 mb-2">Saved Recipes</h3>
        {recipes.length > 0 ? (
          <ul className="space-y-2 max-h-60 overflow-y-auto pr-2 mb-4">
            {recipes.map((r) => (
              <li key={r.id} className="flex items-center justify-between p-2 rounded-lg bg-slate-100 dark:bg-slate-700">
                <span className="font-medium text-slate-800 dark:text-slate-200 truncate pr-2">{r.name}</span>
                <div className="flex items-center gap-1 flex-shrink-0">
                  {aiEnabled && (
                    <button
                      onClick={() => onParse(r.content)}
                      disabled={busy}
                      className="px-3 py-1 text-sm font-medium text-brand-blue-gray bg-brand-light-blue hover:opacity-80 rounded-md disabled:bg-slate-300 dark:disabled:bg-slate-600 disabled:cursor-not-allowed"
                    >
                      Add Ingredients to List
                    </button>
                  )}
                  <button onClick={() => onDelete(r.id)} disabled={busy} className="p-2 text-slate-500 dark:text-slate-400 hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900/50 dark:hover:text-red-400 rounded-full disabled:opacity-50" aria-label={`Delete ${r.name} recipe`}>
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-slate-500 dark:text-slate-400 text-sm p-3 bg-slate-50 dark:bg-slate-700 rounded-lg mb-4">You have no saved recipes yet.</p>
        )}
        <button onClick={() => setAdding(true)} className="flex items-center gap-2 bg-brand-light-blue text-brand-blue-gray px-4 py-2 rounded-lg hover:opacity-80 font-semibold text-sm">
          <PlusIcon className="w-5 h-5" />
          Add New Recipe
        </button>
      </Panel>

      {adding && (
        <Modal
          title="Add New Recipe"
          onClose={close}
          footer={
            <>
              <div>
                {aiEnabled && (
                  <button
                    onClick={() => {
                      onParse(content.trim());
                      close();
                    }}
                    disabled={!content.trim()}
                    className={btnDark}
                  >
                    Parse & Add to List
                  </button>
                )}
              </div>
              <div className="flex gap-2">
                <button onClick={close} className={btnSecondary}>Cancel</button>
                <button
                  onClick={() => {
                    onSave(name.trim(), content.trim());
                    close();
                  }}
                  disabled={!name.trim() || !content.trim()}
                  className={btnPrimary}
                >
                  Save Recipe
                </button>
              </div>
            </>
          }
        >
          <div>
            <label htmlFor="recipe-name" className={label}>Recipe Name</label>
            <input id="recipe-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Spaghetti Bolognese" className={textInput} />
          </div>
          <div>
            <label htmlFor="recipe-content" className={label}>Recipe Content (Ingredients & Instructions)</label>
            <textarea id="recipe-content" rows={10} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Paste the full recipe here..." className={textInput} />
          </div>
        </Modal>
      )}
    </>
  );
}
