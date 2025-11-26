import { motion } from 'motion/react';
import { Palette, Plus, Image, FileText, Video, Music } from 'lucide-react';
import { ImageWithFallback } from '../figma/ImageWithFallback';

const tools = [
  { name: 'Create Post', icon: FileText, color: 'from-blue-500 to-blue-600' },
  { name: 'Upload Image', icon: Image, color: 'from-purple-500 to-purple-600' },
  { name: 'Record Video', icon: Video, color: 'from-pink-500 to-pink-600' },
  { name: 'Audio Content', icon: Music, color: 'from-orange-500 to-orange-600' },
];

export function CreatorPage() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-4 md:p-8 max-w-[1600px] mx-auto"
    >
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="flex items-center gap-2 mb-3">
          <Palette className="text-pink-400" size={24} />
          <span className="text-xs uppercase tracking-wider text-gray-500">Creator Studio</span>
        </div>
        <h1 className="text-4xl md:text-5xl mb-4">Create & Share</h1>
        <p className="text-gray-400 text-lg">Share your ideas and inspire the community</p>
      </motion.div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 section-spacing">
        {tools.map((tool, index) => (
          <motion.button
            key={tool.name}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 + index * 0.05 }}
            whileHover={{ scale: 1.05, y: -5 }}
            className="glass-card-sm card-padding interactive-card hover-lift"
          >
            <div className={`w-12 h-12 bg-gradient-to-br ${tool.color} rounded-full flex items-center justify-center mb-4 mx-auto`}>
              <tool.icon size={24} className="text-white" />
            </div>
            <h3 className="text-sm">{tool.name}</h3>
          </motion.button>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="glass-card card-padding-lg text-center"
      >
        <div className="max-w-2xl mx-auto">
          <div className="w-20 h-20 bg-gradient-to-br from-pink-500 to-purple-500 rounded-3xl flex items-center justify-center mb-6 mx-auto">
            <Plus size={40} className="text-white" />
          </div>
          <h2 className="text-3xl mb-4">Start Creating</h2>
          <p className="text-gray-400 mb-8">Choose a format above to begin sharing your content with the community</p>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="px-8 py-3 bg-gradient-to-r from-pink-500 to-purple-500 rounded-full"
          >
            Get Started
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}