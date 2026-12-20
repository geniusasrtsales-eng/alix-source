import { useState } from 'react';
import { Play } from 'lucide-react';

type MediaViewProps = {
  src: string;
  type?: 'image' | 'video' | 'audio' | string | null;
  /** Poster frame for videos / low-res placeholder for images. */
  poster?: string | null;
  alt?: string;
  className?: string;
  /** Applied to the inner media element; defaults to object-cover. */
  fit?: 'cover' | 'contain';
  onClick?: () => void;
};

/**
 * Renders a photo or video with a real preview in every state.
 *
 * - images cross-fade from their poster (or a soft gradient) when decoded
 * - videos show their poster frame plus a play badge until played, instead of
 *   an empty grey rectangle or a black rectangle
 * - nothing auto-plays
 */
export function MediaView({
  src,
  type,
  poster,
  alt = 'Shared media',
  className = '',
  fit = 'cover',
  onClick,
}: MediaViewProps) {
  const [loaded, setLoaded] = useState(false);
  const [playing, setPlaying] = useState(false);
  const kind = (type || (poster ? 'video' : 'image')).toLowerCase();
  const fitClass = fit === 'contain' ? 'object-contain' : 'object-cover';

  if (kind === 'video') {
    return (
      <div className={`media-view ${className}`} onClick={onClick}>
        <video
          src={src}
          poster={poster || undefined}
          controls={playing}
          playsInline
          preload="metadata"
          className={`media-view__media ${fitClass}`}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onLoadedData={() => setLoaded(true)}
        />
        {!playing && (
          <span className="media-view__play" aria-hidden="true">
            <Play className="w-5 h-5 fill-current" />
          </span>
        )}
        {!loaded && !poster && <span className="media-view__skeleton" aria-hidden="true" />}
      </div>
    );
  }

  return (
    <div className={`media-view ${className}`} onClick={onClick}>
      {poster && !loaded && (
        <img src={poster} alt="" aria-hidden="true" className={`media-view__poster ${fitClass}`} />
      )}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        className={`media-view__media ${fitClass}`}
        style={{ opacity: loaded ? 1 : 0 }}
        onLoad={() => setLoaded(true)}
      />
      {!loaded && !poster && <span className="media-view__skeleton" aria-hidden="true" />}
    </div>
  );
}

export default MediaView;
