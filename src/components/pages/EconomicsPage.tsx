import { motion } from 'motion/react';
import { DollarSign, TrendingUp, ArrowUpRight, ArrowDownRight, Repeat, PieChart } from 'lucide-react';
import { AreaChart, Area, ResponsiveContainer, Tooltip, PieChart as RechartsPie, Pie, Cell } from 'recharts';
import { useState, useEffect } from 'react';

const circulationData = [
  { month: 'Jan', inflow: 45000, outflow: 32000, circulation: 13000 },
  { month: 'Feb', inflow: 52000, outflow: 35000, circulation: 17000 },
  { month: 'Mar', inflow: 61000, outflow: 38000, circulation: 23000 },
  { month: 'Apr', inflow: 72000, outflow: 42000, circulation: 30000 },
  { month: 'May', inflow: 88000, outflow: 48000, circulation: 40000 },
  { month: 'Jun', inflow: 104000, outflow: 52000, circulation: 52000 },
];

const allocationData = [
  { name: 'Community Commons', value: 35, color: '#10b981' },
  { name: 'Operational Support', value: 28, color: '#3b82f6' },
  { name: 'Reinvestment', value: 22, color: '#8b5cf6' },
  { name: 'Impact Projects', value: 15, color: '#06b6d4' },
];

const transactions = [
  { id: 1, type: 'inflow', from: 'Pod 3 - Local Enterprise', amount: 12500, time: '2m ago' },
  { id: 2, type: 'outflow', to: 'Community Land Trust', amount: 8200, time: '5m ago' },
  { id: 3, type: 'inflow', from: 'Housing Cooperative', amount: 15400, time: '12m ago' },
  { id: 4, type: 'circulation', to: 'Training Program', amount: 3200, time: '18m ago' },
  { id: 5, type: 'inflow', from: 'Food Systems Initiative', amount: 6700, time: '25m ago' },
  { id: 6, type: 'outflow', to: 'Infrastructure Development', amount: 18900, time: '32m ago' },
];

export function EconomicsPage() {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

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
        <h1 className="text-4xl md:text-5xl mb-4">Economic Dashboard</h1>
        <p className="text-gray-400 text-lg">Real-time financial flows and cooperative economics</p>
      </motion.div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Circulation', value: '$52,000', change: '+24%', icon: Repeat, trend: 'up' },
          { label: 'Monthly Inflow', value: '$104,000', change: '+18%', icon: ArrowDownRight, trend: 'up' },
          { label: 'Community Assets', value: '$2.4M', change: '+32%', icon: PieChart, trend: 'up' },
          { label: 'Active Investments', value: '$856K', change: '+15%', icon: TrendingUp, trend: 'up' },
        ].map((metric, index) => (
          <motion.div
            key={metric.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + index * 0.05 }}
            className="bg-[#151515] rounded-2xl p-6 border border-gray-800 relative overflow-hidden group"
          >
            <motion.div
              className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity"
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 3, repeat: Infinity }}
            />
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-2">
                <metric.icon size={20} className="text-emerald-400" />
                <span className={`flex items-center gap-1 text-xs ${
                  metric.trend === 'up' ? 'text-emerald-400' : 'text-red-400'
                }`}>
                  {metric.trend === 'up' ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                  {metric.change}
                </span>
              </div>
              <div className="text-2xl mb-1">{metric.value}</div>
              <div className="text-xs text-gray-500">{metric.label}</div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
        {/* Circulation Flow Chart */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="xl:col-span-2 bg-[#151515] rounded-2xl p-6 border border-gray-800"
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg flex items-center gap-2">
              <TrendingUp className="text-emerald-400" size={20} />
              Economic Circulation Flow
            </h3>
            <div className="flex gap-4 text-xs">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-emerald-500 rounded-full"></div>
                <span className="text-gray-500">Inflow</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                <span className="text-gray-500">Circulation</span>
              </div>
            </div>
          </div>

          <div className="h-64 min-h-[256px] chart-grid-bg rounded-xl p-4" style={{ width: '100%', height: '256px', minHeight: '256px' }}>
            {isMounted && (
              <ResponsiveContainer width="100%" height="100%" minHeight={256}>
                <AreaChart data={circulationData}>
                  <defs>
                    <linearGradient id="colorInflow" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorCirculation" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1f1f1f',
                      border: '1px solid #374151',
                      borderRadius: '8px',
                      color: '#fff',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="inflow"
                    stroke="#10b981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorInflow)"
                    animationDuration={2000}
                  />
                  <Area
                    type="monotone"
                    dataKey="circulation"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorCirculation)"
                    animationDuration={2000}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-gray-800">
            <div>
              <span className="text-xs text-gray-500 block mb-1">Avg Per Pod</span>
              <span className="text-xl">$32,736</span>
              <span className="text-xs text-emerald-400 block">/ quarter</span>
            </div>
            <div>
              <span className="text-xs text-gray-500 block mb-1">Velocity</span>
              <span className="text-xl">2.4x</span>
              <span className="text-xs text-blue-400 block">circulation rate</span>
            </div>
            <div>
              <span className="text-xs text-gray-500 block mb-1">Retention</span>
              <span className="text-xl">78%</span>
              <span className="text-xs text-purple-400 block">local economy</span>
            </div>
          </div>
        </motion.div>

        {/* Fund Allocation */}
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-[#151515] rounded-2xl p-6 border border-gray-800"
        >
          <h3 className="text-lg mb-6 flex items-center gap-2">
            <PieChart className="text-emerald-400" size={20} />
            Fund Allocation
          </h3>

          <div className="flex items-center justify-center mb-6 h-48 min-h-[192px]" style={{ minHeight: '192px' }}>
            {isMounted && (
              <ResponsiveContainer width="100%" height="100%" minHeight={192}>
                <RechartsPie>
                  <Pie
                    data={allocationData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    animationDuration={1500}
                  >
                    {allocationData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </RechartsPie>
              </ResponsiveContainer>
            )}
          </div>

          <div className="space-y-3">
            {allocationData.map((item, index) => (
              <motion.div
                key={item.name}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.6 + index * 0.1 }}
                className="flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-sm text-gray-400">{item.name}</span>
                </div>
                <span className="text-sm">{item.value}%</span>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Live Transactions */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="bg-[#151515] rounded-2xl p-6 border border-gray-800"
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg flex items-center gap-2">
            <DollarSign className="text-emerald-400" size={20} />
            Live Transactions
          </h3>
          <motion.div
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="flex items-center gap-2"
          >
            <div className="w-2 h-2 bg-emerald-400 rounded-full"></div>
            <span className="text-xs text-gray-500">Real-time</span>
          </motion.div>
        </div>

        <div className="space-y-3">
          {transactions.map((transaction, index) => (
            <motion.div
              key={transaction.id}
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.6 + index * 0.05 }}
              className="flex items-center justify-between p-4 bg-white/5 rounded-lg hover:bg-white/10 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  transaction.type === 'inflow' ? 'bg-emerald-500/20' :
                  transaction.type === 'outflow' ? 'bg-blue-500/20' :
                  'bg-purple-500/20'
                }`}>
                  {transaction.type === 'inflow' ? (
                    <ArrowDownRight className="text-emerald-400" size={18} />
                  ) : transaction.type === 'outflow' ? (
                    <ArrowUpRight className="text-blue-400" size={18} />
                  ) : (
                    <Repeat className="text-purple-400" size={18} />
                  )}
                </div>
                <div>
                  <div className="text-sm mb-1">
                    {transaction.type === 'inflow' ? transaction.from : transaction.to}
                  </div>
                  <div className="text-xs text-gray-500">{transaction.time}</div>
                </div>
              </div>
              <div className={`text-lg ${
                transaction.type === 'inflow' ? 'text-emerald-400' : 'text-gray-300'
              }`}>
                {transaction.type === 'inflow' ? '+' : '-'}${transaction.amount.toLocaleString()}
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}