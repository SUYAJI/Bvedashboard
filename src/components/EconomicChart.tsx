import { motion } from 'motion/react';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { useState, useEffect } from 'react';

const data = [
  { month: 'Jan', value: 12500 },
  { month: 'Feb', value: 15200 },
  { month: 'Mar', value: 18900 },
  { month: 'Apr', value: 22400 },
  { month: 'May', value: 28100 },
  { month: 'Jun', value: 32736 },
];

export function EconomicChart() {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.9 }}
      className="h-48 w-full min-h-[192px] chart-grid-bg rounded-xl p-4"
      style={{ width: '100%', height: '192px', minHeight: '192px' }}
    >
      {isMounted && (
        <ResponsiveContainer width="100%" height="100%" minHeight={192}>
          <LineChart data={data}>
            <XAxis
              dataKey="month"
              stroke="#4b5563"
              tick={{ fill: '#6b7280', fontSize: 12 }}
              axisLine={false}
            />
            <YAxis
              stroke="#4b5563"
              tick={{ fill: '#6b7280', fontSize: 12 }}
              axisLine={false}
              tickFormatter={(value) => `$${value / 1000}k`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1f1f1f',
                border: '1px solid #374151',
                borderRadius: '8px',
                color: '#fff',
              }}
              formatter={(value: number) => [`$${value.toLocaleString()}`, 'Economic Circulation']}
            />
            <Line
              type="monotone"
              dataKey="value"
              stroke="#10b981"
              strokeWidth={3}
              dot={false}
              animationDuration={2000}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </motion.div>
  );
}