import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  doc, onSnapshot, setDoc, runTransaction, collection, query, where, getDocs,
} from 'firebase/firestore';
import { auth, db, firebaseEnabled } from './firebase';
import { dbPromise, inArtifact, type ArtifactDb } from './platform';
import { DEFAULT_STORE, TYPICAL_WEEK } from './constants';
import type { ActiveUser, AppData, AppUser } from './types';

export const LOCAL_USER: AppUser = { uid: 'local', email: null, displayName: null, photoURL: null };
const LOCAL_KEY = 'super-shopping-app:data';
const PRESENCE_WINDOW = 5 * 60 * 1000;

export const emptyData = (ownerId: string): AppData => ({
  activeLists: [{ id: 'default', name: 'Main List', ownerId, sharedWith: [], items: [] }],
  savedLists: [TYPICAL_WEEK],
  recipes: [],
  mealPlan: {},
  stores: [DEFAULT_STORE],
  activeStoreId: DEFAULT_STORE.id,
  defaultStoreId: DEFAULT_STORE.id,
});

/** Fill in any missing fields from a stored document. */
function normalize(raw: Partial<AppData> & { groceryList?: AppData['activeLists'][number]['items'] }, ownerId: string): AppData {
  const base = emptyData(ownerId);
  let lists = raw.activeLists ?? [];
  if (lists.length === 0) lists = [{ ...base.activeLists[0], items: raw.groceryList ?? [] }];
  return {
    activeLists: lists,
    savedLists: raw.savedLists ?? base.savedLists,
    recipes: raw.recipes ?? [],
    mealPlan: raw.mealPlan ?? {},
    stores: raw.stores?.length ? raw.stores : base.stores,
    activeStoreId: raw.activeStoreId ?? raw.defaultStoreId ?? DEFAULT_STORE.id,
    defaultStoreId: raw.defaultStoreId ?? DEFAULT_STORE.id,
    activeUsers: (raw.activeUsers ?? []).filter((u) => Date.now() - u.lastActive < PRESENCE_WINDOW),
  };
}

const persistable = (d: AppData) => {
  const { activeUsers: _ignored, ...rest } = d;
  return JSON.parse(JSON.stringify(rest)) as Omit<AppData, 'activeUsers'>; // strips undefined for Firestore
};

/** A list saved in this browser by local mode, if it has any items, templates or recipes worth keeping. */
function readLocal(): AppData | null {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as AppData;
    const hasItems = (d.activeLists ?? []).some((l) => l.items?.length);
    return hasItems || d.recipes?.length || (d.savedLists?.length ?? 0) > 1 ? d : null;
  } catch {
    return null;
  }
}

/* ---------------------------------- Auth ---------------------------------- */

export function useAuthUser() {
  const [user, setUser] = useState<AppUser | null>(firebaseEnabled ? null : LOCAL_USER);
  const [loading, setLoading] = useState(firebaseEnabled);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(
      auth,
      (u) => {
        setUser(u ? { uid: u.uid, email: u.email, displayName: u.displayName, photoURL: u.photoURL } : null);
        setLoading(false);
      },
      (e) => {
        setError(e.message);
        setLoading(false);
      },
    );
  }, []);

  return { user, setUser, loading, error };
}

/* ------------------------------ Family group ------------------------------ */

export function useFamilyGroupId(user: AppUser, online: boolean) {
  const [groupId, setGroupId] = useState<string | null>(null);
  useEffect(() => {
    if (!db || !user.email || !online) return;
    const q = query(collection(db, 'familyGroups'), where('memberEmails', 'array-contains', user.email.toLowerCase()));
    getDocs(q)
      .then((snap) => setGroupId(snap.empty ? null : snap.docs[0].id))
      .catch((e) => console.error('Error checking family group:', e));
  }, [user.email, online]);
  return [groupId, setGroupId] as const;
}

/* ------------------------------- App data -------------------------------- */

export type Backend = 'firebase' | 'artifact' | 'local';
const ARTIFACT_DOC = 'lists/app';
let artifactDb: ArtifactDb | null = null;

/** Which storage the app uses: Firebase if configured, the artifact's shared db inside claude.ai, else this browser. */
function useBackend() {
  const [backend, setBackend] = useState<Backend | null>(firebaseEnabled ? 'firebase' : inArtifact ? null : 'local');
  useEffect(() => {
    if (backend) return;
    dbPromise.then((d) => {
      artifactDb = d;
      setBackend(d ? 'artifact' : 'local');
    });
  }, [backend]);
  return backend;
}

export function useAppData(user: AppUser, groupId: string | null, online: boolean) {
  const backend = useBackend();
  const [data, setData] = useState<AppData | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastSynced = useRef<string>('');

  const docPath = backend === 'firebase' ? `${groupId ? 'familyGroups' : 'users'}/${groupId ?? user.uid}` : backend === 'artifact' ? ARTIFACT_DOC : null;

  // Load / subscribe
  useEffect(() => {
    setData(null);
    if (!backend) return;
    if (backend === 'local') {
      let stored: AppData;
      try {
        const raw = localStorage.getItem(LOCAL_KEY);
        stored = raw ? normalize(JSON.parse(raw), user.uid) : emptyData(user.uid);
      } catch {
        stored = emptyData(user.uid);
      }
      lastSynced.current = JSON.stringify(persistable(stored));
      setData(stored);
      return;
    }

    let loaded = false;
    const timer = setTimeout(() => !loaded && setError('Still loading your list. Check your connection.'), 10_000);
    const apply = (exists: boolean, raw: unknown) => {
      loaded = true;
      clearTimeout(timer);
      setError(null);
      if (!exists && backend === 'firebase' && !groupId) {
        // First sign-in on this device: carry over a list kept before sign-in existed.
        const local = readLocal();
        if (local) {
          lastSynced.current = '';
          setData(normalize(local, user.uid));
          return;
        }
      }
      const next = exists ? normalize(raw as AppData, user.uid) : emptyData(user.uid);
      // Nothing is written until someone actually changes something.
      lastSynced.current = JSON.stringify(persistable(next));
      setData(next);
    };
    const fail = (e: unknown) => {
      console.error('Failed to load data', e);
      clearTimeout(timer);
      setError('Could not load your data. If you are offline, you may need to connect once to sync.');
    };

    let unsub: () => void;
    if (backend === 'firebase') {
      unsub = onSnapshot(
        doc(db!, docPath!),
        (snap) => {
          if (snap.metadata.hasPendingWrites) return; // our own write, already in local state
          if (!snap.exists() && snap.metadata.fromCache) return; // cache miss is not "empty"
          apply(snap.exists(), snap.data());
        },
        fail,
      );
    } else {
      unsub = artifactDb!.doc(ARTIFACT_DOC).onSnapshot((snap) => {
        if (snap.metadata?.hasPendingWrites) return;
        if (!snap.exists && snap.metadata?.fromCache) return;
        apply(snap.exists, snap.exists ? snap.data() : null);
      }, fail);
    }
    return () => {
      clearTimeout(timer);
      unsub();
    };
  }, [backend, docPath, user.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  // Debounced save, only when something changed
  useEffect(() => {
    if (!data || !backend) return;
    const payload = persistable(data);
    const json = JSON.stringify(payload);
    if (json === lastSynced.current) return;
    setSaving(true);
    const t = setTimeout(async () => {
      try {
        if (backend === 'firebase') await setDoc(doc(db!, docPath!), payload, { merge: true });
        else if (backend === 'artifact') await artifactDb!.doc(ARTIFACT_DOC).set(payload);
        else localStorage.setItem(LOCAL_KEY, json);
        lastSynced.current = json;
      } catch (e) {
        console.error('Failed to save', e);
        const msg = (e as { message?: string }).message;
        setError(`There was a problem saving your changes${msg ? `: ${msg}` : '.'}`);
      }
      setSaving(false);
    }, backend === 'local' ? 400 : 1200);
    return () => clearTimeout(t);
  }, [data, backend, docPath]);

  // Presence heartbeat: who else has the list open right now
  useEffect(() => {
    if (backend !== 'firebase' || !docPath || !online) return;
    const beat = async () => {
      try {
        await runTransaction(db!, async (tx) => {
          const ref = doc(db!, docPath);
          const snap = await tx.get(ref);
          if (!snap.exists()) return;
          const now = Date.now();
          const others: ActiveUser[] = (snap.data().activeUsers ?? []).filter(
            (u: ActiveUser) => u.uid !== user.uid && now - u.lastActive < PRESENCE_WINDOW,
          );
          tx.update(ref, {
            activeUsers: [...others, { uid: user.uid, email: user.email, displayName: user.displayName, photoURL: user.photoURL, lastActive: now }],
          });
        });
      } catch {
        /* presence is best-effort */
      }
    };
    beat();
    const i = setInterval(beat, 60_000);
    return () => clearInterval(i);
  }, [backend, docPath, online, user]);

  return { data, setData, saving, error, setError, backend };
}

export function useOnline() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

export function useTheme() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('theme', theme);
  }, [theme]);
  return [theme, setTheme] as const;
}
