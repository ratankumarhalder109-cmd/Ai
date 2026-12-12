import React, { useMemo, useState } from 'react';
import { Brain, Plus, Search, Trash2 } from 'lucide-react';
import { MemoryCategory, MemoryItem } from '../types/assistant';

interface MemoryPanelProps {
  memories: MemoryItem[];
  memoryEnabled: boolean;
  onToggleEnabled: (enabled: boolean) => void;
  onAddMemory: (category: MemoryCategory, content: string) => void;
  onDeleteMemory: (id: string) => void;
  onClearAll: () => void;
}

const CATEGORIES: Array<'All' | MemoryCategory> = [
  'All',
  'Preference',
  'Relationship',
  'Task',
  'Fact',
];

export const MemoryPanel: React.FC<MemoryPanelProps> = ({
  memories,
  memoryEnabled,
  onToggleEnabled,
  onAddMemory,
  onDeleteMemory,
  onClearAll,
}) => {
  const [filter, setFilter] = useState<'All' | MemoryCategory>('All');
  const [search, setSearch] = useState('');
  const [newCategory, setNewCategory] = useState<MemoryCategory>('Fact');
  const [newContent, setNewContent] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return memories.filter((m) => {
      const catMatch = filter === 'All' || m.category === filter;
      const textMatch = !q || m.content.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [memories, filter, search]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContent.trim()) return;
    onAddMemory(newCategory, newContent);
    setNewContent('');
  };

  return (
    <div className="max-w-5xl mx-auto w-full space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800/80">
        <div>
          <h2 className="text-xl font-semibold text-slate-100">Persistent Memory</h2>
          <p className="text-sm text-slate-400 mt-1">
            Preferences, relationships, tasks, and context shared across conversations.
          </p>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <label className="flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={memoryEnabled}
              onChange={(e) => onToggleEnabled(e.target.checked)}
              className="w-4 h-4 accent-cyan-500 rounded"
            />
            <span>Memory Active</span>
          </label>
          <button
            type="button"
            onClick={onClearAll}
            disabled={memories.length === 0}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-rose-500/40 text-rose-300 hover:bg-rose-500/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            Clear All
          </button>
        </div>
      </div>

      {/* Add New Memory Form */}
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 md:grid-cols-[160px_1fr_auto] gap-3 p-4 rounded-xl border border-slate-800 bg-[#0B111C]"
      >
        <select
          value={newCategory}
          onChange={(e) => setNewCategory(e.target.value as MemoryCategory)}
          className="px-3 py-2.5 text-sm rounded-lg border border-slate-700 bg-[#06090F] text-slate-100 focus:outline-none focus:border-cyan-500"
        >
          <option value="Fact">Fact</option>
          <option value="Preference">Preference</option>
          <option value="Relationship">Relationship</option>
          <option value="Task">Task</option>
        </select>
        <input
          type="text"
          value={newContent}
          onChange={(e) => setNewContent(e.target.value)}
          placeholder="Add a memory (e.g., Rahul is my colleague, or I prefer Hinglish replies)"
          className="px-3.5 py-2.5 text-sm rounded-lg border border-slate-700 bg-[#06090F] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
        />
        <button
          type="submit"
          className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Save Memory</span>
        </button>
      </form>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B111C] border border-slate-800 overflow-x-auto">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filter === cat
                  ? 'bg-cyan-500/20 text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search memories..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-800 bg-[#0B111C] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
          />
        </div>
      </div>

      {/* Memory List */}
      {filtered.length === 0 ? (
        <div className="py-14 text-center rounded-xl border border-slate-800/80 bg-[#0B111C]">
          <Brain className="w-8 h-8 text-slate-600 mx-auto mb-3" />
          <p className="text-sm text-slate-300 font-medium">No memories stored yet</p>
          <p className="text-xs text-slate-500 mt-1">
            YESMIN automatically extracts key preferences and facts during voice chats, or you can save one above.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-[#0B111C]">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-4 px-4 py-3.5 hover:bg-slate-800/30 transition-colors"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="text-cyan-400 font-medium">{item.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm text-slate-100 mt-1 break-words">{item.content}</p>
              </div>
              <button
                type="button"
                onClick={() => onDeleteMemory(item.id)}
                aria-label="Delete memory"
                className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
