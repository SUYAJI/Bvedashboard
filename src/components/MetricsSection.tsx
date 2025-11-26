import { motion } from 'motion/react';
import { TrendingUp, Users, DollarSign, Zap, GraduationCap, ArrowUpRight } from 'lucide-react';
import { CircularProgress } from './CircularProgress';
import { EconomicChart } from './EconomicChart';

interface MetricsSectionProps {
  onNavigate?: (view: string) => void;
}

export function MetricsSection({ onNavigate }: MetricsSectionProps) {
  const metrics = [
    {
      label: 'Economic Circulation',
      value: '$32,736',
      subtext: 'per pod / quarter',
      trend: '+24%',
      icon: DollarSign,
      color: 'emerald',
    },
    {
      label: 'Active Cooperations',
      value: '12',
      subtext: 'communities engaged',
      trend: '+3',
      icon: Users,
      color: 'blue',
    },
    {
      label: 'Trained Orchestrators',
      value: '48',
      subtext: 'certified members',
      trend: '+12',
      icon: GraduationCap,
      color: 'purple',
    },
    {
      label: 'AI Operations',
      value: '1,247',
      subtext: 'automated tasks',
      trend: '+156%',
      icon: Zap,
      color: 'cyan',
    },
  ];

  return (
    <>
      <motion.div
        initial={{ opacity: 0, x: -30 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.8 }}
        className="glass-card card-padding-lg relative"
      >
        {/* Gradient background */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-blue-500/20 via-purple-500/20 to-pink-500/20 rounded-full blur-[120px]" />
        
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-8">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="text-blue-400" size={20} />
                <span className="text-xs uppercase tracking-wider text-gray-500">Community Growth</span>
              </div>
              <h3 className="text-2xl">Economic Impact</h3>
            </div>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => onNavigate?.('economics')}
              className="flex items-center gap-2 glass-button rounded-full px-4 py-2 text-sm"
            >
              View Details
              <ArrowUpRight size={16} />
            </motion.button>
          </div>

          <EconomicChart />

          <div className="grid grid-cols-2 gap-6 mt-8">
            {metrics.slice(0, 2).map((metric, index) => (
              <motion.div
                key={metric.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1 + index * 0.1 }}
                className="space-y-2"
              >
                <div className="flex items-center gap-2">
                  <metric.icon size={16} className="text-gray-500" />
                  <span className="text-xs text-gray-500 uppercase tracking-wide">{metric.label}</span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl">{metric.value}</span>
                  <span className="text-blue-400 text-sm">{metric.trend}</span>
                </div>
                <span className="text-xs text-gray-600">{metric.subtext}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: 30 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.9 }}
        className="glass-card card-padding-lg relative"
      >
        {/* Gradient background */}
        <div className="absolute top-0 left-0 w-96 h-96 bg-gradient-to-br from-purple-500/20 via-pink-500/20 to-orange-500/20 rounded-full blur-[120px]" />
        
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-8">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Zap className="text-purple-400" size={20} />
                <span className="text-xs uppercase tracking-wider text-gray-500">System Performance</span>
              </div>
              <h3 className="text-2xl">Cooperation Index</h3>
            </div>
          </div>

          <div className="flex items-center justify-center mb-8">
            <CircularProgress value={87} label="System Health" />
          </div>

          <div className="grid grid-cols-2 gap-6">
            {metrics.slice(2, 4).map((metric, index) => (
              <motion.div
                key={metric.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.1 + index * 0.1 }}
                className="space-y-2"
              >
                <div className="flex items-center gap-2">
                  <metric.icon size={16} className="text-gray-500" />
                  <span className="text-xs text-gray-500 uppercase tracking-wide">{metric.label}</span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl">{metric.value}</span>
                  <span className="text-purple-400 text-sm">{metric.trend}</span>
                </div>
                <span className="text-xs text-gray-600">{metric.subtext}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>
    </>
  );
}