import { useEffect, useRef, useState } from 'react';
import {
  BuildingStorefrontIcon, ChevronDownIcon, MoonIcon, SunIcon, UserPlusIcon, CloudArrowUpIcon,
  ListBulletIcon, EyeIcon, EyeSlashIcon, CheckIcon,
} from '@heroicons/react/24/outline';
import type { ActiveUser, AppUser, Mode, Store } from '../types';
import { firebaseEnabled } from '../firebase';

interface Props {
  user: AppUser;
  activeUsers: ActiveUser[];
  itemCount: number;
  departments: string[];
  sortByAisle: boolean;
  sortAZ: boolean;
  hideCompleted: boolean;
  onToggleSortByAisle: () => void;
  onToggleSortAZ: () => void;
  onToggleHideCompleted: () => void;
  onJumpToDepartment: (d: string) => void;
  onClearList: () => void;
  mode: Mode;
  onSetMode: (m: Mode) => void;
  stores: Store[];
  activeStoreId: string;
  onSetActiveStoreId: (id: string) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  saving: boolean;
  onSignOut: () => void;
}

const avatar = (u: { photoURL: string | null }) => u.photoURL || `${import.meta.env.BASE_URL}default-avatar.svg`;

export default function Header(p: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const users = [...p.activeUsers].sort((a, b) =>
    a.uid === p.user.uid ? -1 : b.uid === p.user.uid ? 1 : (a.displayName || a.email || '').localeCompare(b.displayName || b.email || ''),
  );

  const modeBtn = (m: Mode, label: string) => (
    <button
      onClick={() => p.onSetMode(m)}
      className={`px-2 sm:px-3 py-1 rounded-full font-semibold transition-colors ${
        p.mode === m ? 'bg-white dark:bg-slate-600 text-brand-orange shadow-sm' : 'text-slate-500 dark:text-slate-400'
      }`}
    >
      {label}
    </button>
  );

  const menuItem = (label: React.ReactNode, onClick: () => void, hover = 'hover:bg-brand-blue-gray') => (
    <button
      onClick={() => {
        onClick();
        setMenuOpen(false);
      }}
      className={`${hover} hover:text-white text-slate-900 dark:text-slate-100 flex rounded-md items-center w-full px-2 py-2 text-sm`}
    >
      {label}
    </button>
  );

  return (
    <header className="sticky top-0 bg-white dark:bg-slate-800 shadow-md z-40 safe-top safe-x">
      <div className="p-2 sm:p-4 border-b border-slate-100 dark:border-slate-700">
        <div className="container mx-auto flex flex-wrap justify-between items-center gap-2">
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="flex -space-x-2 overflow-hidden p-1">
              {users.length > 0 ? (
                users.map((u) => (
                  <img
                    key={u.uid}
                    src={avatar(u)}
                    alt={u.displayName || u.email || 'User'}
                    title={`${u.displayName || u.email} ${u.uid === p.user.uid ? '(You)' : ''}`}
                    className={`inline-block w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 border-white dark:border-slate-800 ${
                      u.uid === p.user.uid ? 'z-10 ring-2 ring-brand-orange ring-offset-2 dark:ring-offset-slate-800' : 'opacity-80'
                    }`}
                  />
                ))
              ) : (
                <img src={avatar(p.user)} alt="User Avatar" className="w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 border-brand-orange" />
              )}
            </div>
            <div>
              <h1 className="text-lg font-bold text-brand-blue-gray dark:text-slate-200 hidden sm:block leading-tight">Super Shopping App</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                {users.length > 1 ? `${users.length} active users` : `Hi, ${p.user.displayName?.split(' ')[0] || 'there'}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 flex-grow justify-end">
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-700 px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg max-w-[140px] sm:max-w-xs">
              <BuildingStorefrontIcon className="w-4 h-4 text-slate-500 dark:text-slate-400 flex-shrink-0" />
              <select
                value={p.activeStoreId}
                onChange={(e) => p.onSetActiveStoreId(e.target.value)}
                className="bg-transparent text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 focus:outline-none w-full truncate cursor-pointer"
                aria-label="Active store"
              >
                {p.stores.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            <div className="bg-slate-100 dark:bg-slate-700 p-1 rounded-full flex items-center text-xs sm:text-sm">
              {modeBtn('planning', 'Plan')}
              {modeBtn('shopping', 'Shop')}
            </div>

            <button
              onClick={p.onToggleTheme}
              className="p-1.5 sm:p-2 text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-full"
              title={p.theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            >
              {p.theme === 'light' ? <MoonIcon className="w-5 h-5 sm:w-6 sm:h-6" /> : <SunIcon className="w-5 h-5 sm:w-6 sm:h-6" />}
            </button>

            <div className="relative flex-shrink-0" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((o) => !o)}
                className="p-1.5 sm:p-2 text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-full"
                aria-label="Menu"
                aria-expanded={menuOpen}
              >
                <ChevronDownIcon className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-64 origin-top-right bg-white dark:bg-slate-800 divide-y divide-slate-100 dark:divide-slate-700 rounded-md shadow-lg ring-1 ring-black/5 z-50">
                  <div className="px-1 py-1">
                    <div className="px-4 py-2 text-xs text-slate-500 dark:text-slate-400">Settings</div>
                    {firebaseEnabled &&
                      menuItem(<><UserPlusIcon className="w-5 h-5 mr-2" /> Family Sharing</>, () => p.onSetMode('family'))}
                    {firebaseEnabled && menuItem('Sign Out', p.onSignOut, 'hover:bg-red-500')}
                  </div>
                  <div className="px-1 py-1">
                    <div className="px-4 py-2 text-xs text-slate-500 dark:text-slate-400">List Actions</div>
                    {menuItem(`Clear List (${p.itemCount} items)`, p.onClearList, 'hover:bg-brand-orange')}
                  </div>
                  <div className="px-4 py-2">
                    <div className={`flex items-center gap-2 text-xs ${p.saving ? 'text-blue-500 animate-pulse' : 'text-slate-400 dark:text-slate-500'}`}>
                      <CloudArrowUpIcon className="w-4 h-4" />
                      <span>{p.saving ? 'Saving...' : 'All changes saved'}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {p.itemCount > 0 && p.mode !== 'family' && (
        <div className="bg-brand-light-blue dark:bg-slate-700 px-4 py-2 flex flex-nowrap sm:flex-wrap justify-between items-center gap-3 text-sm overflow-x-auto no-scrollbar whitespace-nowrap">
          <div className="flex items-center gap-2 font-semibold text-brand-blue-gray dark:text-slate-200 flex-shrink-0">
            <ListBulletIcon className="w-4 h-4" />
            <span>{p.itemCount} items</span>
          </div>
          <div className="flex items-center gap-4 flex-shrink-0">
            <button onClick={p.onToggleHideCompleted} className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300 font-medium">
              {p.hideCompleted ? <EyeIcon className="w-4 h-4" /> : <EyeSlashIcon className="w-4 h-4" />}
              <span>{p.hideCompleted ? 'Show done' : 'Hide done'}</span>
            </button>
            <button onClick={p.onToggleSortByAisle} className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300 font-medium">
              {p.sortByAisle && <CheckIcon className="w-4 h-4 text-brand-orange" />}
              <span>By aisle</span>
            </button>
            <button onClick={p.onToggleSortAZ} className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300 font-medium">
              {p.sortAZ && <CheckIcon className="w-4 h-4 text-brand-orange" />}
              <span>A–Z</span>
            </button>
          </div>
          <div className="flex-shrink-0 sm:flex-grow-0 w-40">
            <select
              value=""
              onChange={(e) => e.target.value && p.onJumpToDepartment(e.target.value)}
              className="w-full text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-brand-orange"
            >
              <option value="">Jump to…</option>
              {p.departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
        </div>
      )}
    </header>
  );
}
