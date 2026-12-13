import type { SavedList, Store } from './types';

export const DEFAULT_STORE: Store = { id: 'default', name: 'General' };

export const SECTIONS = [
  'Produce',
  'Dairy & Eggs',
  'Meat & Seafood',
  'Bakery & Bread',
  'Pantry',
  'Frozen Foods',
  'Beverages',
  'Household',
  'Personal Care',
  'Pets',
  'Other',
];

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const MEALS = ['Breakfast', 'Lunch', 'Dinner'];

const d = DEFAULT_STORE.id;
export const TYPICAL_WEEK: SavedList = {
  id: 'saved-list-typical-week',
  name: 'Typical Week',
  items: [
    { name: 'Apples', brand: 'Gala', section: 'Produce', quantity: '3 lbs', storeData: { [d]: { price: 4.5, aisle: '1' } } },
    { name: 'Bananas', section: 'Produce', quantity: '1 bunch', storeData: { [d]: { price: 1.5, aisle: '1' } } },
    { name: 'Spinach', brand: 'Organic', section: 'Produce', quantity: '1 bag', notes: 'pre-washed', storeData: { [d]: { aisle: '2' } } },
    { name: 'Broccoli', section: 'Produce', quantity: '1 head', storeData: { [d]: { price: 2, aisle: '2' } } },
    { name: 'Onions', section: 'Produce', quantity: '2 lbs', storeData: { [d]: { price: 1.8, aisle: '1' } } },
    { name: 'Milk', brand: 'Organic Valley', section: 'Dairy & Eggs', quantity: '1 gallon', storeData: { [d]: { price: 4.2, aisle: '12' } } },
    { name: 'Eggs', section: 'Dairy & Eggs', quantity: '1 dozen', notes: 'large, brown', storeData: { [d]: { price: 3.5, aisle: '12' } } },
    { name: 'Yogurt', brand: 'Chobani', section: 'Dairy & Eggs', quantity: '32 oz', storeData: { [d]: { price: 5, aisle: '12' } } },
    { name: 'Cheddar Cheese', section: 'Dairy & Eggs', quantity: '8 oz', storeData: { [d]: { price: 3, aisle: '11' } } },
    { name: 'Chicken Breasts', section: 'Meat & Seafood', quantity: '2 lbs', storeData: { [d]: { price: 8, aisle: '14' } } },
    { name: 'Ground Beef', section: 'Meat & Seafood', quantity: '1 lb', storeData: { [d]: { price: 5.5, aisle: '14' } } },
    { name: 'Salmon Fillet', section: 'Meat & Seafood', quantity: '1 lb', storeData: { [d]: { price: 12, aisle: '15' } } },
    { name: 'Whole Wheat Bread', section: 'Bakery & Bread', quantity: '1 loaf', storeData: { [d]: { price: 3.5, aisle: '4' } } },
    { name: 'Pasta', brand: 'Barilla', section: 'Pantry', quantity: '1 box', storeData: { [d]: { price: 1.8, aisle: '6' } } },
    { name: 'Rice', section: 'Pantry', quantity: '2 lbs', storeData: { [d]: { price: 3, aisle: '6' } } },
    { name: 'Olive Oil', section: 'Pantry', quantity: '1 bottle', storeData: { [d]: { price: 9, aisle: '7' } } },
    { name: 'Canned Tomatoes', section: 'Pantry', quantity: '2 cans', storeData: { [d]: { price: 2.5, aisle: '7' } } },
    { name: 'Frozen Peas', section: 'Frozen Foods', quantity: '1 bag', storeData: { [d]: { price: 2, aisle: '16' } } },
    { name: 'Coffee', section: 'Beverages', quantity: '1 bag', storeData: { [d]: { price: 10, aisle: '9' } } },
    { name: 'Paper Towels', section: 'Household', quantity: '6 rolls', storeData: { [d]: { price: 8, aisle: '18' } } },
  ],
};

export const formatCurrency = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);

export const uid = () => crypto.randomUUID();
