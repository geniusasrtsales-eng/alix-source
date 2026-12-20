import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { useAuthStore } from '../stores/authStore.js';
import { api } from '../services/api.js';

interface StoryTrayProps {
  onOpenStoryViewer: (storiesGroup: any, allGroups: any[]) => void;
  onOpenStoryCreator: () => void;
}

export const StoryTray: React.FC<StoryTrayProps> = ({ onOpenStoryViewer, onOpenStoryCreator }) => {
  const { user } = useAuthStore();
  const [storyGroups, setStoryGroups] = useState<any[]>([]);

  useEffect(() => {
    api.getStories().then((groups) => setStoryGroups(groups)).catch(() => {});
  }, []);

  return (
    <div className="bg-white dark:bg-alix-darkSurface rounded-3xl border border-alix-lightBorder dark:border-alix-darkBorder p-4 mb-6 shadow-sm overflow-hidden">
      <div className="flex items-center gap-4 overflow-x-auto no-scrollbar py-1">
        {/* Current user's "Add Story" button */}
        <div className="flex flex-col items-center gap-1.5 flex-shrink-0 cursor-pointer group" onClick={onOpenStoryCreator}>
          <div className="relative">
            <div className="w-16 h-16 rounded-full p-[2px] border-2 border-dashed border-slate-300 dark:border-slate-600 group-hover:border-alix-emerald transition-colors">
              <img
                src={user?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop'}
                alt="My story"
                className="w-full h-full rounded-full object-cover"
              />
            </div>
            <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-gradient-to-r from-alix-blue to-alix-emerald text-white flex items-center justify-center shadow-md ring-2 ring-white dark:ring-alix-navy">
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
            </div>
          </div>
          <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300 truncate max-w-[68px]">
            Your story
          </span>
        </div>

        {/* Stories from creators */}
        {storyGroups.map((group) => {
          if (user && group.user.id === user.id) return null; // Already shown in 'Your story' button
          return (
            <div
              key={group.user.id}
              onClick={() => onOpenStoryViewer(group, storyGroups)}
              className="flex flex-col items-center gap-1.5 flex-shrink-0 cursor-pointer group"
            >
              <div className={`w-16 h-16 rounded-full p-[2.5px] transition-transform group-hover:scale-105 ${group.has_unseen ? 'story-ring-unseen' : 'story-ring-seen'}`}>
                <img
                  src={group.user.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop'}
                  alt={group.user.username}
                  className="w-full h-full rounded-full object-cover border-2 border-white dark:border-alix-navy"
                />
              </div>
              <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300 truncate max-w-[68px]">
                {group.user.username}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
