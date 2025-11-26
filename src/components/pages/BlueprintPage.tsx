import { motion } from 'motion/react';
import { Sparkles, Play, Bookmark, Upload, MessageSquare, Users, Target, Zap, ChevronRight, ChevronDown, ChevronUp } from 'lucide-react';
import { useState, memo, useCallback } from 'react';
import { CSSOrb } from '../CSSOrb';

const modules = [
  {
    id: 1,
    title: 'Personal Resources',
    description: 'Identify your top 5 resources.',
    icon: Sparkles,
    progress: 60,
    ddats: 3,
    status: 'AI suggests you add 1 more resource',
  },
  {
    id: 2,
    title: 'Talents & Strengths',
    description: 'Upload or describe your strengths.',
    icon: Upload,
    progress: 40,
    ddats: 2,
    status: 'Strength cluster emerging',
  },
  {
    id: 3,
    title: 'Needs & Goals',
    description: 'What do you need in this season?',
    icon: MessageSquare,
    progress: 80,
    ddats: 4,
    status: 'Needs pattern stabilizing',
  },
  {
    id: 4,
    title: 'Economic Identity Test',
    description: 'Find your core identity: Helper, Builder, Connector, Creator, Steward.',
    icon: Users,
    progress: 100,
    ddats: 1,
    status: 'Identity pattern complete',
  },
  {
    id: 5,
    title: 'Pod Introduction Room',
    description: 'Meet the members of your 12-person pod.',
    icon: Users,
    progress: 20,
    ddats: 1,
    status: 'Pod connections forming',
  },
  {
    id: 6,
    title: 'Identity Summary Preview',
    description: 'See your active identity pattern.',
    icon: Target,
    progress: 75,
    ddats: 5,
    status: 'Pattern synthesis ready',
  },
];

const aiInsights = [
  { icon: Zap, text: 'Identity pattern emerging', color: 'text-yellow-400' },
  { icon: Target, text: 'Unclaimed strengths detected', color: 'text-green-400' },
  { icon: MessageSquare, text: 'Ready to generate a DDAT?', color: 'text-cyan-400' },
  { icon: Sparkles, text: 'Season shift detected', color: 'text-purple-400' },
];

export function BlueprintPage() {
  const [selectedModule, setSelectedModule] = useState<number | null>(null);
  const [aiPanelOpen, setAiPanelOpen] = useState(true);
  const [aiQuestion, setAiQuestion] = useState('');

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-4 md:p-8 max-w-[1600px] mx-auto"
    >
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="flex items-center gap-3 mb-4">
          <h1 className="text-5xl md:text-6xl tracking-tight">Blueprint DNA</h1>
          <span className="px-3 py-1 bg-white/10 border border-white/20 rounded-full text-xs flex items-center gap-2">
            <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse" />
            Sovereign AI Active
          </span>
        </div>
        <p className="text-gray-400 text-xl leading-relaxed mb-2">
          Discover who you are in the new economy.
        </p>
        <p className="text-gray-500 text-base">
          A 12-Week Guided Journey Into Your New Economy Identity.
        </p>
      </motion.div>

      {/* Action Buttons */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="flex flex-wrap gap-3 mb-8"
      >
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="px-6 py-3 bg-white text-black rounded-xl flex items-center gap-2 text-sm font-semibold hover:bg-gray-100 transition-colors"
        >
          <Sparkles size={18} />
          Ask AI
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="px-6 py-3 bg-white/10 border border-white/20 rounded-xl flex items-center gap-2 text-sm font-semibold hover:bg-white/20 transition-colors"
        >
          <Play size={18} />
          Start Module
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="px-6 py-3 bg-white/5 border border-white/10 rounded-xl flex items-center gap-2 text-sm font-semibold hover:bg-white/10 transition-colors"
        >
          <Bookmark size={18} />
          Save for Later
        </motion.button>
      </motion.div>

      {/* Module Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {modules.map((module, index) => (
          <motion.div
            key={module.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 + index * 0.05 }}
            whileHover={{ scale: 1.02, y: -5 }}
            onClick={() => setSelectedModule(module.id)}
            className="bg-[#0a0a0a] rounded-3xl p-6 border border-white/5 hover:border-white/20 transition-all cursor-pointer group relative overflow-hidden"
          >
            {/* Progress Ring - Top Right */}
            <div className="absolute top-6 right-6">
              <svg width="60" height="60" className="transform -rotate-90">
                <circle
                  cx="30"
                  cy="30"
                  r="26"
                  stroke="currentColor"
                  strokeWidth="3"
                  fill="none"
                  className="text-white/10"
                />
                <circle
                  cx="30"
                  cy="30"
                  r="26"
                  stroke="currentColor"
                  strokeWidth="3"
                  fill="none"
                  strokeDasharray={`${2 * Math.PI * 26}`}
                  strokeDashoffset={`${2 * Math.PI * 26 * (1 - module.progress / 100)}`}
                  className="text-white transition-all duration-1000"
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-sm font-semibold">{module.progress}%</span>
              </div>
            </div>

            {/* Icon */}
            <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center mb-4">
              <module.icon size={24} className="text-white" />
            </div>

            {/* Content */}
            <h3 className="text-xl mb-2 tracking-tight pr-16">{module.title}</h3>
            <p className="text-sm text-gray-500 mb-4 leading-relaxed">{module.description}</p>

            {/* Status */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-gray-400">
                <div className="w-2 h-2 bg-white/50 rounded-full" />
                DDATs generated: {module.ddats}
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-400 italic">
                <Sparkles size={14} className="text-cyan-400" />
                {module.status}
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* AI Guidance Panel */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="bg-[#0a0a0a] rounded-3xl border border-white/5 overflow-hidden mb-8"
      >
        <div
          onClick={() => setAiPanelOpen(!aiPanelOpen)}
          className="p-6 flex items-center justify-between cursor-pointer hover:bg-white/5 transition-colors"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12">
              <CSSOrb size={48} />
            </div>
            <div>
              <h3 className="text-xl tracking-tight mb-1">AI Guidance Panel</h3>
              <p className="text-sm text-gray-500">
                Your Sovereign AI interprets your answers, detects patterns, and generates DDATs from your data.
              </p>
              <p className="text-xs text-gray-600 italic mt-1">This panel evolves as you do.</p>
            </div>
          </div>
          <motion.div
            animate={{ rotate: aiPanelOpen ? 180 : 0 }}
            transition={{ duration: 0.3 }}
          >
            <ChevronUp size={24} className="text-gray-500" />
          </motion.div>
        </div>

        {aiPanelOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="border-t border-white/5"
          >
            {/* AI Insights Grid */}
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              {aiInsights.map((insight, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.6 + index * 0.1 }}
                  whileHover={{ scale: 1.02 }}
                  className="p-4 bg-white/5 border border-white/10 rounded-2xl flex items-center gap-3 cursor-pointer hover:bg-white/10 transition-all"
                >
                  <insight.icon size={20} className={insight.color} />
                  <span className="text-sm">{insight.text}</span>
                </motion.div>
              ))}
            </div>

            {/* AI Question Input */}
            <div className="p-6 border-t border-white/5 bg-black/20">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={aiQuestion}
                  onChange={(e) => setAiQuestion(e.target.value)}
                  placeholder="Ask your Sovereign AI anything..."
                  className="flex-1 px-4 py-3 bg-white/5 border border-white/10 rounded-2xl focus:outline-none focus:border-cyan-500/50 transition-colors text-sm"
                />
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="w-12 h-12 bg-white/10 hover:bg-white/20 border border-white/10 rounded-2xl flex items-center justify-center transition-colors"
                >
                  <MessageSquare size={20} />
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}
      </motion.div>

      {/* Bottom Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className="flex flex-wrap gap-4"
      >
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="flex-1 min-w-[200px] px-6 py-4 bg-white text-black rounded-2xl flex items-center justify-center gap-2 text-base font-semibold hover:bg-gray-100 transition-colors"
        >
          <Play size={20} />
          Continue Journey
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="flex-1 min-w-[200px] px-6 py-4 bg-white/10 border border-white/20 rounded-2xl flex items-center justify-center gap-2 text-base font-semibold hover:bg-white/20 transition-colors"
        >
          Next Module Preview
          <ChevronRight size={20} />
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="px-6 py-4 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center gap-2 text-base font-semibold hover:bg-white/10 transition-colors"
        >
          <Bookmark size={20} />
          Open Resource Wallet
        </motion.button>
      </motion.div>
    </motion.div>
  );
}