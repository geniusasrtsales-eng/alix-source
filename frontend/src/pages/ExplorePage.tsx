import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api.js';
import { Compass, Film, Heart, MessageCircle, Sparkles } from 'lucide-react';

export const ExplorePage: React.FC = () => {
  const [exploreData, setExploreData] = useState<{ posts: any[]; reels: any[] }>({
    posts: [],
    reels: [],
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    api
      .getExplore()
      .then((data) => setExploreData(data))
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-2">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-alix-emerald/10 text-alix-emerald flex items-center justify-center">
            <Compass className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">Explore Discovery</h1>
            <p className="text-xs text-slate-500">Trending moments, creative creators, and top Reels</p>
          </div>
        </div>

        <Link
          to="/reels"
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-alix-blue to-alix-emerald text-white text-xs font-semibold shadow hover:opacity-95"
        >
          <Film className="w-4 h-4" />
          <span>Watch Reels</span>
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="aspect-square bg-slate-200 dark:bg-alix-darkSurface rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {/* Top Reels Highlight in Explore */}
          {exploreData.reels.slice(0, 2).map((reel) => (
            <Link
              key={reel.id}
              to="/reels"
              className="row-span-2 relative aspect-[9/16] rounded-2xl overflow-hidden bg-black group shadow-md"
            >
              <img
                src={reel.thumbnail_url}
                alt={reel.caption || 'Reel'}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
              />
              <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full text-[11px] font-bold text-white">
                <Film className="w-3.5 h-3.5 text-alix-emerald" />
                <span>Reel</span>
              </div>
              <div className="absolute bottom-3 left-3 right-3 text-white text-xs z-10 drop-shadow">
                <span className="font-bold block">@{reel.user?.username}</span>
                <span className="text-[11px] text-slate-200 line-clamp-1">{reel.caption}</span>
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-80" />
            </Link>
          ))}

          {/* Trending Posts */}
          {exploreData.posts.map((post) => (
            <Link
              key={post.id}
              to="/"
              className="group relative aspect-square rounded-2xl overflow-hidden bg-slate-900 shadow-sm"
            >
              {post.first_media ? (
                <img
                  src={post.first_media.media_url}
                  alt={post.caption || 'Explore post'}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-3 text-center text-xs text-slate-400">
                  {post.caption}
                </div>
              )}

              {/* Hover Overlay with Likes & Comments */}
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4 text-white font-bold text-sm">
                <div className="flex items-center gap-1">
                  <Heart className="w-4 h-4 fill-white" />
                  <span>{post.likes_count}</span>
                </div>
                <div className="flex items-center gap-1">
                  <MessageCircle className="w-4 h-4 fill-white" />
                  <span>{post.comments_count}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};
