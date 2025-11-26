import { motion } from 'motion/react';
import { 
  Mail, MapPin, Calendar, Briefcase, Award, TrendingUp, 
  Users, Zap, Heart, Activity, MessageSquare, 
  ArrowLeft, UserPlus, MessageCircle, Sparkles
} from 'lucide-react';
import { ImageWithFallback } from '../figma/ImageWithFallback';

interface PublicProfilePageProps {
  userId: string;
  onBack: () => void;
}

interface ConnectionData {
  id: string;
  name: string;
  role: string;
  location: string;
  image: string;
  joinedDate: string;
  bio: string;
  stats: {
    cooperationScore: string;
    projects: string;
    communities: string;
    contributions: string;
  };
  skills: string[];
  badges: Array<{ name: string; icon: any; color: string }>;
  activities: Array<{ title: string; description: string; time: string; icon: any; color: string }>;
  sharedInterests: string[];
  potentialCollaborations: string[];
}

const connectionProfiles: Record<string, ConnectionData> = {
  'sarah-chen': {
    id: 'sarah-chen',
    name: 'Sarah Chen',
    role: 'Community Organizer',
    location: 'Beaverton, Oregon',
    image: 'https://images.unsplash.com/photo-1581065178026-390bc4e78dad?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjB3b21hbiUyMGFzaWFufGVufDF8fHx8MTc2NDExMzgzMHww&ixlib=rb-4.1.0&q=80&w=1080',
    joinedDate: 'March 2024',
    bio: 'Building bridges between local communities and fostering regenerative economic practices. Passionate about creating inclusive spaces where everyone can thrive.',
    stats: {
      cooperationScore: '88%',
      projects: '9',
      communities: '5',
      contributions: '234',
    },
    skills: ['Community Building', 'Event Planning', 'Facilitation', 'Regenerative Design'],
    badges: [
      { name: 'Collaborator', icon: Users, color: 'cyan' },
      { name: 'Community Leader', icon: Heart, color: 'pink' },
    ],
    activities: [
      { title: 'Workshop Hosted', description: 'Led community listening session', time: '3 days ago', icon: MessageSquare, color: 'purple' },
      { title: 'Project Launch', description: 'Started neighborhood resilience initiative', time: '1 week ago', icon: Briefcase, color: 'cyan' },
    ],
    sharedInterests: ['Community Building', 'Regenerative Economics', 'Facilitation'],
    potentialCollaborations: ['Co-hosting workshops on local economies', 'Joint community listening sessions', 'Collaborative pod network expansion'],
  },
  'marcus-johnson': {
    id: 'marcus-johnson',
    name: 'Marcus Johnson',
    role: 'Economic Strategist',
    location: 'Portland, Oregon',
    image: 'https://images.unsplash.com/photo-1616804827035-f4aa814c14ac?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjBtYW4lMjBhZnJpY2FuJTIwYW1lcmljYW58ZW58MXx8fHwxNzY0MTEzODMwfDA&ixlib=rb-4.1.0&q=80&w=1080',
    joinedDate: 'February 2024',
    bio: 'Developing alternative economic models that prioritize community wealth and ecological sustainability. Expert in local currency systems and value distribution frameworks.',
    stats: {
      cooperationScore: '94%',
      projects: '15',
      communities: '7',
      contributions: '421',
    },
    skills: ['Economic Modeling', 'Currency Design', 'Financial Analysis', 'Systems Thinking'],
    badges: [
      { name: 'Pioneer', icon: Zap, color: 'yellow' },
      { name: 'Innovator', icon: Heart, color: 'pink' },
      { name: 'Mentor', icon: Award, color: 'emerald' },
    ],
    activities: [
      { title: 'Blueprint Published', description: 'Released local currency framework', time: '2 days ago', icon: Award, color: 'emerald' },
      { title: 'Consultation', description: 'Advised on pod economic structure', time: '5 days ago', icon: Users, color: 'cyan' },
    ],
    sharedInterests: ['Regenerative Economics', 'Systems Thinking', 'AI & Automation'],
    potentialCollaborations: ['Economic modeling for your pod initiatives', 'Local currency pilot program design', 'Value distribution framework development'],
  },
  'elena-rodriguez': {
    id: 'elena-rodriguez',
    name: 'Elena Rodriguez',
    role: 'Education Lead',
    location: 'Lake Oswego, Oregon',
    image: 'https://images.unsplash.com/photo-1727299781147-c7ab897883a0?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjB3b21hbiUyMGhpc3BhbmljfGVufDF8fHx8MTc2NDExMzgzMHww&ixlib=rb-4.1.0&q=80&w=1080',
    joinedDate: 'January 2024',
    bio: 'Creating educational pathways that empower communities with knowledge about regenerative practices, cooperative economics, and collective governance.',
    stats: {
      cooperationScore: '91%',
      projects: '11',
      communities: '6',
      contributions: '356',
    },
    skills: ['Curriculum Design', 'Workshop Facilitation', 'Mentorship', 'Community Education'],
    badges: [
      { name: 'Mentor', icon: Award, color: 'emerald' },
      { name: 'Innovator', icon: Heart, color: 'pink' },
    ],
    activities: [
      { title: 'Course Launched', description: 'Blueprint fundamentals training series', time: '1 week ago', icon: Award, color: 'emerald' },
      { title: 'Mentorship', description: 'Guided 5 new ecosystem members', time: '2 weeks ago', icon: Users, color: 'purple' },
    ],
    sharedInterests: ['Ecosystem Design', 'Facilitation', 'Community Building'],
    potentialCollaborations: ['Co-creating educational content on ecosystem design', 'Joint mentorship programs', 'Workshop series on regenerative principles'],
  },
  'david-park': {
    id: 'david-park',
    name: 'David Park',
    role: 'Tech Coordinator',
    location: 'Portland, Oregon',
    image: 'https://images.unsplash.com/photo-1701980889802-55ff39e2e973?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjBtYW4lMjBhc2lhbnxlbnwxfHx8fDE3NjQxMTM4MzB8MA&ixlib=rb-4.1.0&q=80&w=1080',
    joinedDate: 'April 2024',
    bio: 'Building sovereign AI systems and digital infrastructure for community-owned platforms. Focused on technology that serves collective liberation and local autonomy.',
    stats: {
      cooperationScore: '86%',
      projects: '8',
      communities: '4',
      contributions: '189',
    },
    skills: ['AI Development', 'Platform Architecture', 'Data Privacy', 'Open Source'],
    badges: [
      { name: 'Innovator', icon: Heart, color: 'pink' },
      { name: 'Collaborator', icon: Users, color: 'cyan' },
    ],
    activities: [
      { title: 'Tool Released', description: 'Open-source pod management platform', time: '4 days ago', icon: Sparkles, color: 'blue' },
      { title: 'Tech Workshop', description: 'AI literacy for community organizers', time: '1 week ago', icon: MessageSquare, color: 'purple' },
    ],
    sharedInterests: ['AI & Automation', 'Systems Thinking'],
    potentialCollaborations: ['AI integration for ecosystem operations', 'Sovereign data infrastructure development', 'Technical workshops for pod members'],
  },
  'aisha-mohammed': {
    id: 'aisha-mohammed',
    name: 'Aisha Mohammed',
    role: 'Impact Analyst',
    location: 'Hillsboro, Oregon',
    image: 'https://images.unsplash.com/photo-1668752741330-8adc5cef7485?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjB3b21hbiUyMGFmcmljYW58ZW58MXx8fHwxNzY0MTEzODMxfDA&ixlib=rb-4.1.0&q=80&w=1080',
    joinedDate: 'March 2024',
    bio: 'Measuring what matters: tracking social, ecological, and economic impact in regenerative systems. Developing frameworks for holistic value assessment.',
    stats: {
      cooperationScore: '89%',
      projects: '10',
      communities: '5',
      contributions: '267',
    },
    skills: ['Impact Measurement', 'Data Analysis', 'Research', 'Systems Mapping'],
    badges: [
      { name: 'Pioneer', icon: Zap, color: 'yellow' },
      { name: 'Collaborator', icon: Users, color: 'cyan' },
    ],
    activities: [
      { title: 'Report Published', description: 'Q2 ecosystem impact assessment', time: '2 days ago', icon: Award, color: 'emerald' },
      { title: 'Analysis Shared', description: 'Cooperation score trends and insights', time: '1 week ago', icon: TrendingUp, color: 'cyan' },
    ],
    sharedInterests: ['Systems Thinking', 'Regenerative Economics'],
    potentialCollaborations: ['Impact measurement framework design', 'Ecosystem health tracking', 'Value flow analysis and reporting'],
  },
  'james-obrien': {
    id: 'james-obrien',
    name: "James O'Brien",
    role: 'Community Builder',
    location: 'Portland, Oregon',
    image: 'https://images.unsplash.com/photo-1761426822041-c4a801baffc6?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjBtYW4lMjBjYXVjYXNpYW58ZW58MXx8fHwxNzY0MTEzODMxfDA&ixlib=rb-4.1.0&q=80&w=1080',
    joinedDate: 'February 2024',
    bio: 'Weaving together diverse communities into resilient networks. Passionate about creating spaces where authentic connection and mutual support flourish.',
    stats: {
      cooperationScore: '93%',
      projects: '13',
      communities: '9',
      contributions: '398',
    },
    skills: ['Network Building', 'Conflict Resolution', 'Storytelling', 'Relationship Design'],
    badges: [
      { name: 'Collaborator', icon: Users, color: 'cyan' },
      { name: 'Mentor', icon: Award, color: 'emerald' },
      { name: 'Community Leader', icon: Heart, color: 'pink' },
    ],
    activities: [
      { title: 'Connection Event', description: 'Organized inter-pod gathering', time: '3 days ago', icon: Users, color: 'purple' },
      { title: 'Mediation', description: 'Facilitated pod governance dialogue', time: '1 week ago', icon: MessageSquare, color: 'blue' },
    ],
    sharedInterests: ['Community Building', 'Facilitation', 'Ecosystem Design'],
    potentialCollaborations: ['Network expansion strategy', 'Inter-pod collaboration facilitation', 'Community engagement events'],
  },
};

export function PublicProfilePage({ userId, onBack }: PublicProfilePageProps) {
  const profile = connectionProfiles[userId];

  if (!profile) {
    return (
      <div className="min-h-screen p-4 md:p-8 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl mb-2">Profile not found</h2>
          <button onClick={onBack} className="text-cyan-400 hover:text-cyan-300">
            Go back
          </button>
        </div>
      </div>
    );
  }

  const getColorClasses = (color: string) => {
    const colorMap: Record<string, { bg: string; border: string; text: string }> = {
      emerald: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-400' },
      cyan: { bg: 'bg-cyan-500/10', border: 'border-cyan-500/20', text: 'text-cyan-400' },
      purple: { bg: 'bg-purple-500/10', border: 'border-purple-500/20', text: 'text-purple-400' },
      blue: { bg: 'bg-blue-500/10', border: 'border-blue-500/20', text: 'text-blue-400' },
      yellow: { bg: 'bg-yellow-500/10', border: 'border-yellow-500/20', text: 'text-yellow-400' },
      pink: { bg: 'bg-pink-500/10', border: 'border-pink-500/20', text: 'text-pink-400' },
    };
    return colorMap[color] || colorMap.blue;
  };

  return (
    <div className="min-h-screen p-4 md:p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-6xl mx-auto"
      >
        {/* Back Button */}
        <motion.button
          onClick={onBack}
          whileHover={{ x: -5 }}
          className="flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition-colors"
        >
          <ArrowLeft size={20} />
          Back to Connections
        </motion.button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
          {/* Left Column - Profile Card */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="glass-card p-6 md:p-8 sticky top-24"
            >
              {/* Avatar */}
              <div className="relative mb-6">
                <div className="w-24 h-24 md:w-32 md:h-32 mx-auto rounded-full overflow-hidden border-2 border-white/20 shadow-lg">
                  <ImageWithFallback 
                    src={profile.image}
                    alt={profile.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="absolute bottom-0 right-1/2 translate-x-12 md:translate-x-16 w-4 h-4 bg-emerald-400 rounded-full border-2 border-black" />
              </div>

              {/* Name & Title */}
              <div className="text-center mb-6">
                <h2 className="text-xl md:text-2xl mb-1">{profile.name}</h2>
                <p className="text-sm md:text-base text-cyan-400 mb-4">{profile.role}</p>
                <p className="text-xs md:text-sm text-gray-400 leading-relaxed">{profile.bio}</p>
              </div>

              {/* Location & Joined */}
              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-3 text-sm text-gray-400">
                  <MapPin size={16} className="flex-shrink-0" />
                  <span>{profile.location}</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-gray-400">
                  <Calendar size={16} className="flex-shrink-0" />
                  <span>Joined {profile.joinedDate}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full px-4 py-3 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  <MessageCircle size={16} />
                  Send Message
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full px-4 py-3 glass-button rounded-xl flex items-center justify-center gap-2"
                >
                  <UserPlus size={16} />
                  Connect
                </motion.button>
              </div>
            </motion.div>
          </div>

          {/* Right Column - Stats & Activity */}
          <div className="lg:col-span-2 space-y-4 md:space-y-6">
            {/* Stats Grid */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4"
            >
              {[
                { label: 'Cooperation Score', value: profile.stats.cooperationScore, icon: TrendingUp, color: 'emerald' },
                { label: 'Active Projects', value: profile.stats.projects, icon: Briefcase, color: 'cyan' },
                { label: 'Communities', value: profile.stats.communities, icon: Users, color: 'purple' },
                { label: 'Contributions', value: profile.stats.contributions, icon: Award, color: 'blue' },
              ].map((stat, index) => {
                const colors = getColorClasses(stat.color);
                return (
                  <motion.div
                    key={stat.label}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.3 + index * 0.1 }}
                    className="glass-card p-4 md:p-6"
                  >
                    <div className={`w-10 h-10 md:w-12 md:h-12 rounded-xl ${colors.bg} border ${colors.border} flex items-center justify-center mb-3`}>
                      <stat.icon size={20} className={colors.text} />
                    </div>
                    <div className="text-2xl md:text-3xl mb-1">{stat.value}</div>
                    <div className="text-xs md:text-sm text-gray-400">{stat.label}</div>
                  </motion.div>
                );
              })}
            </motion.div>

            {/* AI Insights */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="glass-card p-4 md:p-6 border-2 border-purple-500/20"
            >
              <h3 className="text-lg md:text-xl mb-4 flex items-center gap-2">
                <Sparkles size={20} className="text-purple-400" />
                AI Connection Insights
              </h3>
              
              <div className="space-y-4">
                {/* Shared Interests */}
                <div>
                  <h4 className="text-sm text-gray-400 mb-2">Shared Interests</h4>
                  <div className="flex flex-wrap gap-2">
                    {profile.sharedInterests.map((interest, index) => (
                      <motion.span
                        key={interest}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.5 + index * 0.05 }}
                        className="px-3 py-1.5 bg-purple-500/10 border border-purple-500/20 rounded-full text-xs md:text-sm text-purple-400"
                      >
                        {interest}
                      </motion.span>
                    ))}
                  </div>
                </div>

                {/* Potential Collaborations */}
                <div>
                  <h4 className="text-sm text-gray-400 mb-3">Potential Collaboration Opportunities</h4>
                  <div className="space-y-2">
                    {profile.potentialCollaborations.map((collab, index) => (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.6 + index * 0.1 }}
                        className="flex items-start gap-3 p-3 rounded-lg bg-purple-500/5 border border-purple-500/10"
                      >
                        <Sparkles size={16} className="text-purple-400 flex-shrink-0 mt-0.5" />
                        <p className="text-xs md:text-sm text-gray-300">{collab}</p>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* Connection Strength */}
                <div className="pt-4 border-t border-white/10">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-400">Connection Strength</span>
                    <span className="text-sm text-purple-400">Strong Match</span>
                  </div>
                  <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: '85%' }}
                      transition={{ delay: 0.8, duration: 1 }}
                      className="h-full bg-gradient-to-r from-purple-500 to-pink-500"
                    />
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Skills */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="glass-card p-4 md:p-6"
            >
              <h3 className="text-lg md:text-xl mb-4 flex items-center gap-2">
                <Zap size={20} className="text-yellow-400" />
                Skills & Expertise
              </h3>
              <div className="flex flex-wrap gap-2">
                {profile.skills.map((skill, index) => (
                  <motion.span
                    key={skill}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.6 + index * 0.05 }}
                    className="px-3 md:px-4 py-1.5 md:py-2 bg-white/5 border border-white/10 rounded-full text-xs md:text-sm"
                  >
                    {skill}
                  </motion.span>
                ))}
              </div>
            </motion.div>

            {/* Badges */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="glass-card p-4 md:p-6"
            >
              <h3 className="text-lg md:text-xl mb-4 flex items-center gap-2">
                <Award size={20} className="text-emerald-400" />
                Achievements
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
                {profile.badges.map((badge, index) => {
                  const colors = getColorClasses(badge.color);
                  return (
                    <motion.div
                      key={badge.name}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.7 + index * 0.1 }}
                      className="p-3 md:p-4 bg-white/5 border border-white/10 rounded-xl text-center"
                    >
                      <div className={`w-12 h-12 md:w-16 md:h-16 rounded-full ${colors.bg} border ${colors.border} flex items-center justify-center mx-auto mb-2 md:mb-3`}>
                        <badge.icon size={24} className={colors.text} />
                      </div>
                      <div className="text-xs md:text-sm">{badge.name}</div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>

            {/* Recent Activity */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="glass-card p-4 md:p-6"
            >
              <h3 className="text-lg md:text-xl mb-4 flex items-center gap-2">
                <Activity size={20} className="text-blue-400" />
                Recent Activity
              </h3>
              <div className="space-y-3 md:space-y-4">
                {profile.activities.map((activity, index) => {
                  const colors = getColorClasses(activity.color);
                  return (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.8 + index * 0.1 }}
                      className="flex items-start gap-3 md:gap-4 p-3 md:p-4 rounded-xl bg-white/5 border border-white/10"
                    >
                      <div className={`w-10 h-10 md:w-12 md:h-12 rounded-xl ${colors.bg} border ${colors.border} flex items-center justify-center flex-shrink-0`}>
                        <activity.icon size={18} className={colors.text} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <h4 className="text-sm md:text-base">{activity.title}</h4>
                          <span className="text-xs text-gray-500 flex-shrink-0">{activity.time}</span>
                        </div>
                        <p className="text-xs md:text-sm text-gray-400">{activity.description}</p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
