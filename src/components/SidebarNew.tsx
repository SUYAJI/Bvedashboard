import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { LayoutDashboard, Users, TrendingUp, Settings, BookOpen, DollarSign, Network, ChevronLeft, ChevronRight, Dna, Gamepad2, ArrowUp, X } from 'lucide-react';
import { useState, memo, useCallback, useEffect } from 'react';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { useIsMobile } from './ui/use-mobile';

interface SidebarProps {
  activeView: string;
  setActiveView: (view: string) => void;
  onOpenAI: () => void;
  isMobileSidebarOpen?: boolean;
  setIsMobileSidebarOpen?: (open: boolean) => void;
}

export const SidebarNew = memo(function SidebarNew({ activeView, setActiveView, onOpenAI, isMobileSidebarOpen, setIsMobileSidebarOpen }: SidebarProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const shouldReduceMotion = useReducedMotion();
  const isMobile = useIsMobile();

  // On mobile, sidebar should be collapsed by default
  useEffect(() => {
    if (isMobile) {
      setIsExpanded(false);
    }
  }, [isMobile]);

  // Close mobile sidebar when clicking outside
  useEffect(() => {
    if (isMobile && isMobileSidebarOpen) {
      const handleClickOutside = (e: MouseEvent) => {
        const target = e.target as HTMLElement;
        if (!target.closest('aside') && !target.closest('[aria-label*="menu"]')) {
          setIsMobileSidebarOpen?.(false);
        }
      };
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isMobile, isMobileSidebarOpen, setIsMobileSidebarOpen]);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (isMobile && isMobileSidebarOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobile, isMobileSidebarOpen]);

  const toggleExpanded = useCallback(() => {
    setIsExpanded(prev => !prev);
  }, []);

  const handleNavClick = useCallback((viewId: string) => {
    setActiveView(viewId);
    // Close mobile sidebar on navigation
    if (isMobile && setIsMobileSidebarOpen) {
      setIsMobileSidebarOpen(false);
    }
  }, [setActiveView, setIsMobileSidebarOpen, isMobile]);

  const handleBackToTop = useCallback(() => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }, []);

  const navItems = [
    { id: 'overview', icon: LayoutDashboard, label: 'Overview' },
    { id: 'blueprint', icon: Dna, label: 'Blueprint DNA' },
    { id: 'layers', icon: Network, label: 'Layers' },
    { id: 'communities', icon: Users, label: 'Communities' },
    { id: 'economics', icon: DollarSign, label: 'Economics' },
    { id: 'academy', icon: BookOpen, label: 'Academy' },
    { id: 'simulator', icon: Gamepad2, label: 'Simulator' },
    { id: 'analytics', icon: TrendingUp, label: 'Analytics' },
    { id: 'settings', icon: Settings, label: 'Settings' },
  ];

  // Mobile sidebar classes
  const mobileClasses = isMobile
    ? `fixed inset-y-0 left-0 z-[60] transform transition-transform duration-300 ease-in-out ${
        isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`
    : 'sticky top-0';

  return (
    <>
      {/* Mobile overlay */}
      {isMobile && isMobileSidebarOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setIsMobileSidebarOpen?.(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[59] lg:hidden"
          aria-hidden="true"
        />
      )}

      <motion.aside
        initial={shouldReduceMotion ? { opacity: 1 } : { x: isMobile ? -280 : -100, opacity: 0 }}
        animate={shouldReduceMotion ? {} : { 
          x: isMobile ? (isMobileSidebarOpen ? 0 : -280) : 0, 
          opacity: 1,
          width: isMobile ? 280 : (isExpanded ? 240 : 80)
        }}
        transition={shouldReduceMotion ? {} : { duration: 0.3, ease: 'easeInOut' }}
        className={`bg-black/40 backdrop-blur-xl border-r border-white/5 flex flex-col py-8 h-screen relative ${mobileClasses} ${
          isMobile ? 'w-[280px] max-w-[85vw]' : ''
        } ${isMobile && !isMobileSidebarOpen ? 'hidden' : ''}`}
        role="navigation"
        aria-label="Main navigation"
        id="mobile-navigation"
        aria-hidden={isMobile && !isMobileSidebarOpen}
      >
      {/* Mobile Close Button */}
      {isMobile && (
        <div className="flex items-center justify-between px-6 mb-4 pt-4">
          <motion.button
            whileHover={shouldReduceMotion ? {} : { scale: 1.05 }}
            transition={shouldReduceMotion ? {} : { duration: 0.3 }}
            onClick={() => handleNavClick('overview')}
            className="cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-black rounded-lg p-2 -ml-2"
            aria-label="Go to overview"
          >
            <h2 className="text-xl bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent tracking-tight">
              Blue Voice
            </h2>
          </motion.button>
          <motion.button
            whileHover={shouldReduceMotion ? {} : { scale: 1.05 }}
            whileTap={shouldReduceMotion ? {} : { scale: 0.95 }}
            onClick={() => setIsMobileSidebarOpen?.(false)}
            className="w-10 h-10 rounded-full glass-button flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-black touch-target"
            aria-label="Close mobile menu"
          >
            <X size={18} className="text-gray-300" aria-hidden="true" />
          </motion.button>
        </div>
      )}

      {/* Desktop Logo */}
      {!isMobile && (
        <div className="px-6 mb-8">
          <motion.button
            whileHover={shouldReduceMotion ? {} : { scale: 1.05 }}
            transition={shouldReduceMotion ? {} : { duration: 0.3 }}
            onClick={() => setActiveView('overview')}
            className="cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-black rounded-lg p-2 -ml-2"
            aria-label="Go to overview"
          >
            {isExpanded ? (
              <h2 className="text-xl bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent tracking-tight">
                Blue Voice
              </h2>
            ) : (
              <h2 className="text-lg bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent tracking-tight text-center">
                BV
              </h2>
            )}
          </motion.button>
        </div>
      )}

      <div className="w-full h-px bg-gradient-to-r from-transparent via-white/10 to-transparent mb-6" />

      {/* AI Assistant Orb */}
      <div className={`px-4 mb-6 ${isExpanded ? '' : 'flex justify-center'}`}>
        <motion.button
          whileHover={shouldReduceMotion ? {} : { scale: 1.05 }}
          whileTap={shouldReduceMotion ? {} : { scale: 0.95 }}
          onClick={onOpenAI}
          className={`relative rounded-full bg-gradient-to-br from-cyan-500/10 via-blue-500/10 to-teal-500/10 border border-white/10 hover:border-cyan-500/30 transition-all overflow-hidden focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-black min-h-[44px] touch-target ${
            isExpanded ? 'w-full p-4' : 'w-12 h-12 p-0 flex items-center justify-center'
          }`}
          aria-label="Open AI Assistant"
          aria-expanded="false"
        >
          {/* Animated glow */}
          {!shouldReduceMotion && (
            <motion.div
              animate={{
                opacity: [0.3, 0.6, 0.3],
                scale: [1, 1.2, 1],
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="absolute inset-0 bg-cyan-400/20 rounded-2xl blur-xl"
              aria-hidden="true"
            />
          )}

          <div className={`relative flex items-center ${isExpanded ? 'gap-3' : 'justify-center'}`}>
            {/* AI Orb */}
            <div className={`${isExpanded ? 'w-10 h-10' : 'w-8 h-8'} flex-shrink-0 relative`}>
              <motion.div
                animate={{
                  rotate: 360,
                }}
                transition={{
                  duration: 20,
                  repeat: Infinity,
                  ease: "linear"
                }}
                className="relative w-full h-full"
              >
                {/* Outer glow */}
                <motion.div
                  animate={{
                    scale: [1, 1.3, 1],
                    opacity: [0.4, 0.7, 0.4],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                  className="absolute inset-0 rounded-full bg-gradient-to-br from-cyan-400/50 via-blue-400/50 to-teal-400/50 blur-lg"
                />
                
                {/* Main sphere */}
                <div className="absolute inset-0.5 rounded-full bg-gradient-to-br from-cyan-400/60 via-blue-500/50 to-teal-500/60" />
                
                {/* Glass highlight */}
                <div className="absolute inset-0.5 rounded-full bg-gradient-to-br from-white/30 via-transparent to-transparent"
                     style={{ clipPath: 'circle(50% at 30% 30%)' }} />
                
                {/* Core */}
                <motion.div
                  animate={{
                    scale: [1, 1.4, 1],
                    opacity: [0.6, 0.9, 0.6],
                  }}
                  transition={{
                    duration: 1.5,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                  className="absolute inset-2 rounded-full bg-white/60 blur-sm"
                />
              </motion.div>
            </div>
            
            <AnimatePresence>
              {isExpanded && (
                <motion.div
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: 'auto' }}
                  exit={{ opacity: 0, width: 0 }}
                  className="overflow-hidden"
                >
                  <div className="text-sm">AI Assistant</div>
                  <div className="text-xs text-gray-500">Ask anything</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.button>
      </div>

      <div className="w-full h-px bg-gradient-to-r from-transparent via-white/10 to-transparent mb-6" />

      {/* Navigation Items */}
      <nav className="flex-1 px-4 space-y-2 overflow-y-auto" aria-label="Main navigation menu">
        {navItems.map((item, index) => (
          <motion.button
            key={item.id}
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, x: -20 }}
            animate={shouldReduceMotion ? {} : { opacity: 1, x: 0 }}
            transition={shouldReduceMotion ? {} : { delay: index * 0.05 }}
            whileHover={shouldReduceMotion || isMobile ? {} : { x: 5 }}
            whileTap={shouldReduceMotion ? {} : { scale: 0.95 }}
            onClick={() => handleNavClick(item.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleNavClick(item.id);
              }
            }}
            className={`relative w-full rounded-2xl flex items-center transition-all group focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-black min-h-[48px] touch-target ${
              isMobile ? 'px-4 py-3' : (isExpanded ? 'px-4 py-3' : 'px-0 py-3 justify-center')
            } ${
              activeView === item.id
                ? 'text-white bg-white/5'
                : 'text-gray-500 hover:text-gray-300'
            }`}
            aria-label={item.label}
            aria-current={activeView === item.id ? 'page' : undefined}
          >
            {activeView === item.id && (
              <motion.div
                layoutId="activeTab"
                className="absolute inset-0 bg-gradient-to-br from-blue-500/20 via-purple-500/20 to-pink-500/20 rounded-2xl"
                transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
              />
            )}
            {activeView === item.id && (
              <div className="absolute inset-0 bg-gradient-to-br from-blue-400/10 via-purple-400/10 to-pink-400/10 rounded-2xl blur-xl" />
            )}
            
            <item.icon size={isMobile ? 22 : 20} className={`relative z-10 flex-shrink-0 ${isExpanded || isMobile ? '' : ''}`} aria-hidden="true" />
            
            <AnimatePresence>
              {(isExpanded || isMobile) && (
                <motion.span
                  initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, width: 0 }}
                  animate={shouldReduceMotion ? {} : { opacity: 1, width: 'auto' }}
                  exit={shouldReduceMotion ? {} : { opacity: 0, width: 0 }}
                  className="relative z-10 ml-3 text-sm md:text-base overflow-hidden whitespace-nowrap"
                >
                  {item.label}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        ))}
      </nav>

      {/* Back to Top Button */}
      <div className={`px-4 mb-3 mt-auto ${isExpanded ? '' : 'flex justify-center'}`}>
        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          whileHover={{ scale: 1.05, y: -2 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleBackToTop}
          className={`relative rounded-2xl bg-gradient-to-br from-green-500/20 via-emerald-500/20 to-teal-500/20 backdrop-blur-xl border border-green-500/30 hover:border-green-500/50 transition-all overflow-hidden shadow-lg shadow-green-500/10 ${
            isExpanded ? 'w-full p-3' : 'w-14 h-14 p-0 flex items-center justify-center'
          }`}
          style={{ 
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)'
          }}
        >
          {/* Animated glow on hover */}
          <motion.div
            initial={{ opacity: 0 }}
            whileHover={{ opacity: 0.6 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 bg-green-400/30 rounded-2xl blur-xl"
          />

          <div className={`relative flex items-center ${isExpanded ? 'gap-3' : 'justify-center'}`}>
            <motion.div
              whileHover={{ y: -3 }}
              transition={{ type: "spring", stiffness: 400, damping: 10 }}
            >
              <ArrowUp size={20} className="text-green-400 flex-shrink-0" />
            </motion.div>
            
            <AnimatePresence>
              {isExpanded && (
                <motion.div
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: 'auto' }}
                  exit={{ opacity: 0, width: 0 }}
                  className="overflow-hidden"
                >
                  <div className="text-sm text-green-400 whitespace-nowrap">Back to Top</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.button>
      </div>

      {/* User Profile */}
      <div className={`px-4 ${isExpanded ? '' : 'flex justify-center'}`}>
        <motion.div
          whileHover={{ scale: 1.05 }}
          onClick={() => setActiveView('profile')}
          className={`rounded-full bg-white/5 border border-white/10 cursor-pointer overflow-hidden flex items-center ${
            isExpanded ? 'p-3 gap-3' : 'w-12 h-12 justify-center'
          }`}
        >
          <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0">
            <ImageWithFallback 
              src="https://images.squarespace-cdn.com/content/v1/639a360d904c730e008d2549/01f02ec2-68b8-477e-a33c-a22164c56c06/hero-michkael-3.jpg?format=1000w"
              alt="Profile"
              className="w-full h-full object-cover"
            />
          </div>
          <AnimatePresence>
            {isExpanded && (
              <motion.div
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }}
                className="overflow-hidden"
              >
                <div className="text-sm">Michkael</div>
                <div className="text-xs text-gray-500">Orchestrator</div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Desktop Toggle Button - Hidden on mobile */}
      {!isMobile && (
        <motion.button
          whileHover={shouldReduceMotion ? {} : { scale: 1.1 }}
          whileTap={shouldReduceMotion ? {} : { scale: 0.9 }}
          onClick={toggleExpanded}
          className="absolute -right-3 top-20 w-8 h-8 bg-white/10 backdrop-blur-xl border border-white/20 rounded-full flex items-center justify-center hover:bg-white/20 transition-colors z-50 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-black min-h-[44px] min-w-[44px] touch-target"
          aria-label={isExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
          aria-expanded={isExpanded}
        >
          <span className="sr-only">{isExpanded ? 'Collapse' : 'Expand'} sidebar</span>
          {isExpanded ? <ChevronLeft size={14} aria-hidden="true" /> : <ChevronRight size={14} aria-hidden="true" />}
        </motion.button>
      )}
    </motion.aside>
    </>
  );
});
