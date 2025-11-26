import { motion } from 'motion/react';
import { Target, Users, Calendar, TrendingUp } from 'lucide-react';
import { ImageWithFallback } from '../figma/ImageWithFallback';
import { ComponentControls } from '../ComponentControls';
import { useState } from 'react';

const projects = [
  {
    name: 'Community Land Trust Initiative',
    status: 'Active',
    progress: 75,
    team: 12,
    deadline: 'Dec 2024',
    image: 'https://images.unsplash.com/photo-1758691736836-0413b066787a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=800&q=80',
  },
  {
    name: 'Local Food Systems Network',
    status: 'In Progress',
    progress: 45,
    team: 8,
    deadline: 'Jan 2025',
    image: 'https://images.unsplash.com/photo-1595755973454-6f57c3ece624?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=800&q=80',
  },
  {
    name: 'Digital Literacy Program',
    status: 'Planning',
    progress: 20,
    team: 6,
    deadline: 'Feb 2025',
    image: 'https://images.unsplash.com/photo-1646579886135-068c73800308?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=800&q=80',
  },
];

export function ProjectsPage() {
  const [hiddenComponents, setHiddenComponents] = useState<Set<string>>(new Set());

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
          <Target className="text-cyan-400" size={24} />
          <span className="text-xs uppercase tracking-wider text-gray-500">Initiatives</span>
        </div>
        <h1 className="text-4xl md:text-5xl mb-4">Projects</h1>
        <p className="text-gray-400 text-lg">Collaborative initiatives building the future</p>
      </motion.div>

      {!hiddenComponents.has('projects') && (
        <div className="space-y-6 relative">
          <div className="absolute top-0 right-0">
            <ComponentControls 
              onHide={() => setHiddenComponents(prev => new Set(prev).add('projects'))}
            />
          </div>
          
          {projects.map((project, index) => (
            <motion.div
              key={project.name}
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 + index * 0.1 }}
              whileHover={{ scale: 1.02 }}
              className="glass-card interactive-card hover:border-cyan-500/30"
            >
              <div className="md:flex">
                <div className="md:w-64 h-48 md:h-auto relative">
                  <ImageWithFallback 
                    src={project.image}
                    alt={project.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-black/50 to-transparent" />
                </div>
                <div className="flex-1 card-padding">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-2xl mb-2">{project.name}</h3>
                      <span className={`stat-badge ${
                        project.status === 'Active' ? 'bg-cyan-500/20 text-cyan-400' :
                        project.status === 'In Progress' ? 'bg-blue-500/20 text-blue-400' :
                        'bg-purple-500/20 text-purple-400'
                      }`}>
                        {project.status}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 mb-6">
                    <div>
                      <div className="flex items-center gap-2 text-gray-500 text-xs mb-1">
                        <Users size={14} />
                        Team Size
                      </div>
                      <div className="text-2xl">{project.team}</div>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 text-gray-500 text-xs mb-1">
                        <Calendar size={14} />
                        Deadline
                      </div>
                      <div className="text-lg">{project.deadline}</div>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 text-gray-500 text-xs mb-1">
                        <TrendingUp size={14} />
                        Progress
                      </div>
                      <div className="text-2xl text-cyan-400">{project.progress}%</div>
                    </div>
                  </div>

                  <div className="w-full bg-white/5 rounded-full h-2 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${project.progress}%` }}
                      transition={{ delay: 0.3 + index * 0.1, duration: 1 }}
                      className="h-full bg-gradient-to-r from-cyan-500 to-blue-500"
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}