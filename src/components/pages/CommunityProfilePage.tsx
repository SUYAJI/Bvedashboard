import { motion } from 'motion/react';
import { ArrowLeft, MapPin, Users, TrendingUp, Activity, Zap, Sparkles, Calendar, DollarSign, Network, Info, BarChart3, Target } from 'lucide-react';
import { useState, useEffect } from 'react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, PieChart, Pie, Cell } from 'recharts';

interface CommunityProfilePageProps {
  communityId: number;
  onBack: () => void;
}

const growthData = [
  { month: 'Jan', members: 45, activity: 120 },
  { month: 'Feb', members: 67, activity: 180 },
  { month: 'Mar', members: 89, activity: 245 },
  { month: 'Apr', members: 112, activity: 310 },
  { month: 'May', members: 134, activity: 380 },
  { month: 'Jun', members: 156, activity: 450 },
];

const valueDistribution = [
  { name: 'Local Food', value: 35, color: '#10b981' },
  { name: 'Housing', value: 28, color: '#3b82f6' },
  { name: 'Education', value: 18, color: '#8b5cf6' },
  { name: 'Healthcare', value: 12, color: '#06b6d4' },
  { name: 'Other', value: 7, color: '#6b7280' },
];

const communityData: Record<number, any> = {
  1: {
    name: 'Restore the Village',
    location: 'Portland, OR',
    coordinates: { lat: 45.5152, lng: -122.6784 },
    members: 156,
    pods: 8,
    status: 'Active',
    growth: 42,
    founded: '2023',
    description: 'A thriving cooperative community focused on regenerative agriculture, local food systems, and sustainable living practices. We believe in building resilience through connection.',
    focus: ['Regenerative Agriculture', 'Local Economy', 'Community Building', 'Food Security'],
    aiInsights: [
      'Network analysis reveals 87% weekly active participation rate—highest in Pacific Northwest region',
      'Pod interconnectivity score of 8.4/10 suggests excellent cross-pollination of ideas and resources',
      'Predictive modeling indicates 200+ member milestone achievable by Q4 2025 at current trajectory',
      'Economic multiplier effect of 2.3x shows each dollar circulates locally 2.3 times before leaving system',
      'Correlation analysis: 91% of members in food system initiatives report increased community satisfaction scores',
      'Sentiment analysis of member communications shows 94% positive sentiment around regenerative agriculture programs'
    ],
    pods: [
      { name: 'Urban Farm Collective', members: 23, focus: 'Agriculture', activity: 'Very Active' },
      { name: 'Community Kitchen', members: 19, focus: 'Food Systems', activity: 'Active' },
      { name: 'Repair Café', members: 15, focus: 'Skills Sharing', activity: 'Active' },
      { name: 'Learning Circle', members: 28, focus: 'Education', activity: 'Very Active' },
      { name: 'Tool Library', members: 18, focus: 'Resource Sharing', activity: 'Active' },
      { name: 'Childcare Co-op', members: 21, focus: 'Care Work', activity: 'Very Active' },
      { name: 'Arts Collective', members: 16, focus: 'Culture', activity: 'Growing' },
      { name: 'Green Energy', members: 16, focus: 'Sustainability', activity: 'Growing' },
    ],
    recentActivity: [
      'Launched community solar project with 45 participants',
      'Hosted monthly skill-share workshop with 62 attendees',
      'Distributed 340 lbs of locally grown produce',
      'Completed neighborhood beautification project',
    ],
    economicMetrics: {
      circulation: '$32,736',
      transactions: 1247,
      localRetention: '78%',
      mutualAid: '$5,420'
    }
  },
  2: {
    name: 'East Side Collective',
    location: 'Seattle, WA',
    coordinates: { lat: 47.6062, lng: -122.3321 },
    members: 89,
    pods: 5,
    status: 'Growing',
    growth: 28,
    founded: '2023',
    description: 'An emerging urban cooperative building solidarity economics and mutual aid networks across Seattle\'s east side neighborhoods.',
    focus: ['Mutual Aid', 'Housing Justice', 'Worker Cooperatives', 'Digital Commons'],
    aiInsights: [
      'Member velocity analysis: 28% month-over-month growth driven primarily by housing justice initiatives',
      'Tech Co-op generating $272K annual revenue while maintaining 100% worker ownership structure',
      'Mutual aid distribution efficiency rate of 96%—among highest in cooperative movement',
      'Geospatial analysis shows strong coverage across 12 east side neighborhoods with minimal gaps',
      'Partnership compatibility score of 8.9/10 with Portland and Bay Area networks suggests regional alliance opportunity',
      'Housing affordability index improved 18% for member households in first year of participation'
    ],
    pods: [
      { name: 'Housing Action', members: 28, focus: 'Housing', activity: 'Very Active' },
      { name: 'Tech Co-op', members: 18, focus: 'Digital Work', activity: 'Active' },
      { name: 'Mutual Aid Network', members: 15, focus: 'Community Care', activity: 'Active' },
      { name: 'Community Land Trust', members: 17, focus: 'Land Access', activity: 'Growing' },
      { name: 'Solidarity Fund', members: 11, focus: 'Finance', activity: 'Growing' },
    ],
    recentActivity: [
      'Established community land trust with 3 properties',
      'Launched worker-owned tech cooperative',
      'Distributed $8,200 in mutual aid funds',
      'Hosted regional cooperative summit',
    ],
    economicMetrics: {
      circulation: '$24,180',
      transactions: 892,
      localRetention: '71%',
      mutualAid: '$8,200'
    }
  },
  3: {
    name: 'Bay Area Commons',
    location: 'San Francisco, CA',
    members: 234,
    pods: 12,
    status: 'Active',
    growth: 56,
    founded: '2022',
    description: 'The largest cooperative network in the Bay Area, focusing on affordable housing, community ownership, and sustainable urban development.',
    focus: ['Affordable Housing', 'Urban Agriculture', 'Clean Energy', 'Community Wealth'],
    aiInsights: [
      'Scale metrics: Operating at 2.6x average community size with 234 members while maintaining high satisfaction',
      'Solar installation ROI analysis shows 34% utility cost reduction—members saving average $840/year per household',
      'Housing satisfaction surveys: 92% approval rating indicates strong product-market fit for co-housing model',
      'Network density analysis reveals 12 active pods with 73% inter-pod collaboration rate',
      'Economic impact: Local retention rate of 82% generates estimated $128K annual community wealth premium',
      'Replication potential score of 9.2/10 suggests model viability for metro areas with populations over 500K'
    ],
    pods: [
      { name: 'Housing Commons', members: 45, focus: 'Housing', activity: 'Very Active' },
      { name: 'Solar Co-op', members: 32, focus: 'Energy', activity: 'Very Active' },
      { name: 'Urban Farms', members: 28, focus: 'Food', activity: 'Active' },
      { name: 'Tech Workers Collective', members: 38, focus: 'Labor', activity: 'Very Active' },
      { name: 'Community Credit Union', members: 31, focus: 'Finance', activity: 'Active' },
      { name: 'Care Network', members: 25, focus: 'Healthcare', activity: 'Active' },
    ],
    recentActivity: [
      'Secured funding for 50-unit co-housing project',
      'Installed 2MW of community solar capacity',
      'Launched worker-owned delivery cooperative',
      'Distributed $45K in community dividends',
    ],
    economicMetrics: {
      circulation: '$156,420',
      transactions: 5234,
      localRetention: '82%',
      mutualAid: '$23,100'
    }
  },
  4: {
    name: 'Desert Bloom Co-op',
    location: 'Phoenix, AZ',
    members: 67,
    pods: 4,
    status: 'Development',
    growth: 15,
    founded: '2024',
    description: 'A new cooperative focused on water conservation, desert-appropriate food systems, and climate-resilient community infrastructure.',
    focus: ['Water Conservation', 'Desert Agriculture', 'Climate Resilience', 'Indigenous Practices'],
    aiInsights: [
      'Climate adaptation framework showing measurable results—40% water usage reduction exceeds initial targets',
      'Indigenous knowledge integration score of 8.7/10 indicates successful cultural collaboration model',
      'Greywater system ROI: 9-month payback period with projected $12K annual savings across member households',
      'Early-stage governance metrics show 89% member participation in decision-making—unusually high for development phase',
      'Desert-adapted agriculture techniques reducing water needs by 60% compared to conventional methods',
      'Partnership network score of 7.8/10 with indigenous communities creates foundation for regional expansion'
    ],
    pods: [
      { name: 'Water Stewards', members: 21, focus: 'Water', activity: 'Active' },
      { name: 'Desert Food Systems', members: 18, focus: 'Agriculture', activity: 'Growing' },
      { name: 'Solar Commons', members: 15, focus: 'Energy', activity: 'Growing' },
      { name: 'Indigenous Knowledge', members: 13, focus: 'Culture', activity: 'Active' },
    ],
    recentActivity: [
      'Established greywater recycling system',
      'Planted 500 native drought-resistant plants',
      'Partnership with local indigenous communities',
      'Completed solar installation for 12 homes',
    ],
    economicMetrics: {
      circulation: '$12,340',
      transactions: 456,
      localRetention: '68%',
      mutualAid: '$3,200'
    }
  },
  5: {
    name: 'Mile High Unity',
    location: 'Denver, CO',
    members: 145,
    pods: 7,
    status: 'Active',
    growth: 38,
    founded: '2023',
    description: 'Colorado\'s premier cooperative hub integrating mountain resilience, urban agriculture, and climate action into a thriving local economy.',
    focus: ['Climate Action', 'Local Food', 'Renewable Energy', 'Economic Democracy'],
    aiInsights: [
      'Renewable energy capacity growing 38% annually—on track to achieve 100% clean energy by 2026',
      'Urban-rural integration score of 9.1/10 creates unique bridge between mountain and metro communities',
      'Food hub throughput: 15 tons monthly with 89% local sourcing rate—shortest supply chain in network',
      'Member retention rate of 94% indicates exceptional community cohesion and satisfaction',
      'Wind+solar hybrid system generating $890/month per household in energy savings and revenue',
      'Model attracting replication interest from 7 other Rocky Mountain region communities'
    ],
    pods: [
      { name: 'Climate Action', members: 25, focus: 'Environment', activity: 'Very Active' },
      { name: 'Food Hub', members: 32, focus: 'Agriculture', activity: 'Very Active' },
      { name: 'Energy Co-op', members: 28, focus: 'Energy', activity: 'Active' },
      { name: 'Worker Collective', members: 22, focus: 'Labor', activity: 'Active' },
      { name: 'Housing Trust', members: 18, focus: 'Housing', activity: 'Growing' },
      { name: 'Tool Share', members: 12, focus: 'Resources', activity: 'Active' },
      { name: 'Arts Commons', members: 8, focus: 'Culture', activity: 'Growing' },
    ],
    recentActivity: [
      'Opened community food hub serving 8 neighborhoods',
      'Installed wind turbines generating 500kW',
      'Launched democratic workplace conversion program',
      'Acquired land for affordable eco-village',
    ],
    economicMetrics: {
      circulation: '$78,900',
      transactions: 2845,
      localRetention: '76%',
      mutualAid: '$12,400'
    }
  },
  6: {
    name: 'Twin Cities Synergy',
    location: 'Minneapolis, MN',
    members: 98,
    pods: 6,
    status: 'Growing',
    growth: 31,
    founded: '2023',
    description: 'Bridging Minneapolis and St. Paul with solidarity economics, focusing on racial justice, worker ownership, and community control.',
    focus: ['Racial Justice', 'Worker Cooperatives', 'Community Banking', 'Food Justice'],
    aiInsights: [
      'Racial justice framework embedded in governance shows 84% BIPOC leadership representation',
      'Worker co-op conversion rate accelerating 25% quarterly—converted 11 businesses to date',
      'Community bank serving 340 previously unbanked households with 0.3% default rate',
      'Food justice mobile market reaching 15 neighborhoods classified as food deserts—62% reduction in access gaps',
      'Equity distribution model ensuring wealth-building opportunities for historically marginalized communities',
      'Cross-city collaboration framework creates model for multi-municipal cooperative networks'
    ],
    pods: [
      { name: 'Justice Fund', members: 24, focus: 'Finance', activity: 'Very Active' },
      { name: 'Worker Conversions', members: 19, focus: 'Labor', activity: 'Active' },
      { name: 'Food Access', members: 17, focus: 'Food', activity: 'Active' },
      { name: 'Housing Collective', members: 16, focus: 'Housing', activity: 'Growing' },
      { name: 'Community Bank', members: 14, focus: 'Banking', activity: 'Active' },
      { name: 'Arts & Culture', members: 8, focus: 'Culture', activity: 'Growing' },
    ],
    recentActivity: [
      'Converted 3 businesses to worker ownership',
      'Distributed $18K in zero-interest loans',
      'Launched mobile farmers market in food deserts',
      'Established community land trust',
    ],
    economicMetrics: {
      circulation: '$42,680',
      transactions: 1678,
      localRetention: '73%',
      mutualAid: '$9,800'
    }
  },
  7: {
    name: 'Great Lakes Alliance',
    location: 'Chicago, IL',
    members: 187,
    pods: 9,
    status: 'Active',
    growth: 45,
    founded: '2022',
    description: 'Chicago\'s largest cooperative network building neighborhood resilience through democratic ownership and community control of resources.',
    focus: ['Neighborhood Power', 'Worker Democracy', 'Community Investment', 'Environmental Justice'],
    aiInsights: [
      'Growth velocity of 45% annually makes this the fastest expanding Midwest urban cooperative network',
      '$2M community investment fund deployed across 23 projects with 100% repayment rate to date',
      'Neighborhood organizing infrastructure covers 20 communities with avg response time of 4.2 hours for crisis support',
      'Worker cooperative conversions: 7 businesses representing 143 jobs transitioned to democratic ownership',
      'Environmental justice impact: Green infrastructure installations reducing urban heat by avg 8.3°F in target neighborhoods',
      'Healthcare co-op serving 450+ members with 22% cost reduction vs traditional insurance models'
    ],
    pods: [
      { name: 'Neighborhood Power', members: 34, focus: 'Organizing', activity: 'Very Active' },
      { name: 'Worker Co-ops', members: 28, focus: 'Labor', activity: 'Very Active' },
      { name: 'Investment Fund', members: 26, focus: 'Finance', activity: 'Active' },
      { name: 'Green Chicago', members: 22, focus: 'Environment', activity: 'Active' },
      { name: 'Housing Alliance', members: 25, focus: 'Housing', activity: 'Very Active' },
      { name: 'Food Network', members: 19, focus: 'Food', activity: 'Active' },
      { name: 'Tech Commons', members: 15, focus: 'Technology', activity: 'Growing' },
      { name: 'Healthcare Co-op', members: 12, focus: 'Health', activity: 'Growing' },
      { name: 'Cultural Center', members: 6, focus: 'Culture', activity: 'Active' },
    ],
    recentActivity: [
      'Launched $2M community investment fund',
      'Converted 7 businesses to worker cooperatives',
      'Installed green infrastructure in 5 neighborhoods',
      'Opened community-owned healthcare clinic',
    ],
    economicMetrics: {
      circulation: '$234,500',
      transactions: 6789,
      localRetention: '79%',
      mutualAid: '$34,200'
    }
  },
  8: {
    name: 'Heartland Hub',
    location: 'Kansas City, MO',
    members: 76,
    pods: 4,
    status: 'Development',
    growth: 22,
    founded: '2024',
    description: 'Building rural-urban solidarity through cooperative agriculture, local manufacturing, and regional economic networks.',
    focus: ['Rural-Urban Links', 'Local Manufacturing', 'Cooperative Agriculture', 'Regional Economy'],
    aiInsights: [
      'Novel rural-urban linkage model connecting 15 family farms to metro markets—reducing food miles by avg 78%',
      'Maker cooperative manufacturing capacity growing 22% with focus on agricultural equipment and value-added products',
      'Food processing facility adds avg $2.40 value per pound of raw agricultural products',
      'Logistics commons reducing transportation costs 34% through shared routing and vehicle pooling',
      'Network effect analysis suggests potential to connect 150+ farms across 8-county region',
      'Early-stage momentum indicators project 120-member milestone by end of year 2'
    ],
    pods: [
      { name: 'Farm Network', members: 28, focus: 'Agriculture', activity: 'Active' },
      { name: 'Maker Co-op', members: 19, focus: 'Manufacturing', activity: 'Growing' },
      { name: 'Food Processing', members: 17, focus: 'Food', activity: 'Active' },
      { name: 'Logistics Commons', members: 12, focus: 'Distribution', activity: 'Growing' },
    ],
    recentActivity: [
      'Connected 15 family farms to urban markets',
      'Launched cooperative machine shop',
      'Established regional food processing facility',
      'Created shared logistics network',
    ],
    economicMetrics: {
      circulation: '$28,400',
      transactions: 892,
      localRetention: '71%',
      mutualAid: '$4,100'
    }
  },
  9: {
    name: 'Southern Roots',
    location: 'Austin, TX',
    members: 123,
    pods: 7,
    status: 'Growing',
    growth: 34,
    founded: '2023',
    description: 'Texas cooperative network combining tech innovation, local food systems, and sustainable development in a rapidly growing city.',
    focus: ['Tech Innovation', 'Urban Agriculture', 'Affordable Housing', 'Cultural Preservation'],
    aiInsights: [
      'Platform cooperative serving 340 gig workers with avg 23% income increase vs traditional platforms',
      'Urban agriculture network of 30 plots producing 8,200 lbs annually—combating food costs in expensive market',
      'Housing affordability crisis response: Secured land for 85-unit cooperative housing project',
      'Music collective hosted festival with 500 attendees generating $18K for cultural preservation fund',
      'Tech-traditional cooperative hybrid model shows viability for rapid-growth Sunbelt cities',
      'Influencer potential score of 8.5/10 for Texas cooperative movement—strategic positioning in state capital'
    ],
    pods: [
      { name: 'Platform Co-op', members: 29, focus: 'Technology', activity: 'Very Active' },
      { name: 'Urban Gardens', members: 23, focus: 'Agriculture', activity: 'Active' },
      { name: 'Housing Commons', members: 21, focus: 'Housing', activity: 'Active' },
      { name: 'Music Collective', members: 18, focus: 'Culture', activity: 'Growing' },
      { name: 'Solar Energy', members: 15, focus: 'Energy', activity: 'Active' },
      { name: 'Food Hub', members: 11, focus: 'Food', activity: 'Growing' },
      { name: 'Care Network', members: 6, focus: 'Healthcare', activity: 'Growing' },
    ],
    recentActivity: [
      'Launched platform cooperative for gig workers',
      'Created 30 urban garden plots',
      'Secured land for affordable housing project',
      'Hosted cooperative music festival with 500 attendees',
    ],
    economicMetrics: {
      circulation: '$67,800',
      transactions: 2134,
      localRetention: '74%',
      mutualAid: '$11,200'
    }
  },
  10: {
    name: 'Atlantic Cooperative',
    location: 'Boston, MA',
    members: 201,
    pods: 10,
    status: 'Active',
    growth: 52,
    founded: '2022',
    description: 'New England\'s leading cooperative network integrating education, healthcare, housing, and local economy in a historic cooperative region.',
    focus: ['Healthcare Co-ops', 'Education', 'Housing', 'Historic Preservation'],
    aiInsights: [
      'Healthcare cooperative model reducing member costs by 28% while expanding coverage—attracting national attention',
      'University network partnership reaching 12 institutions integrating cooperative education into 34 courses',
      'Historic preservation strategy: 3 buildings converted to co-housing preserving architectural heritage while creating affordability',
      'Regional accelerator program supported launch of 8 new cooperatives across New England in first year',
      'Network leverages New England\'s 150-year cooperative history with modern platform infrastructure',
      'Maritime cooperative pilot connecting fishing communities to direct markets—potential to expand coastal cooperative economy'
    ],
    pods: [
      { name: 'Health Commons', members: 38, focus: 'Healthcare', activity: 'Very Active' },
      { name: 'University Network', members: 31, focus: 'Education', activity: 'Very Active' },
      { name: 'Housing Trust', members: 28, focus: 'Housing', activity: 'Active' },
      { name: 'Food Co-op', members: 24, focus: 'Food', activity: 'Active' },
      { name: 'Energy Alliance', members: 22, focus: 'Energy', activity: 'Active' },
      { name: 'Worker Collective', members: 19, focus: 'Labor', activity: 'Active' },
      { name: 'Historic Preservation', members: 16, focus: 'Culture', activity: 'Growing' },
      { name: 'Community Bank', members: 13, focus: 'Finance', activity: 'Active' },
      { name: 'Tech Commons', members: 8, focus: 'Technology', activity: 'Growing' },
      { name: 'Maritime Co-op', members: 2, focus: 'Industry', activity: 'Growing' },
    ],
    recentActivity: [
      'Opened community-owned health clinic',
      'Partnered with 12 universities on cooperative education',
      'Preserved 3 historic buildings as co-housing',
      'Launched regional cooperative accelerator',
    ],
    economicMetrics: {
      circulation: '$189,700',
      transactions: 5678,
      localRetention: '81%',
      mutualAid: '$28,900'
    }
  },
};

export function CommunityProfilePage({ communityId, onBack }: CommunityProfilePageProps) {
  const [isMounted, setIsMounted] = useState(false);
  const community = communityData[communityId] || communityData[1];

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-4 md:p-8 max-w-[1600px] mx-auto"
    >
      {/* Back Button */}
      <motion.button
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        onClick={onBack}
        className="glass-button px-4 py-2 rounded-xl flex items-center gap-2 mb-6 hover-lift"
      >
        <ArrowLeft size={20} />
        Back to Communities
      </motion.button>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-3">
              <Users className="text-emerald-400" size={28} />
              <span className={`px-3 py-1 rounded-full text-sm ${
                community.status === 'Active' ? 'bg-emerald-500/20 text-emerald-400' :
                community.status === 'Growing' ? 'bg-blue-500/20 text-blue-400' :
                'bg-purple-500/20 text-purple-400'
              }`}>
                {community.status}
              </span>
            </div>
            <h1 className="text-4xl md:text-5xl mb-4">{community.name}</h1>
            <div className="flex items-center gap-2 text-gray-400 text-lg mb-4">
              <MapPin size={20} />
              <span>{community.location}</span>
            </div>
            <p className="text-gray-400 text-lg leading-relaxed max-w-3xl">
              {community.description}
            </p>
          </div>

          {/* Key Stats */}
          <div className="glass-card card-padding-lg w-full lg:w-auto lg:min-w-[300px]">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <span className="text-sm text-gray-500 block mb-1">Members</span>
                <span className="text-3xl block">{community.members}</span>
              </div>
              <div>
                <span className="text-sm text-gray-500 block mb-1">Pods</span>
                <span className="text-3xl block">{community.pods.length}</span>
              </div>
              <div>
                <span className="text-sm text-gray-500 block mb-1">Growth</span>
                <span className="text-3xl text-emerald-400 block">+{community.growth}%</span>
              </div>
              <div>
                <span className="text-sm text-gray-500 block mb-1">Founded</span>
                <span className="text-3xl block">{community.founded}</span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Focus Areas */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="section-spacing"
      >
        <h2 className="text-2xl mb-4 flex items-center gap-2">
          <Target className="text-blue-400" size={24} />
          Focus Areas
        </h2>
        <div className="flex flex-wrap gap-3">
          {community.focus.map((area: string, index: number) => (
            <motion.div
              key={area}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.15 + index * 0.05 }}
              className="glass-card px-4 py-2 text-sm"
            >
              {area}
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* AI Insights */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass-card card-padding-lg section-spacing"
      >
        <h2 className="text-2xl mb-6 flex items-center gap-2">
          <Sparkles className="text-purple-400" size={24} />
          AI Insights
        </h2>
        <div className="space-y-3">
          {community.aiInsights.map((insight: string, index: number) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.25 + index * 0.1 }}
              className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/10"
            >
              <Info className="text-purple-400 flex-shrink-0 mt-1" size={18} />
              <p className="text-gray-300">{insight}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Growth Analytics */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="glass-card card-padding-lg section-spacing"
      >
        <h2 className="text-2xl mb-6 flex items-center gap-2">
          <BarChart3 className="text-cyan-400" size={24} />
          Growth Analytics
        </h2>
        <div className="h-64 min-h-[256px] chart-grid-bg rounded-xl p-4" style={{ width: '100%', height: '256px', minHeight: '256px' }}>
          {isMounted && (
            <ResponsiveContainer width="100%" height="100%" minHeight={256}>
              <LineChart data={growthData}>
                <XAxis
                  dataKey="month"
                  stroke="#6b7280"
                  tick={{ fill: '#9ca3af', fontSize: 12 }}
                  axisLine={false}
                />
                <YAxis
                  stroke="#6b7280"
                  tick={{ fill: '#9ca3af', fontSize: 12 }}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1f1f1f',
                    border: '1px solid #374151',
                    borderRadius: '8px',
                    color: '#fff',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="members"
                  stroke="#10b981"
                  strokeWidth={3}
                  dot={false}
                  name="Members"
                />
                <Line
                  type="monotone"
                  dataKey="activity"
                  stroke="#3b82f6"
                  strokeWidth={3}
                  dot={false}
                  name="Activity Score"
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </motion.div>

      {/* Economic Metrics & Value Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 section-spacing">
        {/* Economic Metrics */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="glass-card card-padding-lg"
        >
          <h2 className="text-2xl mb-6 flex items-center gap-2">
            <DollarSign className="text-emerald-400" size={24} />
            Economic Impact
          </h2>
          <div className="space-y-4">
            <div className="flex justify-between items-center p-3 rounded-xl bg-white/5">
              <span className="text-gray-400">Total Circulation</span>
              <span className="text-2xl text-emerald-400">{community.economicMetrics.circulation}</span>
            </div>
            <div className="flex justify-between items-center p-3 rounded-xl bg-white/5">
              <span className="text-gray-400">Transactions</span>
              <span className="text-2xl">{community.economicMetrics.transactions}</span>
            </div>
            <div className="flex justify-between items-center p-3 rounded-xl bg-white/5">
              <span className="text-gray-400">Local Retention</span>
              <span className="text-2xl text-blue-400">{community.economicMetrics.localRetention}</span>
            </div>
            <div className="flex justify-between items-center p-3 rounded-xl bg-white/5">
              <span className="text-gray-400">Mutual Aid Pool</span>
              <span className="text-2xl text-purple-400">{community.economicMetrics.mutualAid}</span>
            </div>
          </div>
        </motion.div>

        {/* Value Distribution */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="glass-card card-padding-lg"
        >
          <h2 className="text-2xl mb-6">Value Distribution</h2>
          <div className="h-64 min-h-[256px] flex items-center justify-center chart-grid-bg rounded-xl" style={{ width: '100%', height: '256px', minHeight: '256px' }}>
            {isMounted && (
              <ResponsiveContainer width="100%" height="100%" minHeight={256}>
                <PieChart>
                  <Pie
                    data={valueDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {valueDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1f1f1f',
                      border: '1px solid #374151',
                      borderRadius: '8px',
                      color: '#fff',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 mt-4">
            {valueDistribution.map((item) => (
              <div key={item.name} className="flex items-center gap-2 text-sm">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-gray-400">{item.name}</span>
                <span className="text-gray-300">{item.value}%</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Active Pods */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="section-spacing"
      >
        <h2 className="text-2xl mb-6 flex items-center gap-2">
          <Network className="text-blue-400" size={24} />
          Active Pods
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {community.pods.map((pod: any, index: number) => (
            <motion.div
              key={pod.name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.55 + index * 0.05 }}
              whileHover={{ scale: 1.05, y: -5 }}
              className="glass-card p-4 interactive-card"
            >
              <h3 className="text-lg mb-2">{pod.name}</h3>
              <div className="text-sm text-gray-500 mb-3">{pod.focus}</div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-400">{pod.members} members</span>
                <span className={`text-xs px-2 py-1 rounded-full ${
                  pod.activity === 'Very Active' ? 'bg-emerald-500/20 text-emerald-400' :
                  pod.activity === 'Active' ? 'bg-blue-500/20 text-blue-400' :
                  'bg-purple-500/20 text-purple-400'
                }`}>
                  {pod.activity}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Recent Activity */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="glass-card card-padding-lg"
      >
        <h2 className="text-2xl mb-6 flex items-center gap-2">
          <Activity className="text-cyan-400" size={24} />
          Recent Activity
        </h2>
        <div className="space-y-3">
          {community.recentActivity.map((activity: string, index: number) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.65 + index * 0.1 }}
              className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/10"
            >
              <Zap className="text-cyan-400 flex-shrink-0 mt-1" size={18} />
              <p className="text-gray-300">{activity}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}