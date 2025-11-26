import { motion } from 'motion/react';
import { ImageWithFallback } from './figma/ImageWithFallback';

export function PersonalHeader() {
  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="mb-8 flex items-center justify-between"
    >
      <div className="flex items-center gap-4">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: "spring" }}
          className="relative"
        >
          <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-white/20 shadow-lg">
            <ImageWithFallback 
              src="https://images.squarespace-cdn.com/content/v1/639a360d904c730e008d2549/01f02ec2-68b8-477e-a33c-a22164c56c06/hero-michkael-3.jpg?format=1000w"
              alt="Profile"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-gradient-to-br from-emerald-400 to-emerald-500 rounded-full border-2 border-black" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
        >
          <h1 className="text-3xl md:text-4xl mb-1">
            Welcome back, <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">Michael</span>
          </h1>
          <p className="text-gray-500 text-sm">Here's what's happening in your ecosystem today</p>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.4 }}
        className="hidden md:flex items-center gap-2 px-4 py-2 bg-white/5 backdrop-blur-xl border border-white/10 rounded-full"
      >
        <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
        <span className="text-sm text-gray-400">All systems operational</span>
      </motion.div>
    </motion.div>
  );
}