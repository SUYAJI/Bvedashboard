/**
 * Search index for the Blue Voice Ecosystem Dashboard
 * Provides searchable content across all pages and features
 */

export interface SearchResult {
  id: string;
  title: string;
  description: string;
  category: 'page' | 'community' | 'member' | 'project' | 'resource' | 'feature' | 'event';
  icon: string;
  action?: () => void;
  path?: string;
  tags?: string[];
  priority?: number;
}

export const searchableContent: SearchResult[] = [
  // Pages
  {
    id: 'page-overview',
    title: 'Overview Dashboard',
    description: 'Your main dashboard with ecosystem overview and quick access',
    category: 'page',
    icon: 'LayoutDashboard',
    path: 'overview',
    tags: ['dashboard', 'home', 'main', 'overview'],
    priority: 10,
  },
  {
    id: 'page-layers',
    title: 'Ecosystem Layers',
    description: 'Explore the 8 layers of sovereign cooperation',
    category: 'page',
    icon: 'Layers',
    path: 'layers',
    tags: ['layers', 'cooperation', 'framework', '8 layers'],
    priority: 9,
  },
  {
    id: 'page-communities',
    title: 'Communities',
    description: 'Connect with local pods and community members',
    category: 'page',
    icon: 'Users',
    path: 'communities',
    tags: ['communities', 'pods', 'members', 'people'],
    priority: 9,
  },
  {
    id: 'page-economics',
    title: 'Economics & Distribution',
    description: 'Track value flow and economic circulation',
    category: 'page',
    icon: 'TrendingUp',
    path: 'economics',
    tags: ['economics', 'money', 'value', 'distribution', 'finance'],
    priority: 8,
  },
  {
    id: 'page-academy',
    title: 'Learning Academy',
    description: 'Educational resources and skill development',
    category: 'page',
    icon: 'GraduationCap',
    path: 'academy',
    tags: ['academy', 'learning', 'education', 'courses', 'training'],
    priority: 8,
  },
  {
    id: 'page-analytics',
    title: 'Analytics & Insights',
    description: 'Data-driven insights and performance metrics',
    category: 'page',
    icon: 'BarChart3',
    path: 'analytics',
    tags: ['analytics', 'metrics', 'data', 'insights', 'statistics'],
    priority: 7,
  },
  {
    id: 'page-blueprint',
    title: 'Blueprint DNA',
    description: 'Core principles and regenerative framework',
    category: 'page',
    icon: 'Dna',
    path: 'blueprint',
    tags: ['blueprint', 'dna', 'principles', 'framework', 'values'],
    priority: 8,
  },
  {
    id: 'page-simulator',
    title: 'Ecosystem Simulator',
    description: '8 interactive micro-experiences to explore concepts',
    category: 'page',
    icon: 'Sparkles',
    path: 'simulator',
    tags: ['simulator', 'interactive', 'experience', 'explore'],
    priority: 7,
  },
  {
    id: 'page-networks',
    title: 'Networks & Connections',
    description: 'Visualize relationships and network effects',
    category: 'page',
    icon: 'Network',
    path: 'networks',
    tags: ['networks', 'connections', 'relationships', 'graph'],
    priority: 6,
  },
  {
    id: 'page-projects',
    title: 'Active Projects',
    description: 'Collaborative projects and initiatives',
    category: 'page',
    icon: 'FolderKanban',
    path: 'projects',
    tags: ['projects', 'initiatives', 'collaboration', 'tasks'],
    priority: 7,
  },
  {
    id: 'page-marketplace',
    title: 'Marketplace',
    description: 'Exchange skills, services, and resources',
    category: 'page',
    icon: 'Store',
    path: 'marketplace',
    tags: ['marketplace', 'exchange', 'trade', 'services'],
    priority: 6,
  },
  {
    id: 'page-resources',
    title: 'Resource Library',
    description: 'Templates, tools, and shared resources',
    category: 'page',
    icon: 'Library',
    path: 'resources',
    tags: ['resources', 'library', 'tools', 'templates', 'files'],
    priority: 6,
  },
  {
    id: 'page-settings',
    title: 'Settings',
    description: 'Configure your preferences and account',
    category: 'page',
    icon: 'Settings',
    path: 'settings',
    tags: ['settings', 'preferences', 'configuration', 'account'],
    priority: 5,
  },
  {
    id: 'page-profile',
    title: 'Profile',
    description: 'View and edit your profile, stats, and achievements',
    category: 'page',
    icon: 'User',
    path: 'profile',
    tags: ['profile', 'user', 'account', 'settings', 'me', 'michael'],
    priority: 8,
  },

  // Communities
  {
    id: 'community-portland-central',
    title: 'Portland Central Pod',
    description: '42 active members • Cooperation Score: 87%',
    category: 'community',
    icon: 'Users',
    tags: ['portland', 'central', 'pod', 'community'],
    priority: 8,
  },
  {
    id: 'community-portland-east',
    title: 'Portland East Pod',
    description: '38 active members • Cooperation Score: 82%',
    category: 'community',
    icon: 'Users',
    tags: ['portland', 'east', 'pod', 'community'],
    priority: 7,
  },
  {
    id: 'community-beaverton',
    title: 'Beaverton Pod',
    description: '29 active members • Cooperation Score: 79%',
    category: 'community',
    icon: 'Users',
    tags: ['beaverton', 'pod', 'community'],
    priority: 7,
  },

  // Members
  {
    id: 'member-sarah',
    title: 'Sarah Chen',
    description: 'Coordinator • Portland Central Pod • AI & Technology',
    category: 'member',
    icon: 'User',
    tags: ['sarah', 'coordinator', 'ai', 'technology'],
    priority: 6,
  },
  {
    id: 'member-marcus',
    title: 'Marcus Rodriguez',
    description: 'Facilitator • Beaverton Pod • Regenerative Economics',
    category: 'member',
    icon: 'User',
    tags: ['marcus', 'facilitator', 'economics'],
    priority: 6,
  },

  // Projects
  {
    id: 'project-local-currency',
    title: 'Local Currency Pilot',
    description: 'Implementing community-based value exchange system',
    category: 'project',
    icon: 'Coins',
    tags: ['currency', 'economics', 'exchange', 'pilot'],
    priority: 7,
  },
  {
    id: 'project-ai-apprentice',
    title: 'AI Apprentice Program',
    description: 'Training community members in AI and automation',
    category: 'project',
    icon: 'GraduationCap',
    tags: ['ai', 'training', 'apprentice', 'education'],
    priority: 7,
  },
  {
    id: 'project-cooperation-circle',
    title: 'Cooperation Circle',
    description: 'Weekly cross-pod collaboration meetings',
    category: 'project',
    icon: 'Users',
    tags: ['cooperation', 'collaboration', 'meetings'],
    priority: 6,
  },

  // Events
  {
    id: 'event-cooperation-circle',
    title: 'Cooperation Circle Meeting',
    description: 'Today at 2:00 PM • Cross-pod collaboration session',
    category: 'event',
    icon: 'Calendar',
    tags: ['meeting', 'cooperation', 'today'],
    priority: 9,
  },
  {
    id: 'event-blueprint-workshop',
    title: 'Blueprint DNA Workshop',
    description: 'Thu, Nov 28 at 3:00 PM • Deep dive into regenerative principles',
    category: 'event',
    icon: 'Calendar',
    tags: ['workshop', 'blueprint', 'learning'],
    priority: 8,
  },

  // Features
  {
    id: 'feature-ai-assistant',
    title: 'AI Assistant',
    description: 'Get insights, generate reports, and analyze your ecosystem',
    category: 'feature',
    icon: 'Sparkles',
    tags: ['ai', 'assistant', 'help', 'chat', 'insights'],
    priority: 10,
  },
  {
    id: 'feature-notifications',
    title: 'Notifications',
    description: 'Stay updated with real-time ecosystem activity',
    category: 'feature',
    icon: 'Bell',
    tags: ['notifications', 'alerts', 'updates'],
    priority: 8,
  },
  {
    id: 'feature-calendar',
    title: 'Calendar & Events',
    description: 'Schedule and track community events',
    category: 'feature',
    icon: 'Calendar',
    tags: ['calendar', 'events', 'schedule'],
    priority: 8,
  },

  // Resources
  {
    id: 'resource-cooperation-guide',
    title: 'Cooperation Framework Guide',
    description: 'Complete guide to the 8-layer cooperation system',
    category: 'resource',
    icon: 'FileText',
    tags: ['guide', 'cooperation', 'framework', 'documentation'],
    priority: 7,
  },
  {
    id: 'resource-pod-template',
    title: 'Pod Formation Template',
    description: 'Step-by-step template for creating new local pods',
    category: 'resource',
    icon: 'FileText',
    tags: ['template', 'pod', 'formation'],
    priority: 6,
  },
];

/**
 * Fuzzy search implementation with scoring
 */
export function fuzzySearch(query: string, items: SearchResult[]): SearchResult[] {
  if (!query.trim()) return [];

  const normalizedQuery = query.toLowerCase().trim();
  const queryWords = normalizedQuery.split(/\s+/);

  const scoredResults = items.map(item => {
    let score = 0;

    // Check title
    const titleLower = item.title.toLowerCase();
    if (titleLower === normalizedQuery) {
      score += 100; // Exact match
    } else if (titleLower.startsWith(normalizedQuery)) {
      score += 80; // Starts with query
    } else if (titleLower.includes(normalizedQuery)) {
      score += 60; // Contains query
    }

    // Check description
    const descLower = item.description.toLowerCase();
    if (descLower.includes(normalizedQuery)) {
      score += 30;
    }

    // Check tags
    item.tags?.forEach(tag => {
      const tagLower = tag.toLowerCase();
      if (tagLower === normalizedQuery) {
        score += 70;
      } else if (tagLower.includes(normalizedQuery)) {
        score += 40;
      }
    });

    // Word-based scoring
    queryWords.forEach(word => {
      if (titleLower.includes(word)) score += 20;
      if (descLower.includes(word)) score += 10;
      item.tags?.forEach(tag => {
        if (tag.toLowerCase().includes(word)) score += 15;
      });
    });

    // Priority boost
    score += (item.priority || 0) * 2;

    return { ...item, score };
  });

  return scoredResults
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8); // Return top 8 results
}

/**
 * Get search suggestions based on partial input
 */
export function getSearchSuggestions(query: string): string[] {
  if (!query.trim() || query.length < 2) return [];

  const normalizedQuery = query.toLowerCase();
  const suggestions = new Set<string>();

  searchableContent.forEach(item => {
    // Add title if it matches
    if (item.title.toLowerCase().includes(normalizedQuery)) {
      suggestions.add(item.title);
    }

    // Add matching tags
    item.tags?.forEach(tag => {
      if (tag.toLowerCase().includes(normalizedQuery)) {
        suggestions.add(tag);
      }
    });
  });

  return Array.from(suggestions).slice(0, 5);
}