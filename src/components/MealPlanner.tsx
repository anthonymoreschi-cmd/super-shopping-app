import { useEffect, useRef, useState } from 'react';
import { CalendarDaysIcon, ExclamationTriangleIcon, PlusCircleIcon, XCircleIcon } from '@heroicons/react/24/outline';
import Panel from './Panel';
import { DAYS, MEALS } from '../constants';
import { useAi } from '../gemini';
import type { MealEntry, MealPlan, Recipe } from '../types';

interface Props {
  recipes: Recipe[];
  mealPlan: MealPlan;
  busy: boolean;
  onSetMeal: (day: string, meal: string, entry: MealEntry | null) => void;
  onAddAllToList: () => void;
}

export default function MealPlanner({ recipes, mealPlan, busy, onSetMeal, onAddAllToList }: Props) {
  const aiEnabled = useAi().text;
  const [picker, setPicker] = useState<{ day: string; meal: string } | null>(null);
  const [custom, setCustom] = useState('');
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) setPicker(null);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const hasRecipeMeals = Object.values(mealPlan).some((d) => Object.values(d ?? {}).some((m) => m?.recipeId));

  const set = (day: string, meal: string, entry: MealEntry | null) => {
    onSetMeal(day, meal, entry);
    setPicker(null);
    setCustom('');
  };

  return (
    <Panel id="meal-planner" title="Meal Planner" icon={<CalendarDaysIcon className="w-6 h-6" />}>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-3">
        {DAYS.map((day) => (
          <div key={day} className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-3">
            <h3 className="font-bold text-center text-brand-blue-gray dark:text-slate-200 mb-2">{day}</h3>
            <div className="space-y-2">
              {MEALS.map((meal) => {
                const entry = mealPlan[day]?.[meal];
                const recipe = entry?.recipeId ? recipes.find((r) => r.id === entry.recipeId) : null;
                const isOpen = picker?.day === day && picker.meal === meal;
                return (
                  <div key={meal} className="relative">
                    <h4 className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-1">{meal}</h4>
                    {recipe ? (
                      <div className="flex items-center justify-between bg-brand-light-blue text-brand-blue-gray p-2 rounded-md text-sm">
                        <span className="font-medium truncate pr-1">{recipe.name}</span>
                        <button onClick={() => set(day, meal, null)} className="flex-shrink-0 text-brand-orange hover:text-red-600" aria-label={`Remove ${recipe.name}`}>
                          <XCircleIcon className="w-5 h-5" />
                        </button>
                      </div>
                    ) : entry?.custom ? (
                      <div className="flex items-center justify-between bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 p-2 rounded-md text-sm">
                        <span className="font-medium truncate pr-1">{entry.custom}</span>
                        <div className="flex items-center flex-shrink-0">
                          <span title="Ingredients for this meal may need to be added to the list manually.">
                            <ExclamationTriangleIcon className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                          </span>
                          <button onClick={() => set(day, meal, null)} className="text-amber-700 dark:text-amber-300 hover:text-red-600 ml-1" aria-label={`Remove ${entry.custom}`}>
                            <XCircleIcon className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setPicker({ day, meal });
                          setCustom('');
                        }}
                        className="w-full flex items-center justify-center gap-1 bg-slate-200 dark:bg-slate-600 hover:bg-slate-300 dark:hover:bg-slate-500 text-slate-600 dark:text-slate-300 p-2 rounded-md text-sm"
                      >
                        <PlusCircleIcon className="w-5 h-5" />
                        <span>Add Meal</span>
                      </button>
                    )}
                    {isOpen && (
                      <div ref={pickerRef} className="absolute top-full mt-1 w-56 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-lg z-20 p-2 space-y-2">
                        <label htmlFor={`meal-${day}-${meal}`} className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Add Meal Name</label>
                        <input
                          id={`meal-${day}-${meal}`}
                          autoFocus
                          value={custom}
                          onChange={(e) => setCustom(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && custom.trim() && set(day, meal, { custom: custom.trim() })}
                          placeholder="e.g., Tacos"
                          className="w-full px-2 py-1 border border-slate-300 dark:border-slate-500 rounded-md text-sm bg-white dark:bg-slate-800 text-black dark:text-white placeholder:text-slate-400"
                        />
                        {recipes.length > 0 && (
                          <>
                            <span className="block text-xs font-semibold text-slate-600 dark:text-slate-300 border-t dark:border-slate-600 pt-2 mt-2">Add Recipe</span>
                            <ul className="max-h-32 overflow-y-auto">
                              {recipes.map((r) => (
                                <li key={r.id}>
                                  <button onClick={() => set(day, meal, { recipeId: r.id })} className="w-full text-left px-2 py-1 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-600 rounded">
                                    {r.name}
                                  </button>
                                </li>
                              ))}
                            </ul>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {aiEnabled && (
        <div className="mt-4 flex justify-end">
          <button onClick={onAddAllToList} disabled={busy || !hasRecipeMeals} className="bg-brand-orange text-white font-bold py-2 px-6 rounded-lg hover:opacity-90 disabled:bg-slate-400 disabled:cursor-not-allowed">
            {busy ? 'Adding...' : 'Add All Ingredients to List'}
          </button>
        </div>
      )}
    </Panel>
  );
}
