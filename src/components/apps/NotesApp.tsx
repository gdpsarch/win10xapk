import React, { useState } from 'react';
import { Keyboard, Plus, Trash2 } from 'lucide-react';
import { useLauncher } from '../../context/LauncherContext';
import { NoteItem } from '../../types/launcher';

export const NotesApp: React.FC = () => {
  const { notes, setNotes, setIsKeyboardOpen, isKeyboardOpen } = useLauncher();
  const [selectedId, setSelectedId] = useState<string>(() => notes[0]?.id ?? '');

  const activeNote = notes.find((n) => n.id === selectedId) ?? notes[0];

  const handleCreateNote = () => {
    const item: NoteItem = {
      id: `note-${Date.now()}`,
      title: 'Нова нотатка',
      content: '',
      updatedAt: Date.now(),
    };
    setNotes((prev) => [item, ...prev]);
    setSelectedId(item.id);
  };

  const handleDeleteNote = (id: string) => {
    setNotes((prev) => {
      const remaining = prev.filter((n) => n.id !== id);
      if (remaining.length === 0) {
        const fallback: NoteItem = {
          id: `note-${Date.now()}`,
          title: 'Нотатка',
          content: '',
          updatedAt: Date.now(),
        };
        setSelectedId(fallback.id);
        return [fallback];
      }
      if (selectedId === id) {
        setSelectedId(remaining[0].id);
      }
      return remaining;
    });
  };

  const updateActiveNote = (patch: Partial<Pick<NoteItem, 'title' | 'content'>>) => {
    if (!activeNote) return;
    setNotes((prev) =>
      prev.map((n) =>
        n.id === activeNote.id ? { ...n, ...patch, updatedAt: Date.now() } : n
      )
    );
  };

  const charCount = activeNote?.content.length ?? 0;
  const wordCount = activeNote?.content.trim()
    ? activeNote.content.trim().split(/\s+/).length
    : 0;

  return (
    <div className="flex flex-col sm:flex-row h-full bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
      <aside className="sm:w-52 bg-amber-50/40 dark:bg-slate-950 border-b sm:border-b-0 sm:border-r border-slate-200 dark:border-slate-800 flex flex-col shrink-0 max-h-40 sm:max-h-none">
        <div className="flex items-center justify-between px-3 py-2.5 border-b border-slate-200/80 dark:border-slate-800">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            Мої нотатки
          </span>
          <button
            type="button"
            title="Створити нотатку"
            aria-label="Створити нотатку"
            onClick={handleCreateNote}
            className="w-8 h-8 rounded-lg bg-amber-500 hover:bg-amber-600 text-white flex items-center justify-center transition-colors"
          >
            <Plus size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-1.5 space-y-1">
          {notes.map((note) => {
            const active = note.id === activeNote?.id;
            return (
              <div
                key={note.id}
                onClick={() => setSelectedId(note.id)}
                className={`group flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg cursor-pointer transition-colors ${
                  active
                    ? 'bg-amber-100/80 dark:bg-amber-950/60 text-slate-900 dark:text-amber-100'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold truncate">
                    {note.title || 'Без назви'}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {note.content || 'Порожня нотатка'}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Видалити нотатку"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteNote(note.id);
                  }}
                  className="opacity-60 hover:opacity-100 p-1 rounded text-slate-500 hover:text-rose-600 shrink-0"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            );
          })}
        </div>
      </aside>

      {activeNote && (
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-200/80 dark:border-slate-800">
            <input
              type="text"
              inputMode="none"
              value={activeNote.title}
              onChange={(e) => updateActiveNote({ title: e.target.value })}
              placeholder="Заголовок нотатки..."
              className="flex-1 min-w-0 text-sm sm:text-base font-semibold bg-transparent focus:outline-none"
            />
            <button
              type="button"
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => setIsKeyboardOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium shrink-0 transition-colors ${
                isKeyboardOpen
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Keyboard size={14} />
              <span className="hidden sm:inline">Клавіатура</span>
            </button>
          </div>

          <textarea
            inputMode="none"
            value={activeNote.content}
            onChange={(e) => updateActiveNote({ content: e.target.value })}
            placeholder="Почніть друкувати фізичною або екранною клавіатурою..."
            className="flex-1 w-full p-4 text-sm leading-relaxed bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 resize-none focus:outline-none"
          />

          <div className="flex items-center justify-between px-4 py-2 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
            <span>
              Слів: {wordCount} · Символів: {charCount}
            </span>
            <span>Збережено в IndexedDB</span>
          </div>
        </div>
      )}
    </div>
  );
};
