import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { CSSOrb } from '../CSSOrb';
import { Store, Home, Sprout, Wallet, ArrowRight, Check, Sparkles, X, type LucideIcon } from 'lucide-react';
import { TypewriterText } from './TypewriterText';
import { BackgroundMusicPlayer } from './BackgroundMusicPlayer';

interface Business {
  id: string;
  name: string;
  icon: LucideIcon;
  x: number;
  y: number;
  money: number;
  connections: string[];
}

const stages = [
  {
    id: 1,
    title: "Welcome to Your Local Economy",
    aiMessage: "Hi! I'm your AI guide. Let's build a thriving local economy together. We'll start with three local businesses and learn how money flows between them.",
    instruction: "Click 'Next' when you're ready to begin",
    showNext: true
  },
  {
    id: 2,
    title: "Meet the Community",
    aiMessage: "Here we have Maya's Market, Jordan's Farm, and the Community Housing Co-op. Each serves the community in different ways.",
    instruction: "Notice how they're positioned but not yet connected",
    showNext: true
  },
  {
    id: 3,
    title: "Traditional Economy Flow",
    aiMessage: "In a traditional economy, money flows out to distant corporations. Watch what happens when 70% of spending leaves the local economy.",
    instruction: "Click 'Show Flow' to see money leave the community",
    showTraditionalFlow: true
  },
  {
    id: 4,
    title: "Build Local Connections",
    aiMessage: "Now let's try something different! Connect businesses together so money circulates locally. Each connection means they buy from each other.",
    instruction: "Drag one business onto another to create a connection",
    interactive: true,
    targetConnections: 3
  },
  {
    id: 5,
    title: "Watch the Multiplier Effect",
    aiMessage: "Excellent! Now watch how the same $1,000 circulates through your local economy multiple times. This is the local multiplier effect!",
    instruction: "Click 'Start Flow' to see the magic happen",
    showLocalFlow: true
  },
  {
    id: 6,
    title: "The Power of Local",
    aiMessage: "Amazing! You've seen how local spending can support several exchanges as the same money circulates through the community.",
    instruction: "Your local economy is now generating sustainable prosperity",
    showCompletion: true
  }
];

export function LocalEconomySim({ onComplete }: { onComplete: () => void }) {
  const [currentStage, setCurrentStage] = useState(0);
  const [{ businesses, totalCirculated }, setEconomy] = useState<{ businesses: Business[]; totalCirculated: number }>({
    businesses: [
      { id: 'market', name: "Maya's Market", icon: Store, x: 28, y: 52, money: 1000, connections: [] },
      { id: 'farm', name: "Jordan's Farm", icon: Sprout, x: 72, y: 28, money: 1000, connections: [] },
      { id: 'housing', name: 'Housing Co-op', icon: Home, x: 72, y: 69, money: 1000, connections: [] }
    ],
    totalCirculated: 0
  });
  const [dragging, setDragging] = useState<string | null>(null);
  const [flowAnimating, setFlowAnimating] = useState(false);
  const [traditionalShown, setTraditionalShown] = useState(false);
  const [localFlowShown, setLocalFlowShown] = useState(false);
  const [showCompletion, setShowCompletion] = useState(false);
  const boardRef = useRef<HTMLDivElement>(null);
  const flowTimer = useRef<number>();
  const localFlowInterval = useRef<number>();

  const stage = stages[currentStage];

  useEffect(() => () => {
    window.clearTimeout(flowTimer.current);
    window.clearInterval(localFlowInterval.current);
  }, []);

  const finishDrag = (fromId: string, event: MouseEvent | TouchEvent | PointerEvent) => {
    setDragging(null);
    if (event.type === 'pointercancel' || event.type === 'touchcancel') return;
    const point = 'clientX' in event ? event : event.changedTouches[0];
    if (!point || !boardRef.current) return;

    const dropMargin = 12;
    const target = Array.from(boardRef.current.querySelectorAll<HTMLElement>('[data-business-target]')).find(card => {
      if (card.dataset.businessTarget === fromId) return false;
      const { left, right, top, bottom } = card.getBoundingClientRect();
      return point.clientX >= left - dropMargin && point.clientX <= right + dropMargin &&
        point.clientY >= top - dropMargin && point.clientY <= bottom + dropMargin;
    });
    const toId = target?.dataset.businessTarget;
    if (!toId) return;

    setEconomy(previous => {
      const alreadyConnected = previous.businesses.some(business =>
        (business.id === fromId && business.connections.includes(toId)) ||
        (business.id === toId && business.connections.includes(fromId))
      );
      if (alreadyConnected) return previous;
      return {
        ...previous,
        businesses: previous.businesses.map(business => business.id === fromId
          ? { ...business, connections: [...business.connections, toId] }
          : business)
      };
    });
  };

  const animateTraditionalFlow = () => {
    setFlowAnimating(true);
    setTraditionalShown(true);
    flowTimer.current = window.setTimeout(() => {
      setEconomy(previous => ({
        ...previous,
        businesses: previous.businesses.map(business => ({ ...business, money: business.money * 0.3 }))
      }));
      flowTimer.current = window.setTimeout(() => setFlowAnimating(false), 1000);
    }, 2000);
  };

  const animateLocalFlow = () => {
    setFlowAnimating(true);
    setLocalFlowShown(true);
    let remainingTicks = 5;
    localFlowInterval.current = window.setInterval(() => {
      setEconomy(previous => {
        const updated = previous.businesses.map(business => ({ ...business }));
        let circulated = previous.totalCirculated;
        for (const business of updated) {
          for (const targetId of business.connections) {
            const target = updated.find(candidate => candidate.id === targetId);
            if (!target) continue;
            const transfer = business.money * 0.2;
            business.money -= transfer;
            target.money += transfer;
            circulated += transfer;
          }
        }
        return { businesses: updated, totalCirculated: circulated };
      });
      remainingTicks -= 1;
      if (remainingTicks === 0) {
        window.clearInterval(localFlowInterval.current);
        setFlowAnimating(false);
      }
    }, 800);
  };

  const totalConnections = businesses.reduce((sum, b) => sum + b.connections.length, 0);

  // Completion Screen
  if (showCompletion) {
    return (
      <div className="fixed inset-0 bg-black/95 backdrop-blur-xl z-50 flex items-center justify-center p-4 md:p-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative max-w-2xl w-full bg-[#0a0a0a] rounded-3xl border border-white/10 p-6 md:p-12 text-center"
        >
          <motion.button
            whileHover={{ scale: 1.1, rotate: 90 }}
            whileTap={{ scale: 0.9 }}
            onClick={onComplete}
            className="absolute top-4 right-4 md:top-6 md:right-6 w-10 h-10 md:w-12 md:h-12 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center transition-colors"
          >
            <X size={20} className="text-gray-400 md:hidden" />
            <X size={24} className="text-gray-400 hidden md:block" />
          </motion.button>

          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
            className="w-24 h-24 md:w-32 md:h-32 mx-auto mb-6 rounded-full bg-gradient-to-br from-emerald-400/20 to-teal-400/20 border border-emerald-400/30 flex items-center justify-center"
          >
            <Check size={48} className="text-emerald-400 md:hidden" />
            <Check size={64} className="text-emerald-400 hidden md:block" />
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-3xl md:text-4xl mb-4"
          >
            Simulation Complete! 🎉
          </motion.h2>
          
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="text-gray-400 text-base md:text-lg mb-8"
          >
            You've explored the local economy multiplier effect and seen how your connections kept money circulating through the community.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="space-y-3 mb-8"
          >
            <div className="flex items-center justify-between bg-white/5 rounded-xl p-4 border border-white/10">
              <span className="text-gray-400 text-sm md:text-base">Connections Created</span>
              <span className="text-xl md:text-2xl text-emerald-400">{totalConnections}</span>
            </div>
            <div className="flex items-center justify-between bg-white/5 rounded-xl p-4 border border-white/10">
              <span className="text-gray-400 text-sm md:text-base">Total Value Circulated</span>
              <span className="text-xl md:text-2xl text-emerald-400">${totalCirculated.toFixed(0)}</span>
            </div>
            <div className="flex items-center justify-between bg-white/5 rounded-xl p-4 border border-white/10">
              <span className="text-gray-400 text-sm md:text-base">Multiplier Effect</span>
              <span className="text-xl md:text-2xl text-emerald-400">{(totalCirculated / 1000).toFixed(1)}x</span>
            </div>
          </motion.div>

          <motion.button
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.6 }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onComplete}
            className="w-full py-3 md:py-4 bg-white text-black rounded-2xl font-semibold hover:bg-gray-100 transition-colors"
          >
            Back to Simulator
          </motion.button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/95 backdrop-blur-xl z-50 flex items-center justify-center p-2 md:p-8">
      <BackgroundMusicPlayer 
        musicUrl="https://nu.vgmtreasurechest.com/soundtracks/wii-music-collection/ficokijy/12.%20Photo%20Channel.mp3"
        autoPlay={true}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-7xl h-[95vh] md:h-[90vh] bg-[#0a0a0a] rounded-2xl md:rounded-3xl border border-white/10 overflow-hidden flex flex-col relative"
      >
        {/* Exit Button */}
        <motion.button
          whileHover={{ scale: 1.1, rotate: 90 }}
          whileTap={{ scale: 0.9 }}
          onClick={onComplete}
          aria-label="Exit simulation"
          className="absolute top-3 right-3 md:top-6 md:right-6 z-50 w-10 h-10 md:w-12 md:h-12 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center transition-colors"
        >
          <X size={20} className="text-gray-400 md:hidden" />
          <X size={24} className="text-gray-400 hidden md:block" />
        </motion.button>

        {/* Header */}
        <div className="p-4 md:p-8 border-b border-white/10">
          <div className="simulation-stage-heading flex items-center justify-between mb-3">
            <h2 className="text-xl md:text-3xl">{stage.title}</h2>
            <div className="text-xs md:text-sm text-gray-400 whitespace-nowrap">Stage {currentStage + 1} / {stages.length}</div>
          </div>
          <div className="h-1.5 md:h-2 bg-white/5 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-emerald-400 to-teal-400"
              initial={{ width: 0 }}
              animate={{ width: `${((currentStage + 1) / stages.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Main Area */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          {/* AI Guide Sidebar */}
          <div className="md:w-80 lg:w-96 border-b md:border-b-0 md:border-r border-white/10 p-4 md:p-8 flex flex-col max-h-[40%] md:max-h-full overflow-y-auto">
            <div className="mb-4 md:mb-8 flex justify-center">
              <CSSOrb size={80} />
            </div>

            <motion.div
              key={stage.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex-1"
            >
              <div className="bg-white/5 rounded-2xl p-4 md:p-6 border border-white/10 mb-4 md:mb-6">
                <p className="text-gray-300 leading-relaxed mb-3 md:mb-4 text-sm md:text-base">
                  <TypewriterText text={stage.aiMessage} speed={25} />
                </p>
                <div className="flex items-start gap-2 md:gap-3 text-xs md:text-sm text-emerald-400">
                  <Sparkles size={16} className="flex-shrink-0 mt-0.5 md:hidden" />
                  <Sparkles size={18} className="flex-shrink-0 mt-0.5 hidden md:block" />
                  <span>{stage.instruction}</span>
                </div>
              </div>

              {/* Stats */}
              {stage.interactive && (
                <div className="space-y-3 md:space-y-4">
                  <div className="bg-white/5 rounded-xl p-4 md:p-5 border border-white/10">
                    <div className="text-xs md:text-sm text-gray-400 mb-2">Connections Made</div>
                    <div className="text-3xl md:text-4xl">{totalConnections} / {stage.targetConnections}</div>
                  </div>
                </div>
              )}

              {stage.showLocalFlow && totalCirculated > 0 && (
                <div className="bg-emerald-500/10 rounded-xl p-4 md:p-6 border border-emerald-500/20">
                  <div className="text-xs md:text-sm text-gray-400 mb-2 md:mb-3">Total Circulated</div>
                  <div className="text-4xl md:text-5xl text-emerald-400 mb-2 md:mb-3">
                    ${totalCirculated.toFixed(0)}
                  </div>
                  <div className="text-xs md:text-sm text-gray-400">
                    {(totalCirculated / 1000).toFixed(1)}x multiplier effect
                  </div>
                </div>
              )}
            </motion.div>

            {/* Action Buttons */}
            <div className="space-y-2 md:space-y-3 mt-4 md:mt-0">
              {stage.showTraditionalFlow && !traditionalShown && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={animateTraditionalFlow}
                  disabled={flowAnimating}
                  className="w-full py-3 md:py-4 text-sm md:text-base bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 rounded-xl font-semibold transition-colors disabled:opacity-50"
                >
                  Show Traditional Flow
                </motion.button>
              )}

              {stage.showTraditionalFlow && traditionalShown && !flowAnimating && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setCurrentStage(prev => prev + 1)}
                  className="w-full py-3 md:py-4 text-sm md:text-base bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  <Check size={18} className="md:hidden" />
                  <Check size={20} className="hidden md:block" />
                  Continue
                </motion.button>
              )}

              {stage.showLocalFlow && !localFlowShown && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={animateLocalFlow}
                  disabled={flowAnimating}
                  className="w-full py-3 md:py-4 text-sm md:text-base bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 rounded-xl font-semibold transition-colors disabled:opacity-50"
                >
                  Start Local Flow
                </motion.button>
              )}

              {stage.showLocalFlow && localFlowShown && !flowAnimating && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setCurrentStage(prev => prev + 1)}
                  className="w-full py-3 md:py-4 text-sm md:text-base bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  <Check size={18} className="md:hidden" />
                  <Check size={20} className="hidden md:block" />
                  Continue
                </motion.button>
              )}

              {stage.showNext && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setCurrentStage(prev => Math.min(prev + 1, stages.length - 1))}
                  className="w-full py-3 md:py-4 text-sm md:text-base bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  Next
                  <ArrowRight size={18} className="md:hidden" />
                  <ArrowRight size={20} className="hidden md:block" />
                </motion.button>
              )}

              {stage.interactive && totalConnections >= (stage.targetConnections || 0) && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setCurrentStage(prev => prev + 1)}
                  className="w-full py-3 md:py-4 text-sm md:text-base bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  <Check size={18} className="md:hidden" />
                  <Check size={20} className="hidden md:block" />
                  Continue
                </motion.button>
              )}

              {stage.showCompletion && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowCompletion(true)}
                  className="w-full py-3 md:py-4 text-sm md:text-base bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  <Check size={18} className="md:hidden" />
                  <Check size={20} className="hidden md:block" />
                  Complete Simulation
                </motion.button>
              )}
            </div>
          </div>

          {/* Canvas Area */}
          <div ref={boardRef} className="economy-board flex-1 relative bg-gradient-to-br from-[#0a0a0a] to-[#0f0f0f] overflow-hidden">
            <svg className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
              {businesses.map(business =>
                business.connections.map(targetId => {
                  const target = businesses.find(b => b.id === targetId);
                  if (!target) return null;
                  return (
                    <motion.line
                      key={`${business.id}-${targetId}`}
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 0.4 }}
                      x1={`${business.x}%`}
                      y1={`${business.y}%`}
                      x2={`${target.x}%`}
                      y2={`${target.y}%`}
                      stroke="rgba(52, 211, 153, 0.6)"
                      strokeWidth="3"
                      strokeDasharray="8 8"
                    />
                  );
                })
              )}
            </svg>

            {businesses.map(business => (
              <div
                key={business.id}
                style={{ left: `${business.x}%`, top: `${business.y}%`, zIndex: dragging === business.id ? 2 : 1 }}
                className="economy-business"
              >
                <motion.div
                  className="relative"
                  whileHover={{ scale: 1.05 }}
                  drag={stage.interactive}
                  dragMomentum={false}
                  dragSnapToOrigin
                  style={stage.interactive ? { touchAction: 'none', cursor: 'grab' } : undefined}
                  onDragStart={() => setDragging(business.id)}
                  onDragEnd={event => finishDrag(business.id, event)}
                >
                  <div data-business-target={business.id} className={`economy-business-icon relative rounded-2xl md:rounded-3xl bg-white/10 border-2 transition-all overflow-hidden ${
                    stage.interactive ? 'border-emerald-400/50 hover:border-emerald-400' : 'border-white/20'
                  } flex items-center justify-center backdrop-blur-xl`}>
                    <business.icon size={40} className="text-emerald-400 md:hidden" />
                    <business.icon size={56} className="text-emerald-400 hidden md:block" />
                    {flowAnimating && (
                      <motion.div
                        className="absolute inset-0 rounded-2xl md:rounded-3xl bg-emerald-400/20 border-2 border-emerald-400"
                        animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0, 0.5] }}
                        transition={{ duration: 0.8, repeat: Infinity }}
                      />
                    )}
                  </div>
                  
                  {stage.interactive && !dragging && (
                    <motion.div
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ duration: 2, repeat: Infinity }}
                      className="absolute -top-1 -right-1 md:-top-2 md:-right-2 w-4 h-4 md:w-5 md:h-5 rounded-full bg-emerald-400 shadow-lg shadow-emerald-400/50"
                    />
                  )}

                  <div className="mt-2 md:mt-4 text-center">
                    <div className="text-xs md:text-base font-semibold mb-1 md:mb-2">{business.name}</div>
                    <div className="text-xs md:text-sm text-gray-400 flex items-center justify-center gap-1 md:gap-2 bg-black/30 rounded-lg px-1 md:px-3 py-1 md:py-2 border border-white/10">
                      <Wallet size={12} className="md:hidden" />
                      <Wallet size={14} className="hidden md:block" />
                      ${business.money.toFixed(0)}
                    </div>
                  </div>
                </motion.div>
              </div>
            ))}

            {stage.interactive && (
              <div className="absolute top-3 left-3 md:top-6 md:left-6 bg-white/5 border border-white/10 rounded-xl p-3 md:p-4 text-xs md:text-sm text-gray-400 pointer-events-none">
                💡 Drag one business onto another to connect them
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
