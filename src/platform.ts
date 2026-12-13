/**
 * Hooks into the claude.ai artifact runtime when the app is published as an artifact.
 * Outside an artifact every capability resolves to null and the app uses its other backends.
 */
type Use = (name: string) => Promise<unknown>;
const claude = (window as unknown as { claude?: { use?: Use } }).claude;

export const inArtifact = typeof claude?.use === 'function';

const use = <T,>(name: string): Promise<T | null> =>
  inArtifact ? (claude!.use!(name) as Promise<T | null>).catch(() => null) : Promise.resolve(null);

/* Minimal shapes of the runtime APIs this app uses. */
export interface DocSnap {
  exists: boolean;
  data(): unknown;
  metadata?: { fromCache?: boolean; hasPendingWrites?: boolean };
}
export interface DocRef {
  set(value: unknown): Promise<void>;
  onSnapshot(next: (s: DocSnap) => void, error?: (e: unknown) => void): () => void;
}
export interface ArtifactDb {
  doc(path: string): DocRef;
}
export interface Sample {
  (input: string, opts?: { images?: Blob[]; modelTier?: 'quick' | 'default' | 'complex' }): Promise<{ text: string }>;
  limits(): Promise<{ images?: boolean }>;
}

export const dbPromise = use<ArtifactDb>('db');
export const samplePromise = use<Sample>('sample');
