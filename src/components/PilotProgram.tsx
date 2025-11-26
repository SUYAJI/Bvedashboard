import { motion } from 'motion/react';
import { MapPin, Users, TrendingUp, CheckCircle, ArrowUpRight } from 'lucide-react';

interface PilotProgramProps {
  onNavigate?: (view: string) => void;
}

export function PilotProgram({ onNavigate }: PilotProgramProps) {
  const achievements = [
    { label: 'Generates local economic circulation', value: '≈ $32,736 per pod / quarter' },
    { label: 'Trains orchestrators and members', value: 'Cooperative finance education' },
    { label: 'Demonstrates AI-powered governance', value: 'Transparent operations' },
  ];

  const stats = [
    { label: 'Active Pods', value: '8', icon: Users },
    { label: 'Community Members', value: '156', icon: Users },
    { label: 'Growth Rate', value: '+42%', icon: TrendingUp },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 1.2 }}
      className="glass-card card-padding-lg relative"
    >
      {/* Gradient background */}
      <div className="absolute bottom-0 right-0 w-[600px] h-[600px] bg-gradient-to-tl from-emerald-500/20 via-blue-500/20 to-transparent rounded-full blur-[120px]" />
      
      <div className="relative z-10">
        <div className="flex flex-col md:flex-row md:items-start justify-between mb-8 gap-4">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <MapPin className="text-emerald-400" size={20} />
              <span className="text-xs uppercase tracking-wider text-gray-500">Pilot Program</span>
            </div>
            <h3 className="text-3xl md:text-4xl mb-2">Restore the Village</h3>
            <p className="text-gray-500 text-lg">Portland, Oregon</p>
          </div>

          <motion.div
            whileHover={{ scale: 1.05 }}
            className="stat-badge bg-emerald-500/10 border border-emerald-500/30 backdrop-blur-xl text-emerald-400 cursor-pointer gap-2"
          >
            Active Deployment
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
          </motion.div>
        </div>

        <p className="text-gray-400 mb-8 leading-relaxed text-base max-w-3xl">
          Our first pilot demonstrates how <span className="text-white">conversation becomes cooperation</span>. By uniting residents, nonprofits, and innovators, we are testing a replicable model that can be deployed across neighborhoods, cities, and nations.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 section-spacing">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 1.3 + index * 0.1 }}
              whileHover={{ scale: 1.05, y: -5 }}
              onClick={() => onNavigate?.('communities')}
              className="glass-card-sm card-padding interactive-card hover:border-emerald-500/30 hover-lift"
            >
              <div className="flex items-center gap-2 mb-3">
                <stat.icon size={16} className="text-emerald-400" />
                <span className="text-xs text-gray-500 uppercase tracking-wide">{stat.label}</span>
              </div>
              <span className="text-5xl block mb-1">{stat.value}</span>
            </motion.div>
          ))}
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-lg">Key Achievements</h4>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => onNavigate?.('analytics')}
              className="flex items-center gap-2 glass-button rounded-full px-4 py-2 text-sm"
            >
              Full Report
              <ArrowUpRight size={16} />
            </motion.button>
          </div>
          
          {achievements.map((achievement, index) => (
            <motion.div
              key={achievement.label}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 1.4 + index * 0.1 }}
              className="flex items-start gap-3 card-padding glass-card-sm hover:bg-white/10 transition-colors"
            >
              <CheckCircle className="text-emerald-400 flex-shrink-0 mt-0.5" size={18} />
              <div className="flex-1">
                <p className="text-sm mb-1">{achievement.label}</p>
                <p className="text-xs text-gray-500">{achievement.value}</p>
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.7 }}
          className="mt-8 card-padding bg-gradient-to-r from-emerald-500/10 via-blue-500/10 to-purple-500/10 rounded-2xl border border-white/10 backdrop-blur-xl"
        >
          <p className="text-sm text-gray-300 leading-relaxed">
            <span className="text-emerald-400">From Local to Global:</span> Each pilot generates local economic circulation, trains orchestrators and members in cooperative finance, and demonstrates transparent, AI-powered governance in action.
          </p>
        </motion.div>
      </div>
    </motion.div>
  );
}