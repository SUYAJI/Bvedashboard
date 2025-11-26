import { motion } from 'motion/react';
import { Settings, Shield, Bell, Users, Database, Cpu, Globe, Lock, DollarSign, Activity } from 'lucide-react';
import { useState } from 'react';

export function SettingsPage() {
  const [notifications, setNotifications] = useState({
    economic: true,
    community: true,
    system: false,
    security: true,
  });

  const [privacy, setPrivacy] = useState({
    dataSharing: false,
    analytics: true,
    publicProfile: true,
  });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-4 md:p-8 max-w-[1600px] mx-auto"
    >
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-4xl md:text-5xl mb-4">System Settings</h1>
        <p className="text-gray-400 text-lg">Configure your Blue Voice Ecosystem dashboard</p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* System Status */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="lg:col-span-3 bg-[#151515] rounded-2xl p-6 border border-gray-800"
        >
          <h3 className="text-lg mb-6 flex items-center gap-2">
            <Cpu className="text-emerald-400" size={20} />
            System Status
          </h3>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'CACOON Network', status: 'Online', uptime: '99.9%', color: 'emerald' },
              { label: 'AI Services', status: 'Active', uptime: '99.7%', color: 'blue' },
              { label: 'Database', status: 'Healthy', uptime: '100%', color: 'purple' },
              { label: 'API Gateway', status: 'Running', uptime: '99.8%', color: 'cyan' },
            ].map((system, index) => (
              <motion.div
                key={system.label}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2 + index * 0.05 }}
                className="bg-white/5 rounded-xl p-4"
              >
                <div className="flex items-center gap-2 mb-2">
                  <motion.div
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className={`w-2 h-2 bg-${system.color}-400 rounded-full`}
                  />
                  <span className="text-sm">{system.label}</span>
                </div>
                <div className={`text-xs text-${system.color}-400 mb-1`}>{system.status}</div>
                <div className="text-xs text-gray-500">{system.uptime} uptime</div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Account Settings */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-[#151515] rounded-2xl p-6 border border-gray-800"
        >
          <h3 className="text-lg mb-6 flex items-center gap-2">
            <Users className="text-emerald-400" size={20} />
            Account
          </h3>

          <div className="space-y-4">
            <div>
              <label className="text-sm text-gray-400 block mb-2">Display Name</label>
              <input
                type="text"
                defaultValue="Community Orchestrator"
                className="w-full bg-white/5 border border-gray-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>

            <div>
              <label className="text-sm text-gray-400 block mb-2">Email</label>
              <input
                type="email"
                defaultValue="orchestrator@bluevoice.coop"
                className="w-full bg-white/5 border border-gray-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>

            <div>
              <label className="text-sm text-gray-400 block mb-2">Community</label>
              <select className="w-full bg-white/5 border border-gray-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-500 transition-colors">
                <option>Restore the Village</option>
                <option>Bay Area Commons</option>
                <option>East Side Collective</option>
              </select>
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg px-4 py-2 text-sm transition-colors"
            >
              Update Profile
            </motion.button>
          </div>
        </motion.div>

        {/* Notifications */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-[#151515] rounded-2xl p-6 border border-gray-800"
        >
          <h3 className="text-lg mb-6 flex items-center gap-2">
            <Bell className="text-emerald-400" size={20} />
            Notifications
          </h3>

          <div className="space-y-4">
            {[
              { key: 'economic', label: 'Economic Updates', description: 'Transaction alerts and circulation data' },
              { key: 'community', label: 'Community Activity', description: 'Member updates and events' },
              { key: 'system', label: 'System Alerts', description: 'Technical notifications' },
              { key: 'security', label: 'Security Notices', description: 'Important security updates' },
            ].map((item, index) => (
              <motion.div
                key={item.key}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + index * 0.05 }}
                className="flex items-start justify-between p-3 bg-white/5 rounded-lg"
              >
                <div className="flex-1">
                  <div className="text-sm mb-1">{item.label}</div>
                  <div className="text-xs text-gray-500">{item.description}</div>
                </div>
                <button
                  onClick={() => setNotifications({
                    ...notifications,
                    [item.key]: !notifications[item.key as keyof typeof notifications]
                  })}
                  className={`ml-3 w-12 h-6 rounded-full transition-colors relative ${
                    notifications[item.key as keyof typeof notifications] ? 'bg-emerald-500' : 'bg-gray-700'
                  }`}
                >
                  <motion.div
                    animate={{
                      x: notifications[item.key as keyof typeof notifications] ? 24 : 2
                    }}
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    className="absolute top-1 w-4 h-4 bg-white rounded-full"
                  />
                </button>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Privacy & Security */}
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-[#151515] rounded-2xl p-6 border border-gray-800"
        >
          <h3 className="text-lg mb-6 flex items-center gap-2">
            <Shield className="text-emerald-400" size={20} />
            Privacy & Security
          </h3>

          <div className="space-y-4 mb-6">
            {[
              { key: 'dataSharing', label: 'Data Sharing', description: 'Share with partner cooperations' },
              { key: 'analytics', label: 'Analytics', description: 'Help improve the platform' },
              { key: 'publicProfile', label: 'Public Profile', description: 'Visible to community members' },
            ].map((item, index) => (
              <motion.div
                key={item.key}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.6 + index * 0.05 }}
                className="flex items-start justify-between p-3 bg-white/5 rounded-lg"
              >
                <div className="flex-1">
                  <div className="text-sm mb-1">{item.label}</div>
                  <div className="text-xs text-gray-500">{item.description}</div>
                </div>
                <button
                  onClick={() => setPrivacy({
                    ...privacy,
                    [item.key]: !privacy[item.key as keyof typeof privacy]
                  })}
                  className={`ml-3 w-12 h-6 rounded-full transition-colors relative ${
                    privacy[item.key as keyof typeof privacy] ? 'bg-emerald-500' : 'bg-gray-700'
                  }`}
                >
                  <motion.div
                    animate={{
                      x: privacy[item.key as keyof typeof privacy] ? 24 : 2
                    }}
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    className="absolute top-1 w-4 h-4 bg-white rounded-full"
                  />
                </button>
              </motion.div>
            ))}
          </div>

          <div className="space-y-2">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full bg-white/5 hover:bg-white/10 border border-gray-700 rounded-lg px-4 py-2 text-sm transition-colors flex items-center justify-center gap-2"
            >
              <Lock size={16} />
              Change Password
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full bg-white/5 hover:bg-white/10 border border-gray-700 rounded-lg px-4 py-2 text-sm transition-colors flex items-center justify-center gap-2"
            >
              <Shield size={16} />
              Two-Factor Auth
            </motion.button>
          </div>
        </motion.div>

        {/* Integration Settings */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="lg:col-span-2 bg-[#151515] rounded-2xl p-6 border border-gray-800"
        >
          <h3 className="text-lg mb-6 flex items-center gap-2">
            <Globe className="text-emerald-400" size={20} />
            Integrations
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { name: 'CACOON Network', status: 'Connected', icon: Database, color: 'emerald' },
              { name: 'Cooperation Fund API', status: 'Active', icon: DollarSign, color: 'blue' },
              { name: 'Community Hub', status: 'Synced', icon: Users, color: 'purple' },
              { name: 'Analytics Engine', status: 'Running', icon: Activity, color: 'cyan' },
            ].map((integration, index) => (
              <motion.div
                key={integration.name}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.7 + index * 0.05 }}
                className="bg-white/5 rounded-xl p-4 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 bg-${integration.color}-500/20 rounded-lg flex items-center justify-center`}>
                    <integration.icon size={20} className={`text-${integration.color}-400`} />
                  </div>
                  <div>
                    <div className="text-sm mb-1">{integration.name}</div>
                    <div className={`text-xs text-${integration.color}-400`}>{integration.status}</div>
                  </div>
                </div>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="text-xs px-3 py-1 bg-white/5 hover:bg-white/10 rounded-lg transition-colors"
                >
                  Configure
                </motion.button>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Advanced Settings */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="bg-[#151515] rounded-2xl p-6 border border-gray-800"
        >
          <h3 className="text-lg mb-6 flex items-center gap-2">
            <Settings className="text-emerald-400" size={20} />
            Advanced
          </h3>

          <div className="space-y-3">
            {[
              'Export Data',
              'API Keys',
              'Webhook Configuration',
              'Developer Tools',
              'System Logs',
            ].map((item, index) => (
              <motion.button
                key={item}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.8 + index * 0.05 }}
                whileHover={{ scale: 1.02, x: 5 }}
                whileTap={{ scale: 0.98 }}
                className="w-full text-left bg-white/5 hover:bg-white/10 border border-gray-700 rounded-lg px-4 py-3 text-sm transition-all"
              >
                {item}
              </motion.button>
            ))}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}