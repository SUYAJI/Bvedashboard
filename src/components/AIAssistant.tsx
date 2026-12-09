import { motion, AnimatePresence } from 'motion/react';
import { X, Send, Sparkles, Save, Image as ImageIcon, BarChart3, Download, FileText, Lightbulb } from 'lucide-react';
import { useState, useEffect } from 'react';
import { CSSOrb } from './CSSOrb';
import { TypewriterText } from './simulations/TypewriterText';
import { useFocusTrap } from '../utils/hooks/useFocusTrap';
import { useKeyboardNav } from '../utils/hooks/useKeyboardNav';

interface AIAssistantProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AIAssistant({ isOpen, onClose }: AIAssistantProps) {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant', content: string, timestamp: Date }>>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [savedInsights, setSavedInsights] = useState<string[]>([]);

  // Accessibility hooks
  const modalRef = useFocusTrap(isOpen);
  useKeyboardNav({ isOpen, onClose });

  // Initial greeting when opened
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      setTimeout(() => {
        setMessages([
          { 
            role: 'assistant', 
            content: 'Hello Michael! I\'m your Sovereign AI assistant. I can help you visualize data, generate reports, analyze your ecosystem, and provide strategic insights. What would you like to explore today?',
            timestamp: new Date()
          }
        ]);
      }, 300);
    }
  }, [isOpen]);

  const handleSend = () => {
    if (!message.trim()) return;
    
    const userMessage = { role: 'user' as const, content: message, timestamp: new Date() };
    setMessages(prev => [...prev, userMessage]);
    setMessage('');
    setIsTyping(true);
    
    // Simulate AI response
    setTimeout(() => {
      const responses = [
        'Based on your current ecosystem data, I\'ve identified several opportunities for growth. Your community engagement is up 42% this quarter, and the economic circulation is showing positive trends.',
        'I\'ve analyzed the cooperation patterns across your pods. The data suggests that cross-pod collaboration could increase value distribution by approximately 28%.',
        'Your regenerative initiatives are performing exceptionally well. The sustainability metrics show a 156% improvement over the baseline projections.',
        'I can see some interesting correlations in your analytics. Would you like me to generate a detailed visualization of the network effects?',
      ];
      
      const randomResponse = responses[Math.floor(Math.random() * responses.length)];
      setMessages(prev => [...prev, { role: 'assistant', content: randomResponse, timestamp: new Date() }]);
      setIsTyping(false);
    }, 1500);
  };

  const handleVisualizeData = () => {
    setIsTyping(true);
    setTimeout(() => {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '📊 Generating data visualization... I\'ve analyzed your ecosystem metrics across all 8 layers. Your cooperation score is 87%, community engagement is trending upward at +42%, and economic circulation has generated $32,736 this quarter. The Blueprint DNA shows strong alignment with regenerative principles.',
        timestamp: new Date()
      }]);
      setIsTyping(false);
    }, 1000);
  };

  const handleGenerateReport = () => {
    setIsTyping(true);
    setTimeout(() => {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '📄 Comprehensive Ecosystem Report Generated!\n\nKey Highlights:\n• Active Pods: 8 (Portland Metro Area)\n• Community Members: 156 active participants\n• Economic Impact: $32,736 local circulation\n• Growth Rate: +42% quarter-over-quarter\n• Sustainability Score: 94/100\n• Cooperation Index: 87%\n\nRecommendation: Focus on inter-pod collaboration and expand the Academy program to accelerate growth.',
        timestamp: new Date()
      }]);
      setIsTyping(false);
    }, 1200);
  };

  const handleSaveInsight = () => {
    if (messages.length > 0) {
      const lastAssistantMessage = [...messages].reverse().find(m => m.role === 'assistant');
      if (lastAssistantMessage && !savedInsights.includes(lastAssistantMessage.content)) {
        setSavedInsights(prev => [...prev, lastAssistantMessage.content]);
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: '✅ Insight saved to your knowledge base! You can access it anytime from your dashboard.',
          timestamp: new Date()
        }]);
      }
    }
  };

  const handleSuggestIdeas = () => {
    setIsTyping(true);
    setTimeout(() => {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '💡 Strategic Ideas for Your Ecosystem:\n\n1. Launch a "Cooperation Circle" - weekly gatherings for cross-pod collaboration\n2. Create a local currency pilot to boost economic circulation\n3. Develop an "AI Apprentice" program to train community members\n4. Implement a regenerative scoring system with gamification\n5. Host a Blue Voice Summit to attract new members and partners',
        timestamp: new Date()
      }]);
      setIsTyping(false);
    }, 1300);
  };

  const quickActions = [
    { icon: BarChart3, label: 'Visualize Data', color: 'from-cyan-500 to-cyan-600', action: handleVisualizeData },
    { icon: FileText, label: 'Generate Report', color: 'from-blue-500 to-blue-600', action: handleGenerateReport },
    { icon: Save, label: 'Save Insight', color: 'from-teal-500 to-teal-600', action: handleSaveInsight },
    { icon: Lightbulb, label: 'Suggest Ideas', color: 'from-purple-500 to-purple-600', action: handleSuggestIdeas },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-md z-50"
          />

          {/* Modal */}
          <motion.div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="blue-assistant-title"
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0 }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="fixed bottom-0 left-0 right-0 z-50 mx-auto max-w-5xl"
          >
            <div className="blue-assistant-panel bg-black/95 border-t border-white/10 rounded-t-3xl shadow-2xl backdrop-blur-xl">
              {/* Header with Large Orb */}
              <div className="relative p-8 border-b border-white/5 bg-gradient-to-b from-cyan-500/5 to-transparent">
                {/* Animated background glow */}
                <motion.div
                  animate={{
                    opacity: [0.1, 0.2, 0.1],
                    scale: [1, 1.1, 1],
                  }}
                  transition={{
                    duration: 4,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-96 bg-gradient-to-br from-cyan-500/30 via-blue-500/30 to-teal-500/30 rounded-full blur-[100px]"
                />
                
                <div className="relative flex flex-col items-center">
                  {/* Large Rotating Orb */}
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", duration: 0.8 }}
                    className="mb-6"
                  >
                    <CSSOrb size={120} />
                  </motion.div>
                  
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="text-center"
                  >
                    <h2 id="blue-assistant-title" className="text-3xl mb-2 flex items-center justify-center gap-3 tracking-tight">
                      <Sparkles size={28} className="text-cyan-400" />
                      Sovereign AI Assistant
                    </h2>
                    <p className="text-base text-gray-400">Your intelligent guide to the Blue Voice ecosystem</p>
                  </motion.div>

                  <motion.button
                    whileHover={{ scale: 1.1, rotate: 90 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={onClose}
                    aria-label="Close assistant"
                    className="absolute top-0 right-0 w-12 h-12 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors border border-white/10"
                  >
                    <X size={20} />
                  </motion.button>
                </div>
              </div>

              {/* Messages - Chat Interface */}
              <div className="blue-assistant-messages p-8 space-y-6 bg-gradient-to-b from-transparent to-black/20">
                {messages.map((msg, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ delay: index * 0.05 }}
                    className={`flex items-start gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
                  >
                    {/* Avatar/Orb */}
                    {msg.role === 'assistant' && (
                      <div className="flex-shrink-0 w-12 h-12">
                        <CSSOrb size={48} />
                      </div>
                    )}
                    {msg.role === 'user' && (
                      <div className="flex-shrink-0 w-12 h-12 rounded-full bg-gradient-to-br from-blue-400/50 via-purple-400/50 to-pink-400/50 flex items-center justify-center text-lg">
                        M
                      </div>
                    )}

                    {/* Message Bubble */}
                    <div className={`flex-1 ${msg.role === 'user' ? 'flex justify-end' : ''}`}>
                      <div className={`max-w-[85%] rounded-2xl p-5 ${
                        msg.role === 'user' 
                          ? 'bg-gradient-to-br from-blue-500/20 to-purple-500/20 border border-blue-500/30' 
                          : 'bg-white/5 border border-white/10'
                      }`}>
                        {msg.role === 'assistant' && index === messages.length - 1 && !isTyping ? (
                          <p className="text-base leading-relaxed whitespace-pre-line">
                            <TypewriterText text={msg.content} speed={15} />
                          </p>
                        ) : (
                          <p className="text-base leading-relaxed whitespace-pre-line">{msg.content}</p>
                        )}
                        <div className="mt-2 text-xs text-gray-600">
                          {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}

                {/* Typing Indicator */}
                {isTyping && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-start gap-4"
                  >
                    <div className="w-12 h-12">
                      <CSSOrb size={48} />
                    </div>
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
                      <div className="flex gap-2">
                        <motion.div
                          animate={{ opacity: [0.3, 1, 0.3] }}
                          transition={{ duration: 1, repeat: Infinity, delay: 0 }}
                          className="w-2 h-2 bg-cyan-400 rounded-full"
                        />
                        <motion.div
                          animate={{ opacity: [0.3, 1, 0.3] }}
                          transition={{ duration: 1, repeat: Infinity, delay: 0.2 }}
                          className="w-2 h-2 bg-cyan-400 rounded-full"
                        />
                        <motion.div
                          animate={{ opacity: [0.3, 1, 0.3] }}
                          transition={{ duration: 1, repeat: Infinity, delay: 0.4 }}
                          className="w-2 h-2 bg-cyan-400 rounded-full"
                        />
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Quick Actions & Input */}
              <div className="px-8 py-6 border-t border-white/5 bg-black/40 backdrop-blur-xl">
                <div className="flex flex-wrap gap-3 mb-4">
                  {quickActions.map((action, index) => (
                    <motion.button
                      key={action.label}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.3 + index * 0.1 }}
                      whileHover={{ scale: 1.05, y: -2 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={action.action}
                      className={`flex items-center gap-2 px-5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-cyan-500/30 rounded-xl text-sm transition-all group`}
                    >
                      <action.icon size={18} className="text-cyan-400 group-hover:scale-110 transition-transform" />
                      {action.label}
                    </motion.button>
                  ))}
                </div>

                {/* Input */}
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                    placeholder="Ask me anything about your ecosystem..."
                    className="flex-1 min-w-0 px-5 py-4 bg-white/5 border border-white/10 rounded-2xl focus:outline-none focus:border-cyan-500/50 transition-colors text-base placeholder:text-gray-600"
                  />
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleSend}
                    aria-label="Send message"
                    className="px-8 py-4 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 rounded-2xl flex items-center gap-2 transition-all shadow-lg shadow-cyan-500/20"
                  >
                    <Send size={20} />
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
