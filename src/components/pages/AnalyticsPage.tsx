import { motion } from 'motion/react';
import { BarChart, Bar, LineChart, Line, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Activity, TrendingUp, Eye, Zap } from 'lucide-react';
import { ComponentControls } from '../ComponentControls';
import { useState, useEffect } from 'react';

const performanceData = [
  { metric: 'Economic Impact', value: 85 },
  { metric: 'Community Engagement', value: 92 },
  { metric: 'Sustainability', value: 78 },
  { metric: 'Innovation', value: 88 },
  { metric: 'Governance', value: 82 },
  { metric: 'Education', value: 90 },
];

const growthData = [
  { month: 'Jan', communities: 3, members: 245, circulation: 15000 },
  { month: 'Feb', communities: 4, members: 342, circulation: 22000 },
  { month: 'Mar', communities: 5, members: 467, circulation: 31000 },
  { month: 'Apr', communities: 7, members: 589, circulation: 42000 },
  { month: 'May', communities: 9, members: 812, circulation: 58000 },
  { month: 'Jun', communities: 10, members: 1376, circulation: 104000 },
];

const impactMetrics = [
  { category: 'Housing', q1: 45, q2: 68, q3: 82 },
  { category: 'Food Systems', q1: 32, q2: 56, q3: 71 },
  { category: 'Local Enterprise', q1: 28, q2: 42, q3: 58 },
  { category: 'Education', q1: 56, q2: 72, q3: 88 },
  { category: 'Infrastructure', q1: 38, q2: 52, q3: 65 },
];

const predictions = [
  { label: 'Community Growth', current: 10, predicted: 24, confidence: 87 },
  { label: 'Economic Circulation', current: 104000, predicted: 285000, confidence: 82 },
  { label: 'Trained Orchestrators', current: 48, predicted: 156, confidence: 91 },
  { label: 'System Efficiency', current: 78, predicted: 94, confidence: 79 },
];

export function AnalyticsPage() {
  const [collapsedComponents, setCollapsedComponents] = useState<Set<string>>(new Set());
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleToggleCollapse = (componentId: string) => {
    setCollapsedComponents(prev => {
      const newSet = new Set(prev);
      if (newSet.has(componentId)) {
        newSet.delete(componentId);
      } else {
        newSet.add(componentId);
      }
      return newSet;
    });
  };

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
        <div className="flex items-center gap-2 mb-3">
          <Activity className="text-cyan-400" size={24} />
          <span className="text-xs uppercase tracking-wider text-gray-500">Intelligence</span>
        </div>
        <h1 className="text-5xl md:text-6xl mb-4 tracking-tight">Advanced Analytics</h1>
        <p className="text-gray-400 text-xl leading-relaxed">AI-powered insights and predictive modeling</p>
      </motion.div>

      {/* Key Insights */}
      {!collapsedComponents.has('stats') ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 section-spacing">
          {[
            { label: 'System Health', value: '94%', change: '+8%', icon: Activity, color: 'emerald' },
            { label: 'Growth Velocity', value: '2.4x', change: '+0.6x', icon: TrendingUp, color: 'blue' },
            { label: 'Impact Score', value: '87/100', change: '+12', icon: Zap, color: 'purple' },
            { label: 'Prediction Accuracy', value: '91%', change: '+5%', icon: Eye, color: 'cyan' },
          ].map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + index * 0.05 }}
              className="metric-card group"
            >
              <div className="absolute top-3 right-3">
                <ComponentControls 
                  onHide={() => handleToggleCollapse('stats')}
                />
              </div>
              <motion.div
                className={`absolute top-0 right-0 w-32 h-32 bg-${stat.color}-500/10 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity`}
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 3, repeat: Infinity }}
              />
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-3">
                  <stat.icon size={18} className={`text-${stat.color}-400`} />
                  <span className="text-xs text-gray-500 uppercase tracking-wide">{stat.label}</span>
                </div>
                <div className="text-5xl mb-1">{stat.value}</div>
                <div className={`text-base text-${stat.color}-400`}>{stat.change}</div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          whileHover={{ scale: 1.02 }}
          onClick={() => handleToggleCollapse('stats')}
          className="section-spacing collapsible-header"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Eye size={20} className="text-cyan-400" />
              <span className="text-sm text-gray-400">Key Insights</span>
            </div>
            <span className="text-xs text-gray-500">Click to expand</span>
          </div>
        </motion.div>
      )}

      {!collapsedComponents.has('charts') ? (
        <>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-3xl">Performance Analytics</h2>
            <ComponentControls 
              onHide={() => handleToggleCollapse('charts')}
            />
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 section-spacing">
            {/* Performance Radar */}
            <motion.div
              key="radar-chart-expanded"
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="glass-card card-padding-lg"
            >
              <h3 className="text-xl mb-6 flex items-center gap-2">
                <Activity className="text-emerald-400" size={22} />
                Ecosystem Performance Matrix
              </h3>

              <div className="h-80 min-h-[320px] chart-grid-bg rounded-xl p-6 flex items-center justify-center" style={{ width: '100%', height: '320px', minHeight: '320px' }}>
                {isMounted && (
                  <ResponsiveContainer width="100%" height="100%" minHeight={320}>
                    <RadarChart data={performanceData}>
                      <PolarGrid stroke="#374151" />
                      <PolarAngleAxis
                        dataKey="metric"
                        tick={{ fill: '#9ca3af', fontSize: 12 }}
                      />
                      <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: '#9ca3af' }} />
                      <Radar
                        name="Performance"
                        dataKey="value"
                        stroke="#10b981"
                        fill="#10b981"
                        fillOpacity={0.3}
                        animationDuration={2000}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                )}
              </div>

              <div className="grid grid-cols-3 gap-4 mt-4">
                <div className="text-center">
                  <div className="text-3xl text-emerald-400 mb-1">85%</div>
                  <div className="text-sm text-gray-500">Avg Performance</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl text-blue-400 mb-1">92%</div>
                  <div className="text-sm text-gray-500">Peak Score</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl text-purple-400 mb-1">+12%</div>
                  <div className="text-sm text-gray-500">Growth</div>
                </div>
              </div>
            </motion.div>

            {/* Growth Trends */}
            <motion.div
              key="line-chart-expanded"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
              className="glass-card card-padding-lg"
            >
              <h3 className="text-xl mb-6 flex items-center gap-2">
                <TrendingUp className="text-emerald-400" size={22} />
                Multi-Dimensional Growth
              </h3>

              <div className="h-80 min-h-[320px]" style={{ width: '100%', height: '320px', minHeight: '320px' }}>
                {isMounted && (
                  <ResponsiveContainer width="100%" height="100%" minHeight={320}>
                    <LineChart data={growthData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis
                        dataKey="month"
                        stroke="#4b5563"
                        tick={{ fill: '#6b7280', fontSize: 12 }}
                      />
                      <YAxis
                        stroke="#4b5563"
                        tick={{ fill: '#6b7280', fontSize: 12 }}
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
                        dataKey="communities"
                        stroke="#10b981"
                        strokeWidth={2}
                        dot={{ fill: '#10b981', r: 4 }}
                        animationDuration={2000}
                      />
                      <Line
                        type="monotone"
                        dataKey="members"
                        stroke="#3b82f6"
                        strokeWidth={2}
                        dot={{ fill: '#3b82f6', r: 4 }}
                        animationDuration={2000}
                      />
                      <Line
                        type="monotone"
                        dataKey="circulation"
                        stroke="#8b5cf6"
                        strokeWidth={2}
                        dot={{ fill: '#8b5cf6', r: 4 }}
                        animationDuration={2000}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </motion.div>
          </div>

          {/* Impact Analysis */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="glass-card card-padding-lg overflow-hidden">
            <h3 className="text-xl mb-6 flex items-center gap-2">
              <Zap className="text-emerald-400" size={22} />
              Quarterly Impact Analysis
            </h3>

            <div className="h-64 min-h-[256px]" style={{ width: '100%', height: '256px', minHeight: '256px' }}>
              {isMounted && (
                <ResponsiveContainer width="100%" height="100%" minHeight={256}>
                  <BarChart data={impactMetrics}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis
                      dataKey="category"
                      stroke="#4b5563"
                      tick={{ fill: '#6b7280', fontSize: 12 }}
                    />
                    <YAxis
                      stroke="#4b5563"
                      tick={{ fill: '#6b7280', fontSize: 12 }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1f1f1f',
                        border: '1px solid #374151',
                        borderRadius: '8px',
                        color: '#fff',
                      }}
                    />
                    <Bar dataKey="q1" fill="#10b981" radius={[4, 4, 0, 0]} animationDuration={1500} />
                    <Bar dataKey="q2" fill="#3b82f6" radius={[4, 4, 0, 0]} animationDuration={1500} />
                    <Bar dataKey="q3" fill="#8b5cf6" radius={[4, 4, 0, 0]} animationDuration={1500} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="flex justify-center gap-8 mt-6 text-base">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-emerald-500 rounded"></div>
                <span className="text-gray-400">Q1 2024</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-blue-500 rounded"></div>
                <span className="text-gray-400">Q2 2024</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-purple-500 rounded"></div>
                <span className="text-gray-400">Q3 2024 (Projected)</span>
              </div>
            </div>
          </motion.div>
        </>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          whileHover={{ scale: 1.02 }}
          onClick={() => handleToggleCollapse('charts')}
          className="section-spacing collapsible-header"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Eye size={20} className="text-cyan-400" />
              <span className="text-sm text-gray-400">Performance Analytics</span>
            </div>
            <span className="text-xs text-gray-500">Click to expand</span>
          </div>
        </motion.div>
      )}

      {/* AI Predictions */}
      {!collapsedComponents.has('predictions') ? (
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-gradient-to-br from-cyan-500/10 via-blue-500/10 to-teal-500/10 rounded-3xl p-8 border border-cyan-500/20 relative"
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl flex items-center gap-2">
              <Eye className="text-cyan-400" size={22} />
              AI-Powered Predictions (Next 6 Months)
            </h3>
            <ComponentControls 
              onHide={() => handleToggleCollapse('predictions')}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {predictions.map((prediction, index) => (
              <motion.div
                key={prediction.label}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.7 + index * 0.1 }}
                className="bg-black/20 rounded-2xl p-6 backdrop-blur-sm"
              >
                <div className="text-base text-gray-400 mb-3">{prediction.label}</div>
                
                <div className="flex items-end gap-2 mb-3">
                  <div>
                    <div className="text-xs text-gray-500 mb-1">Current</div>
                    <div className="text-2xl">
                      {typeof prediction.current === 'number' && prediction.current > 1000
                        ? `$${(prediction.current / 1000).toFixed(0)}k`
                        : prediction.current}
                    </div>
                  </div>
                  <div className="text-gray-600 mb-1">→</div>
                  <div>
                    <div className="text-xs text-cyan-400 mb-1">Predicted</div>
                    <div className="text-2xl text-cyan-400">
                      {typeof prediction.predicted === 'number' && prediction.predicted > 1000
                        ? `$${(prediction.predicted / 1000).toFixed(0)}k`
                        : prediction.predicted}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">Confidence</span>
                    <span className="text-cyan-400">{prediction.confidence}%</span>
                  </div>
                  <div className="w-full bg-gray-800 rounded-full h-2 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${prediction.confidence}%` }}
                      transition={{ delay: 0.9 + index * 0.1, duration: 1 }}
                      className="h-full bg-gradient-to-r from-cyan-500 to-blue-500"
                    />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          whileHover={{ scale: 1.02 }}
          onClick={() => handleToggleCollapse('predictions')}
          className="p-4 bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 hover:border-cyan-500/30 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Eye size={20} className="text-cyan-400" />
              <span className="text-sm text-gray-400">AI-Powered Predictions</span>
            </div>
            <span className="text-xs text-gray-500">Click to expand</span>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}