import { motion } from 'motion/react';
import { memo } from 'react';

interface CSSOrbProps {
  size?: number;
}

export const CSSOrb = memo(function CSSOrb({ size = 48 }: CSSOrbProps) {
  const containerSize = `${size}px`;
  
  return (
    <div 
      style={{ width: containerSize, height: containerSize }}
      className="relative flex items-center justify-center"
    >
      {/* Outer glow */}
      <motion.div
        animate={{
          scale: [1, 1.3, 1],
          opacity: [0.4, 0.7, 0.4],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        className="absolute inset-0 rounded-full bg-gradient-to-br from-cyan-400/50 via-blue-400/50 to-teal-400/50 blur-lg"
      />
      
      {/* Main sphere with rotation */}
      <motion.div
        animate={{
          rotate: 360,
        }}
        transition={{
          duration: 20,
          repeat: Infinity,
          ease: "linear"
        }}
        className="absolute inset-0 rounded-full"
      >
        <div className="absolute inset-0 rounded-full bg-gradient-to-br from-cyan-400/60 via-blue-500/50 to-teal-500/60" />
        
        {/* Glass highlight */}
        <div 
          className="absolute inset-0 rounded-full bg-gradient-to-br from-white/30 via-transparent to-transparent"
          style={{ clipPath: 'circle(50% at 30% 30%)' }}
        />
        
        {/* Core pulse */}
        <motion.div
          animate={{
            scale: [1, 1.4, 1],
            opacity: [0.6, 0.9, 0.6],
          }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute inset-[20%] rounded-full bg-white/60 blur-sm"
        />
      </motion.div>
    </div>
  );
});
