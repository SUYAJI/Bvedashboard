import { motion } from 'motion/react';
import { PersonalHeader } from '../PersonalHeader';
import { QuickAccessMenu } from '../QuickAccessMenu';
import { LayerCards } from '../LayerCards';
import { MetricsSection } from '../MetricsSection';
import { PilotProgram } from '../PilotProgram';
import { VisionCard } from '../VisionCard';
import { memo } from 'react';

interface OverviewPageProps {
  onNavigate?: (view: string) => void;
}

export const OverviewPage = memo(function OverviewPage({ onNavigate }: OverviewPageProps) {
  const navigate = onNavigate || (() => {});

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="p-4 md:p-8 max-w-[1600px] mx-auto"
    >
      <PersonalHeader />
      
      <QuickAccessMenu onNavigate={navigate} />

      <VisionCard />
      
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-6 mb-6">
        <LayerCards onNavigate={onNavigate} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 md:gap-6 mb-6">
        <MetricsSection onNavigate={onNavigate} />
      </div>

      <PilotProgram onNavigate={onNavigate} />
    </motion.div>
  );
});