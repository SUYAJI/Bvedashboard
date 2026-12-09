import { motion, AnimatePresence } from 'motion/react';
import { useState, forwardRef } from 'react';
import { createPortal } from 'react-dom';
import { Gamepad2, Play, Lock, Check, Trophy, Target, Network, Users, TrendingUp, DollarSign, Vote, Sparkles, ArrowRight, X } from 'lucide-react';
import { LocalEconomySim } from '../simulations/LocalEconomySim';
import { ValueDistributionSim } from '../simulations/ValueDistributionSim';
import { BlueprintDNASim } from '../simulations/BlueprintDNASim';
import { CSSOrb } from '../CSSOrb';

interface Simulation {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  duration: string;
  completed: boolean;
  locked: boolean;
  icon: any;
  color: string;
  progress?: number;
}

const simulations: Simulation[] = [
  {
    id: 'resource-flow',
    title: 'Resource Flow',
    description: 'Learn how resources move through the 4 layers of the Blue Voice Ecosystem',
    category: 'Foundation',
    difficulty: 'Beginner',
    duration: '5 min',
    completed: false,
    locked: false,
    icon: Network,
    color: 'cyan',
    progress: 0
  },
  {
    id: 'cooperation-network',
    title: 'Cooperation Builder',
    description: 'Build connections between community members and watch cooperation emerge',
    category: 'Community',
    difficulty: 'Beginner',
    duration: '7 min',
    completed: false,
    locked: false,
    icon: Users,
    color: 'blue',
    progress: 0
  },
  {
    id: 'value-distribution',
    title: 'Value Distribution',
    description: 'Experiment with fair value distribution in a local economy',
    category: 'Economics',
    difficulty: 'Intermediate',
    duration: '10 min',
    completed: false,
    locked: false,
    icon: DollarSign,
    color: 'emerald',
    progress: 0
  },
  {
    id: 'governance-voting',
    title: 'Collective Governance',
    description: 'Experience democratic decision-making in a cooperative',
    category: 'Governance',
    difficulty: 'Intermediate',
    duration: '8 min',
    completed: false,
    locked: false,
    icon: Vote,
    color: 'purple',
    progress: 0
  },
  {
    id: 'local-economy',
    title: 'Local Economy Sim',
    description: 'Build a thriving regenerative economy from the ground up',
    category: 'Economics',
    difficulty: 'Advanced',
    duration: '15 min',
    completed: false,
    locked: false,
    icon: TrendingUp,
    color: 'teal',
    progress: 0
  },
  {
    id: 'blueprint-explorer',
    title: 'Blueprint DNA',
    description: 'Discover your unique Blueprint DNA through interactive exercises',
    category: 'Foundation',
    difficulty: 'Beginner',
    duration: '6 min',
    completed: false,
    locked: false,
    icon: Sparkles,
    color: 'pink',
    progress: 0
  },
  {
    id: 'orchestrator-training',
    title: 'Orchestrator Path',
    description: 'Learn the skills needed to become a Community Ecosystem Orchestrator',
    category: 'Leadership',
    difficulty: 'Advanced',
    duration: '20 min',
    completed: false,
    locked: true,
    icon: Target,
    color: 'orange',
    progress: 0
  },
  {
    id: 'community-growth',
    title: 'Community Scaling',
    description: 'Understand how communities grow from pods to full ecosystems',
    category: 'Community',
    difficulty: 'Intermediate',
    duration: '12 min',
    completed: false,
    locked: true,
    icon: Trophy,
    color: 'indigo',
    progress: 0
  },
];

const categories = ['All', 'Foundation', 'Community', 'Economics', 'Governance', 'Leadership'];

export function SimulatorPage() {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedSimulation, setSelectedSimulation] = useState<string | null>(null);

  const filteredSimulations = selectedCategory === 'All' 
    ? simulations 
    : simulations.filter(sim => sim.category === selectedCategory);

  const completedCount = simulations.filter(sim => sim.completed).length;
  const totalCount = simulations.length;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen p-6 md:p-12 pb-20"
    >
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="mb-12"
      >
        <div className="flex items-center gap-2 mb-4">
          <Gamepad2 className="text-cyan-400" size={24} />
          <span className="text-xs uppercase tracking-wider text-gray-500">Interactive Learning</span>
        </div>
        <h1 className="text-5xl md:text-6xl mb-4 tracking-tight">Ecosystem Simulator</h1>
        <p className="text-gray-400 text-xl leading-relaxed max-w-3xl">
          Learn through play. Interactive experiences that teach Blue Voice concepts through hands-on exploration.
        </p>

        {/* Progress Overview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mt-8 flex items-center gap-6"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border border-cyan-500/30 flex items-center justify-center">
              <Trophy className="text-cyan-400" size={20} />
            </div>
            <div>
              <div className="text-2xl">{completedCount}/{totalCount}</div>
              <div className="text-xs text-gray-500">Completed</div>
            </div>
          </div>

          {/* Progress bar */}
          <div className="flex-1 max-w-xs">
            <div className="h-2 bg-white/5 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${(completedCount / totalCount) * 100}%` }}
                transition={{ duration: 1, delay: 0.5 }}
                className="h-full bg-gradient-to-r from-cyan-400 to-blue-500"
              />
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* Category Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="mb-8"
      >
        <div className="flex flex-wrap gap-3">
          {categories.map((category) => (
            <motion.button
              key={category}
              whileHover={{ scale: 1.05 }}
              onClick={() => setSelectedCategory(category)}
              className={`px-6 py-2 rounded-full text-sm transition-all ${
                selectedCategory === category
                  ? 'bg-white/10 text-white border border-white/20'
                  : 'bg-white/5 text-gray-400 border border-white/5 hover:border-white/10'
              }`}
            >
              {category}
            </motion.button>
          ))}
        </div>
      </motion.div>

      {/* Simulations Grid */}
      <motion.div
        layout
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        <AnimatePresence mode="popLayout">
          {filteredSimulations.map((simulation, index) => (
            <SimulationCard
              key={simulation.id}
              simulation={simulation}
              index={index}
              onSelect={() => setSelectedSimulation(simulation.id)}
            />
          ))}
        </AnimatePresence>
      </motion.div>

      {/* Modal for Selected Simulation */}
      {createPortal(
        <AnimatePresence>
          {selectedSimulation && (
            <SimulationModal
              simulation={simulations.find(s => s.id === selectedSimulation)!}
              onClose={() => setSelectedSimulation(null)}
            />
          )}
        </AnimatePresence>,
        document.body
      )}
    </motion.div>
  );
}

interface SimulationCardProps {
  simulation: Simulation;
  index: number;
  onSelect: () => void;
}

const SimulationCard = forwardRef<HTMLDivElement, SimulationCardProps>(
  ({ simulation, index, onSelect }, ref) => {
  const iconColorMap: Record<string, string> = {
    cyan: 'text-cyan-400',
    blue: 'text-blue-400',
    emerald: 'text-emerald-400',
    purple: 'text-purple-400',
    teal: 'text-teal-400',
    pink: 'text-pink-400',
    orange: 'text-orange-400',
    indigo: 'text-indigo-400',
  };

  const isPlayable = simulation.id === 'local-economy' || simulation.id === 'value-distribution' || simulation.id === 'blueprint-explorer';

  return (
    <motion.div
      ref={ref}
      layout
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ delay: index * 0.05 }}
      whileHover={{ y: -5 }}
      onClick={simulation.locked ? undefined : onSelect}
      className={`rounded-card relative bg-[#0a0a0a] border p-8 cursor-pointer group transition-all ${
        simulation.locked 
          ? 'opacity-60 cursor-not-allowed border-white/5' 
          : isPlayable 
            ? 'border-emerald-400/30 hover:border-emerald-400/50 shadow-lg shadow-emerald-400/10'
            : 'border-white/5 hover:border-white/20'
      }`}
    >
      {/* Playable Badge */}
      {isPlayable && !simulation.locked && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: index * 0.05 + 0.2 }}
          className="absolute top-4 right-4 z-10"
        >
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/20 border border-emerald-500/50 rounded-full text-xs font-semibold text-emerald-400">
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="w-1.5 h-1.5 rounded-full bg-emerald-400"
            />
            Playable Now
          </div>
        </motion.div>
      )}

      {/* Content */}
      <div className="relative z-10">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center overflow-hidden">
            <simulation.icon className={iconColorMap[simulation.color]} size={24} />
          </div>

          {simulation.locked ? (
            <Lock className="text-gray-500" size={20} />
          ) : simulation.completed ? (
            <div className="w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center">
              <Check className="text-emerald-400" size={14} />
            </div>
          ) : (
            <motion.div
              whileHover={{ scale: 1.1 }}
              className="w-10 h-10 rounded-full bg-white/10 border border-white/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <Play className="text-white" size={16} />
            </motion.div>
          )}
        </div>

        {/* Title & Description */}
        <h3 className="text-xl mb-2">{simulation.title}</h3>
        <p className="text-gray-500 text-sm mb-4 line-clamp-2">{simulation.description}</p>

        {/* Meta Info */}
        <div className="flex items-center gap-4 text-xs text-gray-500">
          <span className="px-2 py-1 bg-white/5 rounded-full">{simulation.difficulty}</span>
          <span>{simulation.duration}</span>
          <span className="px-2 py-1 bg-white/5 rounded-full">{simulation.category}</span>
        </div>

        {/* Progress Bar (if started) */}
        {simulation.progress && simulation.progress > 0 && (
          <div className="mt-4">
            <div className="h-1 bg-white/10 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${simulation.progress}%` }}
                className="h-full bg-white"
              />
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
});

SimulationCard.displayName = 'SimulationCard';

interface SimulationModalProps {
  simulation: Simulation;
  onClose: () => void;
}

function SimulationModal({ simulation, onClose }: SimulationModalProps) {
  const [isLaunching, setIsLaunching] = useState(false);
  const [showExperience, setShowExperience] = useState(false);

  const handleLaunch = () => {
    setIsLaunching(true);
    setTimeout(() => {
      setShowExperience(true);
      setIsLaunching(false);
    }, 1000);
  };

  const handleComplete = () => {
    // Go directly back to simulator page, not the modal
    onClose();
  };

  const iconColorMap: Record<string, string> = {
    cyan: 'text-cyan-400',
    blue: 'text-blue-400',
    emerald: 'text-emerald-400',
    purple: 'text-purple-400',
    teal: 'text-teal-400',
    pink: 'text-pink-400',
    orange: 'text-orange-400',
    indigo: 'text-indigo-400',
  };

  // Render the actual micro-experience
  if (showExperience) {
    if (simulation.id === 'local-economy') {
      return <LocalEconomySim onComplete={handleComplete} />;
    }
    if (simulation.id === 'value-distribution') {
      return <ValueDistributionSim onComplete={handleComplete} />;
    }
    if (simulation.id === 'blueprint-explorer') {
      return <BlueprintDNASim onComplete={handleComplete} />;
    }
    // For other simulations, show coming soon
    return (
      <div className="fixed inset-0 bg-black/95 backdrop-blur-xl z-50 flex items-center justify-center p-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative max-w-lg w-full bg-[#0a0a0a] rounded-3xl border border-white/10 p-12 text-center"
        >
          {/* Close X Button */}
          <motion.button
            whileHover={{ scale: 1.1, rotate: 90 }}
            whileTap={{ scale: 0.9 }}
            onClick={handleComplete}
            className="absolute top-6 right-6 z-50 w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center transition-colors"
          >
            <X size={20} className="text-gray-400" />
          </motion.button>

          <div className="w-20 h-20 mx-auto mb-6">
            <CSSOrb size={80} />
          </div>
          <h2 className="text-2xl mb-4">Coming Soon!</h2>
          <p className="text-gray-400 mb-8">
            This simulation is still being crafted. Check back soon for an amazing interactive experience!
          </p>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleComplete}
            className="px-8 py-3 bg-white/10 border border-white/20 rounded-xl hover:bg-white/20 transition-colors"
          >
            Back to Simulator
          </motion.button>
        </motion.div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 bg-black/80 backdrop-blur-xl z-50 flex items-center justify-center p-6"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="relative max-w-2xl w-full bg-[#0a0a0a] border border-white/10 rounded-3xl p-8 overflow-hidden"
      >
        {/* Close X Button */}
        <motion.button
          whileHover={{ scale: 1.1, rotate: 90 }}
          whileTap={{ scale: 0.9 }}
          onClick={onClose}
          className="absolute top-6 right-6 z-50 w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center transition-colors"
        >
          <X size={20} className="text-gray-400" />
        </motion.button>

        <div className="relative z-10">
          {/* Icon */}
          <div className="w-20 h-20 rounded-3xl bg-white/10 border border-white/20 flex items-center justify-center mb-6">
            <simulation.icon className={iconColorMap[simulation.color]} size={32} />
          </div>

          {/* Content */}
          <h2 className="text-3xl mb-3">{simulation.title}</h2>
          <p className="text-gray-400 text-lg mb-6">{simulation.description}</p>

          {/* Learning Objectives */}
          <div className="mb-8">
            <h3 className="text-sm uppercase tracking-wider text-gray-500 mb-3">What you'll learn</h3>
            <div className="space-y-2">
              {getObjectives(simulation.id).map((objective, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="flex items-start gap-3"
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-white/50 mt-2" />
                  <span className="text-gray-300 text-sm">{objective}</span>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Meta Info */}
          <div className="flex items-center gap-6 mb-8 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-white/50" />
              <span className="text-gray-400">{simulation.difficulty}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-white/50" />
              <span className="text-gray-400">{simulation.duration}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-white/50" />
              <span className="text-gray-400">{simulation.category}</span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-4">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleLaunch}
              disabled={isLaunching}
              className={`flex-1 px-6 py-4 bg-white text-black rounded-2xl flex items-center justify-center gap-2 transition-all ${
                isLaunching ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-100'
              }`}
            >
              {isLaunching ? (
                <>
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full"
                  />
                  <span>Launching...</span>
                </>
              ) : (
                <>
                  <Play size={20} />
                  <span>Start Simulation</span>
                  <ArrowRight size={16} />
                </>
              )}
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onClose}
              className="px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-gray-400 hover:text-white hover:bg-white/10 transition-all"
            >
              Cancel
            </motion.button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function getObjectives(simulationId: string): string[] {
  const objectives: Record<string, string[]> = {
    'resource-flow': [
      'Understand how resources flow between CEDC, Orchestrator Academy, Cooperation Fund, and CACOON',
      'See how each layer supports and strengthens the others',
      'Learn the principle of regenerative resource circulation'
    ],
    'cooperation-network': [
      'Build trust connections between community members',
      'Watch how cooperation emerges from simple interactions',
      'Understand network effects in community building'
    ],
    'value-distribution': [
      'Experiment with different distribution models',
      'Learn about equitable vs equal value sharing',
      'See how contribution-based distribution works'
    ],
    'governance-voting': [
      'Experience different voting mechanisms',
      'Understand consensus vs majority rule',
      'Learn about delegative democracy'
    ],
    'local-economy': [
      'Build a local economy from first principles',
      'Balance growth with sustainability',
      'Learn regenerative economic principles'
    ],
    'blueprint-explorer': [
      'Discover your unique gifts and contributions',
      'Understand the Blueprint DNA framework',
      'See how individual blueprints strengthen the collective'
    ],
    'orchestrator-training': [
      'Learn facilitation and coordination skills',
      'Practice AI-assisted community management',
      'Understand the role of an Orchestrator'
    ],
    'community-growth': [
      'Start with a small pod and scale to ecosystem',
      'Learn optimal community sizes',
      'Understand the CACOON fractal network model'
    ]
  };

  return objectives[simulationId] || [];
}
