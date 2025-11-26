import { motion } from 'motion/react';
import { Network, Users, TrendingUp, Activity } from 'lucide-react';
import { ImageWithFallback } from '../figma/ImageWithFallback';
import { ComponentControls } from '../ComponentControls';
import { useState } from 'react';

const networks = [
  {
    name: 'Regenerative Finance Network',
    members: 2345,
    activity: 'Very Active',
    description: 'Exploring new models of cooperative economics',
    image: 'https://images.unsplash.com/photo-1579227114496-27346f474519?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=800&q=80',
  },
  {
    name: 'Community Organizers Guild',
    members: 1876,
    activity: 'Active',
    description: 'Best practices for building strong communities',
    image: 'https://images.unsplash.com/photo-1761435739748-879d2ecf0c70?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=800&q=80',
  },
  {
    name: 'AI Governance Collective',
    members: 892,
    activity: 'Active',
    description: 'Ethical AI implementation in communities',
    image: 'https://images.unsplash.com/photo-1762279388957-c6ed514d3353?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=800&q=80',
  },
];

export function NetworksPage() {
  const [hiddenComponents, setHiddenComponents] = useState<Set<string>>(new Set());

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
          <Network className="text-purple-400" size={24} />
          <span className="text-xs uppercase tracking-wider text-gray-500">Communities</span>
        </div>
        <h1 className="text-4xl md:text-5xl mb-4">Networks</h1>
        <p className="text-gray-400 text-lg">Join groups and build stronger communities</p>
      </motion.div>

      {!hiddenComponents.has('networks') && (
        <div className="relative">
          <div className="absolute top-0 right-0">
            <ComponentControls 
              onHide={() => setHiddenComponents(prev => new Set(prev).add('networks'))}
            />
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {networks.map((network, index) => (
              <motion.div
                key={network.name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + index * 0.1 }}
                whileHover={{ scale: 1.03, y: -5 }}
                className="glass-card interactive-card hover:border-purple-500/30 hover-lift"
              >
                <div className="relative h-48">
                  <ImageWithFallback 
                    src={network.image}
                    alt={network.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4">
                    <h3 className="text-xl mb-2">{network.name}</h3>
                  </div>
                </div>
                <div className="card-padding">
                  <p className="text-sm text-gray-400 mb-4">{network.description}</p>
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-gray-500">
                      <Users size={16} />
                      {network.members.toLocaleString()} members
                    </span>
                    <span className="stat-badge bg-purple-500/20 text-purple-400">
                      {network.activity}
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}