import { motion } from 'motion/react';
import { BookOpen, Users, Network, Palette, FolderOpen, Target, ShoppingBag, Focus } from 'lucide-react';

const menuItems = [
  {
    id: 'learn',
    icon: BookOpen,
    label: 'Learn',
    description: 'Courses, workshops, and knowledge',
    color: 'from-blue-500 to-blue-600',
    iconColor: 'text-blue-400',
  },
  {
    id: 'connections',
    icon: Users,
    label: 'Connections',
    description: 'Your community network',
    color: 'from-emerald-500 to-emerald-600',
    iconColor: 'text-emerald-400',
  },
  {
    id: 'networks',
    icon: Network,
    label: 'Networks',
    description: 'Groups and communities',
    color: 'from-purple-500 to-purple-600',
    iconColor: 'text-purple-400',
  },
  {
    id: 'creator',
    icon: Palette,
    label: 'Creator',
    description: 'Create and share content',
    color: 'from-pink-500 to-pink-600',
    iconColor: 'text-pink-400',
  },
  {
    id: 'resources',
    icon: FolderOpen,
    label: 'Resources',
    description: 'Tools and materials',
    color: 'from-orange-500 to-orange-600',
    iconColor: 'text-orange-400',
  },
  {
    id: 'projects',
    icon: Target,
    label: 'Projects',
    description: 'Collaborative initiatives',
    color: 'from-cyan-500 to-cyan-600',
    iconColor: 'text-cyan-400',
  },
  {
    id: 'marketplace',
    icon: ShoppingBag,
    label: 'Marketplace',
    description: 'Buy, sell, and exchange',
    color: 'from-yellow-500 to-yellow-600',
    iconColor: 'text-yellow-400',
  },
  {
    id: 'focus',
    icon: Focus,
    label: 'Focus',
    description: 'Your priorities and goals',
    color: 'from-red-500 to-red-600',
    iconColor: 'text-red-400',
  },
];

interface QuickAccessMenuProps {
  onNavigate: (view: string) => void;
}

export function QuickAccessMenu({ onNavigate }: QuickAccessMenuProps) {
  return (
    <div className="section-spacing">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {menuItems.map((item, index) => (
          <motion.button
            key={item.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + index * 0.05 }}
            whileHover={{ scale: 1.05, y: -5 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onNavigate(item.id)}
            className="glass-card card-padding interactive-card hover-lift text-left group"
          >
            <motion.div
              className={`absolute -top-10 -right-10 w-32 h-32 bg-gradient-to-br ${item.color} rounded-full blur-[60px] opacity-0 group-hover:opacity-30 transition-opacity`}
            />
            
            <div className="relative z-10">
              <div className={`w-12 h-12 bg-gradient-to-br ${item.color} rounded-full flex items-center justify-center mb-4 shadow-lg`}>
                <item.icon size={24} className="text-white" />
              </div>
              
              <h3 className="text-lg mb-1">{item.label}</h3>
              <p className="text-sm text-gray-500">{item.description}</p>
            </div>
          </motion.button>
        ))}
      </div>
    </div>
  );
}