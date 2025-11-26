import { motion } from 'motion/react';
import { GraduationCap, BookOpen, Award, Users, CheckCircle, TrendingUp } from 'lucide-react';

const courses = [
  {
    id: 1,
    title: 'Cooperative Economics Fundamentals',
    level: 'Foundation',
    duration: '6 weeks',
    enrolled: 48,
    completed: 42,
    status: 'Active',
    color: 'emerald',
  },
  {
    id: 2,
    title: 'AI Dashboard Management',
    level: 'Intermediate',
    duration: '8 weeks',
    enrolled: 36,
    completed: 28,
    status: 'Active',
    color: 'blue',
  },
  {
    id: 3,
    title: 'Community Governance & Leadership',
    level: 'Advanced',
    duration: '10 weeks',
    enrolled: 24,
    completed: 18,
    status: 'Active',
    color: 'purple',
  },
  {
    id: 4,
    title: 'Regenerative Finance Principles',
    level: 'Intermediate',
    duration: '7 weeks',
    enrolled: 32,
    completed: 25,
    status: 'Active',
    color: 'cyan',
  },
];

const orchestrators = [
  { name: 'Sarah Chen', community: 'Restore the Village', certifications: 5, level: 'Master', avatar: 'SC' },
  { name: 'Marcus Johnson', community: 'Bay Area Commons', certifications: 4, level: 'Advanced', avatar: 'MJ' },
  { name: 'Elena Rodriguez', community: 'East Side Collective', certifications: 6, level: 'Master', avatar: 'ER' },
  { name: 'David Park', community: 'Mile High Unity', certifications: 3, level: 'Intermediate', avatar: 'DP' },
  { name: 'Aisha Mohammed', community: 'Great Lakes Alliance', certifications: 5, level: 'Advanced', avatar: 'AM' },
  { name: 'James O\'Brien', community: 'Atlantic Cooperative', certifications: 4, level: 'Advanced', avatar: 'JO' },
];

const skills = [
  { name: 'AI Tools', progress: 85, students: 42 },
  { name: 'Financial Analysis', progress: 78, students: 38 },
  { name: 'Community Building', progress: 92, students: 45 },
  { name: 'Governance', progress: 72, students: 34 },
  { name: 'Systems Thinking', progress: 88, students: 41 },
];

export function AcademyPage() {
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
        <h1 className="text-4xl md:text-5xl mb-4">Orchestrator Academy</h1>
        <p className="text-gray-400 text-lg">Training the next generation of community ecosystem leaders</p>
      </motion.div>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Trained Orchestrators', value: '48', icon: GraduationCap, color: 'emerald' },
          { label: 'Active Courses', value: '12', icon: BookOpen, color: 'blue' },
          { label: 'Certifications Issued', value: '156', icon: Award, color: 'purple' },
          { label: 'Completion Rate', value: '87%', icon: TrendingUp, color: 'cyan' },
        ].map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + index * 0.05 }}
            className="bg-[#151515] rounded-2xl p-4 border border-gray-800"
          >
            <div className="flex items-center gap-2 mb-2">
              <stat.icon size={16} className={`text-${stat.color}-400`} />
              <span className="text-xs text-gray-500">{stat.label}</span>
            </div>
            <span className="text-2xl">{stat.value}</span>
          </motion.div>
        ))}
      </div>

      {/* Course Curriculum */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="mb-6"
      >
        <h3 className="text-xl mb-4">Active Curriculum</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {courses.map((course, index) => (
            <motion.div
              key={course.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4 + index * 0.1 }}
              whileHover={{ scale: 1.02, y: -5 }}
              className="bg-[#151515] rounded-2xl p-6 border border-gray-800 hover:border-emerald-500/30 transition-all cursor-pointer relative overflow-hidden group"
            >
              <motion.div
                className={`absolute top-0 right-0 w-32 h-32 bg-${course.color}-500/10 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity`}
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 3, repeat: Infinity }}
              />

              <div className="relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h4 className="text-lg mb-2">{course.title}</h4>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <span className={`px-2 py-1 bg-${course.color}-500/20 text-${course.color}-400 rounded-full`}>
                        {course.level}
                      </span>
                      <span>{course.duration}</span>
                    </div>
                  </div>
                  <BookOpen className={`text-${course.color}-400`} size={24} />
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">Progress</span>
                    <span>{Math.round((course.completed / course.enrolled) * 100)}%</span>
                  </div>
                  <div className="w-full bg-gray-800 rounded-full h-2 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(course.completed / course.enrolled) * 100}%` }}
                      transition={{ delay: 0.6 + index * 0.1, duration: 1 }}
                      className={`h-full bg-gradient-to-r from-${course.color}-500 to-${course.color}-700`}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>{course.enrolled} enrolled</span>
                    <span>{course.completed} completed</span>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
        {/* Skills Development */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
          className="xl:col-span-2 bg-[#151515] rounded-2xl p-6 border border-gray-800"
        >
          <h3 className="text-lg mb-6 flex items-center gap-2">
            <TrendingUp className="text-emerald-400" size={20} />
            Skills Development Matrix
          </h3>

          <div className="space-y-4">
            {skills.map((skill, index) => (
              <motion.div
                key={skill.name}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.6 + index * 0.1 }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm">{skill.name}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-gray-500">{skill.students} students</span>
                    <span className="text-sm text-emerald-400">{skill.progress}%</span>
                  </div>
                </div>
                <div className="w-full bg-gray-800 rounded-full h-3 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${skill.progress}%` }}
                    transition={{ delay: 0.8 + index * 0.1, duration: 1.5 }}
                    className="h-full bg-gradient-to-r from-emerald-500 to-blue-500 relative"
                  >
                    <motion.div
                      animate={{ x: [0, 100, 0] }}
                      transition={{ duration: 2, repeat: Infinity }}
                      className="absolute inset-0 w-20 h-full bg-gradient-to-r from-transparent via-white/20 to-transparent"
                    />
                  </motion.div>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="mt-6 pt-6 border-t border-gray-800">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <span className="text-xs text-gray-500 block mb-1">Avg Completion Time</span>
                <span className="text-xl">8.5 weeks</span>
              </div>
              <div>
                <span className="text-xs text-gray-500 block mb-1">Success Rate</span>
                <span className="text-xl text-emerald-400">92%</span>
              </div>
              <div>
                <span className="text-xs text-gray-500 block mb-1">Student Satisfaction</span>
                <span className="text-xl text-blue-400">4.8/5</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Leaderboard */}
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-[#151515] rounded-2xl p-6 border border-gray-800"
        >
          <h3 className="text-lg mb-6 flex items-center gap-2">
            <Award className="text-emerald-400" size={20} />
            Top Orchestrators
          </h3>

          <div className="space-y-3">
            {orchestrators.map((orchestrator, index) => (
              <motion.div
                key={orchestrator.name}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.7 + index * 0.05 }}
                className="flex items-center gap-3 p-3 bg-white/5 rounded-lg hover:bg-white/10 transition-colors"
              >
                <div className="relative">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-blue-500 flex items-center justify-center text-sm">
                    {orchestrator.avatar}
                  </div>
                  {index < 3 && (
                    <div className="absolute -top-1 -right-1 w-5 h-5 bg-yellow-500 rounded-full flex items-center justify-center text-xs">
                      {index + 1}
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm truncate">{orchestrator.name}</div>
                  <div className="text-xs text-gray-500 truncate">{orchestrator.community}</div>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-1 text-xs text-emerald-400">
                    <Award size={12} />
                    <span>{orchestrator.certifications}</span>
                  </div>
                  <div className="text-xs text-gray-500">{orchestrator.level}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Learning Pathway */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className="bg-[#151515] rounded-2xl p-6 border border-gray-800"
      >
        <h3 className="text-lg mb-6">Orchestrator Certification Pathway</h3>
        
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          {['Foundation', 'Intermediate', 'Advanced', 'Master'].map((level, index) => (
            <div key={level} className="flex items-center flex-1 w-full">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.8 + index * 0.1, type: "spring" }}
                className="relative"
              >
                <div className={`w-16 h-16 rounded-full border-4 flex items-center justify-center ${
                  index < 2 ? 'border-emerald-500 bg-emerald-500/20' : 'border-gray-700 bg-gray-800/50'
                }`}>
                  {index < 2 ? (
                    <CheckCircle className="text-emerald-400" size={24} />
                  ) : (
                    <span className="text-gray-500">{index + 1}</span>
                  )}
                </div>
                <motion.div
                  animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 2, repeat: Infinity, delay: index * 0.5 }}
                  className={`absolute inset-0 rounded-full border-4 ${
                    index < 2 ? 'border-emerald-500/30' : 'border-gray-700/30'
                  }`}
                />
              </motion.div>
              <div className="ml-4 flex-1">
                <div className="text-sm mb-1">{level}</div>
                <div className="text-xs text-gray-500">
                  {index === 0 && '6-8 weeks'}
                  {index === 1 && '8-10 weeks'}
                  {index === 2 && '10-12 weeks'}
                  {index === 3 && '12+ weeks'}
                </div>
              </div>
              {index < 3 && (
                <div className="hidden md:block w-full max-w-[60px] h-1 bg-gray-800 mx-2">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: index < 2 ? '100%' : '0%' }}
                    transition={{ delay: 1 + index * 0.2, duration: 0.5 }}
                    className="h-full bg-emerald-500"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}