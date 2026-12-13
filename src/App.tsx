import { useCallback, useMemo, useState } from 'react';
import { signOut } from 'firebase/auth';
import { Cog6ToothIcon, PlusIcon, SignalSlashIcon } from '@heroicons/react/24/outline';
import Header from './components/Header';
import GroceryList from './components/GroceryList';
import InputBar from './components/InputBar';
import Templates from './components/Templates';
import Recipes from './components/Recipes';
import MealPlanner from './components/MealPlanner';
import Stores from './components/Stores';
import FamilySharing from './components/FamilySharing';
import ListSettings from './components/ListSettings';
import { auth, firebaseEnabled } from './firebase';
import { useAi, guessSection, parseImage, parseRecipe, parseRequest } from './gemini';
import { SECTIONS, TYPICAL_WEEK, uid, DEFAULT_STORE } from './constants';
import { useAppData, useFamilyGroupId, useOnline, useTheme } from './data';
import { ask, ConfirmHost } from './confirm';
import type { AppData, AppUser, GroceryItem, MealEntry, Mode, ParsedItem } from './types';

const Spinner = ({ label }: { label?: string }) => (
  <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-white dark:bg-slate-900">
    <svg className="animate-spin h-10 w-10 text-brand-blue-gray dark:text-slate-300" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
    {label && <p className="text-slate-500 dark:text-slate-400">{label}</p>}
  </div>
);

export default function App({ user }: { user: AppUser }) {
  const online = useOnline();
  const aiEnabled = useAi().text;
  const [theme, setTheme] = useTheme();
  const [groupId, setGroupId] = useFamilyGroupId(user, online);
  const { data, setData, saving, error, setError } = useAppData(user, groupId, online);

  const [mode, setMode] = useState<Mode>('planning');
  const [busy, setBusy] = useState(false);
  const [currentListId, setCurrentListId] = useState<string | null>(null);
  const [viewImage, setViewImage] = useState<string | null>(null);
  const [listSettingsOpen, setListSettingsOpen] = useState(false);
  const [sortByAisle, setSortByAisle] = useState(false);
  const [sortAZ, setSortAZ] = useState(false);
  const [hideCompleted, setHideCompleted] = useState(false);
  const [jumpTo, setJumpTo] = useState<string | null>(null);

  const update = useCallback((fn: (d: AppData) => AppData) => setData((d) => (d ? fn(d) : d)), [setData]);

  const lists = data?.activeLists ?? [];
  const currentList = lists.find((l) => l.id === currentListId) ?? lists[0];
  const items = currentList?.items ?? [];
  const storeId = data?.activeStoreId ?? DEFAULT_STORE.id;
  const addedBy = user.email || 'Unknown';

  const setItems = useCallback(
    (fn: (items: GroceryItem[]) => GroceryItem[]) =>
      update((d) => {
        const id = currentList?.id;
        return { ...d, activeLists: d.activeLists.map((l) => (l.id === id ? { ...l, items: fn(l.items) } : l)) };
      }),
    [update, currentList?.id],
  );

  /* ---------------------------- Item actions ---------------------------- */

  const addParsed = (parsed: ParsedItem[]) => {
    setItems((cur) => {
      const key = (i: { name: string; brand?: string }) => `${i.name.toLowerCase()}|${(i.brand || '').toLowerCase()}`;
      const existing = new Set(cur.map(key));
      const fresh: GroceryItem[] = parsed
        .filter((p) => !existing.has(key(p)))
        .map(({ price, aisle, ...rest }) => ({
          ...rest,
          id: uid(),
          completed: false,
          addedBy,
          storeData: price !== undefined || aisle !== undefined ? { [storeId]: { price, aisle } } : {},
        }));
      return fresh.length ? [...cur, ...fresh] : cur;
    });
  };

  const withAI = async (task: () => Promise<ParsedItem[]>, emptyMsg?: string) => {
    if (!online) return setError('This needs an internet connection.');
    setBusy(true);
    setError(null);
    try {
      const result = await task();
      if (result.length === 0 && emptyMsg) setError(emptyMsg);
      addParsed(result);
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  const addText = (text: string) => {
    if (!aiEnabled || !online) {
      addParsed([{ name: text, section: guessSection(text), quantity: '1' }]);
      if (aiEnabled) setError('Offline: item added without AI processing.');
      return;
    }
    withAI(() => parseRequest(text));
  };

  const addLines = (lines: string[]) => addParsed(lines.map((name) => ({ name, section: guessSection(name), quantity: '1' })));

  const addImage = (base64: string, mime: string, dataUrl: string) =>
    withAI(async () => {
      const found = await parseImage(base64, mime);
      return found.map((f) => ({ ...f, imageUrl: dataUrl.length < 135_000 ? dataUrl : undefined }));
    }, 'Could not identify any grocery items in the image.');

  const addBlank = () =>
    setItems((cur) => [{ id: uid(), name: '', section: 'Produce', quantity: '1', completed: false, isNew: true, addedBy, storeData: {} }, ...cur]);

  const toggleItem = (id: string) => setItems((cur) => cur.map((i) => (i.id === id ? { ...i, completed: !i.completed } : i)));
  const deleteItem = (id: string) => setItems((cur) => cur.filter((i) => i.id !== id));
  const updateItem = (id: string, patch: Partial<GroceryItem>) => setItems((cur) => cur.map((i) => (i.id === id ? { ...i, ...patch, isNew: false } : i)));
  const clearList = async () => {
    if (items.length && (await ask(`Remove all ${items.length} items from "${currentList?.name}"?`, 'Clear list'))) setItems(() => []);
  };

  /* --------------------------- Lists & templates --------------------------- */

  const createList = () => {
    const list = { id: uid(), name: 'New List', ownerId: user.uid, sharedWith: [], items: [] };
    update((d) => ({ ...d, activeLists: [...d.activeLists, list] }));
    setCurrentListId(list.id);
    setListSettingsOpen(true);
  };

  const loadTemplate = async (id: string) => {
    const t = data?.savedLists.find((s) => s.id === id);
    if (!t) return;
    if (items.length && !(await ask(`Replace the ${items.length} items in "${currentList?.name}" with "${t.name}"?`, 'Replace'))) return;
    setItems(() => t.items.map((i) => ({ ...i, id: uid(), completed: false, addedBy })));
  };

  const saveTemplate = (name: string) => {
    const t = { id: uid(), name, items: items.map(({ name, section, quantity, brand, storeData, notes }) => ({ name, section, quantity, brand, storeData, notes })) };
    update((d) => ({ ...d, savedLists: [...d.savedLists, t] }));
  };

  const addItemToTemplate = (itemId: string, templateId: string) => {
    const item = items.find((i) => i.id === itemId);
    if (!item) return;
    update((d) => ({
      ...d,
      savedLists: d.savedLists.map((t) => {
        if (t.id !== templateId) return t;
        const dup = t.items.some((x) => x.name.toLowerCase() === item.name.toLowerCase() && (x.brand || '').toLowerCase() === (item.brand || '').toLowerCase());
        if (dup) return t;
        const { name, brand, section, quantity, storeData, notes } = item;
        return { ...t, items: [...t.items, { name, brand, section, quantity, storeData, notes }] };
      }),
    }));
  };

  /* ------------------------------ Meal plan ------------------------------ */

  const setMeal = (day: string, meal: string, entry: MealEntry | null) =>
    update((d) => {
      const plan = structuredClone(d.mealPlan);
      if (entry) plan[day] = { ...(plan[day] ?? {}), [meal]: entry };
      else if (plan[day]) {
        delete plan[day][meal];
        if (Object.keys(plan[day]).length === 0) delete plan[day];
      }
      return { ...d, mealPlan: plan };
    });

  const addMealsToList = () => {
    const ids = new Set<string>();
    Object.values(data?.mealPlan ?? {}).forEach((day) => Object.values(day).forEach((m) => m?.recipeId && ids.add(m.recipeId)));
    const recipes = (data?.recipes ?? []).filter((r) => ids.has(r.id));
    if (recipes.length) withAI(async () => (await Promise.all(recipes.map((r) => parseRecipe(r.content)))).flat());
  };

  const departments = useMemo(() => {
    const present = new Set(items.map((i) => i.section || 'Other'));
    return [...SECTIONS.filter((s) => present.has(s)), ...[...present].filter((s) => !SECTIONS.includes(s))];
  }, [items]);

  if (!data) return <Spinner label={error ?? 'Loading your data...'} />;

  return (
    <div className="min-h-screen font-sans text-brand-blue-gray dark:text-slate-300 bg-slate-50 dark:bg-slate-900">
      {!online && (
        <div className="bg-slate-800 text-white text-xs py-1 px-4 text-center flex items-center justify-center gap-2">
          <SignalSlashIcon className="w-4 h-4 text-slate-400" />
          <span>You are offline. Changes will save locally and sync when you reconnect.</span>
        </div>
      )}

      <Header
        user={user}
        activeUsers={data.activeUsers ?? []}
        itemCount={items.length}
        departments={departments}
        sortByAisle={sortByAisle}
        sortAZ={sortAZ}
        hideCompleted={hideCompleted}
        onToggleSortByAisle={() => setSortByAisle((v) => !v)}
        onToggleSortAZ={() => setSortAZ((v) => !v)}
        onToggleHideCompleted={() => setHideCompleted((v) => !v)}
        onJumpToDepartment={setJumpTo}
        onClearList={clearList}
        mode={mode}
        onSetMode={setMode}
        stores={data.stores}
        activeStoreId={storeId}
        onSetActiveStoreId={(id) => update((d) => ({ ...d, activeStoreId: id }))}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        saving={saving}
        onSignOut={() => auth && signOut(auth)}
      />

      {mode !== 'family' && (
        <nav className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 safe-x">
          <div className="container mx-auto flex items-center px-4 justify-between gap-2">
            <div className="flex items-center overflow-x-auto">
              {lists.map((l) => (
                <button
                  key={l.id}
                  onClick={() => setCurrentListId(l.id)}
                  className={`py-3 px-4 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                    currentList?.id === l.id ? 'border-brand-orange text-brand-orange' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
                >
                  {l.name}
                </button>
              ))}
              <button onClick={createList} className="ml-2 p-2 text-slate-400 hover:text-brand-orange" title="Create new list" aria-label="Create new list">
                <PlusIcon className="w-5 h-5" />
              </button>
            </div>
            <button onClick={() => setListSettingsOpen(true)} className="p-2 text-slate-400 hover:text-brand-blue-gray dark:hover:text-slate-200" title="List Settings" aria-label="List settings">
              <Cog6ToothIcon className="w-5 h-5" />
            </button>
          </div>
        </nav>
      )}

      <main className={`container mx-auto p-4 safe-x-pad ${mode === 'planning' ? 'pb-36' : 'pb-12'}`}>
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-orange-50 dark:bg-orange-900/30 text-brand-orange text-sm flex justify-between items-start gap-2">
            <span>{error}</span>
            <button onClick={() => setError(null)} className="font-bold" aria-label="Dismiss">×</button>
          </div>
        )}

        {mode === 'family' && firebaseEnabled && <FamilySharing user={user} groupId={groupId} onGroupChange={setGroupId} onBack={() => setMode('planning')} />}

        {mode === 'planning' && (
          <>
            <Templates
              templates={data.savedLists}
              isListEmpty={items.length === 0}
              onLoad={loadTemplate}
              onSaveCurrent={saveTemplate}
              onDelete={(id) => id !== TYPICAL_WEEK.id && update((d) => ({ ...d, savedLists: d.savedLists.filter((t) => t.id !== id) }))}
            />
            <Recipes
              recipes={data.recipes}
              busy={busy}
              onParse={(content) => withAI(() => parseRecipe(content))}
              onSave={(name, content) => update((d) => ({ ...d, recipes: [...d.recipes, { id: uid(), name, content }] }))}
              onDelete={(id) => update((d) => ({ ...d, recipes: d.recipes.filter((r) => r.id !== id) }))}
            />
            <MealPlanner recipes={data.recipes} mealPlan={data.mealPlan} busy={busy} onSetMeal={setMeal} onAddAllToList={addMealsToList} />
            <Stores
              stores={data.stores}
              activeStoreId={storeId}
              defaultStoreId={data.defaultStoreId}
              onAdd={(s) => update((d) => ({ ...d, stores: [...d.stores, { ...s, id: uid() }] }))}
              onUpdate={(id, s) => update((d) => ({ ...d, stores: d.stores.map((x) => (x.id === id ? { ...x, ...s } : x)) }))}
              onDelete={(id) =>
                id !== DEFAULT_STORE.id &&
                update((d) => ({
                  ...d,
                  stores: d.stores.filter((s) => s.id !== id),
                  activeStoreId: d.activeStoreId === id ? d.defaultStoreId === id ? DEFAULT_STORE.id : d.defaultStoreId : d.activeStoreId,
                  defaultStoreId: d.defaultStoreId === id ? DEFAULT_STORE.id : d.defaultStoreId,
                }))
              }
              onSetDefault={(id) => update((d) => ({ ...d, defaultStoreId: id }))}
            />
          </>
        )}

        {(mode === 'planning' || mode === 'shopping') && (
          <GroceryList
            items={items}
            savedLists={data.savedLists}
            stores={data.stores}
            activeStoreId={storeId}
            mode={mode}
            sortByAisle={sortByAisle}
            sortAZ={sortAZ}
            hideCompleted={hideCompleted}
            jumpTo={jumpTo}
            onJumpDone={() => setJumpTo(null)}
            onAddBlank={addBlank}
            onToggle={toggleItem}
            onDelete={deleteItem}
            onUpdate={updateItem}
            onViewImage={setViewImage}
            onAddToTemplate={addItemToTemplate}
          />
        )}
      </main>

      {mode === 'planning' && <InputBar busy={busy} onAddText={addText} onAddLines={addLines} onAddImage={addImage} />}

      {viewImage && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4" onClick={() => setViewImage(null)}>
          <div className="relative p-4 bg-white rounded-lg shadow-2xl max-w-3xl max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
            <img src={viewImage} alt="Enlarged view" className="max-w-full max-h-[85vh] object-contain" />
            <button onClick={() => setViewImage(null)} className="absolute -top-4 -right-4 bg-white text-slate-800 rounded-full w-10 h-10 flex items-center justify-center text-2xl font-bold shadow-lg hover:bg-slate-200" aria-label="Close image view">×</button>
          </div>
        </div>
      )}

      <ConfirmHost />

      {listSettingsOpen && currentList && (
        <ListSettings
          list={currentList}
          canDelete={lists.length > 1}
          onClose={() => setListSettingsOpen(false)}
          onSave={(id, patch) => update((d) => ({ ...d, activeLists: d.activeLists.map((l) => (l.id === id ? { ...l, ...patch } : l)) }))}
          onDelete={(id) => {
            const remaining = lists.filter((l) => l.id !== id);
            update((d) => ({ ...d, activeLists: d.activeLists.filter((l) => l.id !== id) }));
            setCurrentListId(remaining[0]?.id ?? null);
            setListSettingsOpen(false);
          }}
        />
      )}
    </div>
  );
}

export { Spinner };
