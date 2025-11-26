import { motion } from 'motion/react';
import { Sparkles } from 'lucide-react';

export function VisionCard() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="section-spacing glass-card card-padding-lg relative"
    >
      <motion.div
        animate={{
          opacity: [0.3, 0.5, 0.3],
          scale: [1, 1.1, 1],
        }}
        transition={{
          duration: 5,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-br from-blue-500/20 via-purple-500/20 to-pink-500/20 rounded-full blur-[150px]"
      />
      
      <div className="relative z-10">
        <div className="flex items-center gap-2 mb-6">
          <motion.div
            animate={{ rotate: [0, 360] }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          >
            <Sparkles className="text-blue-400" size={20} />
          </motion.div>
          <span className="text-blue-400 text-xs uppercase tracking-wider">The Vision</span>
        </div>
        
        <p className="text-2xl md:text-3xl text-gray-200 mb-6 leading-relaxed">
          "We're not just building a company — we're building a <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">cooperation model</span> that any community can use to regenerate itself."
        </p>
        
        <p className="text-gray-400 leading-relaxed text-base max-w-4xl">
          Blue Voice Enterprises (BVE) exists to catalyze a new economic framework — <span className="text-white">Sovereign-AI powered community economies</span> that are local, regenerative, and collectively owned. Our mission is to empower people to organize prosperity from the ground up — using technology that is sovereign, transparent, and community-first.
        </p>
      </div>
    </motion.div>
  );
}