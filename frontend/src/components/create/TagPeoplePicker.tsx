import React, { useEffect, useRef, useState } from 'react';
import { BadgeCheck, Loader2, Search, Tag, UserPlus, X } from 'lucide-react';
import { api } from '../../services/api.js';
import type { TaggedUser } from './types.js';

interface TagPeoplePickerProps {
  selected: TaggedUser[];
  onChange: (users: TaggedUser[]) => void;
  disabled?: boolean;
}

export const TagPeoplePicker: React.FC<TagPeoplePickerProps> = ({ selected, onChange, disabled }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<TaggedUser[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 1) {
      setResults([]);
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    setIsSearching(true);
    const timeout = setTimeout(async () => {
      try {
        const data: any = await api.search(trimmed);
        if (!cancelled) {
          const users: TaggedUser[] = Array.isArray(data?.users) ? data.users : [];
          setResults(users.filter((user) => !selected.some((entry) => entry.id === user.id)).slice(0, 6));
        }
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, 260);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [query, selected]);

  const addUser = (user: TaggedUser) => {
    if (selected.length >= 20) return;
    onChange([...selected, user]);
    setQuery('');
    setResults([]);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-center justify-between mb-2">
        <label className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <Tag className="w-3.5 h-3.5" /> Tag people
        </label>
        <span className="text-[10px] font-medium text-slate-400">{selected.length}/20</span>
      </div>

      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {selected.map((user) => (
            <span
              key={user.id}
              className="inline-flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full bg-alix-blue/[0.07] dark:bg-alix-mint/[0.08] text-[11px] font-semibold text-alix-blue dark:text-alix-mint"
            >
              {user.avatar_url ? (
                <img src={user.avatar_url} alt="" className="w-4 h-4 rounded-full object-cover" />
              ) : (
                <span className="w-4 h-4 rounded-full bg-alix-blue/20 dark:bg-alix-mint/20 flex items-center justify-center text-[8px]">
                  {user.username.charAt(0).toUpperCase()}
                </span>
              )}
              @{user.username}
              <button
                type="button"
                onClick={() => onChange(selected.filter((entry) => entry.id !== user.id))}
                disabled={disabled}
                className="text-slate-400 hover:text-rose-500 transition-colors"
                aria-label={`Remove ${user.username}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setIsOpen(true);
          }}
          placeholder={selected.length >= 20 ? 'Tag limit reached' : 'Search by username or name'}
          disabled={disabled || selected.length >= 20}
          className="w-full pl-8 pr-3 py-2 rounded-lg border border-alix-lightBorder dark:border-alix-darkBorder bg-slate-50 dark:bg-alix-darkHover text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-alix-emerald/60 focus:border-transparent transition-shadow disabled:opacity-60"
        />
        {isSearching && (
          <Loader2 className="w-3.5 h-3.5 text-alix-emerald animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
        )}
      </div>

      {isOpen && query.trim().length > 0 && (
        <div className="absolute z-20 left-0 right-0 mt-1.5 rounded-xl border border-alix-lightBorder dark:border-alix-darkBorder bg-white dark:bg-alix-darkSurface shadow-xl overflow-hidden">
          {results.length > 0 ? (
            results.map((user) => (
              <button
                key={user.id}
                type="button"
                onClick={() => addUser(user)}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-alix-darkHover transition-colors"
              >
                {user.avatar_url ? (
                  <img src={user.avatar_url} alt="" className="w-7 h-7 rounded-full object-cover" />
                ) : (
                  <span className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-[10px] font-bold">
                    {user.username.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1 text-xs font-semibold text-slate-900 dark:text-white">
                    @{user.username}
                    {user.is_verified && <BadgeCheck className="w-3 h-3 text-alix-emerald" />}
                  </span>
                  <span className="block text-[10px] text-slate-400 truncate">{user.full_name}</span>
                </span>
                <UserPlus className="w-3.5 h-3.5 text-slate-400" />
              </button>
            ))
          ) : (
            <div className="px-3 py-4 text-center text-[11px] text-slate-400">
              {isSearching ? 'Searching people…' : 'No people found'}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
