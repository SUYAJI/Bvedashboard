import { motion } from 'motion/react';
import { FolderOpen, Download, FileText, Image, File } from 'lucide-react';

const resources = [
  { name: 'Cooperation Framework Guide', type: 'PDF', size: '2.4 MB', downloads: 156 },
  { name: 'Community Assets Template', type: 'XLSX', size: '1.8 MB', downloads: 89 },
  { name: 'Governance Documentation', type: 'PDF', size: '3.2 MB', downloads: 234 },
  { name: 'Brand Guidelines', type: 'PDF', size: '5.6 MB', downloads: 67 },
  { name: 'Training Materials', type: 'ZIP', size: '12.4 MB', downloads: 178 },
  { name: 'Case Studies Collection', type: 'PDF', size: '8.9 MB', downloads: 145 },
];

export function ResourcesPage() {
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
          <FolderOpen className="text-orange-400" size={24} />
          <span className="text-xs uppercase tracking-wider text-gray-500">Resource Library</span>
        </div>
        <h1 className="text-4xl md:text-5xl mb-4">Resources</h1>
        <p className="text-gray-400 text-lg">Access tools, templates, and materials</p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {resources.map((resource, index) => (
          <motion.div
            key={resource.name}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + index * 0.05 }}
            whileHover={{ scale: 1.03, y: -5 }}
            className="glass-card-sm card-padding interactive-card hover:border-orange-500/30 hover-lift"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-full flex items-center justify-center">
                <FileText size={24} className="text-white" />
              </div>
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center hover:bg-orange-500/20"
              >
                <Download size={18} />
              </motion.button>
            </div>
            <h3 className="text-sm mb-2">{resource.name}</h3>
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>{resource.type} • {resource.size}</span>
              <span>{resource.downloads} downloads</span>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}