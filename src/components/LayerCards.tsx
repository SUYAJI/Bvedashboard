import { motion } from 'motion/react';
import { Home, GraduationCap, DollarSign, Network } from 'lucide-react';

const layers = [
  {
    name: 'CEDC',
    fullName: 'Community Economic Development Cooperation',
    function: 'Restore',
    description: 'Builds local community trusts that govern land, housing, food, and enterprise regeneration.',
    icon: Home,
    color: 'emerald',
    status: 'Active',
    progress: 78,
  },
  {
    name: 'Orchestrator Academy',
    fullName: 'Orchestrator Academy',
    function: 'Train',
    description: 'Develops Community Ecosystem Orchestrators — people trained to manage cooperation systems using AI dashboards.',
    icon: GraduationCap,
    color: 'blue',
    status: 'Growing',
    progress: 65,
  },
  {
    name: 'Cooperation Fund',
    fullName: 'Cooperation Fund',
    function: 'Reinvest',
    description: 'Channels revenue into community commons, operational support, and reinvestment for new cooperations.',
    icon: DollarSign,
    color: 'purple',
    status: 'Active',
    progress: 82,
  },
  {
    name: 'CACOON',
    fullName: 'Creative Action Centers of Online & Open-source Networks',
    function: 'Power',
    description: 'The sovereign-AI platform that provides the digital architecture for Personal Digital Assistants (PDAs), token systems, and dashboards.',
    icon: Network,
    color: 'cyan',
    status: 'Development',
    progress: 45,
  },
];

const colorMap: Record<string, { bg: string; text: string; border: string; glow: string; from: string; to: string }> = {
  emerald: {
    bg: 'bg-emerald-500/10',
    text: 'text-emerald-400',
    border: 'border-emerald-500/30',
    glow: 'shadow-emerald-500/20',
    from: 'from-emerald-500',
    to: 'to-emerald-300',
  },
  blue: {
    bg: 'bg-blue-500/10',
    text: 'text-blue-400',
    border: 'border-blue-500/30',
    glow: 'shadow-blue-500/20',
    from: 'from-blue-500',
    to: 'to-blue-300',
  },
  purple: {
    bg: 'bg-purple-500/10',
    text: 'text-purple-400',
    border: 'border-purple-500/30',
    glow: 'shadow-purple-500/20',
    from: 'from-purple-500',
    to: 'to-purple-300',
  },
  cyan: {
    bg: 'bg-cyan-500/10',
    text: 'text-cyan-400',
    border: 'border-cyan-500/30',
    glow: 'shadow-cyan-500/20',
    from: 'from-cyan-500',
    to: 'to-cyan-300',
  },
};

interface LayerCardsProps {
  onNavigate?: (view: string) => void;
}

export function LayerCards({ onNavigate }: LayerCardsProps) {
  const handleCardClick = (layerName: string) => {
    if (onNavigate) {
      if (layerName === 'Orchestrator Academy') {
        onNavigate('academy');
      } else {
        onNavigate('layers');
      }
    }
  };

  return (
    <>
      {layers.map((layer, index) => {
        const colors = colorMap[layer.color];
        return (
          <motion.div
            key={layer.name}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 + index * 0.1 }}
            whileHover={{ scale: 1.02, y: -5 }}
            onClick={() => handleCardClick(layer.name)}
            className="glass-card card-padding interactive-card hover-lift group"
          >
            <motion.div
              className={`absolute -top-20 -right-20 w-40 h-40 bg-gradient-to-br ${colors.from} ${colors.to} rounded-full blur-[80px] opacity-0 group-hover:opacity-30 transition-opacity`}
              animate={{
                scale: [1, 1.2, 1],
              }}
              transition={{
                duration: 4,
                repeat: Infinity,
              }}
            />

            <div className="relative z-10">
              <div className="flex items-start justify-between mb-4">
                <motion.div
                  whileHover={{ rotate: 360, scale: 1.1 }}
                  transition={{ duration: 0.5 }}
                  className={`w-12 h-12 bg-gradient-to-br ${colors.from} ${colors.to} rounded-full flex items-center justify-center text-white shadow-lg`}
                >
                  <layer.icon size={24} />
                </motion.div>
                
                <span className={`stat-badge ${colors.bg} ${colors.text} border border-white/10`}>
                  {layer.status}
                </span>
              </div>

              <div className="mb-2">
                <span className={`text-xs ${colors.text} uppercase tracking-wider`}>
                  {layer.function}
                </span>
              </div>

              <h3 className="text-xl mb-2">{layer.name}</h3>
              <p className="text-gray-400 text-sm mb-4 leading-relaxed">
                {layer.description}
              </p>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-500">Progress</span>
                  <span className={colors.text}>{layer.progress}%</span>
                </div>
                <div className="w-full bg-white/5 rounded-full h-2 overflow-hidden backdrop-blur-xl">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${layer.progress}%` }}
                    transition={{ delay: 0.8 + index * 0.1, duration: 1, ease: "easeOut" }}
                    className={`h-full bg-gradient-to-r ${colors.from} ${colors.to}`}
                  />
                </div>
              </div>
            </div>
          </motion.div>
        );
      })}
    </>
  );
}