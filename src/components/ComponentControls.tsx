import { motion, AnimatePresence } from 'motion/react';
import { MoreVertical, Eye, EyeOff, Minimize2, Maximize2, BarChart3, List } from 'lucide-react';
import { useState } from 'react';

interface ComponentControlsProps {
  onHide?: () => void;
  onMinimize?: () => void;
  onExpand?: () => void;
  onToggleView?: () => void;
  hasViewToggle?: boolean;
  currentView?: 'visual' | 'text';
  isMinimized?: boolean;
}

export function ComponentControls({ 
  onHide, 
  onMinimize, 
  onExpand, 
  onToggleView,
  hasViewToggle = false,
  currentView = 'visual',
  isMinimized = false
}: ComponentControlsProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(!isOpen)}
        className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 backdrop-blur-xl border border-white/10 flex items-center justify-center transition-colors"
      >
        <MoreVertical size={16} className="text-gray-400" />
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 z-40"
            />
            
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -10 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 top-10 z-50 w-48 bg-black/95 backdrop-blur-2xl border border-white/10 rounded-2xl overflow-hidden shadow-2xl"
            >
              <div className="p-2 space-y-1">
                {hasViewToggle && (
                  <motion.button
                    whileHover={{ x: 5 }}
                    onClick={() => {
                      onToggleView?.();
                      setIsOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 hover:bg-white/10 rounded-xl transition-colors text-sm"
                  >
                    {currentView === 'visual' ? (
                      <>
                        <List size={16} className="text-gray-400" />
                        <span>Text View</span>
                      </>
                    ) : (
                      <>
                        <BarChart3 size={16} className="text-gray-400" />
                        <span>Visual View</span>
                      </>
                    )}
                  </motion.button>
                )}

                {onMinimize && !isMinimized && (
                  <motion.button
                    whileHover={{ x: 5 }}
                    onClick={() => {
                      onMinimize();
                      setIsOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 hover:bg-white/10 rounded-xl transition-colors text-sm"
                  >
                    <Minimize2 size={16} className="text-gray-400" />
                    <span>Minimize</span>
                  </motion.button>
                )}

                {onExpand && isMinimized && (
                  <motion.button
                    whileHover={{ x: 5 }}
                    onClick={() => {
                      onExpand();
                      setIsOpen(false);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 hover:bg-white/10 rounded-xl transition-colors text-sm"
                  >
                    <Maximize2 size={16} className="text-gray-400" />
                    <span>Expand</span>
                  </motion.button>
                )}

                {onHide && (
                  <>
                    <div className="h-px bg-white/10 my-1" />
                    <motion.button
                      whileHover={{ x: 5 }}
                      onClick={() => {
                        onHide();
                        setIsOpen(false);
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2 hover:bg-cyan-500/10 rounded-xl transition-colors text-sm text-cyan-400"
                    >
                      <EyeOff size={16} />
                      <span>Collapse</span>
                    </motion.button>
                  </>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}