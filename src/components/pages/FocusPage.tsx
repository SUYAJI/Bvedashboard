import { motion } from 'motion/react';
import { Focus, CheckCircle, Circle, Calendar } from 'lucide-react';

const goals = [
  { title: 'Complete Cooperative Economics Course', progress: 75, deadline: '2 days left' },
  { title: 'Connect with 5 New Community Members', progress: 60, deadline: '1 week left' },
  { title: 'Review Community Trust Proposal', progress: 100, deadline: 'Completed' },
];

const tasks = [
  { title: 'Review project documentation', completed: false, priority: 'high' },
  { title: 'Schedule team meeting', completed: false, priority: 'medium' },
  { title: 'Update community dashboard', completed: true, priority: 'low' },
  { title: 'Prepare workshop materials', completed: false, priority: 'high' },
];

export function FocusPage() {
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
          <Focus className="text-red-400" size={24} />
          <span className="text-xs uppercase tracking-wider text-gray-500">Your Goals</span>
        </div>
        <h1 className="text-4xl md:text-5xl mb-4">Focus</h1>
        <p className="text-gray-400 text-lg">Track your priorities and achievements</p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Goals */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card card-padding"
        >
          <h2 className="text-2xl mb-6">Active Goals</h2>
          <div className="space-y-4">
            {goals.map((goal, index) => (
              <motion.div
                key={goal.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + index * 0.1 }}
                className="glass-card-sm card-padding"
              >
                <div className="flex items-start justify-between mb-3">
                  <h3 className="text-sm flex-1">{goal.title}</h3>
                  <span className={`stat-badge ${
                    goal.progress === 100 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                  }`}>
                    {goal.deadline}
                  </span>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-500">Progress</span>
                    <span className="text-red-400">{goal.progress}%</span>
                  </div>
                  <div className="w-full bg-white/5 rounded-full h-2 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${goal.progress}%` }}
                      transition={{ delay: 0.4 + index * 0.1, duration: 1 }}
                      className="h-full bg-gradient-to-r from-red-500 to-pink-500"
                    />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Tasks */}
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card card-padding"
        >
          <h2 className="text-2xl mb-6">Today's Tasks</h2>
          <div className="space-y-3">
            {tasks.map((task, index) => (
              <motion.div
                key={task.title}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + index * 0.1 }}
                className={`flex items-center gap-3 card-padding glass-card-sm interactive-card hover:bg-white/10 ${
                  task.completed ? 'opacity-50' : ''
                }`}
              >
                <div className="flex-shrink-0">
                  {task.completed ? (
                    <CheckCircle size={20} className="text-emerald-400" />
                  ) : (
                    <Circle size={20} className="text-gray-500" />
                  )}
                </div>
                <div className="flex-1">
                  <h4 className={`text-sm ${task.completed ? 'line-through' : ''}`}>
                    {task.title}
                  </h4>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${
                  task.priority === 'high' ? 'bg-red-500/20 text-red-400' :
                  task.priority === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                  'bg-blue-500/20 text-blue-400'
                }`}>
                  {task.priority}
                </span>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}