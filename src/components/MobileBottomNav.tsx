import { motion, useReducedMotion } from 'motion/react';
import { LayoutDashboard, Users, TrendingUp, Settings, BookOpen, DollarSign, Network, Dna, Gamepad2 } from 'lucide-react';
import { memo } from 'react';

interface MobileBottomNavProps {
  activeView: string;
  onNavigate: (view: string) => void;
}

export const MobileBottomNav = memo(function MobileBottomNav({ activeView, onNavigate }: MobileBottomNavProps) {
  const shouldReduceMotion = useReducedMotion();

  const navItems = [
    { id: 'overview', icon: LayoutDashboard, label: 'Overview' },
    { id: 'communities', icon: Users, label: 'Communities' },
    { id: 'economics', icon: DollarSign, label: 'Economics' },
    { id: 'analytics', icon: TrendingUp, label: 'Analytics' },
    { id: 'settings', icon: Settings, label: 'Settings' },
  ];

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 bg-black/95 backdrop-blur-xl border-t border-white/10 lg:hidden"
      role="navigation"
      aria-label="Mobile bottom navigation"
    >
      <div className="flex items-center justify-around px-2 py-2 safe-area-inset-bottom">
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <motion.button
              key={item.id}
              whileHover={shouldReduceMotion ? {} : { scale: 1.1 }}
              whileTap={shouldReduceMotion ? {} : { scale: 0.9 }}
              onClick={() => onNavigate(item.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onNavigate(item.id);
                }
              }}
              className={`flex flex-col items-center justify-center gap-1 px-3 py-2 rounded-xl min-w-[60px] min-h-[60px] touch-target focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-black transition-colors ${
                isActive
                  ? 'text-cyan-400 bg-cyan-400/10'
                  : 'text-gray-500 hover:text-gray-300'
              }`}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
            >
              <item.icon size={20} className="flex-shrink-0" aria-hidden="true" />
              <span className="text-[10px] font-medium leading-tight">{item.label}</span>
              {isActive && (
                <motion.div
                  layoutId="mobile-active-indicator"
                  className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-cyan-400"
                  transition={shouldReduceMotion ? {} : { type: 'spring', stiffness: 500, damping: 30 }}
                />
              )}
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
});

