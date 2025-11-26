import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Volume2, VolumeX, Volume1, ChevronUp, ChevronDown } from 'lucide-react';

interface BackgroundMusicPlayerProps {
  musicUrl: string;
  autoPlay?: boolean;
}

export function BackgroundMusicPlayer({ musicUrl, autoPlay = true }: BackgroundMusicPlayerProps) {
  const [volume, setVolume] = useState(0.15); // Start at 15% volume (quiet)
  const [isMuted, setIsMuted] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // Create audio element
    const audio = new Audio(musicUrl);
    audio.loop = true;
    audio.volume = volume;
    audioRef.current = audio;

    if (autoPlay) {
      // Try to play, handle autoplay restrictions
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(error => {
          console.log("Autoplay prevented, user needs to interact first:", error);
        });
      }
    }

    return () => {
      audio.pause();
      audio.src = '';
    };
  }, [musicUrl, autoPlay]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const handleVolumeChange = (newVolume: number) => {
    setVolume(newVolume);
    if (newVolume > 0) {
      setIsMuted(false);
    }
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
  };

  const getVolumeIcon = () => {
    if (isMuted || volume === 0) return VolumeX;
    if (volume < 0.5) return Volume1;
    return Volume2;
  };

  const VolumeIcon = getVolumeIcon();

  return (
    <motion.div
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.5 }}
      className="fixed bottom-28 right-6 z-40"
    >
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, y: 10, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: 10, height: 0 }}
            className="mb-2 bg-[#0a0a0a] border border-white/10 rounded-2xl p-4 backdrop-blur-xl overflow-hidden"
          >
            <div className="text-xs text-gray-400 mb-3">Background Music</div>
            
            {/* Volume Slider */}
            <div className="flex items-center gap-3">
              <button
                onClick={toggleMute}
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center transition-colors"
              >
                <VolumeIcon size={16} className={isMuted ? "text-gray-500" : "text-emerald-400"} />
              </button>
              
              <div className="flex-1">
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={volume}
                  onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer accent-emerald-400"
                  style={{
                    background: `linear-gradient(to right, rgb(52, 211, 153) 0%, rgb(52, 211, 153) ${volume * 100}%, rgba(255,255,255,0.1) ${volume * 100}%, rgba(255,255,255,0.1) 100%)`
                  }}
                />
                <div className="flex justify-between text-[10px] text-gray-600 mt-1">
                  <span>0%</span>
                  <span className="text-gray-400">{Math.round(volume * 100)}%</span>
                  <span>100%</span>
                </div>
              </div>
            </div>

            {/* Quick Preset Buttons */}
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => handleVolumeChange(0.1)}
                className="flex-1 py-1.5 text-[10px] bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-colors"
              >
                Quiet
              </button>
              <button
                onClick={() => handleVolumeChange(0.3)}
                className="flex-1 py-1.5 text-[10px] bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-colors"
              >
                Medium
              </button>
              <button
                onClick={() => handleVolumeChange(0.6)}
                className="flex-1 py-1.5 text-[10px] bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-colors"
              >
                Loud
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact Music Control Button */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-12 h-12 rounded-full bg-[#0a0a0a] border border-white/10 backdrop-blur-xl flex items-center justify-center transition-all hover:border-emerald-400/50 group relative"
      >
        <VolumeIcon 
          size={20} 
          className={`transition-colors ${isMuted ? 'text-gray-500' : 'text-emerald-400 group-hover:text-emerald-300'}`} 
        />
        
        {/* Expand indicator */}
        <motion.div
          animate={{ y: isExpanded ? 2 : -2 }}
          transition={{ duration: 0.3 }}
          className="absolute -top-1 right-0"
        >
          {isExpanded ? (
            <ChevronDown size={12} className="text-gray-500" />
          ) : (
            <ChevronUp size={12} className="text-gray-500" />
          )}
        </motion.div>

        {/* Playing indicator */}
        {!isMuted && (
          <div className="absolute -top-1 -left-1">
            <motion.div
              animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.8, 0.5] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="w-2 h-2 rounded-full bg-emerald-400"
            />
          </div>
        )}
      </motion.button>
    </motion.div>
  );
}