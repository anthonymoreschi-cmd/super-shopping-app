import { useEffect, useState } from 'react';
import { BuildingStorefrontIcon, CameraIcon, EyeIcon, MagnifyingGlassIcon, MapPinIcon, PencilSquareIcon, PlusCircleIcon, TrashIcon } from '@heroicons/react/24/outline';
import { StarIcon as StarSolid } from '@heroicons/react/24/solid';
import Panel from './Panel';
import Modal, { btnDark, btnSecondary, label, textInput } from './Modal';
import { DEFAULT_STORE } from '../constants';
import { inArtifact } from '../platform';
import type { Store, StoreLocation } from '../types';

interface Props {
  stores: Store[];
  activeStoreId: string;
  defaultStoreId: string;
  onAdd: (s: Omit<Store, 'id'>) => void;
  onUpdate: (id: string, s: Omit<Store, 'id'>) => void;
  onDelete: (id: string) => void;
  onSetDefault: (id: string) => void;
}

/** Look up an address with OpenStreetMap, biased to the user's position when available. */
async function findLocation(q: string): Promise<{ name: string; location: StoreLocation }> {
  let url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`;
  try {
    const pos = await new Promise<GeolocationPosition>((res, rej) => navigator.geolocation.getCurrentPosition(res, rej, { timeout: 5000 }));
    const { latitude: la, longitude: lo } = pos.coords;
    url += `&viewbox=${[lo - 0.5, la + 0.5, lo + 0.5, la - 0.5].join(',')}&bounded=1`;
  } catch {
    /* no location bias */
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error('Location search service unavailable');
  const results = await res.json();
  if (!Array.isArray(results) || results.length === 0) throw new Error('No location found for this search near you');
  const r = results[0];
  return { name: r.name || q, location: { address: r.display_name, lat: parseFloat(r.lat), lng: parseFloat(r.lon) } };
}

function StoreForm({ store, onClose, onSave }: { store: Store | null; onClose: () => void; onSave: (s: Omit<Store, 'id'>) => void }) {
  const [name, setName] = useState(store?.name ?? '');
  const [location, setLocation] = useState<StoreLocation | undefined>(store?.location);
  const [floorPlanUrl, setFloorPlanUrl] = useState(store?.floorPlanUrl);
  const [search, setSearch] = useState('');
  const [address, setAddress] = useState(store?.location?.address ?? '');
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const q = search.trim();
    if (!q) return;
    const t = setTimeout(async () => {
      setSearching(true);
      setError(null);
      try {
        const found = await findLocation(q);
        setLocation(found.location);
        setAddress(found.location.address);
        setName((n) => n.trim() || found.name);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not find location.');
      } finally {
        setSearching(false);
      }
    }, 700);
    return () => clearTimeout(t);
  }, [search]);

  const pickFloorPlan = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const r = new FileReader();
    r.onloadend = () => setFloorPlanUrl(r.result as string);
    r.readAsDataURL(f);
  };

  return (
    <Modal
      title={store ? 'Edit Store' : 'Add New Store'}
      onClose={onClose}
      footer={
        <>
          <span />
          <div className="flex gap-2">
            <button onClick={onClose} className={btnSecondary}>Cancel</button>
            <button onClick={() => name.trim() && onSave({ name: name.trim(), location: address.trim() ? (location?.address === address.trim() ? location : { address: address.trim() }) : undefined, floorPlanUrl })} disabled={!name.trim()} className={btnDark}>Save</button>
          </div>
        </>
      }
    >
      <div>
        <label htmlFor="store-name" className={label}>Store Name</label>
        <input id="store-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Trader Joe's" className={textInput} />
      </div>
      {!inArtifact && (
      <div>
        <label htmlFor="store-search" className={label}>Find Location</label>
        <div className="relative">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          {searching && <div className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 border-2 border-t-transparent border-brand-blue-gray rounded-full animate-spin" />}
          <input id="store-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="e.g., 'Costco' or an address" className={`${textInput} px-10`} />
        </div>
        {error && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{error}</p>}
        {location && (
          <div className="mt-2 p-3 bg-green-50 dark:bg-green-900/40 border border-green-200 dark:border-green-800 rounded-lg text-sm text-green-800 dark:text-green-200 flex items-start gap-2">
            <MapPinIcon className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Location Found:</span> {location.address}
            </div>
          </div>
        )}
      </div>
      )}
      <div>
        <label htmlFor="store-address" className={label}>Address</label>
        <input id="store-address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="e.g., 123 Main St, Springfield" className={textInput} />
      </div>
      <div>
        <span className={label}>Upload Floor Plan</span>
        <div className="flex items-center gap-4">
          <input type="file" id="floor-plan-upload" onChange={pickFloorPlan} accept="image/*" className="hidden" />
          <label htmlFor="floor-plan-upload" className="flex items-center gap-2 cursor-pointer bg-brand-light-blue text-brand-blue-gray px-4 py-2 rounded-lg hover:opacity-80 font-semibold text-sm">
            <CameraIcon className="w-5 h-5" />
            Choose Image
          </label>
          {floorPlanUrl ? (
            <img src={floorPlanUrl} alt="Floor Plan Preview" className="w-20 h-20 object-cover rounded-md border dark:border-slate-600 p-1" />
          ) : (
            <div className="w-20 h-20 bg-slate-100 dark:bg-slate-700 rounded-md flex items-center justify-center text-slate-400 dark:text-slate-500 text-xs">No Image</div>
          )}
        </div>
      </div>
    </Modal>
  );
}

function StoreDetails({ store, onClose }: { store: Store; onClose: () => void }) {
  return (
    <Modal title={store.name} onClose={onClose} footer={<><span /><button onClick={onClose} className={btnSecondary}>Close</button></>}>
      {store.location && (
        <div>
          <h3 className="font-semibold text-slate-600 dark:text-slate-300 mb-1">Location</h3>
          <p className="text-slate-800 dark:text-slate-200">{store.location.address}</p>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(store.location.address)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 mt-2 text-sm font-semibold text-brand-orange hover:underline"
          >
            <MapPinIcon className="w-5 h-5" />
            Open in Google Maps
          </a>
        </div>
      )}
      {store.floorPlanUrl && (
        <div>
          <h3 className="font-semibold text-slate-600 dark:text-slate-300 mb-2">Floor Plan</h3>
          <img src={store.floorPlanUrl} alt={`Floor plan for ${store.name}`} className="w-full h-auto object-contain rounded-md border dark:border-slate-700" />
        </div>
      )}
      {!store.location && !store.floorPlanUrl && <p className="text-slate-500 dark:text-slate-400">No location or floor plan has been added for this store.</p>}
    </Modal>
  );
}

export default function Stores({ stores, activeStoreId, defaultStoreId, onAdd, onUpdate, onDelete, onSetDefault }: Props) {
  const [editing, setEditing] = useState<Store | null | undefined>(undefined); // undefined = closed, null = new
  const [viewing, setViewing] = useState<Store | null>(null);

  return (
    <>
      <Panel id="stores" title="My Stores" icon={<BuildingStorefrontIcon className="w-6 h-6" />}>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">Prices and aisles are saved per store. Star a store to make it the default.</p>
        <div className="flex justify-end mb-4">
          <button onClick={() => setEditing(null)} className="bg-brand-orange text-white font-semibold py-2 px-4 rounded-lg hover:opacity-90 flex items-center gap-2">
            <PlusCircleIcon className="w-5 h-5" />
            <span>Add New Store</span>
          </button>
        </div>
        <div className="space-y-3">
          {stores.map((s) => (
            <div
              key={s.id}
              className={`p-3 rounded-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 ${
                activeStoreId === s.id ? 'bg-brand-light-blue dark:bg-slate-700 ring-2 ring-brand-orange' : 'bg-slate-50 dark:bg-slate-900/50'
              }`}
            >
              <div className="flex items-center gap-3">
                <button onClick={() => onSetDefault(s.id)} className="text-slate-300 dark:text-slate-500 hover:text-yellow-400" title={defaultStoreId === s.id ? 'Default store' : 'Make default'} aria-label={`Make ${s.name} the default store`}>
                  <StarSolid className={`w-6 h-6 ${defaultStoreId === s.id ? 'text-yellow-400' : ''}`} />
                </button>
                <div>
                  <p className="font-semibold text-slate-800 dark:text-slate-100">{s.name}</p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{s.location?.address || 'Location not set'}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 self-end sm:self-center">
                <button onClick={() => setViewing(s)} className="p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-full" title="View Details">
                  <EyeIcon className="w-5 h-5" />
                </button>
                <button onClick={() => setEditing(s)} className="p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-full" title="Edit Store">
                  <PencilSquareIcon className="w-5 h-5" />
                </button>
                {s.id !== DEFAULT_STORE.id && (
                  <button onClick={() => onDelete(s.id)} className="p-2 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-full" title="Delete Store">
                    <TrashIcon className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </Panel>
      {editing !== undefined && (
        <StoreForm
          store={editing}
          onClose={() => setEditing(undefined)}
          onSave={(s) => {
            if (editing) onUpdate(editing.id, s);
            else onAdd(s);
            setEditing(undefined);
          }}
        />
      )}
      {viewing && <StoreDetails store={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}
