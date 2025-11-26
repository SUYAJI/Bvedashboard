import { motion } from 'motion/react';
import { Users, UserPlus, MessageCircle, Calendar, TrendingUp, Sparkles, Network, Zap } from 'lucide-react';
import { ImageWithFallback } from '../figma/ImageWithFallback';
import { useState } from 'react';

interface Connection {
  id: string;
  name: string;
  role: string;
  mutual: number;
  online: boolean;
  image: string;
}

const connections: Connection[] = [
  { id: 'sarah-chen', name: 'Sarah Chen', role: 'Community Organizer', mutual: 12, online: true, image: 'https://images.unsplash.com/photo-1581065178026-390bc4e78dad?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjB3b21hbiUyMGFzaWFufGVufDF8fHx8MTc2NDExMzgzMHww&ixlib=rb-4.1.0&q=80&w=1080' },
  { id: 'marcus-johnson', name: 'Marcus Johnson', role: 'Economic Strategist', mutual: 8, online: true, image: 'https://images.unsplash.com/photo-1616804827035-f4aa814c14ac?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjBtYW4lMjBhZnJpY2FuJTIwYW1lcmljYW58ZW58MXx8fHwxNzY0MTEzODMwfDA&ixlib=rb-4.1.0&q=80&w=1080' },
  { id: 'elena-rodriguez', name: 'Elena Rodriguez', role: 'Education Lead', mutual: 15, online: false, image: 'https://images.unsplash.com/photo-1727299781147-c7ab897883a0?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjB3b21hbiUyMGhpc3BhbmljfGVufDF8fHx8MTc2NDExMzgzMHww&ixlib=rb-4.1.0&q=80&w=1080' },
  { id: 'david-park', name: 'David Park', role: 'Tech Coordinator', mutual: 6, online: true, image: 'https://images.unsplash.com/photo-1701980889802-55ff39e2e973?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjBtYW4lMjBhc2lhbnxlbnwxfHx8fDE3NjQxMTM4MzB8MA&ixlib=rb-4.1.0&q=80&w=1080' },
  { id: 'aisha-mohammed', name: 'Aisha Mohammed', role: 'Impact Analyst', mutual: 9, online: false, image: 'https://images.unsplash.com/photo-1668752741330-8adc5cef7485?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjB3b21hbiUyMGFmcmljYW58ZW58MXx8fHwxNzY0MTEzODMxfDA&ixlib=rb-4.1.0&q=80&w=1080' },
  { id: 'james-obrien', name: 'James O\'Brien', role: 'Community Builder', mutual: 11, online: true, image: 'https://images.unsplash.com/photo-1761426822041-c4a801baffc6?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjBtYW4lMjBjYXVjYXNpYW58ZW58MXx8fHwxNzY0MTEzODMxfDA&ixlib=rb-4.1.0&q=80&w=1080' },
];

interface Suggestion {
  name: string;
  role: string;
  mutual: number;
  image: string;
}

const suggestions: Suggestion[] = [
  { name: 'Lisa Wang', role: 'Sustainability Expert', mutual: 5, image: 'https://images.unsplash.com/photo-1762522921456-cdfe882d36c3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjB3b21hbiUyMGJsb25kZXxlbnwxfHx8fDE3NjQxMTM4MzF8MA&ixlib=rb-4.1.0&q=80&w=1080' },
  { name: 'Carlos Martinez', role: 'Finance Director', mutual: 7, image: 'https://images.unsplash.com/photo-1714106981600-99e91eba4707?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjBtYW4lMjBoaXNwYW5pY3xlbnwxfHx8fDE3NjQxMTM4MzJ8MA&ixlib=rb-4.1.0&q=80&w=1080' },
  { name: 'Nina Patel', role: 'Operations Manager', mutual: 4, image: 'https://images.unsplash.com/photo-1710655180941-056bf55fed7f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjB3b21hbiUyMGluZGlhbnxlbnwxfHx8fDE3NjQxMTM4MzJ8MA&ixlib=rb-4.1.0&q=80&w=1080' },
];

interface ConnectionsPageProps {
  onNavigate?: (view: string, userId?: string) => void;
}

export function ConnectionsPage({ onNavigate }: ConnectionsPageProps) {
  const handleViewProfile = (userId: string) => {
    if (onNavigate) {
      onNavigate('public-profile', userId);
    }
  };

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
          <Users className="text-emerald-400" size={24} />
          <span className="text-xs uppercase tracking-wider text-gray-500">Your Network</span>
        </div>
        <h1 className="text-4xl md:text-5xl mb-4">Connections</h1>
        <p className="text-gray-400 text-lg">Build and nurture your community network</p>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 section-spacing">
        {[
          { label: 'Total Connections', value: '156', icon: Users },
          { label: 'Active Today', value: '42', icon: TrendingUp },
          { label: 'New This Week', value: '8', icon: UserPlus },
          { label: 'Messages', value: '23', icon: MessageCircle },
        ].map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + index * 0.05 }}
            className="glass-card-sm card-padding"
          >
            <div className="flex items-center gap-2 mb-2">
              <stat.icon size={16} className="text-emerald-400" />
              <span className="text-xs text-gray-500 uppercase tracking-wide">{stat.label}</span>
            </div>
            <span className="text-3xl">{stat.value}</span>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Connections List */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="xl:col-span-2 glass-card card-padding"
        >
          <h2 className="text-2xl mb-6">Your Connections</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {connections.map((connection, index) => (
              <motion.div
                key={connection.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.4 + index * 0.05 }}
                whileHover={{ scale: 1.03 }}
                onClick={() => handleViewProfile(connection.id)}
                className="glass-card-sm card-padding interactive-card hover:border-emerald-500/30 cursor-pointer"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-white/10">
                        <ImageWithFallback 
                          src={connection.image}
                          alt={connection.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      {connection.online && (
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-400 rounded-full border-2 border-black" />
                      )}
                    </div>
                    <div>
                      <h4 className="text-sm mb-1">{connection.name}</h4>
                      <p className="text-xs text-gray-500">{connection.role}</p>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center justify-between pt-3 border-t border-white/10">
                  <span className="text-xs text-gray-500">{connection.mutual} mutual</span>
                  <div className="flex gap-2">
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={(e) => e.stopPropagation()}
                      className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-emerald-500/20 transition-colors"
                    >
                      <MessageCircle size={14} />
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={(e) => e.stopPropagation()}
                      className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-blue-500/20 transition-colors"
                    >
                      <Calendar size={14} />
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* AI Insights */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="glass-card card-padding border-2 border-purple-500/20"
          >
            <h2 className="text-xl mb-4 flex items-center gap-2">
              <Sparkles size={20} className="text-purple-400" />
              AI Network Insights
            </h2>
            
            <div className="space-y-4">
              {/* Connection Patterns */}
              <div>
                <h4 className="text-sm text-gray-400 mb-3">Connection Patterns</h4>
                <div className="space-y-2">
                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.5 }}
                    className="flex items-start gap-3 p-3 rounded-lg bg-purple-500/5 border border-purple-500/10"
                  >
                    <Network size={16} className="text-purple-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs mb-1 text-purple-300">Strong Community Focus</p>
                      <p className="text-xs text-gray-400">67% of your connections are community builders and organizers</p>
                    </div>
                  </motion.div>
                  
                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.6 }}
                    className="flex items-start gap-3 p-3 rounded-lg bg-cyan-500/5 border border-cyan-500/10"
                  >
                    <Zap size={16} className="text-cyan-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs mb-1 text-cyan-300">Regenerative Economics Hub</p>
                      <p className="text-xs text-gray-400">Your network forms a strong node for economic innovation</p>
                    </div>
                  </motion.div>
                </div>
              </div>

              {/* Shared Value Potential */}
              <div>
                <h4 className="text-sm text-gray-400 mb-3">Shared Value Opportunities</h4>
                <div className="space-y-2">
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.7 }}
                    className="p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/10"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-emerald-300">Pod Network Expansion</span>
                      <span className="text-xs text-emerald-400">High</span>
                    </div>
                    <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: '85%' }}
                        transition={{ delay: 0.8, duration: 1 }}
                        className="h-full bg-emerald-500"
                      />
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.8 }}
                    className="p-3 rounded-lg bg-blue-500/5 border border-blue-500/10"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-blue-300">Knowledge Sharing</span>
                      <span className="text-xs text-blue-400">Medium</span>
                    </div>
                    <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: '65%' }}
                        transition={{ delay: 0.9, duration: 1 }}
                        className="h-full bg-blue-500"
                      />
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.9 }}
                    className="p-3 rounded-lg bg-yellow-500/5 border border-yellow-500/10"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-yellow-300">Resource Pooling</span>
                      <span className="text-xs text-yellow-400">Growing</span>
                    </div>
                    <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: '70%' }}
                        transition={{ delay: 1, duration: 1 }}
                        className="h-full bg-yellow-500"
                      />
                    </div>
                  </motion.div>
                </div>
              </div>

              {/* Network Health */}
              <div className="pt-4 border-t border-white/10">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-400">Network Health</span>
                  <span className="text-sm text-emerald-400">Thriving</span>
                </div>
                <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: '92%' }}
                    transition={{ delay: 1.1, duration: 1 }}
                    className="h-full bg-gradient-to-r from-emerald-500 to-cyan-500"
                  />
                </div>
              </div>
            </div>
          </motion.div>

          {/* Suggestions */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 }}
            className="glass-card card-padding"
          >
            <h2 className="text-xl mb-6">Suggested Connections</h2>
            
            <div className="space-y-4">
              {suggestions.map((suggestion, index) => (
                <motion.div
                  key={suggestion.name}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 + index * 0.1 }}
                  className="glass-card-sm card-padding"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-white/10">
                      <ImageWithFallback 
                        src={suggestion.image}
                        alt={suggestion.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <h4 className="text-sm mb-1">{suggestion.name}</h4>
                      <p className="text-xs text-gray-500">{suggestion.role}</p>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 mb-3">{suggestion.mutual} mutual connections</p>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full py-2 bg-gradient-to-r from-emerald-500 to-blue-500 rounded-xl text-sm"
                  >
                    Connect
                  </motion.button>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}