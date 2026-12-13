export interface StoreItemData {
  price?: number;
  aisle?: string;
}

export interface GroceryItem {
  id: string;
  name: string;
  brand?: string;
  section: string;
  quantity: string;
  notes?: string;
  imageUrl?: string;
  completed: boolean;
  isNew?: boolean;
  addedBy?: string;
  storeData?: Record<string, StoreItemData>;
}

/** An item as stored in a template (no id / completion state). */
export type TemplateItem = Pick<GroceryItem, 'name' | 'brand' | 'section' | 'quantity' | 'notes' | 'storeData'>;

export interface SavedList {
  id: string;
  name: string;
  items: TemplateItem[];
}

export interface ActiveList {
  id: string;
  name: string;
  ownerId: string;
  sharedWith: string[];
  items: GroceryItem[];
}

export interface Recipe {
  id: string;
  name: string;
  content: string;
}

export interface MealEntry {
  recipeId?: string;
  custom?: string;
}

export type MealPlan = Record<string, Record<string, MealEntry>>;

export interface StoreLocation {
  address: string;
  lat?: number;
  lng?: number;
}

export interface Store {
  id: string;
  name: string;
  location?: StoreLocation;
  floorPlanUrl?: string;
}

export interface ActiveUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  lastActive: number;
}

export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

export interface FamilyGroup {
  id: string;
  ownerId: string;
  name: string;
  memberEmails: string[];
}

export type Mode = 'planning' | 'shopping' | 'family';

/** What gets persisted per user / family group. */
export interface AppData {
  activeLists: ActiveList[];
  savedLists: SavedList[];
  recipes: Recipe[];
  mealPlan: MealPlan;
  stores: Store[];
  activeStoreId: string;
  defaultStoreId: string;
  activeUsers?: ActiveUser[];
}

/** Item suggestion returned by the AI before it becomes a GroceryItem. */
export interface ParsedItem {
  name: string;
  section: string;
  quantity: string;
  aisle?: string;
  price?: number;
  brand?: string;
  imageUrl?: string;
}
