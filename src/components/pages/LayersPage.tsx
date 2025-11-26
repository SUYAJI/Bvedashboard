import { motion } from 'motion/react';
import { Home, GraduationCap, DollarSign, Network, ArrowRight, Users, TrendingUp } from 'lucide-react';

const layerData = [
  {
    id: 'cedc',
    name: 'CEDC',
    fullName: 'Community Economic Development Cooperation',
    function: 'Restore',
    description: 'Builds local community trusts that govern land, housing, food, and enterprise regeneration.',
    icon: Home,
    color: 'emerald',
    initiatives: [
      { name: 'Community Land Trusts', status: 'Active', progress: 85 },
      { name: 'Housing Cooperatives', status: 'Growing', progress: 72 },
      { name: 'Food Systems', status: 'Active', progress: 68 },
      { name: 'Local Enterprise', status: 'Development', progress: 45 },
    ],
    metrics: {
      communities: 12,
      assets: '$2.4M',
      members: 245,
    },
  },
  {
    id: 'academy',
    name: 'Orchestrator Academy',
    fullName: 'Orchestrator Academy',
    function: 'Train',
    description: 'Develops Community Ecosystem Orchestrators — people trained to manage cooperation systems using AI dashboards.',
    icon: GraduationCap,
    color: 'blue',
    initiatives: [
      { name: 'Core Curriculum', status: 'Active', progress: 90 },
      { name: 'AI Dashboard Training', status: 'Active', progress: 78 },
      { name: 'Cooperative Finance', status: 'Growing', progress: 65 },
      { name: 'Community Leadership', status: 'Active', progress: 82 },
    ],
    metrics: {
      communities: 8,
      assets: '48 Trained',
      members: 156,
    },
  },
  {
    id: 'fund',
    name: 'Cooperation Fund',
    fullName: 'Cooperation Fund',
    function: 'Reinvest',
    description: 'Channels revenue into community commons, operational support, and reinvestment for new cooperations.',
    icon: DollarSign,
    color: 'purple',
    initiatives: [
      { name: 'Community Commons', status: 'Active', progress: 88 },
      { name: 'Operational Support', status: 'Active', progress: 92 },
      { name: 'New Cooperations', status: 'Growing', progress: 58 },
      { name: 'Impact Investment', status: 'Development', progress: 42 },
    ],
    metrics: {
      communities: 15,
      assets: '$3.8M',
      members: 312,
    },
  },
  {
    id: 'cacoon',
    name: 'CACOON',
    fullName: 'Creative Action Centers of Online & Open-source Networks',
    function: 'Power',
    description: 'The sovereign-AI platform that provides the digital architecture for Personal Digital Assistants (PDAs), token systems, and dashboards.',
    icon: Network,
    color: 'cyan',
    initiatives: [
      { name: 'PDA Infrastructure', status: 'Development', progress: 55 },
      { name: 'Token Systems', status: 'Development', progress: 48 },
      { name: 'AI Dashboards', status: 'Active', progress: 72 },
      { name: 'Open Source Tools', status: 'Growing', progress: 62 },
    ],
    metrics: {
      communities: 20,
      assets: '1,247 Ops',
      members: 420,
    },
  },
];

const colorMap: Record<string, { bg: string; text: string; border: string; from: string; to: string }> = {
  emerald: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/30', from: 'from-emerald-500', to: 'to-emerald-700' },
  blue: { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/30', from: 'from-blue-500', to: 'to-blue-700' },
  purple: { bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'border-purple-500/30', from: 'from-purple-500', to: 'to-purple-700' },
  cyan: { bg: 'bg-cyan-500/10', text: 'text-cyan-400', border: 'border-cyan-500/30', from: 'from-cyan-500', to: 'to-cyan-700' },
};

export function LayersPage() {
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
        <h1 className="text-4xl md:text-5xl mb-4">Ecosystem Layers</h1>
        <p className="text-gray-400 text-lg">The multi-layer cooperation framework powering regenerative communities</p>
      </motion.div>

      {/* Connection Flow Visualization */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.2 }}
        className="mb-8 bg-[#151515] rounded-2xl p-6 border border-gray-800 overflow-x-auto"
      >
        <h3 className="text-lg mb-4">Layer Integration Flow</h3>
        <div className="flex items-center justify-between gap-4 min-w-[600px]">
          {layerData.map((layer, index) => {
            const colors = colorMap[layer.color];
            return (
              <div key={layer.id} className="flex items-center">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.3 + index * 0.1 }}
                  className="flex flex-col items-center"
                >
                  <div className={`w-16 h-16 ${colors.bg} rounded-xl flex items-center justify-center ${colors.text} mb-2`}>
                    <layer.icon size={28} />
                  </div>
                  <span className="text-xs text-center">{layer.name}</span>
                  <span className={`text-xs ${colors.text}`}>{layer.function}</span>
                </motion.div>
                {index < layerData.length - 1 && (
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ delay: 0.5 + index * 0.1 }}
                    className="mx-4"
                  >
                    <ArrowRight className="text-gray-600" size={24} />
                  </motion.div>
                )}
              </div>
            );
          })}
        </div>
      </motion.div>

      {/* Detailed Layer Cards */}
      <div className="space-y-6">
        {layerData.map((layer, index) => {
          const colors = colorMap[layer.color];
          return (
            <motion.div
              key={layer.id}
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 + index * 0.1 }}
              className={`bg-[#151515] rounded-2xl p-6 border ${colors.border} relative overflow-hidden group`}
            >
              <motion.div
                className={`absolute top-0 right-0 w-64 h-64 ${colors.bg} rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity`}
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 4, repeat: Infinity }}
              />

              <div className="relative z-10">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-6">
                  <div className="flex items-start gap-4">
                    <div className={`w-16 h-16 bg-gradient-to-br ${colors.from} ${colors.to} rounded-xl flex items-center justify-center flex-shrink-0`}>
                      <layer.icon size={28} className="text-white" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h2 className="text-2xl">{layer.name}</h2>
                        <span className={`px-3 py-1 ${colors.bg} ${colors.text} rounded-full text-xs`}>
                          {layer.function}
                        </span>
                      </div>
                      <p className="text-gray-500 text-sm">{layer.fullName}</p>
                      <p className="text-gray-400 mt-2">{layer.description}</p>
                    </div>
                  </div>

                  <div className="flex gap-6">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Users size={16} className="text-gray-500" />
                        <span className="text-xs text-gray-500">Communities</span>
                      </div>
                      <span className="text-xl">{layer.metrics.communities}</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <TrendingUp size={16} className="text-gray-500" />
                        <span className="text-xs text-gray-500">Impact</span>
                      </div>
                      <span className="text-xl">{layer.metrics.assets}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {layer.initiatives.map((initiative, idx) => (
                    <motion.div
                      key={initiative.name}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.6 + index * 0.1 + idx * 0.05 }}
                      className="bg-white/5 rounded-xl p-4"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm">{initiative.name}</span>
                        <span className={`text-xs ${colors.text}`}>{initiative.status}</span>
                      </div>
                      <div className="w-full bg-gray-800 rounded-full h-2 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${initiative.progress}%` }}
                          transition={{ delay: 0.8 + index * 0.1 + idx * 0.05, duration: 1 }}
                          className={`h-full bg-gradient-to-r ${colors.from} ${colors.to}`}
                        />
                      </div>
                      <span className="text-xs text-gray-500 mt-1 block">{initiative.progress}% Complete</span>
                    </motion.div>
                  ))}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}