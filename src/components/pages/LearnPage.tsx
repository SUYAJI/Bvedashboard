import { motion, AnimatePresence } from 'motion/react';
import { BookOpen, Clock, Users, Play, X, Sparkles, TrendingUp, Network, DollarSign, Target, ArrowRight, Check, Star } from 'lucide-react';
import { ImageWithFallback } from '../figma/ImageWithFallback';
import { useState, memo } from 'react';
import { CSSOrb } from '../CSSOrb';

interface Course {
  id: string;
  title: string;
  instructor: string;
  duration: string;
  enrolled: number;
  progress: number;
  thumbnail: string;
  description: string;
  lessons: number;
  rating: number;
  category: string;
  aiConnections: {
    ecosystem: string;
    connection: string;
    icon: any;
  }[];
  relatedCourses: string[];
  tags: string[];
}

const courses: Course[] = [
  {
    id: '1',
    title: 'Cooperative Economics Fundamentals',
    instructor: 'Dr. Sarah Chen',
    duration: '6 weeks',
    enrolled: 1240,
    progress: 65,
    thumbnail: 'https://images.unsplash.com/photo-1646579886135-068c73800308?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=800&q=80',
    description: 'Master the principles of cooperative economics and learn how to build sustainable community-driven economic systems. This comprehensive course covers resource allocation, democratic governance, and collective ownership models.',
    lessons: 24,
    rating: 4.8,
    category: 'Continue Learning',
    aiConnections: [
      { ecosystem: 'CEDC Layer', connection: 'Your community economics profile aligns with cooperative credit principles', icon: DollarSign },
      { ecosystem: 'Cooperation Fund', connection: 'This knowledge will help you access regenerative capital for your projects', icon: TrendingUp },
      { ecosystem: 'Blueprint DNA', connection: 'Connects to your "Helper" economic identity pattern', icon: Target },
    ],
    relatedCourses: ['2', '5'],
    tags: ['Economics', 'Cooperation', 'Community'],
  },
  {
    id: '2',
    title: 'Community Governance & Leadership',
    instructor: 'Marcus Johnson',
    duration: '8 weeks',
    enrolled: 892,
    progress: 42,
    thumbnail: 'https://images.unsplash.com/photo-1759922378187-11a435837df8?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=800&q=80',
    description: 'Develop the skills to lead regenerative communities through participatory governance models. Learn conflict resolution, consensus building, and distributed decision-making frameworks.',
    lessons: 32,
    rating: 4.9,
    category: 'Continue Learning',
    aiConnections: [
      { ecosystem: 'Orchestrator Academy', connection: 'Your leadership style matches servant leadership principles', icon: Users },
      { ecosystem: 'CACOON Network', connection: 'Apply these governance models in your local pod', icon: Network },
      { ecosystem: 'Restore the Village', connection: 'Portland pilot program uses these exact frameworks', icon: Target },
    ],
    relatedCourses: ['1', '3'],
    tags: ['Leadership', 'Governance', 'Community'],
  },
  {
    id: '3',
    title: 'Regenerative Finance Principles',
    instructor: 'Elena Rodriguez',
    duration: '5 weeks',
    enrolled: 1567,
    progress: 0,
    thumbnail: 'https://images.unsplash.com/photo-1579227114496-27346f474519?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=800&q=80',
    description: 'Explore the future of finance through regenerative models that heal communities and ecosystems. Learn about ReFi protocols, impact investing, and value-aligned capital flows.',
    lessons: 18,
    rating: 4.7,
    category: 'Recommended for You',
    aiConnections: [
      { ecosystem: 'Cooperation Fund', connection: 'Essential knowledge for accessing regenerative capital', icon: DollarSign },
      { ecosystem: 'Economics Layer', connection: 'Complements your current economics dashboard insights', icon: TrendingUp },
      { ecosystem: 'Blueprint DNA', connection: 'Aligns with your "Steward" secondary identity', icon: Sparkles },
    ],
    relatedCourses: ['1', '4'],
    tags: ['Finance', 'Regenerative', 'Impact'],
  },
  {
    id: '4',
    title: 'Tokenomics & Community Currencies',
    instructor: 'Alex Martinez',
    duration: '4 weeks',
    enrolled: 2103,
    progress: 0,
    thumbnail: 'https://images.unsplash.com/photo-1639762681485-074b7f938ba0?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=800&q=80',
    description: 'Design and implement local currency systems that strengthen community bonds. Learn token design, value flows, and how to create currencies that reflect community values.',
    lessons: 16,
    rating: 4.6,
    category: 'Trending Now',
    aiConnections: [
      { ecosystem: 'CEDC Layer', connection: 'Community currencies are core to CEDC infrastructure', icon: DollarSign },
      { ecosystem: 'Networks', connection: 'Your network is actively exploring token models', icon: Network },
      { ecosystem: 'Marketplace', connection: 'Apply tokenomics in your community marketplace', icon: Target },
    ],
    relatedCourses: ['1', '3'],
    tags: ['Tokens', 'Currency', 'Economics'],
  },
  {
    id: '5',
    title: 'Sovereign AI for Community Building',
    instructor: 'Dr. Kenji Tanaka',
    duration: '6 weeks',
    enrolled: 1876,
    progress: 0,
    thumbnail: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=800&q=80',
    description: 'Harness AI tools to strengthen community relationships and decision-making. Learn how sovereign AI can help communities maintain autonomy while leveraging powerful technology.',
    lessons: 22,
    rating: 4.9,
    category: 'New Releases',
    aiConnections: [
      { ecosystem: 'AI Assistant', connection: 'This AI is built on these exact principles', icon: Sparkles },
      { ecosystem: 'Blueprint DNA', connection: 'AI-powered identity discovery uses these frameworks', icon: Target },
      { ecosystem: 'Analytics', connection: 'Understand how AI generates your insights', icon: TrendingUp },
    ],
    relatedCourses: ['2', '6'],
    tags: ['AI', 'Technology', 'Sovereignty'],
  },
  {
    id: '6',
    title: 'Bioregional Design & Permaculture Economics',
    instructor: 'Maria Santos',
    duration: '7 weeks',
    enrolled: 1432,
    progress: 0,
    thumbnail: 'https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=800&q=80',
    description: 'Connect economic systems to natural ecosystems through bioregional design principles. Learn how permaculture patterns can inform regenerative economic models.',
    lessons: 28,
    rating: 4.8,
    category: 'New Releases',
    aiConnections: [
      { ecosystem: 'Restore the Village', connection: 'Portland pilot uses bioregional frameworks', icon: Target },
      { ecosystem: 'Communities', connection: 'Your community values align with bioregional principles', icon: Users },
      { ecosystem: 'CACOON', connection: 'Apply these patterns in your local network', icon: Network },
    ],
    relatedCourses: ['3', '5'],
    tags: ['Permaculture', 'Bioregional', 'Design'],
  },
];

const CourseRow = memo(function CourseRow({ 
  title, 
  courses, 
  onSelectCourse 
}: { 
  title: string; 
  courses: Course[]; 
  onSelectCourse: (course: Course) => void;
}) {
  return (
    <div className="mb-12">
      <h2 className="text-2xl mb-6 px-4 md:px-8">{title}</h2>
      <div className="relative">
        <div className="flex gap-4 overflow-x-auto pb-4 px-4 md:px-8 scrollbar-hide">
          {courses.map((course, index) => (
            <motion.div
              key={course.id}
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ scale: 1.05, y: -8 }}
              onClick={() => onSelectCourse(course)}
              className="flex-shrink-0 w-[280px] md:w-[320px] cursor-pointer group"
            >
              <div className="relative rounded-2xl overflow-hidden mb-3">
                <ImageWithFallback 
                  src={course.thumbnail}
                  alt={course.title}
                  className="w-full h-[180px] md:h-[200px] object-cover group-hover:scale-110 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent opacity-60 group-hover:opacity-40 transition-opacity" />
                
                {/* Progress bar */}
                {course.progress > 0 && (
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
                    <div 
                      className="h-full bg-white transition-all duration-500"
                      style={{ width: `${course.progress}%` }}
                    />
                  </div>
                )}
                
                {/* Play button overlay */}
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-xl border border-white/30 flex items-center justify-center">
                    <Play size={24} className="text-white ml-1" />
                  </div>
                </div>
              </div>
              
              <h3 className="text-base mb-1 line-clamp-2 group-hover:text-cyan-400 transition-colors">
                {course.title}
              </h3>
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <span>{course.lessons} lessons</span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Star size={12} className="text-yellow-400 fill-yellow-400" />
                  {course.rating}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
});

export const LearnPage = memo(function LearnPage() {
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [showAIConnections, setShowAIConnections] = useState(true);

  const featuredCourse = courses[0];
  const continueWatching = courses.filter(c => c.progress > 0);
  const recommended = courses.filter(c => c.category === 'Recommended for You');
  const trending = courses.filter(c => c.category === 'Trending Now');
  const newReleases = courses.filter(c => c.category === 'New Releases');

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="pb-8"
      >
        {/* Hero Section - Featured Course */}
        <div className="relative h-[70vh] md:h-[80vh] mb-8 overflow-hidden">
          <div className="absolute inset-0">
            <ImageWithFallback 
              src={featuredCourse.thumbnail}
              alt={featuredCourse.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black via-black/80 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
          </div>
          
          <div className="relative h-full flex items-end p-4 md:p-12 max-w-[1600px] mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="max-w-2xl mb-8"
            >
              <div className="flex items-center gap-2 mb-4">
                <BookOpen className="text-cyan-400" size={20} />
                <span className="text-xs uppercase tracking-wider text-gray-400">Featured Course</span>
              </div>
              
              <h1 className="text-5xl md:text-7xl mb-6 tracking-tight leading-tight">
                {featuredCourse.title}
              </h1>
              
              <p className="text-lg md:text-xl text-gray-300 mb-6 leading-relaxed">
                {featuredCourse.description}
              </p>
              
              <div className="flex items-center gap-6 mb-8 text-sm">
                <div className="flex items-center gap-2">
                  <Star size={16} className="text-yellow-400 fill-yellow-400" />
                  <span>{featuredCourse.rating}</span>
                </div>
                <span>{featuredCourse.lessons} Lessons</span>
                <span>{featuredCourse.duration}</span>
                <span>{featuredCourse.enrolled.toLocaleString()} enrolled</span>
              </div>
              
              <div className="flex items-center gap-4">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setSelectedCourse(featuredCourse)}
                  className="px-8 py-4 bg-white text-black rounded-xl flex items-center gap-3 text-base font-semibold hover:bg-gray-100 transition-colors"
                >
                  <Play size={20} />
                  {featuredCourse.progress > 0 ? 'Continue' : 'Start Course'}
                </motion.button>
                
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setSelectedCourse(featuredCourse)}
                  className="px-8 py-4 bg-white/10 backdrop-blur-xl border border-white/20 rounded-xl flex items-center gap-3 text-base font-semibold hover:bg-white/20 transition-colors"
                >
                  More Info
                </motion.button>
              </div>
              
              {featuredCourse.progress > 0 && (
                <div className="mt-6 max-w-md">
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className="text-gray-400">Your Progress</span>
                    <span>{featuredCourse.progress}%</span>
                  </div>
                  <div className="w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${featuredCourse.progress}%` }}
                      transition={{ delay: 0.5, duration: 1 }}
                      className="h-full bg-white"
                    />
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        </div>

        {/* Course Rows */}
        {continueWatching.length > 0 && (
          <CourseRow 
            title="Continue Learning" 
            courses={continueWatching}
            onSelectCourse={setSelectedCourse}
          />
        )}
        
        <CourseRow 
          title="Recommended for You" 
          courses={recommended}
          onSelectCourse={setSelectedCourse}
        />
        
        <CourseRow 
          title="Trending Now" 
          courses={trending}
          onSelectCourse={setSelectedCourse}
        />
        
        <CourseRow 
          title="New Releases" 
          courses={newReleases}
          onSelectCourse={setSelectedCourse}
        />
      </motion.div>

      {/* Course Detail Modal */}
      <AnimatePresence>
        {selectedCourse && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedCourse(null)}
            className="fixed inset-0 bg-black/95 backdrop-blur-xl z-50 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 100 }}
              onClick={(e) => e.stopPropagation()}
              className="min-h-screen py-8"
            >
              <div className="max-w-5xl mx-auto px-4 md:px-8">
                {/* Close Button */}
                <motion.button
                  whileHover={{ scale: 1.1, rotate: 90 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setSelectedCourse(null)}
                  className="fixed top-8 right-8 w-12 h-12 bg-white/10 backdrop-blur-xl border border-white/20 rounded-full flex items-center justify-center hover:bg-white/20 transition-colors z-10"
                >
                  <X size={24} />
                </motion.button>

                {/* Hero Image */}
                <div className="relative rounded-3xl overflow-hidden mb-8 h-[400px]">
                  <ImageWithFallback 
                    src={selectedCourse.thumbnail}
                    alt={selectedCourse.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
                  
                  <div className="absolute bottom-8 left-8 right-8">
                    <h2 className="text-4xl md:text-5xl mb-4 tracking-tight">
                      {selectedCourse.title}
                    </h2>
                    <div className="flex items-center gap-6 text-sm">
                      <div className="flex items-center gap-2">
                        <Star size={16} className="text-yellow-400 fill-yellow-400" />
                        <span>{selectedCourse.rating}</span>
                      </div>
                      <span>{selectedCourse.lessons} Lessons</span>
                      <span>{selectedCourse.duration}</span>
                      <span>{selectedCourse.enrolled.toLocaleString()} enrolled</span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-4 mb-8">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="flex-1 px-8 py-4 bg-white text-black rounded-2xl flex items-center justify-center gap-3 text-base font-semibold hover:bg-gray-100 transition-colors"
                  >
                    <Play size={20} />
                    {selectedCourse.progress > 0 ? 'Continue Learning' : 'Start Course'}
                  </motion.button>
                  
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="px-8 py-4 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl flex items-center justify-center gap-3 text-base font-semibold hover:bg-white/20 transition-colors"
                  >
                    <BookOpen size={20} />
                    Add to List
                  </motion.button>
                </div>

                {/* Progress */}
                {selectedCourse.progress > 0 && (
                  <div className="bg-[#0a0a0a] rounded-2xl p-6 border border-white/5 mb-8">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm text-gray-400">Your Progress</span>
                      <span className="text-2xl">{selectedCourse.progress}%</span>
                    </div>
                    <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
                      <div 
                        className="h-full bg-white transition-all duration-1000"
                        style={{ width: `${selectedCourse.progress}%` }}
                      />
                    </div>
                    <p className="text-sm text-gray-500 mt-3">
                      {Math.round(selectedCourse.lessons * (selectedCourse.progress / 100))} of {selectedCourse.lessons} lessons completed
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {/* Main Content */}
                  <div className="md:col-span-2 space-y-8">
                    {/* Description */}
                    <div>
                      <h3 className="text-2xl mb-4">About This Course</h3>
                      <p className="text-gray-400 text-lg leading-relaxed">
                        {selectedCourse.description}
                      </p>
                    </div>

                    {/* Instructor */}
                    <div className="bg-[#0a0a0a] rounded-2xl p-6 border border-white/5">
                      <h3 className="text-xl mb-4">Instructor</h3>
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-cyan-400/50 to-blue-500/50" />
                        <div>
                          <h4 className="text-lg mb-1">{selectedCourse.instructor}</h4>
                          <p className="text-sm text-gray-500">Expert in {selectedCourse.category}</p>
                        </div>
                      </div>
                    </div>

                    {/* AI Connections */}
                    {showAIConnections && (
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-[#0a0a0a] rounded-3xl p-8 border border-white/10"
                      >
                        <div className="flex items-start justify-between mb-6">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12">
                              <CSSOrb size={48} />
                            </div>
                            <div>
                              <h3 className="text-xl mb-1">AI Ecosystem Connections</h3>
                              <p className="text-sm text-gray-400">
                                Your Sovereign AI has identified how this course connects to your Blue Voice journey
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-4">
                          {selectedCourse.aiConnections.map((connection, index) => (
                            <motion.div
                              key={index}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: index * 0.1 }}
                              className="bg-white/5 rounded-2xl p-5 border border-white/10 hover:border-white/20 transition-all"
                            >
                              <div className="flex items-start gap-4">
                                <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center flex-shrink-0">
                                  <connection.icon size={20} className="text-cyan-400" />
                                </div>
                                <div>
                                  <h4 className="text-base mb-2 text-cyan-400">{connection.ecosystem}</h4>
                                  <p className="text-sm text-gray-400 leading-relaxed">{connection.connection}</p>
                                </div>
                              </div>
                            </motion.div>
                          ))}
                        </div>

                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          className="w-full mt-6 px-6 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2"
                        >
                          <Sparkles size={16} />
                          Ask AI About These Connections
                        </motion.button>
                      </motion.div>
                    )}
                  </div>

                  {/* Sidebar */}
                  <div className="space-y-6">
                    {/* Tags */}
                    <div>
                      <h3 className="text-base mb-3 text-gray-400">Topics</h3>
                      <div className="flex flex-wrap gap-2">
                        {selectedCourse.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-full text-xs"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Related Courses */}
                    <div>
                      <h3 className="text-base mb-4 text-gray-400">You Might Also Like</h3>
                      <div className="space-y-4">
                        {selectedCourse.relatedCourses.map((courseId) => {
                          const related = courses.find(c => c.id === courseId);
                          if (!related) return null;
                          return (
                            <motion.div
                              key={courseId}
                              whileHover={{ scale: 1.02 }}
                              onClick={() => setSelectedCourse(related)}
                              className="bg-[#0a0a0a] rounded-2xl overflow-hidden border border-white/5 hover:border-white/10 transition-all cursor-pointer"
                            >
                              <div className="relative h-32">
                                <ImageWithFallback 
                                  src={related.thumbnail}
                                  alt={related.title}
                                  className="w-full h-full object-cover"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                              </div>
                              <div className="p-4">
                                <h4 className="text-sm mb-2 line-clamp-2">{related.title}</h4>
                                <div className="flex items-center gap-2 text-xs text-gray-500">
                                  <span>{related.lessons} lessons</span>
                                  <span>•</span>
                                  <span className="flex items-center gap-1">
                                    <Star size={10} className="text-yellow-400 fill-yellow-400" />
                                    {related.rating}
                                  </span>
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
});