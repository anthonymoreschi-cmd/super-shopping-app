import { useEffect, useState } from 'react';
import { addDoc, arrayRemove, arrayUnion, collection, deleteDoc, doc, getDocs, query, updateDoc, where } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { CheckCircleIcon, EnvelopeIcon, UserGroupIcon, UserPlusIcon, XCircleIcon, TrashIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';
import { db, functions } from '../firebase';
import { ask } from '../confirm';
import type { AppUser, FamilyGroup } from '../types';

interface Props {
  user: AppUser;
  groupId: string | null;
  onGroupChange: (id: string | null) => void;
  onBack: () => void;
}

export default function FamilySharing({ user, groupId, onGroupChange, onBack }: Props) {
  const [group, setGroup] = useState<FamilyGroup | null>(null);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const me = user.email?.toLowerCase() ?? '';

  useEffect(() => {
    if (!db || !me) return;
    setLoading(true);
    getDocs(query(collection(db, 'familyGroups'), where('memberEmails', 'array-contains', me)))
      .then((snap) => {
        if (snap.empty) {
          setGroup(null);
          if (groupId !== null) onGroupChange(null);
        } else {
          const g = { ...(snap.docs[0].data() as Omit<FamilyGroup, 'id'>), id: snap.docs[0].id };
          setGroup(g);
          if (g.id !== groupId) onGroupChange(g.id);
        }
      })
      .catch((e) => {
        console.error(e);
        setError('Failed to load family group.');
      })
      .finally(() => setLoading(false));
  }, [me]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (fn: () => Promise<void>, failMsg: string) => {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      await fn();
    } catch (e) {
      console.error(e);
      setError(failMsg);
    } finally {
      setLoading(false);
    }
  };

  const create = () =>
    run(async () => {
      const data = { ownerId: user.uid, memberEmails: [me], name: `${user.displayName?.split(' ')[0] || 'My'}'s Family` };
      const ref = await addDoc(collection(db!, 'familyGroups'), data);
      setGroup({ ...data, id: ref.id });
      onGroupChange(ref.id);
      setNotice('Family group created! Your list is now shared with members.');
    }, 'Failed to create family group.');

  const addMember = (sendInvite: boolean) =>
    run(async () => {
      if (!group) return;
      const e = email.toLowerCase().trim();
      if (group.memberEmails.includes(e)) {
        setError('That person is already in the group.');
        return;
      }
      await updateDoc(doc(db!, 'familyGroups', group.id), { memberEmails: arrayUnion(e) });
      setGroup({ ...group, memberEmails: [...group.memberEmails, e] });
      setEmail('');
      if (!sendInvite) {
        setNotice(`Added ${e} to the group.`);
        return;
      }
      try {
        await httpsCallable(functions!, 'sendInviteEmail')({ toEmail: e, inviteLink: window.location.origin, inviterName: user.displayName || 'A family member' });
        setNotice(`Added ${e} and sent an invitation email.`);
      } catch {
        // No email function deployed: fall back to the user's mail app.
        const subject = `Join my family group on Super Shopping App`;
        const body = `Hi! I've added you to "${group.name}" on our shared grocery list.\n\nOpen the app: ${window.location.origin}\nSign in with this email address: ${e}`;
        window.location.href = `mailto:${e}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        setNotice(`Added ${e}. Your email app was opened to send the invite.`);
      }
    }, 'Failed to add member.');

  const removeMember = (e: string) =>
    run(async () => {
      if (!group) return;
      if (e === me && group.ownerId === user.uid) {
        setError('The owner cannot leave the group. Delete the group instead.');
        return;
      }
      await updateDoc(doc(db!, 'familyGroups', group.id), { memberEmails: arrayRemove(e) });
      if (e === me) {
        setGroup(null);
        onGroupChange(null);
      } else setGroup({ ...group, memberEmails: group.memberEmails.filter((m) => m !== e) });
    }, 'Failed to remove member.');

  const deleteGroup = async () => {
    if (!group || !(await ask(`Delete "${group.name}"? Members will go back to their personal lists.`, 'Delete'))) return;
    run(async () => {
      await deleteDoc(doc(db!, 'familyGroups', group.id));
      setGroup(null);
      onGroupChange(null);
    }, 'Failed to delete group.');
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-lg shadow p-4 mb-4 max-w-2xl mx-auto">
      <button onClick={onBack} className="flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400 hover:text-brand-orange mb-3">
        <ArrowLeftIcon className="w-4 h-4" /> Back to list
      </button>
      <div className="flex justify-between items-center mb-4 border-b border-slate-200 dark:border-slate-700 pb-2">
        <h2 className="text-xl font-semibold text-brand-blue-gray dark:text-slate-200 flex items-center gap-2">
          <UserPlusIcon className="h-6 w-6" /> Family Sharing
        </h2>
        {group ? (
          <span className="flex items-center gap-1 text-green-600 bg-green-100 dark:bg-green-900/30 px-2 py-1 rounded text-xs"><UserGroupIcon className="w-4 h-4" /> Shared</span>
        ) : (
          <span className="flex items-center gap-1 text-slate-500 bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded text-xs"><UserPlusIcon className="w-4 h-4" /> Personal</span>
        )}
      </div>

      {error && <div className="mb-4 p-2 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded flex items-center gap-2"><XCircleIcon className="h-5 w-5" /> {error}</div>}
      {notice && <div className="mb-4 p-2 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded flex items-center gap-2"><CheckCircleIcon className="h-5 w-5" /> {notice}</div>}

      {loading && !group ? (
        <p className="text-sm text-slate-500">Loading family settings...</p>
      ) : group ? (
        <div>
          <p className="mb-4">
            <span className="font-medium text-slate-700 dark:text-slate-300">Connected Group: </span>
            <span className="font-semibold text-slate-900 dark:text-white">{group.name}</span>
          </p>
          {group.ownerId === user.uid && (
            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1" htmlFor="member-email">Add Member by Email</label>
              <div className="flex gap-2">
                <input
                  id="member-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email address"
                  className="flex-1 rounded-md border border-slate-300 dark:border-slate-600 dark:bg-slate-700 dark:text-white p-2 text-sm"
                />
                <button onClick={() => addMember(true)} disabled={!email || loading} className="bg-brand-secondary text-white px-3 py-2 rounded-md hover:opacity-90 disabled:opacity-50 flex items-center gap-1" title="Add and send invite email">
                  <EnvelopeIcon className="h-4 w-4" /> Invite
                </button>
                <button onClick={() => addMember(false)} disabled={!email || loading} className="bg-slate-600 text-white px-3 py-2 rounded-md hover:opacity-90 disabled:opacity-50 flex items-center gap-1" title="Add without emailing">
                  <UserPlusIcon className="h-4 w-4" /> Add
                </button>
              </div>
              <p className="text-xs text-slate-500 mt-1">'Invite' also emails them a link. 'Add' just adds them; they join by signing in with that email.</p>
            </div>
          )}
          <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Members</h3>
          <ul className="divide-y divide-slate-200 dark:divide-slate-700">
            {group.memberEmails.map((m) => (
              <li key={m} className="py-2 flex justify-between items-center">
                <span className="text-sm text-slate-900 dark:text-slate-300">{m} {m === me && '(You)'}{m === group.memberEmails[0] && ' · owner'}</span>
                {group.ownerId === user.uid && m !== me && (
                  <button onClick={() => removeMember(m)} className="text-red-600 hover:text-red-800 p-1" title="Remove member"><TrashIcon className="h-4 w-4" /></button>
                )}
                {m === me && group.ownerId !== user.uid && (
                  <button onClick={() => removeMember(m)} className="text-red-600 hover:text-red-800 text-xs">Leave Group</button>
                )}
              </li>
            ))}
          </ul>
          {group.ownerId === user.uid && (
            <button onClick={deleteGroup} className="mt-4 text-sm text-red-600 hover:underline">Delete group</button>
          )}
        </div>
      ) : (
        <div className="text-center">
          <p className="text-slate-600 dark:text-slate-400 mb-4">
            You are currently using a <b>Personal List</b>.<br />
            Create a family group to sync your grocery lists, recipes and stores with others.
          </p>
          <button onClick={create} disabled={loading} className="bg-brand-primary text-white px-4 py-2 rounded-lg hover:opacity-90 disabled:opacity-50">Create Family Group</button>
        </div>
      )}
    </div>
  );
}
