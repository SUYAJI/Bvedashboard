import { motion, AnimatePresence } from 'motion/react';
import { MapPin, Users, TrendingUp, Activity, Zap, Eye, Filter, X, Search } from 'lucide-react';
import { useState, useEffect } from 'react';
import { ComponentControls } from '../ComponentControls';
import { CommunityProfilePage } from './CommunityProfilePage';
import { ImageWithFallback } from '../figma/ImageWithFallback';

const communities = [
  { id: 1, name: 'Restore the Village', location: 'Portland, OR', coordinates: { lat: 45.5152, lng: -122.6784 }, members: 156, pods: 8, status: 'Active', growth: 42, x: 20, y: 30, image: 'https://images.unsplash.com/photo-1625246433906-6cfa33544b31?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjb21tdW5pdHklMjBnYXRoZXJpbmd8ZW58MXx8fHwxNzY0MDg2ODY4fDA&ixlib=rb-4.1.0&q=80&w=1080' },
  { id: 2, name: 'East Side Collective', location: 'Seattle, WA', coordinates: { lat: 47.6062, lng: -122.3321 }, members: 89, pods: 5, status: 'Growing', growth: 28, x: 25, y: 20, image: 'https://images.unsplash.com/photo-1550096141-3220a04128fa?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx1cmJhbiUyMGNvbW11bml0eXxlbnwxfHx8fDE3NjQxMTU5ODl8MA&ixlib=rb-4.1.0&q=80&w=1080' },
  { id: 3, name: 'Bay Area Commons', location: 'San Francisco, CA', coordinates: { lat: 37.7749, lng: -122.4194 }, members: 234, pods: 12, status: 'Active', growth: 56, x: 18, y: 55, image: 'https://images.unsplash.com/photo-1478231996786-62cfbcbc63c2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxuZWlnaGJvcmhvb2QlMjB0b2dldGhlcnxlbnwxfHx8fDE3NjQxMTU5OTJ8MA&ixlib=rb-4.1.0&q=80&w=1080' },
  { id: 4, name: 'Desert Bloom Co-op', location: 'Phoenix, AZ', coordinates: { lat: 33.4484, lng: -112.0740 }, members: 67, pods: 4, status: 'Development', growth: 15, x: 35, y: 65, image: 'https://images.unsplash.com/photo-1649357067195-be0af95b9edc?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjb29wZXJhdGl2ZSUyMGdyb3VwfGVufDF8fHx8MTc2NDExNTk5NXww&ixlib=rb-4.1.0&q=80&w=1080' },
  { id: 5, name: 'Mile High Unity', location: 'Denver, CO', coordinates: { lat: 39.7392, lng: -104.9903 }, members: 145, pods: 7, status: 'Active', growth: 38, x: 45, y: 45, image: 'https://images.unsplash.com/photo-1571204829887-3b8d69e4094d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxsb2NhbCUyMGJ1c2luZXNzfGVufDF8fHx8MTc2NDExNTk5OXww&ixlib=rb-4.1.0&q=80&w=1080' },
  { id: 6, name: 'Twin Cities Synergy', location: 'Minneapolis, MN', coordinates: { lat: 44.9778, lng: -93.2650 }, members: 98, pods: 6, status: 'Growing', growth: 31, x: 60, y: 35, image: 'https://images.unsplash.com/photo-1625246433906-6cfa33544b31?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjb21tdW5pdHklMjBnYXRoZXJpbmd8ZW58MXx8fHwxNzY0MDg2ODY4fDA&ixlib=rb-4.1.0&q=80&w=1080' },
  { id: 7, name: 'Great Lakes Alliance', location: 'Chicago, IL', coordinates: { lat: 41.8781, lng: -87.6298 }, members: 187, pods: 9, status: 'Active', growth: 45, x: 65, y: 40, image: 'https://images.unsplash.com/photo-1550096141-3220a04128fa?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx1cmJhbiUyMGNvbW11bml0eXxlbnwxfHx8fDE3NjQxMTU5ODl8MA&ixlib=rb-4.1.0&q=80&w=1080' },
  { id: 8, name: 'Heartland Hub', location: 'Kansas City, MO', coordinates: { lat: 39.0997, lng: -94.5786 }, members: 76, pods: 4, status: 'Development', growth: 22, x: 55, y: 50, image: 'https://images.unsplash.com/photo-1478231996786-62cfbcbc63c2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxuZWlnaGJvcmhvb2QlMjB0b2dldGhlcnxlbnwxfHx8fDE3NjQxMTU5OTJ8MA&ixlib=rb-4.1.0&q=80&w=1080' },
  { id: 9, name: 'Southern Roots', location: 'Austin, TX', coordinates: { lat: 30.2672, lng: -97.7431 }, members: 123, pods: 7, status: 'Growing', growth: 34, x: 50, y: 70, image: 'https://images.unsplash.com/photo-1649357067195-be0af95b9edc?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjb29wZXJhdGl2ZSUyMGdyb3VwfGVufDF8fHx8MTc2NDExNTk5NXww&ixlib=rb-4.1.0&q=80&w=1080' },
  { id: 10, name: 'Atlantic Cooperative', location: 'Boston, MA', coordinates: { lat: 42.3601, lng: -71.0589 }, members: 201, pods: 10, status: 'Active', growth: 52, x: 85, y: 30, image: 'https://images.unsplash.com/photo-1571204829887-3b8d69e4094d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxsb2NhbCUyMGJ1c2luZXNzfGVufDF8fHx8MTc2NDExNTk5OXww&ixlib=rb-4.1.0&q=80&w=1080' },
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

export function CommunitiesPageEnhanced() {
  const [hoveredCommunity, setHoveredCommunity] = useState<number | null>(null);
  const [selectedCommunity, setSelectedCommunity] = useState<number | null>(null);
  const [collapsedComponents, setCollapsedComponents] = useState<Set<string>>(new Set());
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    status: 'all',
    sizeMin: 0,
    sizeMax: 300,
    growthMin: 0,
  });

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

  const toggleFilter = (key: string, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  // Filter communities
  const filteredCommunities = communities.filter(community => {
    if (searchQuery && !community.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !community.location.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    if (filters.status !== 'all' && community.status !== filters.status) {
      return false;
    }
    if (community.members < filters.sizeMin || community.members > filters.sizeMax) {
      return false;
    }
    if (community.growth < filters.growthMin) {
      return false;
    }
    return true;
  });

  // Show community profile if selected
  if (selectedCommunity) {
    return (
      <CommunityProfilePage
        communityId={selectedCommunity}
        onBack={() => setSelectedCommunity(null)}
      />
    );
  }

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
            { label: 'Active Communities', value: filteredCommunities.length.toString(), icon: Users, color: 'emerald' },
            { label: 'Total Members', value: filteredCommunities.reduce((sum, c) => sum + c.members, 0).toLocaleString(), icon: Users, color: 'blue' },
            { label: 'Active Pods', value: filteredCommunities.reduce((sum, c) => sum + c.pods, 0).toString(), icon: Activity, color: 'purple' },
            { label: 'Avg Growth', value: `+${Math.round(filteredCommunities.reduce((sum, c) => sum + c.growth, 0) / filteredCommunities.length)}%`, icon: TrendingUp, color: 'cyan' },
          ].map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + index * 0.05 }}
              className="metric-card"
            >
              {index === 0 && (
                <div className="absolute top-3 right-3">
                  <ComponentControls 
                    onHide={() => handleToggleCollapse('stats')}
                  />
                </div>
              )}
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

      {/* Search and Filter Bar */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass-card card-padding section-spacing"
      >
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500" size={20} />
            <input
              type="text"
              placeholder="Search communities..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:border-cyan-500/50 focus:outline-none transition-colors"
            />
          </div>

          {/* Filter Toggle */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`glass-button px-6 py-3 rounded-xl flex items-center gap-2 transition-all ${
              showFilters ? 'bg-cyan-500/20 border-cyan-500/30' : ''
            }`}
          >
            <Filter size={20} />
            Filters
            {(filters.status !== 'all' || filters.sizeMin > 0 || filters.sizeMax < 300 || filters.growthMin > 0) && (
              <span className="w-2 h-2 bg-cyan-400 rounded-full" />
            )}
          </button>
        </div>

        {/* Filter Panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 pt-4 border-t border-white/10"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Status Filter */}
                <div>
                  <label className="text-sm text-gray-400 block mb-2">Status</label>
                  <select
                    value={filters.status}
                    onChange={(e) => toggleFilter('status', e.target.value)}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:border-cyan-500/50 focus:outline-none"
                  >
                    <option value="all">All</option>
                    <option value="Active">Active</option>
                    <option value="Growing">Growing</option>
                    <option value="Development">Development</option>
                  </select>
                </div>

                {/* Size Range */}
                <div>
                  <label className="text-sm text-gray-400 block mb-2">Min Members: {filters.sizeMin}</label>
                  <input
                    type="range"
                    min="0"
                    max="300"
                    value={filters.sizeMin}
                    onChange={(e) => toggleFilter('sizeMin', parseInt(e.target.value))}
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="text-sm text-gray-400 block mb-2">Max Members: {filters.sizeMax}</label>
                  <input
                    type="range"
                    min="0"
                    max="300"
                    value={filters.sizeMax}
                    onChange={(e) => toggleFilter('sizeMax', parseInt(e.target.value))}
                    className="w-full"
                  />
                </div>

                {/* Growth Filter */}
                <div>
                  <label className="text-sm text-gray-400 block mb-2">Min Growth: {filters.growthMin}%</label>
                  <input
                    type="range"
                    min="0"
                    max="60"
                    value={filters.growthMin}
                    onChange={(e) => toggleFilter('growthMin', parseInt(e.target.value))}
                    className="w-full"
                  />
                </div>
              </div>

              {/* Clear Filters */}
              <button
                onClick={() => {
                  setFilters({ status: 'all', sizeMin: 0, sizeMax: 300, growthMin: 0 });
                  setSearchQuery('');
                }}
                className="mt-4 text-sm text-gray-400 hover:text-cyan-400 transition-colors flex items-center gap-2"
              >
                <X size={16} />
                Clear all filters
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Live Network Map Visualization */}
      {!collapsedComponents.has('network') ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
          className="glass-card card-padding-lg section-spacing relative"
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-3xl flex items-center gap-2">
              <Zap className="text-emerald-400" size={24} />
              Live Network Map
            </h3>
            <ComponentControls 
              onHide={() => handleToggleCollapse('network')}
            />
          </div>
          
          <div className="relative h-[600px] map-grid-bg rounded-xl overflow-hidden">
            {/* Stylized US Map Background */}
            <svg className="absolute inset-0 w-full h-full opacity-10" viewBox="0 0 1000 600" preserveAspectRatio="none">
              {/* Simplified US outline */}
              <path
                d="M 50 250 L 100 200 L 150 180 L 250 150 L 350 140 L 450 150 L 550 160 L 650 170 L 750 180 L 850 200 L 900 250 L 920 300 L 900 400 L 850 450 L 800 480 L 700 500 L 600 510 L 500 515 L 400 510 L 300 500 L 200 480 L 150 450 L 100 400 L 80 350 Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
                className="text-cyan-500/30"
              />
            </svg>

            {/* Grid overlay */}
            <div className="absolute inset-0" style={{
              backgroundImage: `
                linear-gradient(to right, rgba(6, 182, 212, 0.05) 1px, transparent 1px),
                linear-gradient(to bottom, rgba(6, 182, 212, 0.05) 1px, transparent 1px)
              `,
              backgroundSize: '50px 50px'
            }} />

            {/* Connections between communities */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              {connections.map((connection, index) => {
                const fromCommunity = filteredCommunities.find(c => c.id === connection.from);
                const toCommunity = filteredCommunities.find(c => c.id === connection.to);
                
                if (!fromCommunity || !toCommunity) return null;

                return (
                  <motion.line
                    key={index}
                    x1={`${fromCommunity.x}%`}
                    y1={`${fromCommunity.y}%`}
                    x2={`${toCommunity.x}%`}
                    y2={`${toCommunity.y}%`}
                    stroke="url(#connectionGradient)"
                    strokeWidth="2"
                    strokeOpacity={connection.strength * 0.5}
                    strokeDasharray="5,5"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 2, delay: 0.5 + index * 0.1 }}
                  />
                );
              })}
              
              {/* Gradient definition for connections */}
              <defs>
                <linearGradient id="connectionGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.6" />
                  <stop offset="50%" stopColor="#10b981" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.6" />
                </linearGradient>
              </defs>
            </svg>

            {/* Community nodes */}
            {filteredCommunities.map((community, index) => (
              <motion.div
                key={community.id}
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 + index * 0.1, type: 'spring' }}
                whileHover={{ scale: 1.2, zIndex: 50 }}
                onClick={() => setSelectedCommunity(community.id)}
                onMouseEnter={() => setHoveredCommunity(community.id)}
                onMouseLeave={() => setHoveredCommunity(null)}
                className="absolute cursor-pointer group"
                style={{
                  left: `${community.x}%`,
                  top: `${community.y}%`,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                {/* Glow effect */}
                <div className={`absolute inset-0 rounded-full blur-xl transition-all duration-300 ${
                  community.status === 'Active' ? 'bg-emerald-500/40' :
                  community.status === 'Growing' ? 'bg-blue-500/40' : 'bg-purple-500/40'
                } ${hoveredCommunity === community.id ? 'scale-150' : 'scale-100'}`} />

                {/* Node circle */}
                <div className={`relative w-8 h-8 rounded-full border-2 transition-all duration-300 ${
                  community.status === 'Active' ? 'bg-emerald-500/80 border-emerald-400' :
                  community.status === 'Growing' ? 'bg-blue-500/80 border-blue-400' :
                  'bg-purple-500/80 border-purple-400'
                } ${hoveredCommunity === community.id ? 'w-10 h-10' : ''}`}>
                  {/* Pulse animation */}
                  {community.status === 'Active' && (
                    <motion.div
                      className="absolute inset-0 rounded-full border-2 border-emerald-400"
                      animate={{
                        scale: [1, 2, 2],
                        opacity: [0.6, 0, 0],
                      }}
                      transition={{
                        duration: 2,
                        repeat: Infinity,
                        repeatDelay: 0.5,
                      }}
                    />
                  )}
                </div>

                {/* Hover tooltip */}
                <AnimatePresence>
                  {hoveredCommunity === community.id && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="absolute top-full mt-2 left-1/2 transform -translate-x-1/2 pointer-events-none z-50"
                    >
                      <div className="glass-card p-3 whitespace-nowrap">
                        <p className="text-sm mb-1">{community.name}</p>
                        <p className="text-xs text-gray-400 flex items-center gap-1">
                          <MapPin size={12} />
                          {community.location}
                        </p>
                        <div className="flex gap-3 mt-2 text-xs">
                          <span className="text-gray-400">{community.members} members</span>
                          <span className="text-emerald-400">+{community.growth}%</span>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}

            {/* Map Legend */}
            <div className="absolute bottom-4 left-4 glass-card p-4 z-10">
              <div className="text-sm space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-emerald-500 border border-emerald-400" />
                  <span className="text-gray-300">Active ({filteredCommunities.filter(c => c.status === 'Active').length})</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-blue-500 border border-blue-400" />
                  <span className="text-gray-300">Growing ({filteredCommunities.filter(c => c.status === 'Growing').length})</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-purple-500 border border-purple-400" />
                  <span className="text-gray-300">Development ({filteredCommunities.filter(c => c.status === 'Development').length})</span>
                </div>
              </div>
            </div>

            {/* Map Info */}
            <div className="absolute top-4 right-4 glass-card p-3 text-xs text-gray-400">
              <p>Click any node to view details</p>
            </div>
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
          {filteredCommunities.length === 0 ? (
            <div className="glass-card card-padding-lg text-center text-gray-400">
              No communities match your filters
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredCommunities.map((community, index) => (
                <motion.div
                  key={community.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 + index * 0.05 }}
                  whileHover={{ scale: 1.02, y: -5 }}
                  onClick={() => setSelectedCommunity(community.id)}
                  className="bg-white/5 backdrop-blur-xl rounded-3xl overflow-hidden border border-white/10 hover:border-emerald-500/30 transition-all cursor-pointer"
                >
                  {/* Community Image */}
                  <div className="relative h-48 overflow-hidden">
                    <ImageWithFallback 
                      src={community.image}
                      alt={community.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
                    <span className={`absolute top-4 right-4 px-3 py-1 rounded-full text-sm backdrop-blur-xl ${
                      community.status === 'Active' ? 'bg-emerald-500/30 text-emerald-400 border border-emerald-400/50' :
                      community.status === 'Growing' ? 'bg-blue-500/30 text-blue-400 border border-blue-400/50' :
                      'bg-purple-500/30 text-purple-400 border border-purple-400/50'
                    }`}>
                      {community.status}
                    </span>
                  </div>

                  {/* Community Info */}
                  <div className="p-6">
                    <div className="mb-3">
                      <h3 className="text-xl mb-1">{community.name}</h3>
                      <div className="flex items-center gap-2 text-gray-500 text-base">
                        <MapPin size={16} />
                        <span>{community.location}</span>
                      </div>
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
                  </div>
                </motion.div>
              ))}
            </div>
          )}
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