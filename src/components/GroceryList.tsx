import { useEffect } from 'react';
import { PlusIcon } from '@heroicons/react/24/outline';
import ListItem from './ListItem';
import { formatCurrency } from '../constants';
import type { GroceryItem, Mode, SavedList, Store } from '../types';

interface Props {
  items: GroceryItem[];
  savedLists: SavedList[];
  stores: Store[];
  activeStoreId: string;
  mode: Mode;
  sortByAisle: boolean;
  sortAZ: boolean;
  hideCompleted: boolean;
  jumpTo: string | null;
  onJumpDone: () => void;
  onAddBlank: () => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, patch: Partial<GroceryItem>) => void;
  onViewImage: (url: string) => void;
  onAddToTemplate: (itemId: string, templateId: string) => void;
}

export const sectionAnchor = (s: string) => `section-${s.replace(/[^a-zA-Z0-9]/g, '')}`;

const aisleNum = (i: GroceryItem, store: string) => {
  const a = i.storeData?.[store]?.aisle?.trim();
  return a ? parseInt(a, 10) : NaN;
};

export default function GroceryList(p: Props) {
  const visible = p.hideCompleted ? p.items.filter((i) => !i.completed) : p.items;
  const priceOf = (i: GroceryItem) => i.storeData?.[p.activeStoreId]?.price || 0;
  const total = visible.reduce((s, i) => s + priceOf(i), 0);

  useEffect(() => {
    if (!p.jumpTo) return;
    document.getElementById(sectionAnchor(p.jumpTo))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    p.onJumpDone();
  }, [p.jumpTo]); // eslint-disable-line react-hooks/exhaustive-deps

  const groups = Array.from(new Set(visible.map((i) => i.section || 'Other'))).map((section) => {
    const items = visible.filter((i) => (i.section || 'Other') === section);
    if (p.sortByAisle) {
      items.sort((a, b) => {
        const x = aisleNum(a, p.activeStoreId);
        const y = aisleNum(b, p.activeStoreId);
        if (!isNaN(x) && !isNaN(y)) return x - y;
        if (!isNaN(x)) return -1;
        if (!isNaN(y)) return 1;
        return a.name.localeCompare(b.name);
      });
    }
    return { section, items };
  });
  if (p.sortAZ) groups.sort((a, b) => a.section.localeCompare(b.section));

  const addButton = p.mode === 'planning' && (
    <div className="flex justify-start items-center mb-4">
      <button onClick={p.onAddBlank} className="bg-brand-blue-gray hover:opacity-90 text-white font-bold py-2 px-4 rounded-lg text-sm flex items-center gap-2">
        <PlusIcon className="w-5 h-5" />
        Add Item
      </button>
    </div>
  );

  if (visible.length === 0) {
    return (
      <>
        {addButton}
        <div className="text-center py-16 px-4 bg-white dark:bg-slate-800 rounded-lg shadow-sm">
          <h2 className="text-xl font-semibold text-slate-600 dark:text-slate-300">
            {p.items.length > 0 ? 'Everything is checked off!' : 'Your List is Empty'}
          </h2>
          <p className="text-slate-500 dark:text-slate-400 mt-2">
            {p.items.length > 0
              ? 'Completed items are hidden.'
              : p.mode === 'planning'
                ? 'Use the bar below to add items, or load a template to get started.'
                : 'Switch to Plan mode to build your list.'}
          </p>
        </div>
      </>
    );
  }

  return (
    <div className="space-y-6">
      {addButton}
      {groups.map(({ section, items }) => {
        const subtotal = items.reduce((s, i) => s + priceOf(i), 0);
        return (
          <div key={section} id={sectionAnchor(section)} className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm scroll-mt-36">
            <div className="flex justify-between items-baseline mb-3 border-b-2 border-slate-200 dark:border-slate-700 pb-2">
              <h2 className="text-lg font-bold text-brand-blue-gray dark:text-slate-200">{section}</h2>
              {subtotal > 0 && <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">Subtotal: {formatCurrency(subtotal)}</span>}
            </div>
            <ul className="space-y-2">
              {items.map((item) => (
                <ListItem
                  key={item.id}
                  item={item}
                  savedLists={p.savedLists}
                  stores={p.stores}
                  activeStoreId={p.activeStoreId}
                  mode={p.mode}
                  onToggle={p.onToggle}
                  onDelete={p.onDelete}
                  onUpdate={p.onUpdate}
                  onViewImage={p.onViewImage}
                  onAddToTemplate={p.onAddToTemplate}
                />
              ))}
            </ul>
          </div>
        );
      })}
      {total > 0 && (
        <div className="mt-8 pt-4 border-t-2 border-slate-300 dark:border-slate-600 flex justify-end">
          <div className="text-right">
            <span className="text-slate-600 dark:text-slate-300 font-medium">Estimated Total:</span>
            <span className="text-2xl font-bold text-brand-blue-gray dark:text-slate-100 ml-2">{formatCurrency(total)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
