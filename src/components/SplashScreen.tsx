import { useEffect, useState } from 'react';
import { motion } from 'motion/react';

interface SplashScreenProps {
  onComplete: () => void;
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [systemStatus, setSystemStatus] = useState('Initializing...');
  
  const systemMessages = [
    'Initializing Sovereign AI...',
    'Loading Blueprint DNA...',
    'Connecting to CEDC Layer...',
    'Establishing Cooperation Fund...',
    'Activating Orchestrator Academy...',
    'Building CACOON Network...',
    'Synchronizing Ecosystems...',
    'Calibrating Neural Pathways...',
    'System Ready'
  ];

  // Loading sequence
  useEffect(() => {
    let messageIndex = 0;
    let progress = 0;
    
    const interval = setInterval(() => {
      progress += Math.random() * 4 + 2.5;
      
      if (progress >= 100) {
        progress = 100;
        setLoadingProgress(100);
        setSystemStatus(systemMessages[systemMessages.length - 1]);
        
        setTimeout(() => {
          onComplete();
        }, 3200);
        
        clearInterval(interval);
      } else {
        setLoadingProgress(progress);
        const newIndex = Math.min(
          Math.floor((progress / 100) * systemMessages.length),
          systemMessages.length - 2
        );
        if (newIndex !== messageIndex) {
          messageIndex = newIndex;
          setSystemStatus(systemMessages[messageIndex]);
        }
      }
    }, 700);

    return () => clearInterval(interval);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black z-[100] flex items-center justify-center overflow-hidden"
    >
      {/* Radial gradient background with more depth */}
      <div className="absolute inset-0 bg-gradient-radial from-cyan-950/30 via-blue-950/10 to-black" />
      
      {/* Animated scanlines */}
      <div className="absolute inset-0 opacity-5">
        <div className="h-full w-full" style={{
          backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(6, 182, 212, 0.1) 2px, rgba(6, 182, 212, 0.1) 4px)',
          animation: 'scanlines 8s linear infinite'
        }} />
      </div>

      {/* Floating orbs in background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          animate={{
            x: [0, 100, 0],
            y: [0, -80, 0],
            opacity: [0.1, 0.2, 0.1],
          }}
          transition={{
            duration: 15,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute top-1/4 left-1/4 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl"
        />
        <motion.div
          animate={{
            x: [0, -120, 0],
            y: [0, 100, 0],
            opacity: [0.1, 0.15, 0.1],
          }}
          transition={{
            duration: 18,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl"
        />
      </div>

      <div className="relative z-10 flex flex-col items-center px-4 w-full max-w-4xl mx-auto">
        {/* Canva Video Embed */}
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ 
            duration: 1.6, 
            ease: [0.16, 1, 0.3, 1],
            scale: { 
              type: "spring",
              stiffness: 80,
              damping: 15
            }
          }}
          className="relative mb-6 md:mb-8 w-full max-w-[300px] sm:max-w-[400px] md:max-w-[500px] lg:max-w-[700px]"
        >
          <div className="aspect-square w-full rounded-full overflow-hidden bg-transparent">
            <video
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover"
              style={{ objectFit: 'cover' }}
            >
              <source src="https://cdn.dribbble.com/userupload/15363755/file/original-33c8fceaa8f1f12da02deb9ef182cafd.mp4" type="video/mp4" />
            </video>
          </div>
        </motion.div>

        {/* Brand - Larger Typography */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 1 }}
          className="text-center mb-8 md:mb-12"
          style={{ fontFamily: 'Inter, sans-serif' }}
        >
          <motion.h1 
            className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl xl:text-8xl tracking-tight mb-2 md:mb-4 text-white"
            animate={{
              opacity: [0.9, 1, 0.9],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          >
            Blue Voice
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, letterSpacing: '0.5em' }}
            animate={{ opacity: 1, letterSpacing: '0.3em' }}
            transition={{ delay: 1.2, duration: 0.8 }}
            className="text-gray-400 text-sm sm:text-base md:text-lg lg:text-xl tracking-widest uppercase"
          >
            Ecosystem
          </motion.p>
        </motion.div>

        {/* System Status */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
          className="w-full max-w-lg space-y-6 md:space-y-8"
          style={{ fontFamily: 'Inter, sans-serif' }}
        >
          {/* Status text with enhanced animation */}
          <div className="relative h-8 md:h-10 flex items-center justify-center">
            <motion.div
              key={systemStatus}
              initial={{ opacity: 0, x: -30, filter: 'blur(4px)' }}
              animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, x: 30, filter: 'blur(4px)' }}
              transition={{ duration: 0.5 }}
              className="text-xs sm:text-sm md:text-base text-cyan-400 font-mono tracking-wider text-center px-4"
            >
              {systemStatus}
            </motion.div>
            
            {/* Blinking cursor */}
            <motion.span
              animate={{ opacity: [1, 0] }}
              transition={{ duration: 0.8, repeat: Infinity }}
              className="ml-1 text-cyan-400"
            >
              _
            </motion.span>
          </div>

          {/* Progress bar with glassmorphic effect */}
          <div className="relative px-4">
            <div className="h-1 bg-white/5 backdrop-blur-sm rounded-full overflow-hidden border border-white/10">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${loadingProgress}%` }}
                transition={{ duration: 0.3 }}
                className="h-full bg-gradient-to-r from-cyan-400 via-blue-500 to-teal-400 relative"
              >
                {/* Moving shimmer */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent shimmer" />
              </motion.div>
            </div>
            
            {/* Progress percentage */}
            <div className="flex justify-between mt-3 text-xs sm:text-sm text-gray-600 font-mono">
              <span>{Math.round(loadingProgress)}%</span>
              <span>100%</span>
            </div>
          </div>

          {/* Enhanced retro futuristic elements */}
          <div className="grid grid-cols-8 gap-1.5 sm:gap-2 mt-6 md:mt-10 px-4">
            {[...Array(8)].map((_, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scaleY: 0 }}
                animate={{ 
                  opacity: loadingProgress > (i * 12.5) ? [0.4, 1, 0.4] : 0.2,
                  scaleY: loadingProgress > (i * 12.5) ? 1 : 0.3,
                }}
                transition={{ 
                  delay: i * 0.15,
                  opacity: {
                    duration: 2,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }
                }}
                className="h-2 bg-gradient-to-t from-cyan-500/60 via-blue-500/40 to-transparent origin-bottom rounded-sm"
              />
            ))}
          </div>

          {/* System indicators with glassmorphic badges */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.5 }}
            className="flex flex-wrap justify-center gap-2 sm:gap-4 text-xs text-gray-500 font-mono mt-6 md:mt-8 px-4"
          >
            <motion.div 
              className="flex items-center gap-2 px-3 py-2 rounded-full bg-white/5 backdrop-blur-sm border border-white/10"
              whileHover={{ scale: 1.05 }}
            >
              <motion.div 
                className={`w-2 h-2 rounded-full ${loadingProgress > 20 ? 'bg-cyan-400' : 'bg-gray-700'}`}
                animate={loadingProgress > 20 ? { 
                  boxShadow: ['0 0 0px rgba(6, 182, 212, 0)', '0 0 10px rgba(6, 182, 212, 0.8)', '0 0 0px rgba(6, 182, 212, 0)']
                } : {}}
                transition={{ duration: 2, repeat: Infinity }}
              />
              <span>AI</span>
            </motion.div>
            <motion.div 
              className="flex items-center gap-2 px-3 py-2 rounded-full bg-white/5 backdrop-blur-sm border border-white/10"
              whileHover={{ scale: 1.05 }}
            >
              <motion.div 
                className={`w-2 h-2 rounded-full ${loadingProgress > 40 ? 'bg-blue-400' : 'bg-gray-700'}`}
                animate={loadingProgress > 40 ? { 
                  boxShadow: ['0 0 0px rgba(59, 130, 246, 0)', '0 0 10px rgba(59, 130, 246, 0.8)', '0 0 0px rgba(59, 130, 246, 0)']
                } : {}}
                transition={{ duration: 2, repeat: Infinity, delay: 0.3 }}
              />
              <span>DNA</span>
            </motion.div>
            <motion.div 
              className="flex items-center gap-2 px-3 py-2 rounded-full bg-white/5 backdrop-blur-sm border border-white/10"
              whileHover={{ scale: 1.05 }}
            >
              <motion.div 
                className={`w-2 h-2 rounded-full ${loadingProgress > 60 ? 'bg-teal-400' : 'bg-gray-700'}`}
                animate={loadingProgress > 60 ? { 
                  boxShadow: ['0 0 0px rgba(20, 184, 166, 0)', '0 0 10px rgba(20, 184, 166, 0.8)', '0 0 0px rgba(20, 184, 166, 0)']
                } : {}}
                transition={{ duration: 2, repeat: Infinity, delay: 0.6 }}
              />
              <span>NET</span>
            </motion.div>
            <motion.div 
              className="flex items-center gap-2 px-3 py-2 rounded-full bg-white/5 backdrop-blur-sm border border-white/10"
              whileHover={{ scale: 1.05 }}
            >
              <motion.div 
                className={`w-2 h-2 rounded-full ${loadingProgress > 80 ? 'bg-cyan-400' : 'bg-gray-700'}`}
                animate={loadingProgress > 80 ? { 
                  boxShadow: ['0 0 0px rgba(6, 182, 212, 0)', '0 0 10px rgba(6, 182, 212, 0.8)', '0 0 0px rgba(6, 182, 212, 0)']
                } : {}}
                transition={{ duration: 2, repeat: Infinity, delay: 0.9 }}
              />
              <span>SYS</span>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>

      {/* Skip Button */}
      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.6 }}
        whileHover={{ opacity: 1, scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        transition={{ delay: 1.5 }}
        onClick={onComplete}
        className="fixed bottom-8 right-8 px-6 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full text-sm text-gray-400 hover:text-white backdrop-blur-sm transition-colors"
      >
        Skip
      </motion.button>

      <style dangerouslySetInnerHTML={{__html: `
        @keyframes scanlines {
          0% { transform: translateY(0); }
          100% { transform: translateY(4px); }
        }
        
        .shimmer {
          animation: shimmer 2s infinite;
        }
        
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }

        .bg-gradient-radial {
          background: radial-gradient(circle at center, var(--tw-gradient-stops));
        }
      `}} />
    </motion.div>
  );
}

// Default export for lazy loading to prevent Three.js duplication
export default SplashScreen;