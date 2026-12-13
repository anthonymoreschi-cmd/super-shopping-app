import { useState } from 'react';
import { CheckIcon, TrashIcon } from '@heroicons/react/24/outline';
import Modal, { label, textInput } from './Modal';
import { ask } from '../confirm';
import type { ActiveList } from '../types';

interface Props {
  list: ActiveList;
  canDelete: boolean;
  onClose: () => void;
  onSave: (id: string, patch: Partial<ActiveList>) => void;
  onDelete: (id: string) => void;
}

export default function ListSettings({ list, canDelete, onClose, onSave, onDelete }: Props) {
  const [name, setName] = useState(list.name);
  return (
    <Modal
      title="List Settings"
      onClose={onClose}
      footer={
        <>
          <button
            onClick={async () => (await ask(`Delete "${list.name}" and all its items?`, 'Delete')) && onDelete(list.id)}
            disabled={!canDelete}
            title={canDelete ? undefined : 'You need at least one list'}
            className="flex items-center gap-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 px-3 py-2 rounded-md text-sm disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <TrashIcon className="w-4 h-4" /> Delete List
          </button>
          <button
            onClick={() => {
              onSave(list.id, { name: name.trim() || list.name });
              onClose();
            }}
            className="flex items-center gap-2 bg-brand-orange text-white px-4 py-2 rounded-md hover:opacity-90 font-semibold"
          >
            <CheckIcon className="w-5 h-5" /> Save Changes
          </button>
        </>
      }
    >
      <div>
        <label htmlFor="list-name" className={label}>List Name</label>
        <input id="list-name" value={name} onChange={(e) => setName(e.target.value)} className={textInput} />
      </div>
    </Modal>
  );
}
