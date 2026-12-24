// The live picture on Home, with its three controls: play, picture in picture and full screen.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon, type IconName } from '../../identity/Icon.tsx';
import { useReducedMotion } from '../../lib/useReducedMotion.ts';

interface LivePlayerProps {
  src: string;
  poster: string;
  label: string;
  /** Sits at the top left, opposite the controls. */
  children: ReactNode;
}

/** iPhones cannot put an element in full screen, only the video itself. */
type PhoneVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

function Control({ icon, label, onClick }: { icon: IconName; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label={label} title={label}>
      <Icon name={icon} size={24} />
    </button>
  );
}

export function LivePlayer({ src, poster, label, children }: LivePlayerProps) {
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const reduced = useReducedMotion();
  const [playing, setPlaying] = useState(false);
  const [floating, setFloating] = useState(false);
  const [full, setFull] = useState(false);

  useEffect(() => {
    const el = video.current;
    const onFull = () => setFull(document.fullscreenElement === frame.current);
    const onFloat = () => setFloating(document.pictureInPictureElement === el);
    document.addEventListener('fullscreenchange', onFull);
    el?.addEventListener('enterpictureinpicture', onFloat);
    el?.addEventListener('leavepictureinpicture', onFloat);
    return () => {
      document.removeEventListener('fullscreenchange', onFull);
      el?.removeEventListener('enterpictureinpicture', onFloat);
      el?.removeEventListener('leavepictureinpicture', onFloat);
    };
  }, []);

  // Each of these can be refused by the browser, which leaves the picture as it was.
  const togglePlay = () => {
    if (playing) video.current?.pause();
    else void video.current?.play().catch(() => undefined);
  };
  const toggleFloating = () => {
    const change = floating ? document.exitPictureInPicture() : video.current?.requestPictureInPicture();
    void change?.catch(() => undefined);
  };
  const toggleFull = () => {
    if (full) void document.exitFullscreen();
    else if (document.fullscreenEnabled) void frame.current?.requestFullscreen().catch(() => undefined);
    else (video.current as PhoneVideo | null)?.webkitEnterFullscreen?.();
  };

  return (
    <div className="hl-player" ref={frame}>
      <video
        ref={video}
        src={src}
        poster={poster}
        muted
        loop
        playsInline
        autoPlay={!reduced}
        preload="metadata"
        aria-label={label}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <div className="hl-top">
        {children}
        <div className="hl-controls cc-glass-thin">
          <Control
            icon={playing ? 'pause' : 'play'}
            label={playing ? 'Pause' : 'Play'}
            onClick={togglePlay}
          />
          {document.pictureInPictureEnabled && (
            <Control
              icon="float"
              label={floating ? 'Close picture in picture' : 'Picture in picture'}
              onClick={toggleFloating}
            />
          )}
          <Control
            icon={full ? 'shrink' : 'expand'}
            label={full ? 'Leave full screen' : 'Full screen'}
            onClick={toggleFull}
          />
        </div>
      </div>
    </div>
  );
}
