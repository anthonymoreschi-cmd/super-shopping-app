import { useRef, useState } from 'react';
import { CameraIcon, ClipboardDocumentListIcon, PlusIcon } from '@heroicons/react/24/outline';
import Modal, { btnPrimary, btnSecondary } from './Modal';
import { useAi } from '../gemini';

interface Props {
  busy: boolean;
  onAddText: (text: string) => void;
  onAddLines: (lines: string[]) => void;
  onAddImage: (base64: string, mimeType: string, dataUrl: string) => void;
}

/** Shrink a photo to at most 500px and re-encode as JPEG so it fits in a Firestore document. */
function shrinkImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 500;
        let { width: w, height: h } = img;
        if (w > h && w > max) [h, w] = [(h * max) / w, max];
        else if (h > max) [w, h] = [(w * max) / h, max];
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d')?.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.5));
      };
      img.onerror = reject;
      img.src = reader.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

const round = 'text-white p-3 rounded-full hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all flex-shrink-0';

export default function InputBar({ busy, onAddText, onAddLines, onAddImage }: Props) {
  const ai = useAi();
  const [text, setText] = useState('');
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasted, setPasted] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim() && !busy) {
      onAddText(text.trim());
      setText('');
    }
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || busy) return;
    try {
      const dataUrl = await shrinkImage(file);
      const [header, base64] = dataUrl.split(',');
      const mime = header.split(':')[1]?.split(';')[0];
      if (mime && base64) onAddImage(base64, mime, dataUrl);
    } catch (err) {
      console.error('Error processing image:', err);
    }
  };

  const submitPaste = () => {
    const lines = pasted
      .split('\n')
      .map((l) => l.replace(/^[-*•\d\s.)]+/, '').trim())
      .filter(Boolean);
    if (lines.length) {
      onAddLines(lines);
      setPasted('');
      setPasteOpen(false);
    }
  };

  return (
    <>
      <footer className="fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 shadow-lg z-30 safe-x" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <form onSubmit={submit} className="container mx-auto p-4 flex items-center gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={busy ? 'Working...' : ai.text ? "e.g., 'Milk' or 'Ingredients for spaghetti bolognese'" : "e.g., 'Milk'"}
            className="flex-grow w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-full focus:outline-none focus:ring-2 focus:ring-brand-orange bg-white dark:bg-slate-900 text-black dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500"
            disabled={busy}
            aria-label="Add to list"
          />
          <input type="file" ref={fileRef} onChange={onFile} className="hidden" accept="image/*" />
          <button type="button" onClick={() => setPasteOpen(true)} className={`${round} bg-brand-blue-gray focus:ring-brand-blue-gray`} disabled={busy} aria-label="Paste list" title="Paste a list of items">
            <ClipboardDocumentListIcon className="w-6 h-6" />
          </button>
          {ai.images && (
            <button type="button" onClick={() => fileRef.current?.click()} className={`${round} bg-brand-blue-gray focus:ring-brand-blue-gray`} disabled={busy} aria-label="Add item from photo" title="Add item from a photo">
              <CameraIcon className="w-6 h-6" />
            </button>
          )}
          <button type="submit" className={`${round} bg-brand-orange focus:ring-brand-orange`} disabled={busy || !text.trim()} aria-label="Add Item">
            {busy ? (
              <svg className="animate-spin h-6 w-6" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <PlusIcon className="w-6 h-6" />
            )}
          </button>
        </form>
      </footer>

      {pasteOpen && (
        <Modal
          title="Paste List"
          onClose={() => setPasteOpen(false)}
          footer={
            <>
              <span />
              <div className="flex gap-2">
                <button onClick={() => setPasteOpen(false)} className={btnSecondary}>Cancel</button>
                <button onClick={submitPaste} disabled={!pasted.trim()} className={btnPrimary}>Add Items</button>
              </div>
            </>
          }
        >
          <p className="text-sm text-slate-500 dark:text-slate-400">Paste your grocery list below. Each line will be added as a separate item.</p>
          <textarea
            autoFocus
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            className="w-full h-40 p-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-brand-orange focus:outline-none"
            placeholder={'- 1 dozen eggs\n- Milk\n- Bread'}
          />
        </Modal>
      )}
    </>
  );
}
