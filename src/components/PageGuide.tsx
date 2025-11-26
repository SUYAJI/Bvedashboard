import { motion, AnimatePresence } from 'motion/react';
import { X, Info, Sparkles, Network, Users, DollarSign, BookOpen, Gamepad2, TrendingUp, Settings, Dna, LayoutDashboard, Globe, Briefcase, FolderOpen, Package, Target, User, UserCircle } from 'lucide-react';

interface PageGuideProps {
  isOpen: boolean;
  onClose: () => void;
  currentPage: string;
}

const pageContent: Record<string, {
  title: string;
  icon: any;
  color: string;
  description: string;
  features: string[];
  quickActions: string[];
}> = {
  overview: {
    title: 'Overview',
    icon: LayoutDashboard,
    color: 'blue',
    description: 'Your central hub for the Blue Voice Ecosystem. Get a bird\'s eye view of all four layers, monitor the Portland pilot program, and access key metrics.',
    features: [
      'View all 4 ecosystem layers at a glance',
      'Track the "Restore the Village" pilot program progress',
      'Quick access menu for frequently used features',
      'Real-time system health and activity metrics'
    ],
    quickActions: [
      'Click any layer card to explore in detail',
      'Use the quick access grid to jump to specific tools',
      'Monitor Portland pilot metrics in real-time'
    ]
  },
  blueprint: {
    title: 'Blueprint DNA',
    icon: Dna,
    color: 'pink',
    description: 'Discover your unique Blueprint DNA - the combination of gifts, skills, and passions that make you who you are. This AI-powered tool helps you understand your role in the ecosystem.',
    features: [
      'AI-powered personality and skill assessment',
      'Visual DNA representation of your unique traits',
      'Role recommendations within the ecosystem',
      'Connection suggestions with complementary blueprints'
    ],
    quickActions: [
      'Complete your Blueprint assessment',
      'Explore your archetype and role matches',
      'Connect with complementary community members'
    ]
  },
  layers: {
    title: 'Ecosystem Layers',
    icon: Network,
    color: 'cyan',
    description: 'Deep dive into the four foundational layers of Blue Voice: CEDC, Orchestrator Academy, Cooperation Fund, and CACOON. Understand how they interconnect.',
    features: [
      'Detailed information about each layer',
      'Interactive flow visualizations',
      'Layer interconnection maps',
      'Real-time layer performance metrics'
    ],
    quickActions: [
      'Click any layer to see detailed information',
      'Explore how layers support each other',
      'View resource flows between layers'
    ]
  },
  communities: {
    title: 'Communities',
    icon: Users,
    color: 'purple',
    description: 'Explore and manage communities within the Blue Voice network. View live network maps, filter communities by status, and access detailed community profiles with AI insights.',
    features: [
      'Interactive Google Maps view of all communities',
      'Filter by status: Active, Growing, or Emerging',
      'Advanced search with real-time filtering',
      'Detailed community profiles with growth analytics',
      'AI-generated insights for each community',
      'Economic impact metrics and pod information'
    ],
    quickActions: [
      'Click map markers to view community details',
      'Use filters to find communities by status',
      'Search communities by name or location',
      'Click "View Profile" for detailed analytics'
    ]
  },
  economics: {
    title: 'Economics Dashboard',
    icon: DollarSign,
    color: 'emerald',
    description: 'Monitor the regenerative economics of Blue Voice. Track value flows, cooperative funding, and local economic health indicators.',
    features: [
      'Real-time economic health metrics',
      'Value distribution visualizations',
      'Cooperation Fund allocation tracking',
      'Local economy impact measurements'
    ],
    quickActions: [
      'View your economic contributions and benefits',
      'Track cooperative fund allocations',
      'Monitor local economic regeneration metrics'
    ]
  },
  academy: {
    title: 'Orchestrator Academy',
    icon: BookOpen,
    color: 'orange',
    description: 'Learn to become a Community Ecosystem Orchestrator. Access training materials, courses, and certification programs.',
    features: [
      'Structured learning paths for orchestrators',
      'Interactive courses and workshops',
      'Certification and skill verification',
      'Mentorship and peer learning opportunities'
    ],
    quickActions: [
      'Enroll in orchestrator training courses',
      'Track your learning progress',
      'Connect with mentors and peers'
    ]
  },
  simulator: {
    title: 'Ecosystem Simulator',
    icon: Gamepad2,
    color: 'cyan',
    description: 'Learn through interactive play. Experience 8 micro-simulations that teach Blue Voice concepts through hands-on exploration with background music.',
    features: [
      '8 interactive learning experiences',
      'Gamified ecosystem concept training',
      'Background music for immersive learning',
      'Track completion and mastery across all simulations'
    ],
    quickActions: [
      'Click any simulation card to begin',
      'Complete challenges to understand concepts deeply',
      'Toggle background music for immersive experience'
    ]
  },
  analytics: {
    title: 'Advanced Analytics',
    icon: TrendingUp,
    color: 'teal',
    description: 'AI-powered insights and predictive modeling. Understand ecosystem health, predict trends, and make data-driven decisions.',
    features: [
      'Predictive AI models for ecosystem health',
      'Real-time performance dashboards',
      'Custom analytics and reporting',
      'Trend analysis and forecasting'
    ],
    quickActions: [
      'Review key performance indicators',
      'Explore AI-generated insights',
      'Export custom reports and analytics'
    ]
  },
  settings: {
    title: 'System Settings',
    icon: Settings,
    color: 'gray',
    description: 'Configure your Blue Voice dashboard. Manage notifications, privacy, integrations, and system preferences.',
    features: [
      'Notification and alert preferences',
      'Privacy and data sharing controls',
      'Third-party integrations',
      'Advanced system configurations'
    ],
    quickActions: [
      'Adjust notification preferences',
      'Configure privacy settings',
      'Manage connected integrations'
    ]
  },
  learn: {
    title: 'Learning Center',
    icon: Sparkles,
    color: 'indigo',
    description: 'Your personalized learning hub. Access courses, tutorials, and AI-connected educational content about the Blue Voice ecosystem.',
    features: [
      'Personalized course recommendations',
      'AI-connected learning pathways',
      'Progress tracking and achievements',
      'Interactive tutorials and guides'
    ],
    quickActions: [
      'Continue your current courses',
      'Explore new learning pathways',
      'View AI-recommended content'
    ]
  },
  connections: {
    title: 'Connections',
    icon: Users,
    color: 'blue',
    description: 'Build meaningful relationships within the Blue Voice ecosystem. Discover members with complementary skills and shared interests.',
    features: [
      'Browse all ecosystem members',
      'Filter by role, skills, and location',
      'View detailed member profiles',
      'Connection suggestions based on Blueprint DNA',
      'Real-time member activity and status'
    ],
    quickActions: [
      'Search for members by name or skills',
      'Click any profile to view detailed information',
      'Send connection requests to collaborate',
      'Explore suggested connections based on your Blueprint'
    ]
  },
  networks: {
    title: 'Networks',
    icon: Globe,
    color: 'cyan',
    description: 'Visualize and manage network relationships across the Blue Voice ecosystem. Explore how communities, members, and projects interconnect.',
    features: [
      'Interactive network visualization',
      'Community relationship mapping',
      'Network health and density metrics',
      'Cross-community collaboration tracking'
    ],
    quickActions: [
      'Explore network connections and relationships',
      'Identify collaboration opportunities',
      'Monitor network growth and density'
    ]
  },
  creator: {
    title: 'Creator Studio',
    icon: Briefcase,
    color: 'purple',
    description: 'Create and manage content, projects, and initiatives within the Blue Voice ecosystem. Your central hub for creative contributions.',
    features: [
      'Project creation and management tools',
      'Content publishing and collaboration',
      'Resource allocation and planning',
      'Creative workflow templates'
    ],
    quickActions: [
      'Start a new project or initiative',
      'Collaborate with other creators',
      'Publish content to your community'
    ]
  },
  resources: {
    title: 'Resource Library',
    icon: FolderOpen,
    color: 'orange',
    description: 'Access shared resources, tools, and materials across the Blue Voice network. Contribute to and benefit from the commons.',
    features: [
      'Comprehensive resource database',
      'Category-based organization',
      'Resource sharing and borrowing',
      'Contribution tracking and credits'
    ],
    quickActions: [
      'Browse available resources by category',
      'Request access to shared tools',
      'Contribute your own resources to the commons'
    ]
  },
  projects: {
    title: 'Projects',
    icon: Target,
    color: 'teal',
    description: 'Discover, join, and manage cooperative projects across communities. Track progress and contribute to collective initiatives.',
    features: [
      'Active project dashboard',
      'Project collaboration tools',
      'Progress tracking and milestones',
      'Cross-community project discovery'
    ],
    quickActions: [
      'View all active projects',
      'Join projects aligned with your skills',
      'Create new cooperative initiatives'
    ]
  },
  marketplace: {
    title: 'Marketplace',
    icon: Package,
    color: 'emerald',
    description: 'Exchange goods, services, and value within the cooperative economy. Support local producers and regenerative practices.',
    features: [
      'Local goods and services listings',
      'Cooperative currency integration',
      'Producer and seller profiles',
      'Transaction history and ratings'
    ],
    quickActions: [
      'Browse local offerings',
      'List your own goods or services',
      'Complete transactions using cooperative currency'
    ]
  },
  focus: {
    title: 'Focus Mode',
    icon: Target,
    color: 'indigo',
    description: 'Eliminate distractions and concentrate on your most important tasks. A minimalist workspace for deep work and intentional action.',
    features: [
      'Distraction-free interface',
      'Task prioritization and tracking',
      'Pomodoro timer integration',
      'Focus session analytics'
    ],
    quickActions: [
      'Set your focus intention for the session',
      'Start a timed focus session',
      'Review your focus time analytics'
    ]
  },
  profile: {
    title: 'Your Profile',
    icon: UserCircle,
    color: 'purple',
    description: 'Manage your personal profile, skills, and contributions to the ecosystem. Showcase your Blueprint DNA and connect with others.',
    features: [
      'Personal information and bio',
      'Skills and expertise showcase',
      'Contribution history and achievements',
      'Blueprint DNA integration',
      'Privacy and visibility controls'
    ],
    quickActions: [
      'Update your profile information',
      'Add or edit your skills and interests',
      'Review your contribution history',
      'Adjust privacy settings'
    ]
  }
};

export function PageGuide({ isOpen, onClose, currentPage }: PageGuideProps) {
  const content = pageContent[currentPage] || pageContent.overview;
  
  const colorClasses: Record<string, string> = {
    blue: 'from-blue-500/20 to-blue-600/10 border-blue-500/30',
    cyan: 'from-cyan-500/20 to-cyan-600/10 border-cyan-500/30',
    purple: 'from-purple-500/20 to-purple-600/10 border-purple-500/30',
    emerald: 'from-emerald-500/20 to-emerald-600/10 border-emerald-500/30',
    orange: 'from-orange-500/20 to-orange-600/10 border-orange-500/30',
    teal: 'from-teal-500/20 to-teal-600/10 border-teal-500/30',
    pink: 'from-pink-500/20 to-pink-600/10 border-pink-500/30',
    indigo: 'from-indigo-500/20 to-indigo-600/10 border-indigo-500/30',
    gray: 'from-gray-500/20 to-gray-600/10 border-gray-500/30',
  };

  const iconColorClasses: Record<string, string> = {
    blue: 'text-blue-400',
    cyan: 'text-cyan-400',
    purple: 'text-purple-400',
    emerald: 'text-emerald-400',
    orange: 'text-orange-400',
    teal: 'text-teal-400',
    pink: 'text-pink-400',
    indigo: 'text-indigo-400',
    gray: 'text-gray-400',
  };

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
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
          />

          {/* Panel */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className={`fixed bottom-0 left-0 right-0 bg-gradient-to-br ${colorClasses[content.color]} backdrop-blur-xl border-t rounded-t-3xl z-50 max-h-[80vh] overflow-y-auto`}
          >
            <div className="p-6 md:p-8 max-w-4xl mx-auto">
              {/* Header */}
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${colorClasses[content.color]} border flex items-center justify-center`}>
                    <content.icon className={iconColorClasses[content.color]} size={28} />
                  </div>
                  <div>
                    <h2 className="text-2xl md:text-3xl">{content.title}</h2>
                    <p className="text-sm text-gray-500 uppercase tracking-wider">Page Guide</p>
                  </div>
                </div>
                
                <motion.button
                  whileHover={{ scale: 1.1, rotate: 90 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={onClose}
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 flex items-center justify-center transition-colors"
                >
                  <X size={20} />
                </motion.button>
              </div>

              {/* Description */}
              <p className="text-gray-300 text-lg mb-8 leading-relaxed">
                {content.description}
              </p>

              {/* Features */}
              <div className="mb-8">
                <h3 className="text-sm uppercase tracking-wider text-gray-500 mb-4 flex items-center gap-2">
                  <div className={`w-1 h-4 rounded-full bg-gradient-to-b ${colorClasses[content.color]}`} />
                  Key Features
                </h3>
                <div className="grid gap-3">
                  {content.features.map((feature, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="flex items-start gap-3 p-3 bg-white/5 rounded-xl border border-white/5 hover:border-white/10 transition-colors"
                    >
                      <div className={`w-1.5 h-1.5 rounded-full ${iconColorClasses[content.color]} mt-2 flex-shrink-0`} />
                      <span className="text-gray-300 text-sm">{feature}</span>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Quick Actions */}
              <div>
                <h3 className="text-sm uppercase tracking-wider text-gray-500 mb-4 flex items-center gap-2">
                  <div className={`w-1 h-4 rounded-full bg-gradient-to-b ${colorClasses[content.color]}`} />
                  Quick Actions
                </h3>
                <div className="grid gap-3">
                  {content.quickActions.map((action, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.2 + index * 0.05 }}
                      className={`p-4 bg-gradient-to-br ${colorClasses[content.color]} border rounded-xl`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-xs`}>
                          {index + 1}
                        </div>
                        <span className="text-gray-200 text-sm">{action}</span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Footer */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="mt-8 pt-6 border-t border-white/10 text-center"
              >
                <p className="text-gray-500 text-sm">
                  Need more help? Open the <span className="text-cyan-400">AI Assistant</span> for personalized guidance
                </p>
              </motion.div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}