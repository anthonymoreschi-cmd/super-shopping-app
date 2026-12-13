import { useEffect, useRef, useState } from 'react';
import { CameraIcon, CheckIcon, FolderPlusIcon, PencilSquareIcon, TrashIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { SECTIONS, formatCurrency } from '../constants';
import type { GroceryItem, Mode, SavedList, Store } from '../types';

interface Props {
  item: GroceryItem;
  savedLists: SavedList[];
  stores: Store[];
  activeStoreId: string;
  mode: Mode;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, patch: Partial<GroceryItem>) => void;
  onViewImage: (url: string) => void;
  onAddToTemplate: (itemId: string, templateId: string) => void;
}

const input = 'p-1 border rounded bg-white dark:bg-slate-800 dark:border-slate-600 text-black dark:text-white placeholder:text-slate-400';

function draftFrom(item: GroceryItem, storeId: string) {
  const sd = item.storeData?.[storeId];
  return {
    name: item.name,
    brand: item.brand ?? '',
    quantity: item.quantity,
    price: sd?.price?.toString() ?? '',
    section: item.section,
    aisle: sd?.aisle ?? '',
    imageUrl: item.imageUrl ?? '',
    notes: item.notes ?? '',
  };
}

export default function ListItem({ item, savedLists, stores, activeStoreId, mode, onToggle, onDelete, onUpdate, onViewImage, onAddToTemplate }: Props) {
  const [editing, setEditing] = useState(!!item.isNew);
  const [draft, setDraft] = useState(() => draftFrom(item, activeStoreId));
  const [customSection, setCustomSection] = useState(false);
  const [templateMenu, setTemplateMenu] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const store = stores.find((s) => s.id === activeStoreId);
  const storeInfo = item.storeData?.[activeStoreId];

  useEffect(() => {
    if (editing) {
      const sd = item.storeData?.[activeStoreId];
      setDraft((d) => ({ ...d, price: sd?.price?.toString() ?? '', aisle: sd?.aisle ?? '' }));
    }
  }, [activeStoreId, editing, item.storeData]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setTemplateMenu(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const startEdit = () => {
    setDraft(draftFrom(item, activeStoreId));
    setCustomSection(!!item.section && !SECTIONS.includes(item.section));
    setEditing(true);
  };

  const cancel = () => (item.isNew ? onDelete(item.id) : setEditing(false));

  const save = () => {
    if (!draft.name.trim()) return onDelete(item.id);
    const price = parseFloat(draft.price);
    onUpdate(item.id, {
      name: draft.name.trim(),
      brand: draft.brand || undefined,
      quantity: draft.quantity,
      section: draft.section || 'Other',
      imageUrl: draft.imageUrl || undefined,
      notes: draft.notes || undefined,
      storeData: { ...item.storeData, [activeStoreId]: { price: isNaN(price) ? undefined : price, aisle: draft.aisle || undefined } },
    });
    setEditing(false);
  };

  const change = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === 'section' && value === 'custom') {
      setCustomSection(true);
      setDraft((d) => ({ ...d, section: '' }));
    } else setDraft((d) => ({ ...d, [name]: value }));
  };

  const pickImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const r = new FileReader();
    r.onloadend = () => setDraft((d) => ({ ...d, imageUrl: r.result as string }));
    r.readAsDataURL(file);
  };

  if (editing) {
    return (
      <li className="flex flex-col p-3 rounded-lg bg-white dark:bg-slate-700 shadow-md ring-2 ring-brand-orange">
        <p className="w-full mb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
          Editing for: <span className="text-brand-blue-gray dark:text-slate-200">{store?.name}</span>
        </p>
        <form
          className="flex w-full"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <div className="flex-grow space-y-2">
            <div className="grid grid-cols-3 gap-2">
              <input autoFocus name="name" value={draft.name} onChange={change} className={`col-span-2 ${input}`} placeholder="Item Name" />
              <input name="brand" value={draft.brand} onChange={change} className={input} placeholder="Brand" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input name="quantity" value={draft.quantity} onChange={change} className={input} placeholder="Quantity" />
              <input name="price" type="number" step="0.01" value={draft.price} onChange={change} className={input} placeholder="Price" />
              <input name="aisle" value={draft.aisle} onChange={change} className={input} placeholder="Aisle" />
            </div>
            {customSection ? (
              <input name="section" value={draft.section} onChange={change} className={`w-full ${input}`} placeholder="Custom Section" />
            ) : (
              <select name="section" value={draft.section} onChange={change} className={`w-full ${input}`}>
                {SECTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
                <option value="custom">Custom...</option>
              </select>
            )}
            <input name="notes" value={draft.notes} onChange={change} className={`w-full ${input}`} placeholder="Add a note (e.g., ripe, low-sodium)" />
          </div>
          <div className="flex items-start gap-1 ml-2">
            <button type="submit" className="p-2 text-green-600 hover:bg-green-100 dark:hover:bg-green-900/50 rounded-full" aria-label="Save changes">
              <CheckIcon className="w-5 h-5" />
            </button>
            <button type="button" onClick={cancel} className="p-2 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-full" aria-label="Cancel changes">
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>
        </form>
        <div className="flex items-center gap-2 mt-2 pt-2 border-t dark:border-slate-600">
          <input type="file" ref={fileRef} onChange={pickImage} accept="image/*" className="hidden" />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="p-2 text-slate-500 dark:text-slate-400 hover:text-brand-blue-gray hover:bg-brand-light-blue dark:hover:bg-slate-600 rounded-full"
            aria-label={`Upload image for ${draft.name}`}
          >
            <CameraIcon className="w-5 h-5" />
          </button>
          {draft.imageUrl ? (
            <img src={draft.imageUrl} alt="preview" className="w-12 h-12 object-cover rounded-md" />
          ) : (
            <div className="w-12 h-12 bg-slate-100 dark:bg-slate-600 rounded-md flex items-center justify-center text-slate-400 dark:text-slate-500 text-xs text-center p-1">No Image</div>
          )}
        </div>
      </li>
    );
  }

  const initials = item.addedBy && item.addedBy !== 'Unknown' && item.addedBy !== 'Manual Input' ? item.addedBy.split('@')[0].substring(0, 2) : null;
  const muted = item.completed;

  return (
    <li
      className={`flex items-center justify-between p-3 rounded-lg transition-colors duration-200 ${
        muted ? 'bg-slate-200 dark:bg-slate-600 text-slate-500 dark:text-slate-400' : 'bg-white dark:bg-slate-700/50 hover:bg-brand-cream dark:hover:bg-slate-600'
      }`}
    >
      <div className="flex items-center gap-3 flex-grow min-w-0">
        <input
          type="checkbox"
          checked={item.completed}
          onChange={() => onToggle(item.id)}
          className="h-6 w-6 sm:h-5 sm:w-5 rounded accent-brand-blue-gray cursor-pointer flex-shrink-0"
          aria-label={`Mark ${item.name} as ${item.completed ? 'not bought' : 'bought'}`}
        />
        {item.imageUrl && (
          <img src={item.imageUrl} alt={item.name} className="w-12 h-12 object-cover rounded-md cursor-pointer flex-shrink-0" onClick={() => onViewImage(item.imageUrl!)} />
        )}
        <div className="flex-grow min-w-0 cursor-pointer" onClick={() => onToggle(item.id)}>
          <div className="flex items-center gap-2">
            <span className={`truncate block font-medium ${muted ? 'line-through' : 'text-brand-blue-gray dark:text-slate-200'}`}>{item.name}</span>
            {initials && (
              <span className="flex items-center text-[10px] bg-slate-100 dark:bg-slate-600 text-slate-500 dark:text-slate-300 px-1 rounded-full" title={`Added by ${item.addedBy}`}>
                {initials}
              </span>
            )}
          </div>
          {item.brand && <span className={`truncate block text-xs italic ${muted ? 'text-slate-400 dark:text-slate-500' : 'text-slate-500 dark:text-slate-400'}`}>{item.brand}</span>}
          {item.notes && <span className={`truncate block text-xs italic ${muted ? 'text-slate-400 dark:text-slate-500' : 'text-slate-600 dark:text-slate-400'}`}>"{item.notes}"</span>}
          <span className={`block text-sm ${muted ? 'text-slate-400 dark:text-slate-500' : 'text-slate-500 dark:text-slate-400'}`}>
            {item.quantity}
            {storeInfo?.aisle && <span className="ml-2 font-semibold">[Aisle {storeInfo.aisle}]</span>}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0 ml-2">
        {typeof storeInfo?.price === 'number' && (
          <span className={`font-mono text-sm ${muted ? 'text-slate-400 dark:text-slate-500 line-through' : 'text-brand-blue-gray dark:text-slate-300'}`}>
            {formatCurrency(storeInfo.price)}
          </span>
        )}
        {mode === 'planning' && (
          <>
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setTemplateMenu((o) => !o)}
                className="p-2 text-slate-500 dark:text-slate-400 hover:text-brand-blue-gray dark:hover:text-slate-200 hover:bg-brand-light-blue dark:hover:bg-slate-600 rounded-full"
                aria-label={`Add ${item.name} to a template`}
                title="Add to template"
              >
                <FolderPlusIcon className="w-5 h-5" />
              </button>
              {templateMenu && (
                <div className="absolute right-0 bottom-full mb-2 w-48 bg-white dark:bg-slate-600 border border-slate-200 dark:border-slate-500 rounded-md shadow-lg z-20">
                  <ul className="py-1 max-h-40 overflow-y-auto">
                    {savedLists.length > 0 ? (
                      savedLists.map((l) => (
                        <li key={l.id}>
                          <button
                            onClick={() => {
                              onAddToTemplate(item.id, l.id);
                              setTemplateMenu(false);
                            }}
                            className="w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-500"
                          >
                            {l.name}
                          </button>
                        </li>
                      ))
                    ) : (
                      <li className="px-4 py-2 text-sm text-slate-500 dark:text-slate-400">No saved lists</li>
                    )}
                  </ul>
                </div>
              )}
            </div>
            <button onClick={startEdit} className="p-2 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-full" aria-label={`Edit ${item.name}`}>
              <PencilSquareIcon className="w-5 h-5" />
            </button>
            <button onClick={() => onDelete(item.id)} className="p-2 text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-full" aria-label={`Delete ${item.name}`}>
              <TrashIcon className="w-5 h-5" />
            </button>
          </>
        )}
      </div>
    </li>
  );
}
