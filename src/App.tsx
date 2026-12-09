import { useState, useCallback, useMemo, lazy, Suspense } from 'react';
import { SidebarNew } from './components/SidebarNew';
import { HeaderFixed } from './components/HeaderFixed';
import { OverviewPage } from './components/pages/OverviewPage';
import { LayersPage } from './components/pages/LayersPage';
import { CommunitiesPage } from './components/pages/CommunitiesPage';
import { CommunitiesPageEnhanced } from './components/pages/CommunitiesPageEnhanced';
import { EconomicsPage } from './components/pages/EconomicsPage';
import { AcademyPage } from './components/pages/AcademyPage';
import { AnalyticsPage } from './components/pages/AnalyticsPage';
import { SettingsPage } from './components/pages/SettingsPage';
import { LearnPage } from './components/pages/LearnPage';
import { ConnectionsPage } from './components/pages/ConnectionsPage';
import { NetworksPage } from './components/pages/NetworksPage';
import { CreatorPage } from './components/pages/CreatorPage';
import { ResourcesPage } from './components/pages/ResourcesPage';
import { ProjectsPage } from './components/pages/ProjectsPage';
import { MarketplacePage } from './components/pages/MarketplacePage';
import { AIAssistant } from './components/AIAssistant';
import { PageGuide } from './components/PageGuide';
import { PageGuideButton } from './components/PageGuideButton';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FocusPage } from './components/pages/FocusPage';
import { BlueprintPage } from './components/pages/BlueprintPage';
import { SimulatorPage } from './components/pages/SimulatorPage';
import { ProfilePage } from './components/pages/ProfilePage';
import { PublicProfilePage } from './components/pages/PublicProfilePage';
import { MobileBottomNav } from './components/MobileBottomNav';
import { motion, AnimatePresence } from 'motion/react';
import { useIsMobile } from './components/ui/use-mobile';

// Lazy load SplashScreen to prevent Three.js from being loaded multiple times
const SplashScreen = lazy(() => import('./components/SplashScreen'));

export default function App() {
  const [activeView, setActiveView] = useState('overview');
  const [publicProfileUserId, setPublicProfileUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAIOpen, setIsAIOpen] = useState(false);
  const [isPageGuideOpen, setIsPageGuideOpen] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const isMobile = useIsMobile();

  // Memoize callbacks to prevent unnecessary re-renders
  const handleSetActiveView = useCallback((view: string, userId?: string) => {
    if (view === 'public-profile' && userId) {
      setPublicProfileUserId(userId);
    } else {
      setPublicProfileUserId(null);
    }
    setActiveView(view);
    setIsPageGuideOpen(false); // Close guide when changing pages
  }, []);

  const handleBackToConnections = useCallback(() => {
    setActiveView('connections');
    setPublicProfileUserId(null);
  }, []);

  const handleOpenAI = useCallback(() => {
    setIsMobileSidebarOpen(false);
    setIsAIOpen(true);
  }, []);

  const handleCloseAI = useCallback(() => {
    setIsAIOpen(false);
  }, []);

  const handleOpenPageGuide = useCallback(() => {
    setIsPageGuideOpen(true);
  }, []);

  const handleClosePageGuide = useCallback(() => {
    setIsPageGuideOpen(false);
  }, []);

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
  }, []);

  // Memoize the current page component
  const currentPage = useMemo(() => {
    switch (activeView) {
      case 'overview':
        return <OverviewPage onNavigate={handleSetActiveView} />;
      case 'layers':
        return <LayersPage />;
      case 'communities':
        return <CommunitiesPageEnhanced />;
      case 'economics':
        return <EconomicsPage />;
      case 'academy':
        return <AcademyPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'settings':
        return <SettingsPage />;
      case 'learn':
        return <LearnPage />;
      case 'connections':
        return <ConnectionsPage onNavigate={handleSetActiveView} />;
      case 'public-profile':
        return publicProfileUserId ? (
          <PublicProfilePage userId={publicProfileUserId} onBack={handleBackToConnections} />
        ) : (
          <ConnectionsPage onNavigate={handleSetActiveView} />
        );
      case 'networks':
        return <NetworksPage />;
      case 'creator':
        return <CreatorPage />;
      case 'resources':
        return <ResourcesPage />;
      case 'projects':
        return <ProjectsPage />;
      case 'marketplace':
        return <MarketplacePage />;
      case 'focus':
        return <FocusPage />;
      case 'blueprint':
        return <BlueprintPage />;
      case 'simulator':
        return <SimulatorPage />;
      case 'profile':
        return <ProfilePage />;
      default:
        return <OverviewPage onNavigate={handleSetActiveView} />;
    }
  }, [activeView, handleSetActiveView, publicProfileUserId, handleBackToConnections]);

  return (
    <ErrorBoundary>
      <AnimatePresence>
        {showSplash && <Suspense fallback={<div>Loading...</div>}><SplashScreen onComplete={handleSplashComplete} /></Suspense>}
      </AnimatePresence>

      {!showSplash && (
        <div className="min-h-screen bg-black text-white relative overflow-hidden">
          {/* Minimal ambient background */}
          <div className="fixed inset-0 pointer-events-none opacity-30" aria-hidden="true">
            <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-cyan-500/5 rounded-full blur-[200px]" />
            <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] bg-blue-500/5 rounded-full blur-[200px]" />
          </div>

          <div className="flex relative z-10">
            {/* Desktop Sidebar - Hidden on mobile */}
            {!isMobile && (
              <SidebarNew 
                activeView={activeView} 
                setActiveView={handleSetActiveView}
                onOpenAI={handleOpenAI}
                isMobileSidebarOpen={isMobileSidebarOpen}
                setIsMobileSidebarOpen={setIsMobileSidebarOpen}
              />
            )}
            
            {/* Mobile Sidebar - Shown when menu is open */}
            {isMobile && (
              <SidebarNew 
                activeView={activeView} 
                setActiveView={handleSetActiveView}
                onOpenAI={handleOpenAI}
                isMobileSidebarOpen={isMobileSidebarOpen}
                setIsMobileSidebarOpen={setIsMobileSidebarOpen}
              />
            )}
            
            <main id="main-content" className="flex-1 min-h-screen pb-20 lg:pb-0" role="main">
              <HeaderFixed 
                onNavigate={handleSetActiveView}
                onMobileMenuToggle={() => setIsMobileSidebarOpen(prev => !prev)}
                isMobileMenuOpen={isMobileSidebarOpen}
              />
              
              <ErrorBoundary>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeView}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    {currentPage}
                  </motion.div>
                </AnimatePresence>
              </ErrorBoundary>
            </main>
          </div>

          {/* Mobile Bottom Navigation */}
          {isMobile && (
            <MobileBottomNav activeView={activeView} onNavigate={handleSetActiveView} />
          )}

          <AIAssistant isOpen={isAIOpen} onClose={handleCloseAI} />
          <PageGuide isOpen={isPageGuideOpen} onClose={handleClosePageGuide} currentPage={activeView} />
          <PageGuideButton onClick={handleOpenPageGuide} />
        </div>
      )}
    </ErrorBoundary>
  );
}
