import { motion } from 'motion/react';
import { 
  User, Mail, MapPin, Calendar, Briefcase, Award, TrendingUp, 
  Edit2, Settings, Bell, Shield, Users, Zap, Heart, Activity,
  MessageSquare, Phone, Globe, Linkedin, Github, Twitter
} from 'lucide-react';
import { useState } from 'react';
import { ImageWithFallback } from '../figma/ImageWithFallback';

export function ProfilePage() {
  const [isEditing, setIsEditing] = useState(false);
  const [profile, setProfile] = useState({
    name: 'Michael Baker',
    title: 'Ecosystem Orchestrator',
    email: 'michael.baker@bluevoice.eco',
    location: 'Portland, Oregon',
    phone: '+1 (503) 555-0142',
    website: 'bluevoice.eco',
    joinedDate: 'January 2024',
    bio: 'Passionate about building sovereign AI-powered community economies that are local, regenerative, and collectively owned. Leading the charge in creating sustainable cooperation frameworks.',
  });

  const stats = [
    { label: 'Cooperation Score', value: '92%', icon: TrendingUp, color: 'emerald', change: '+5%' },
    { label: 'Active Projects', value: '12', icon: Briefcase, color: 'cyan', change: '+3' },
    { label: 'Communities', value: '8', icon: Users, color: 'purple', change: '+2' },
    { label: 'Contributions', value: '347', icon: Award, color: 'blue', change: '+23' },
  ];

  const getColorClasses = (color: string) => {
    const colorMap: Record<string, { bg: string; border: string; text: string; textLight: string }> = {
      emerald: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-400', textLight: 'text-emerald-400' },
      cyan: { bg: 'bg-cyan-500/10', border: 'border-cyan-500/20', text: 'text-cyan-400', textLight: 'text-cyan-400' },
      purple: { bg: 'bg-purple-500/10', border: 'border-purple-500/20', text: 'text-purple-400', textLight: 'text-purple-400' },
      blue: { bg: 'bg-blue-500/10', border: 'border-blue-500/20', text: 'text-blue-400', textLight: 'text-blue-400' },
      yellow: { bg: 'bg-yellow-500/10', border: 'border-yellow-500/20', text: 'text-yellow-400', textLight: 'text-yellow-400' },
      pink: { bg: 'bg-pink-500/10', border: 'border-pink-500/20', text: 'text-pink-400', textLight: 'text-pink-400' },
    };
    return colorMap[color] || colorMap.blue;
  };

  const activities = [
    { id: 1, type: 'achievement', title: 'Milestone Reached', description: 'Your pod reached 90% cooperation score', time: '2 hours ago', icon: Award, color: 'emerald' },
    { id: 2, type: 'project', title: 'Project Updated', description: 'Local Currency Pilot - Phase 2 completed', time: '5 hours ago', icon: Briefcase, color: 'cyan' },
    { id: 3, type: 'community', title: 'New Connection', description: 'Connected with Beaverton Pod leadership', time: '1 day ago', icon: Users, color: 'purple' },
    { id: 4, type: 'message', title: 'Blueprint Workshop', description: 'Led a session on regenerative principles', time: '2 days ago', icon: MessageSquare, color: 'blue' },
  ];

  const skills = [
    'Ecosystem Design',
    'Regenerative Economics',
    'Community Building',
    'AI & Automation',
    'Facilitation',
    'Systems Thinking',
  ];

  const badges = [
    { id: 1, name: 'Pioneer', description: 'Early adopter of Blue Voice', icon: Zap, color: 'yellow' },
    { id: 2, name: 'Collaborator', description: 'Connected 3+ pods', icon: Users, color: 'cyan' },
    { id: 3, name: 'Innovator', description: 'Launched 5+ projects', icon: Heart, color: 'pink' },
    { id: 4, name: 'Mentor', description: 'Guided 10+ members', icon: Award, color: 'emerald' },
  ];

  return (
    <div className="min-h-screen p-4 md:p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-6xl mx-auto"
      >
        {/* Header */}
        <div className="mb-6 md:mb-8">
          <h1 className="mb-2">Your Profile</h1>
          <p className="text-gray-400">Manage your ecosystem presence and contributions</p>
        </div>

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
                    src="https://images.squarespace-cdn.com/content/v1/639a360d904c730e008d2549/01f02ec2-68b8-477e-a33c-a22164c56c06/hero-michkael-3.jpg?format=1000w"
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                </div>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="absolute bottom-0 right-1/2 translate-x-12 md:translate-x-16 w-10 h-10 rounded-full bg-cyan-500 hover:bg-cyan-600 flex items-center justify-center transition-colors"
                  aria-label="Edit profile picture"
                >
                  <Edit2 size={16} />
                </motion.button>
              </div>

              {/* Name & Title */}
              <div className="text-center mb-6">
                <h2 className="text-xl md:text-2xl mb-1">{profile.name}</h2>
                <p className="text-sm md:text-base text-cyan-400 mb-4">{profile.title}</p>
                <p className="text-xs md:text-sm text-gray-400 leading-relaxed">{profile.bio}</p>
              </div>

              {/* Contact Info */}
              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-3 text-sm text-gray-400">
                  <Mail size={16} className="flex-shrink-0" />
                  <span className="truncate">{profile.email}</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-gray-400">
                  <Phone size={16} className="flex-shrink-0" />
                  <span>{profile.phone}</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-gray-400">
                  <MapPin size={16} className="flex-shrink-0" />
                  <span>{profile.location}</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-gray-400">
                  <Calendar size={16} className="flex-shrink-0" />
                  <span>Joined {profile.joinedDate}</span>
                </div>
              </div>

              {/* Social Links */}
              <div className="flex items-center justify-center gap-3 mb-6">
                <motion.a
                  whileHover={{ scale: 1.1, y: -2 }}
                  href="#"
                  className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
                  aria-label="LinkedIn"
                >
                  <Linkedin size={18} />
                </motion.a>
                <motion.a
                  whileHover={{ scale: 1.1, y: -2 }}
                  href="#"
                  className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
                  aria-label="GitHub"
                >
                  <Github size={18} />
                </motion.a>
                <motion.a
                  whileHover={{ scale: 1.1, y: -2 }}
                  href="#"
                  className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
                  aria-label="Twitter"
                >
                  <Twitter size={18} />
                </motion.a>
                <motion.a
                  whileHover={{ scale: 1.1, y: -2 }}
                  href="#"
                  className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
                  aria-label="Website"
                >
                  <Globe size={18} />
                </motion.a>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setIsEditing(!isEditing)}
                  className="w-full px-4 py-3 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  <Edit2 size={16} />
                  Edit Profile
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full px-4 py-3 glass-button rounded-xl flex items-center justify-center gap-2"
                >
                  <Settings size={16} />
                  Settings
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
              {stats.map((stat, index) => {
                const colors = getColorClasses(stat.color);
                return (
                  <motion.div
                    key={stat.label}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.3 + index * 0.1 }}
                    whileHover={{ scale: 1.05, y: -5 }}
                    className="glass-card p-4 md:p-6 relative overflow-hidden"
                  >
                    <div className="relative">
                      <div className={`w-10 h-10 md:w-12 md:h-12 rounded-xl ${colors.bg} border ${colors.border} flex items-center justify-center mb-3`}>
                        <stat.icon size={20} className={colors.text} />
                      </div>
                      <div className="text-2xl md:text-3xl mb-1">{stat.value}</div>
                      <div className="text-xs md:text-sm text-gray-400 mb-2">{stat.label}</div>
                      <div className={`text-xs ${colors.textLight}`}>{stat.change} this month</div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>

            {/* Skills */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="glass-card p-4 md:p-6"
            >
              <h3 className="text-lg md:text-xl mb-4 flex items-center gap-2">
                <Zap size={20} className="text-yellow-400" />
                Skills & Expertise
              </h3>
              <div className="flex flex-wrap gap-2">
                {skills.map((skill, index) => (
                  <motion.span
                    key={skill}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.5 + index * 0.05 }}
                    whileHover={{ scale: 1.1 }}
                    className="px-3 md:px-4 py-1.5 md:py-2 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-cyan-500/30 rounded-full text-xs md:text-sm transition-all cursor-pointer"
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
              transition={{ delay: 0.5 }}
              className="glass-card p-4 md:p-6"
            >
              <h3 className="text-lg md:text-xl mb-4 flex items-center gap-2">
                <Award size={20} className="text-emerald-400" />
                Achievements
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                {badges.map((badge, index) => {
                  const colors = getColorClasses(badge.color);
                  return (
                    <motion.div
                      key={badge.id}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.6 + index * 0.1 }}
                      whileHover={{ scale: 1.05, y: -5 }}
                      className="p-3 md:p-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl transition-all cursor-pointer text-center"
                    >
                      <div className={`w-12 h-12 md:w-16 md:h-16 rounded-full ${colors.bg} border ${colors.border} flex items-center justify-center mx-auto mb-2 md:mb-3`}>
                        <badge.icon size={24} className={colors.text} />
                      </div>
                      <div className="text-xs md:text-sm mb-1">{badge.name}</div>
                      <div className="text-xs text-gray-500 hidden md:block">{badge.description}</div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>

            {/* Recent Activity */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="glass-card p-4 md:p-6"
            >
              <h3 className="text-lg md:text-xl mb-4 flex items-center gap-2">
                <Activity size={20} className="text-blue-400" />
                Recent Activity
              </h3>
              <div className="space-y-3 md:space-y-4">
                {activities.map((activity, index) => {
                  const colors = getColorClasses(activity.color);
                  return (
                    <motion.div
                      key={activity.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.7 + index * 0.1 }}
                      whileHover={{ x: 5 }}
                      className="flex items-start gap-3 md:gap-4 p-3 md:p-4 rounded-xl bg-white/5 hover:bg-white/10 border border-transparent hover:border-white/10 transition-all cursor-pointer"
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