import { motion } from 'motion/react';
import { MapPin, Users, TrendingUp, Activity, Zap, Eye } from 'lucide-react';
import { useState } from 'react';
import { ComponentControls } from '../ComponentControls';

const communities = [
  { id: 1, name: 'Restore the Village', location: 'Portland, OR', members: 156, pods: 8, status: 'Active', growth: 42, x: 20, y: 30 },
  { id: 2, name: 'East Side Collective', location: 'Seattle, WA', members: 89, pods: 5, status: 'Growing', growth: 28, x: 25, y: 20 },
  { id: 3, name: 'Bay Area Commons', location: 'San Francisco, CA', members: 234, pods: 12, status: 'Active', growth: 56, x: 18, y: 55 },
  { id: 4, name: 'Desert Bloom Co-op', location: 'Phoenix, AZ', members: 67, pods: 4, status: 'Development', growth: 15, x: 35, y: 65 },
  { id: 5, name: 'Mile High Unity', location: 'Denver, CO', members: 145, pods: 7, status: 'Active', growth: 38, x: 45, y: 45 },
  { id: 6, name: 'Twin Cities Synergy', location: 'Minneapolis, MN', members: 98, pods: 6, status: 'Growing', growth: 31, x: 60, y: 35 },
  { id: 7, name: 'Great Lakes Alliance', location: 'Chicago, IL', members: 187, pods: 9, status: 'Active', growth: 45, x: 65, y: 40 },
  { id: 8, name: 'Heartland Hub', location: 'Kansas City, MO', members: 76, pods: 4, status: 'Development', growth: 22, x: 55, y: 50 },
  { id: 9, name: 'Southern Roots', location: 'Austin, TX', members: 123, pods: 7, status: 'Growing', growth: 34, x: 50, y: 70 },
  { id: 10, name: 'Atlantic Cooperative', location: 'Boston, MA', members: 201, pods: 10, status: 'Active', growth: 52, x: 85, y: 30 },
];

const connections = [
  { from: 1, to: 2, strength: 0.8 },
  { from: 1, to: 3, strength: 0.6 },
  { from: 2, to: 6, strength: 0.7 },
  { from: 3, to: 4, strength: 0.5 },
  { from: 5, to: 6, strength: 0.9 },
  { from: 5, to: 8, strength: 0.6 },
  { from: 6, to: 7, strength: 0.8 },
  { from: 7, to: 10, strength: 0.7 },
  { from: 8, to: 9, strength: 0.5 },
  { from: 4, to: 9, strength: 0.6 },
];

export function CommunitiesPage() {
  const [hoveredCommunity, setHoveredCommunity] = useState<number | null>(null);
  const [collapsedComponents, setCollapsedComponents] = useState<Set<string>>(new Set());

  const handleToggleCollapse = (componentId: string) => {
    setCollapsedComponents(prev => {
      const newSet = new Set(prev);
      if (newSet.has(componentId)) {
        newSet.delete(componentId);
      } else {
        newSet.add(componentId);
      }
      return newSet;
    });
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
          <Users className="text-cyan-400" size={24} />
          <span className="text-xs uppercase tracking-wider text-gray-500">Network</span>
        </div>
        <h1 className="text-5xl md:text-6xl mb-4 tracking-tight">Community Network</h1>
        <p className="text-gray-400 text-xl leading-relaxed">Interconnected cooperations building local resilience</p>
      </motion.div>

      {/* Stats Overview */}
      {!collapsedComponents.has('stats') ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 section-spacing">
          {[
            { label: 'Active Communities', value: '10', icon: Users, color: 'emerald' },
            { label: 'Total Members', value: '1,376', icon: Users, color: 'blue' },
            { label: 'Active Pods', value: '72', icon: Activity, color: 'purple' },
            { label: 'Avg Growth', value: '+36%', icon: TrendingUp, color: 'cyan' },
          ].map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + index * 0.05 }}
              className="metric-card"
            >
              <div className="absolute top-3 right-3">
                <ComponentControls 
                  onHide={() => handleToggleCollapse('stats')}
                />
              </div>
              <div className="flex items-center gap-2 mb-3">
                <stat.icon size={18} className={`text-${stat.color}-400`} />
                <span className="text-xs text-gray-500 uppercase tracking-wide">{stat.label}</span>
              </div>
              <span className="text-5xl block">{stat.value}</span>
            </motion.div>
          ))}
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          whileHover={{ scale: 1.02 }}
          onClick={() => handleToggleCollapse('stats')}
          className="section-spacing collapsible-header"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Eye size={20} className="text-cyan-400" />
              <span className="text-sm text-gray-400">Network Stats</span>
            </div>
            <span className="text-xs text-gray-500">Click to expand</span>
          </div>
        </motion.div>
      )}

      {/* Network Visualization */}
      {!collapsedComponents.has('network') ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
          className="glass-card card-padding-lg section-spacing relative">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-3xl flex items-center gap-2">
              <Zap className="text-emerald-400" size={24} />
              Live Network Map
            </h3>
            <ComponentControls 
              onHide={() => handleToggleCollapse('network')}
            />
          </div>
          
          <div className="relative h-[500px] bg-black/20 rounded-xl overflow-hidden">
            {/* Connection lines */}
            <svg className="absolute inset-0 w-full h-full">
              {connections.map((conn, index) => {
                const from = communities.find(c => c.id === conn.from);
                const to = communities.find(c => c.id === conn.to);
                if (!from || !to) return null;
                
                return (
                  <motion.line
                    key={`${conn.from}-${conn.to}`}
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: conn.strength * 0.3 }}
                    transition={{ delay: 0.5 + index * 0.1, duration: 1 }}
                    x1={`${from.x}%`}
                    y1={`${from.y}%`}
                    x2={`${to.x}%`}
                    y2={`${to.y}%`}
                    stroke="#10b981"
                    strokeWidth="2"
                    strokeDasharray="5,5"
                  >
                    <animate
                      attributeName="stroke-dashoffset"
                      from="0"
                      to="10"
                      dur="1s"
                      repeatCount="indefinite"
                    />
                  </motion.line>
                );
              })}
            </svg>

            {/* Community nodes */}
            {communities.map((community, index) => (
              <motion.div
                key={community.id}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.6 + index * 0.05, type: "spring" }}
                style={{ left: `${community.x}%`, top: `${community.y}%` }}
                className="absolute transform -translate-x-1/2 -translate-y-1/2"
                onMouseEnter={() => setHoveredCommunity(community.id)}
                onMouseLeave={() => setHoveredCommunity(null)}
              >
                <motion.div
                  whileHover={{ scale: 1.2 }}
                  className={`w-12 h-12 rounded-full bg-gradient-to-br from-emerald-500 to-blue-500 flex items-center justify-center cursor-pointer relative ${
                    community.status === 'Active' ? 'ring-4 ring-emerald-500/30' : ''
                  }`}
                >
                  <Users size={20} className="text-white" />
                  
                  {/* Pulse effect for active communities */}
                  {community.status === 'Active' && (
                    <motion.div
                      animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0, 0.5] }}
                      transition={{ duration: 2, repeat: Infinity }}
                      className="absolute inset-0 rounded-full bg-emerald-500"
                    />
                  )}
                </motion.div>

                {/* Tooltip */}
                {hoveredCommunity === community.id && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="absolute top-full mt-2 left-1/2 transform -translate-x-1/2 bg-black/95 backdrop-blur-xl border border-white/10 rounded-lg p-3 whitespace-nowrap z-10 shadow-xl"
                  >
                    <div className="text-sm mb-1">{community.name}</div>
                    <div className="text-xs text-gray-400 mb-2">{community.location}</div>
                    <div className="flex gap-4 text-xs">
                      <span className="text-gray-500">{community.members} members</span>
                      <span className="text-emerald-400">+{community.growth}%</span>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            ))}
          </div>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          whileHover={{ scale: 1.02 }}
          onClick={() => handleToggleCollapse('network')}
          className="section-spacing collapsible-header"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Eye size={20} className="text-cyan-400" />
              <span className="text-sm text-gray-400">Live Network Map</span>
            </div>
            <span className="text-xs text-gray-500">Click to expand</span>
          </div>
        </motion.div>
      )}

      {/* Community List */}
      {!collapsedComponents.has('list') ? (
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-3xl">Active Communities</h2>
            <ComponentControls 
              onHide={() => handleToggleCollapse('list')}
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {communities.map((community, index) => (
              <motion.div
                key={community.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8 + index * 0.05 }}
                whileHover={{ scale: 1.02, y: -5 }}
                className="bg-white/5 backdrop-blur-xl rounded-3xl p-6 border border-white/10 hover:border-emerald-500/30 transition-all cursor-pointer"
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="text-xl mb-1">{community.name}</h3>
                    <div className="flex items-center gap-2 text-gray-500 text-base">
                      <MapPin size={16} />
                      <span>{community.location}</span>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm ${
                    community.status === 'Active' ? 'bg-emerald-500/20 text-emerald-400' :
                    community.status === 'Growing' ? 'bg-blue-500/20 text-blue-400' :
                    'bg-purple-500/20 text-purple-400'
                  }`}>
                    {community.status}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <span className="text-sm text-gray-500 block mb-1">Members</span>
                    <span className="text-2xl">{community.members}</span>
                  </div>
                  <div>
                    <span className="text-sm text-gray-500 block mb-1">Pods</span>
                    <span className="text-2xl">{community.pods}</span>
                  </div>
                  <div>
                    <span className="text-sm text-gray-500 block mb-1">Growth</span>
                    <span className="text-2xl text-emerald-400">+{community.growth}%</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          whileHover={{ scale: 1.02 }}
          onClick={() => handleToggleCollapse('list')}
          className="p-4 bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 hover:border-cyan-500/30 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Eye size={20} className="text-cyan-400" />
              <span className="text-sm text-gray-400">Active Communities</span>
            </div>
            <span className="text-xs text-gray-500">Click to expand</span>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}