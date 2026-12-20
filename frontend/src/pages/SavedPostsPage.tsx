import React, { useEffect, useState } from 'react';
import { Bookmark, Sparkles } from 'lucide-react';
import { api } from '../services/api.js';
import type { Post } from '@alix/shared';

export const SavedPostsPage: React.FC = () => {
  const [savedPosts, setSavedPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    api
      .getSavedPosts()
      .then((data) => setSavedPosts(data))
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      <div className="flex items-center gap-3 pb-3 border-b border-alix-lightBorder dark:border-alix-darkBorder">
        <div className="w-10 h-10 rounded-2xl bg-alix-emerald/10 text-alix-emerald flex items-center justify-center">
          <Bookmark className="w-5 h-5 fill-alix-emerald" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Saved Posts</h1>
          <p className="text-xs text-slate-500">Only you can view your private saved collection</p>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="aspect-square bg-slate-200 dark:bg-alix-darkSurface rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : savedPosts.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {savedPosts.map((post) => (
            <div key={post.id} className="relative aspect-square rounded-2xl overflow-hidden bg-slate-900 group shadow-sm">
              {post.media && post.media[0] ? (
                <img
                  src={post.media[0].media_url}
                  alt="Saved post"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
              ) : (
                <div className="p-4 text-xs text-white flex items-center justify-center text-center h-full">
                  {post.caption}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="py-20 text-center space-y-3">
          <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-alix-darkSurface flex items-center justify-center mx-auto text-slate-400">
            <Bookmark className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">No saved posts yet</h3>
          <p className="text-xs text-slate-500 max-w-xs mx-auto">
            Save photos and videos that inspire you by clicking the bookmark icon on any post.
          </p>
        </div>
      )}
    </div>
  );
};
