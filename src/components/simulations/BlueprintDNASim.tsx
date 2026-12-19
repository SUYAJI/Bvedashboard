import { motion } from 'motion/react';
import { useState, useEffect } from 'react';
import { CSSOrb } from '../CSSOrb';
import { Sparkles, Heart, Brain, Zap, Users, Target, Check, ArrowRight, X } from 'lucide-react';
import { TypewriterText } from './TypewriterText';

interface Gift {
  id: string;
  name: string;
  icon: any;
  description: string;
  color: string;
  selected: boolean;
}

const gifts: Gift[] = [
  {
    id: 'visionary',
    name: 'Visionary',
    icon: Target,
    description: 'See possibilities and future potential',
    color: 'purple',
    selected: false,
  },
  {
    id: 'connector',
    name: 'Connector',
    icon: Users,
    description: 'Build bridges between people and ideas',
    color: 'blue',
    selected: false,
  },
  {
    id: 'healer',
    name: 'Healer',
    icon: Heart,
    description: 'Nurture wellbeing and emotional safety',
    color: 'pink',
    selected: false,
  },
  {
    id: 'catalyst',
    name: 'Catalyst',
    icon: Zap,
    description: 'Spark change and ignite action',
    color: 'orange',
    selected: false,
  },
  {
    id: 'sage',
    name: 'Sage',
    icon: Brain,
    description: 'Share wisdom and deep understanding',
    color: 'teal',
    selected: false,
  },
  {
    id: 'creator',
    name: 'Creator',
    icon: Sparkles,
    description: 'Bring new ideas and beauty into being',
    color: 'emerald',
    selected: false,
  },
];

const stages = [
  {
    id: 1,
    title: 'Welcome to Blueprint DNA',
    aiMessage:
      "Hi, I'm Blue. Your Blueprint DNA is the set of gifts you bring to the community. Let's find yours.",
    instruction: "Click 'Next' when you're ready to begin your journey",
    showNext: true,
  },
  {
    id: 2,
    title: 'What Are Your Gifts?',
    aiMessage:
      'Everyone has natural gifts, ways of contributing that feel easy and energizing. Think about what you enjoy most when you help other people.',
    instruction: 'Reflect on what comes naturally to you',
    showNext: true,
  },
  {
    id: 3,
    title: 'Choose Your Primary Gifts',
    aiMessage: 'Pick the two or three gifts that feel most like you. Go with your gut.',
    instruction: 'Click on the gifts that feel authentic to you',
    interactive: true,
    minGifts: 2,
    maxGifts: 3,
  },
  {
    id: 4,
    title: 'Your Unique Contribution',
    aiMessage: 'These gifts are your Blueprint DNA. When you share them, the whole community benefits.',
    instruction: 'See how your gifts complement others',
    showGiftMapping: true,
    showNext: true,
  },
  {
    id: 5,
    title: 'Your Community Role',
    aiMessage:
      "Based on your gifts, here's how you'd naturally contribute. Your role comes from who you already are.",
    instruction: 'Discover your natural community role',
    showRole: true,
    showNext: true,
  },
  {
    id: 6,
    title: 'Blueprint DNA Complete',
    aiMessage: "That's your Blueprint DNA. A community works best when everyone brings what they're good at.",
    instruction: "You're ready to co-create regenerative prosperity",
    showCompletion: true,
  },
];

const giftColorMap: Record<string, string> = {
  purple: 'from-purple-500/20 to-purple-600/20 border-purple-500/50',
  blue: 'from-blue-500/20 to-blue-600/20 border-blue-500/50',
  pink: 'from-pink-500/20 to-pink-600/20 border-pink-500/50',
  orange: 'from-orange-500/20 to-orange-600/20 border-orange-500/50',
  teal: 'from-teal-500/20 to-teal-600/20 border-teal-500/50',
  emerald: 'from-emerald-500/20 to-emerald-600/20 border-emerald-500/50',
};

const textColorMap: Record<string, string> = {
  purple: 'text-purple-400',
  blue: 'text-blue-400',
  pink: 'text-pink-400',
  orange: 'text-orange-400',
  teal: 'text-teal-400',
  emerald: 'text-emerald-400',
};

export function BlueprintDNASim({
  onComplete,
  onArchetype,
}: {
  onComplete: () => void;
  onArchetype?: (title: string) => void;
}) {
  const [currentStage, setCurrentStage] = useState(0);
  const [selectedGifts, setSelectedGifts] = useState<Gift[]>([]);
  const [showCompletion, setShowCompletion] = useState(false);

  const stage = stages[currentStage];

  const toggleGift = (gift: Gift) => {
    if (selectedGifts.find((g) => g.id === gift.id)) {
      setSelectedGifts(selectedGifts.filter((g) => g.id !== gift.id));
    } else if (selectedGifts.length < (stage.maxGifts || 3)) {
      setSelectedGifts([...selectedGifts, gift]);
    }
  };

  const canContinue = selectedGifts.length >= (stage.minGifts || 0);

  const getRoleDescription = () => {
    const giftIds = selectedGifts
      .map((g) => g.id)
      .sort()
      .join('-');

    const roles: Record<string, { title: string; description: string }> = {
      'connector-healer': {
        title: 'Community Weaver',
        description:
          'You naturally build supportive relationships and create spaces where people feel safe to connect and grow together.',
      },
      'visionary-catalyst': {
        title: 'Change Pioneer',
        description:
          'You see future possibilities and have the energy to inspire others to take bold action toward transformation.',
      },
      'creator-sage': {
        title: 'Knowledge Alchemist',
        description:
          'You blend deep understanding with creative expression to make wisdom accessible and beautiful.',
      },
      'connector-visionary': {
        title: 'Network Builder',
        description: 'You see the big picture and connect the right people to bring visions into reality.',
      },
      'healer-sage': {
        title: 'Wisdom Keeper',
        description:
          'You hold space for healing while sharing insights that help others find their own path forward.',
      },
      'catalyst-creator': {
        title: 'Innovation Spark',
        description: 'You ignite new possibilities through creative action and bold experimentation.',
      },
    };

    return (
      roles[giftIds] || {
        title: 'Unique Contributor',
        description:
          'Your specific combination of gifts creates a unique role in the ecosystem. You bring perspectives and contributions that no one else can.',
      }
    );
  };

  useEffect(() => {
    if (showCompletion) onArchetype?.(getRoleDescription().title);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showCompletion]);

  // Completion Screen
  if (showCompletion) {
    const role = getRoleDescription();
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
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
            className="w-24 h-24 md:w-32 md:h-32 mx-auto mb-6 rounded-full bg-gradient-to-br from-pink-400/20 to-purple-400/20 border border-pink-400/30 flex items-center justify-center"
          >
            <Sparkles size={48} className="text-pink-400 md:hidden" />
            <Sparkles size={64} className="text-pink-400 hidden md:block" />
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-3xl md:text-4xl mb-4"
          >
            Blueprint DNA Complete! ✨
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="text-gray-400 text-base md:text-lg mb-8"
          >
            You've discovered your unique Blueprint DNA! You are a{' '}
            <span className="text-pink-400 font-semibold">{role.title}</span> in the Blue Voice ecosystem.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="space-y-4 mb-8"
          >
            <div className="bg-white/5 rounded-2xl p-6 border border-white/10 text-left">
              <h3 className="text-lg font-semibold mb-3">Your Gifts:</h3>
              <div className="space-y-3">
                {selectedGifts.map((gift, index) => (
                  <motion.div
                    key={gift.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.6 + index * 0.1 }}
                    className="flex items-center gap-3"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl bg-gradient-to-br ${giftColorMap[gift.color]} flex items-center justify-center`}
                    >
                      <gift.icon className={textColorMap[gift.color]} size={20} />
                    </div>
                    <div>
                      <div className="font-semibold">{gift.name}</div>
                      <div className="text-sm text-gray-400">{gift.description}</div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            <div className="bg-gradient-to-br from-pink-500/10 to-purple-500/10 rounded-2xl p-6 border border-pink-500/20 text-left">
              <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                <Target className="text-pink-400" size={20} />
                Your Role: {role.title}
              </h3>
              <p className="text-gray-300 text-sm leading-relaxed">{role.description}</p>
            </div>
          </motion.div>

          <motion.button
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.8 }}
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
          className="absolute top-3 right-3 md:top-6 md:right-6 z-50 w-10 h-10 md:w-12 md:h-12 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center transition-colors"
        >
          <X size={20} className="text-gray-400 md:hidden" />
          <X size={24} className="text-gray-400 hidden md:block" />
        </motion.button>

        {/* Header */}
        <div className="p-4 md:p-8 border-b border-white/10">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl md:text-3xl">{stage.title}</h2>
            <div className="text-xs md:text-sm text-gray-500">
              Stage {currentStage + 1} / {stages.length}
            </div>
          </div>
          <div className="h-1.5 md:h-2 bg-white/5 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-pink-400 to-purple-400"
              initial={{ width: 0 }}
              animate={{ width: `${((currentStage + 1) / stages.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Main Area */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          {/* Blue's sidebar */}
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
                <div className="flex items-start gap-2 md:gap-3 text-xs md:text-sm text-pink-400">
                  <Sparkles size={16} className="flex-shrink-0 mt-0.5 md:hidden" />
                  <Sparkles size={18} className="flex-shrink-0 mt-0.5 hidden md:block" />
                  <span>{stage.instruction}</span>
                </div>
              </div>

              {/* Gift Count */}
              {stage.interactive && (
                <div className="bg-white/5 rounded-xl p-4 md:p-5 border border-white/10">
                  <div className="text-xs md:text-sm text-gray-500 mb-2">Gifts Selected</div>
                  <div className="text-3xl md:text-4xl mb-2">
                    {selectedGifts.length} / {stage.maxGifts}
                  </div>
                  <div className="text-xs text-gray-400">
                    {selectedGifts.length < (stage.minGifts || 0)
                      ? `Select at least ${stage.minGifts} gifts`
                      : 'Perfect! You can continue'}
                  </div>
                </div>
              )}

              {/* Selected Gifts Preview */}
              {selectedGifts.length > 0 && !stage.showCompletion && (
                <div className="mt-4 space-y-2">
                  {selectedGifts.map((gift) => (
                    <motion.div
                      key={gift.id}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className={`flex items-center gap-3 p-3 rounded-xl bg-gradient-to-br ${giftColorMap[gift.color]}`}
                    >
                      <gift.icon className={textColorMap[gift.color]} size={20} />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold truncate">{gift.name}</div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>

            {/* Action Buttons */}
            <div className="space-y-2 md:space-y-3 mt-4 md:mt-0">
              {stage.showNext && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setCurrentStage((prev) => Math.min(prev + 1, stages.length - 1))}
                  className="w-full py-3 md:py-4 text-sm md:text-base bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  Next
                  <ArrowRight size={18} className="md:hidden" />
                  <ArrowRight size={20} className="hidden md:block" />
                </motion.button>
              )}

              {stage.interactive && canContinue && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setCurrentStage((prev) => prev + 1)}
                  className="w-full py-3 md:py-4 text-sm md:text-base bg-pink-500/20 hover:bg-pink-500/30 border border-pink-500/30 rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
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
                  className="w-full py-3 md:py-4 text-sm md:text-base bg-pink-500/20 hover:bg-pink-500/30 border border-pink-500/30 rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  <Check size={18} className="md:hidden" />
                  <Check size={20} className="hidden md:block" />
                  Complete Simulation
                </motion.button>
              )}
            </div>
          </div>

          {/* Content Area */}
          <div className="flex-1 p-4 md:p-8 lg:p-12 overflow-y-auto">
            <div className="max-w-4xl mx-auto">
              {/* Welcome Stage - Show all gifts preview */}
              {currentStage === 0 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center justify-center min-h-[400px]"
                >
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.2, type: 'spring', stiffness: 150 }}
                    className="w-32 h-32 md:w-40 md:h-40 mb-8 rounded-full bg-gradient-to-br from-pink-400/20 to-purple-400/20 border-2 border-pink-400/30 flex items-center justify-center relative"
                  >
                    <Sparkles size={64} className="text-pink-400" />
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
                      className="absolute inset-0 rounded-full border-2 border-dashed border-purple-400/30"
                    />
                  </motion.div>

                  <motion.h3
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="text-2xl md:text-3xl text-center mb-4"
                  >
                    Discover Your Blueprint DNA
                  </motion.h3>

                  <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="text-gray-400 text-center max-w-lg mb-8"
                  >
                    Your unique pattern of gifts that creates value in the Blue Voice ecosystem
                  </motion.p>

                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4 w-full max-w-2xl">
                    {gifts.map((gift, index) => (
                      <motion.div
                        key={gift.id}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.6 + index * 0.1 }}
                        className={`bg-gradient-to-br ${giftColorMap[gift.color]} rounded-xl p-4 border-2 text-center`}
                      >
                        <gift.icon className={`${textColorMap[gift.color]} mx-auto mb-2`} size={28} />
                        <div className="text-sm font-semibold">{gift.name}</div>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Stage 2 - Explain gifts with examples */}
              {currentStage === 1 && (
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6"
                >
                  <div className="text-center mb-8">
                    <motion.div
                      animate={{
                        scale: [1, 1.1, 1],
                        rotate: [0, 5, -5, 0],
                      }}
                      transition={{ duration: 4, repeat: Infinity }}
                      className="inline-block mb-4"
                    >
                      <Heart size={64} className="text-pink-400" />
                    </motion.div>
                    <h3 className="text-2xl md:text-3xl mb-3">Everyone Has Natural Gifts</h3>
                    <p className="text-gray-400 max-w-2xl mx-auto">
                      These are ways you naturally contribute that feel effortless and energizing
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                    {gifts.map((gift, index) => (
                      <motion.div
                        key={gift.id}
                        initial={{ opacity: 0, x: index % 2 === 0 ? -30 : 30 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.15 }}
                        className={`bg-gradient-to-br ${giftColorMap[gift.color]} rounded-2xl p-6 border-2`}
                      >
                        <div className="flex items-start gap-4">
                          <div className="w-14 h-14 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
                            <gift.icon className={textColorMap[gift.color]} size={28} />
                          </div>
                          <div className="flex-1">
                            <h4 className="text-lg font-semibold mb-2">{gift.name}</h4>
                            <p className="text-sm text-gray-300 mb-3">{gift.description}</p>
                            <div className="text-xs text-gray-400 bg-black/20 rounded-lg p-3">
                              <strong className="text-white">Example:</strong>{' '}
                              {gift.id === 'visionary'
                                ? 'You naturally imagine better futures and help others see possibilities'
                                : gift.id === 'connector'
                                  ? 'You love introducing people and building relationships across differences'
                                  : gift.id === 'healer'
                                    ? 'You create emotional safety and help others feel seen and valued'
                                    : gift.id === 'catalyst'
                                      ? 'You turn ideas into action and motivate others to take the first step'
                                      : gift.id === 'sage'
                                        ? 'You synthesize complex information and offer wise perspective'
                                        : 'You bring fresh ideas to life through art, design, or innovation'}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Interactive Gift Selection */}
              {stage.interactive && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                  {gifts.map((gift, index) => {
                    const isSelected = !!selectedGifts.find((g) => g.id === gift.id);
                    const isDisabled = !isSelected && selectedGifts.length >= (stage.maxGifts || 3);

                    return (
                      <motion.div
                        key={gift.id}
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        whileHover={!isDisabled ? { scale: 1.05, y: -5 } : {}}
                        onClick={() => !isDisabled && toggleGift(gift)}
                        className={`relative cursor-pointer rounded-2xl md:rounded-3xl p-6 md:p-8 border-2 transition-all overflow-hidden ${
                          isSelected
                            ? `bg-gradient-to-br ${giftColorMap[gift.color]}`
                            : isDisabled
                              ? 'bg-white/5 border-white/10 opacity-50 cursor-not-allowed'
                              : 'bg-white/5 border-white/10 hover:border-white/30'
                        }`}
                      >
                        {isSelected && (
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/20 border-2 border-white flex items-center justify-center"
                          >
                            <Check size={18} className="text-white" />
                          </motion.div>
                        )}

                        <div
                          className={`w-16 h-16 md:w-20 md:h-20 mx-auto mb-4 md:mb-6 rounded-2xl ${isSelected ? 'bg-white/20' : 'bg-white/10'} border border-white/20 flex items-center justify-center`}
                        >
                          <gift.icon
                            size={32}
                            className={isSelected ? textColorMap[gift.color] : 'text-gray-400'}
                          />
                        </div>

                        <h3
                          className={`text-lg md:text-xl text-center mb-2 md:mb-3 ${isSelected ? 'font-semibold' : ''}`}
                        >
                          {gift.name}
                        </h3>
                        <p className="text-xs md:text-sm text-gray-400 text-center leading-relaxed">
                          {gift.description}
                        </p>
                      </motion.div>
                    );
                  })}
                </div>
              )}

              {/* Gift Mapping */}
              {stage.showGiftMapping && (
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-gradient-to-br from-white/5 to-white/10 rounded-2xl md:rounded-3xl p-6 md:p-8 border border-white/10"
                >
                  <h3 className="text-xl md:text-2xl mb-6 md:mb-8 text-center">How Your Gifts Connect</h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {selectedGifts.map((gift, index) => (
                      <motion.div
                        key={gift.id}
                        initial={{ opacity: 0, x: -30 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.2 }}
                        className={`bg-gradient-to-br ${giftColorMap[gift.color]} rounded-2xl p-6 border-2`}
                      >
                        <div className="flex items-start gap-4 mb-4">
                          <div className="w-12 h-12 md:w-14 md:h-14 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
                            <gift.icon className={textColorMap[gift.color]} size={24} />
                          </div>
                          <div>
                            <h4 className="text-lg font-semibold mb-1">{gift.name}</h4>
                            <p className="text-sm text-gray-300">{gift.description}</p>
                          </div>
                        </div>
                        <div className="text-xs text-gray-400 bg-black/20 rounded-lg p-3">
                          💫 This gift helps the community{' '}
                          {gift.id === 'visionary'
                            ? 'see future possibilities and set direction'
                            : gift.id === 'connector'
                              ? 'build relationships and strengthen networks'
                              : gift.id === 'healer'
                                ? 'create safety and nurture wellbeing'
                                : gift.id === 'catalyst'
                                  ? 'take action and create momentum'
                                  : gift.id === 'sage'
                                    ? 'access wisdom and make informed decisions'
                                    : 'innovate and bring new solutions into being'}
                        </div>
                      </motion.div>
                    ))}
                  </div>

                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.6 }}
                    className="mt-8 text-center bg-white/5 rounded-xl p-6 border border-white/10"
                  >
                    <Sparkles className="mx-auto mb-3 text-pink-400" size={32} />
                    <p className="text-gray-300 text-sm md:text-base leading-relaxed">
                      Your unique combination of gifts creates a powerful contribution pattern. When combined
                      with others' gifts, we create a complete, thriving ecosystem.
                    </p>
                  </motion.div>
                </motion.div>
              )}

              {/* Role Description */}
              {stage.showRole && (
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6"
                >
                  {(() => {
                    const role = getRoleDescription();
                    return (
                      <div className="bg-gradient-to-br from-pink-500/10 to-purple-500/10 rounded-2xl md:rounded-3xl p-6 md:p-10 border border-pink-500/20">
                        <div className="flex items-center gap-3 mb-6">
                          <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-to-br from-pink-400/20 to-purple-400/20 border border-pink-400/30 flex items-center justify-center">
                            <Target className="text-pink-400" size={32} />
                          </div>
                          <div>
                            <div className="text-sm text-gray-400 mb-1">Your Community Role</div>
                            <h3 className="text-2xl md:text-3xl font-semibold">{role.title}</h3>
                          </div>
                        </div>
                        <p className="text-gray-300 text-base md:text-lg leading-relaxed mb-8">
                          {role.description}
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {selectedGifts.map((gift) => (
                            <div
                              key={gift.id}
                              className={`bg-gradient-to-br ${giftColorMap[gift.color]} rounded-xl p-4 border-2`}
                            >
                              <gift.icon className={`${textColorMap[gift.color]} mb-2`} size={24} />
                              <div className="text-sm font-semibold">{gift.name}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}

                  <div className="bg-white/5 rounded-2xl p-6 md:p-8 border border-white/10">
                    <h4 className="text-lg md:text-xl mb-4 flex items-center gap-2">
                      <Users className="text-emerald-400" />
                      How You Contribute to Regeneration
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                        <div className="text-emerald-400 mb-2">🌱 To the Ecosystem</div>
                        <p className="text-gray-400">
                          Your gifts help create the conditions for collective flourishing and sustainable
                          prosperity.
                        </p>
                      </div>
                      <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                        <div className="text-blue-400 mb-2">🤝 To Community</div>
                        <p className="text-gray-400">
                          You strengthen the social fabric and help others discover their own unique
                          contributions.
                        </p>
                      </div>
                      <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                        <div className="text-purple-400 mb-2">✨ To Innovation</div>
                        <p className="text-gray-400">
                          Your perspective brings fresh approaches to challenges and opens new possibilities.
                        </p>
                      </div>
                      <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                        <div className="text-pink-400 mb-2">💫 To Yourself</div>
                        <p className="text-gray-400">
                          Living your gifts brings fulfillment and aligns your work with your authentic self.
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Final Stage - Ecosystem Visualization */}
              {stage.showCompletion && (
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col items-center justify-center min-h-[500px]"
                >
                  {/* Central Ecosystem Visual */}
                  <div className="relative w-full max-w-2xl aspect-square mb-8">
                    {/* Center Core - You */}
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.2, type: 'spring', stiffness: 150 }}
                      className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10"
                    >
                      <div className="w-24 h-24 md:w-32 md:h-32 rounded-full bg-gradient-to-br from-pink-400/30 to-purple-400/30 border-2 border-pink-400/50 flex items-center justify-center relative">
                        <Sparkles size={48} className="text-pink-400" />
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
                          className="absolute inset-0 rounded-full border-2 border-dashed border-purple-400/40"
                        />
                        <motion.div
                          animate={{ scale: [1, 1.2, 1] }}
                          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                          className="absolute inset-0 rounded-full bg-pink-400/10 blur-xl"
                        />
                      </div>
                    </motion.div>

                    {/* Orbiting Gifts */}
                    {selectedGifts.map((gift, index) => {
                      const angle = ((index * 360) / selectedGifts.length) * (Math.PI / 180);
                      const radius = 140; // Distance from center
                      const x = Math.cos(angle) * radius;
                      const y = Math.sin(angle) * radius;

                      return (
                        <motion.div
                          key={gift.id}
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{
                            scale: 1,
                            opacity: 1,
                            x: [x * 0.8, x * 1.1, x * 0.9, x],
                            y: [y * 0.8, y * 1.1, y * 0.9, y],
                          }}
                          transition={{
                            scale: { delay: 0.4 + index * 0.15, type: 'spring' },
                            opacity: { delay: 0.4 + index * 0.15 },
                            x: { delay: 1, duration: 4 + index, repeat: Infinity, ease: 'easeInOut' },
                            y: { delay: 1, duration: 4 + index, repeat: Infinity, ease: 'easeInOut' },
                          }}
                          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                          style={{
                            x: x,
                            y: y,
                          }}
                        >
                          <div
                            className={`w-20 h-20 md:w-24 md:h-24 rounded-2xl bg-gradient-to-br ${giftColorMap[gift.color]} border-2 flex flex-col items-center justify-center relative group`}
                          >
                            <gift.icon className={textColorMap[gift.color]} size={28} />
                            <div className="text-xs mt-1 font-semibold">{gift.name}</div>

                            {/* Pulsing glow effect */}
                            <motion.div
                              animate={{ scale: [1, 1.5, 1], opacity: [0.3, 0, 0.3] }}
                              transition={{ duration: 3 + index * 0.5, repeat: Infinity, ease: 'easeInOut' }}
                              className={`absolute inset-0 rounded-2xl ${giftColorMap[gift.color]} blur-lg`}
                            />

                            {/* Connection line to center */}
                            <svg
                              className="absolute top-1/2 left-1/2 -z-10"
                              style={{
                                width: Math.abs(x) * 2 + 100,
                                height: Math.abs(y) * 2 + 100,
                                left: x > 0 ? '-50%' : 'auto',
                                right: x < 0 ? '-50%' : 'auto',
                                top: y > 0 ? '-50%' : 'auto',
                                bottom: y < 0 ? '-50%' : 'auto',
                              }}
                            >
                              <motion.line
                                initial={{ pathLength: 0, opacity: 0 }}
                                animate={{ pathLength: 1, opacity: 0.3 }}
                                transition={{ delay: 0.6 + index * 0.15, duration: 0.8 }}
                                x1={x > 0 ? '0%' : '100%'}
                                y1={y > 0 ? '0%' : '100%'}
                                x2={x > 0 ? '100%' : '0%'}
                                y2={y > 0 ? '100%' : '0%'}
                                stroke="url(#gradient)"
                                strokeWidth="2"
                                strokeDasharray="4 4"
                              />
                              <defs>
                                <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                  <stop offset="0%" stopColor="#ec4899" stopOpacity="0.5" />
                                  <stop offset="100%" stopColor="#a855f7" stopOpacity="0.5" />
                                </linearGradient>
                              </defs>
                            </svg>
                          </div>
                        </motion.div>
                      );
                    })}

                    {/* Other community members (示意) */}
                    {[...Array(6)].map((_, index) => {
                      const angle = (index * 60 + 30) * (Math.PI / 180);
                      const radius = 220;
                      const x = Math.cos(angle) * radius;
                      const y = Math.sin(angle) * radius;

                      return (
                        <motion.div
                          key={`community-${index}`}
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{
                            scale: [0.8, 1, 0.8],
                            opacity: [0.3, 0.5, 0.3],
                          }}
                          transition={{
                            delay: 1 + index * 0.1,
                            duration: 3 + index * 0.3,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }}
                          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                          style={{
                            x: x,
                            y: y,
                          }}
                        >
                          <div className="w-12 h-12 md:w-16 md:h-16 rounded-full bg-gradient-to-br from-blue-400/20 to-emerald-400/20 border border-blue-400/30 flex items-center justify-center">
                            <Users size={20} className="text-blue-400/60" />
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>

                  {/* Text Content */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1.5 }}
                    className="text-center max-w-xl"
                  >
                    <h3 className="text-2xl md:text-3xl mb-4">The Ecosystem Thrives Together</h3>
                    <p className="text-gray-400 text-base md:text-lg leading-relaxed mb-6">
                      Your gifts (in color) connect with others in the community (in blue). When everyone
                      contributes their authentic gifts, we create a thriving regenerative ecosystem.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                      <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                        <div className="text-pink-400 text-2xl mb-2">∞</div>
                        <div className="font-semibold mb-1">Interconnected</div>
                        <div className="text-gray-500 text-xs">Every gift strengthens the whole</div>
                      </div>
                      <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                        <div className="text-emerald-400 text-2xl mb-2">🌱</div>
                        <div className="font-semibold mb-1">Regenerative</div>
                        <div className="text-gray-500 text-xs">Giving energizes the giver</div>
                      </div>
                      <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                        <div className="text-purple-400 text-2xl mb-2">✨</div>
                        <div className="font-semibold mb-1">Authentic</div>
                        <div className="text-gray-500 text-xs">You contribute as yourself</div>
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
