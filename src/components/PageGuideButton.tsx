import { motion } from 'motion/react';
import { Info, HelpCircle } from 'lucide-react';

interface PageGuideButtonProps {
  onClick: () => void;
}

export function PageGuideButton({ onClick }: PageGuideButtonProps) {
  return (
    <motion.button
      initial={{ opacity: 0, scale: 0 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.5, type: 'spring', stiffness: 260, damping: 20 }}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      onClick={onClick}
      className="page-guide-trigger fixed bottom-6 right-6 z-30 group"
    >
      {/* Pulsing background glow */}
      <motion.div
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.5, 0.8, 0.5],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        className="absolute inset-0 bg-gradient-to-br from-cyan-400/30 to-blue-500/30 rounded-full blur-xl"
      />
      
      {/* Main button */}
      <div className="relative w-14 h-14 bg-gradient-to-br from-cyan-500/20 to-blue-500/20 backdrop-blur-xl border border-cyan-500/30 rounded-full flex items-center justify-center hover:border-cyan-400/50 transition-all">
        {/* Icon with rotation animation on hover */}
        <motion.div
          animate={{
            rotate: [0, 5, -5, 0],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        >
          <Info className="text-cyan-400" size={24} />
        </motion.div>
      </div>

      {/* Tooltip */}
      <motion.div
        initial={{ opacity: 0, x: 10 }}
        whileHover={{ opacity: 1, x: 0 }}
        className="absolute right-full mr-3 top-1/2 -translate-y-1/2 pointer-events-none"
      >
        <div className="px-3 py-2 bg-black/90 backdrop-blur-xl border border-white/10 rounded-lg whitespace-nowrap">
          <p className="text-xs text-gray-300">Page Guide</p>
        </div>
      </motion.div>
    </motion.button>
  );
}
