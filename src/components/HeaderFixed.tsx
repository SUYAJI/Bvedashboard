import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Bell, Calendar, Users, Plus, Search, Check, X, Mail, MessageSquare, TrendingUp, AlertCircle, ChevronRight, Wifi, WifiOff, Menu } from 'lucide-react';
import { memo, useState, useEffect, useCallback } from 'react';
import { useFocusTrap } from '../utils/hooks/useFocusTrap';
import { useKeyboardNav } from '../utils/hooks/useKeyboardNav';
import { useWebSocket, WebSocketStatus } from '../utils/hooks/useWebSocket';
import { COLOR_CLASSES, ColorKey } from '../utils/constants';
import type { LucideIcon } from 'lucide-react';
import { AdvancedSearch } from './AdvancedSearch';
import { useIsMobile } from '../components/ui/use-mobile';

interface Notification {
  id: number;
  type: string;
  title: string;
  content: string;
  time: string;
  unread: boolean;
  icon: LucideIcon;
  color: ColorKey;
}

interface CalendarEvent {
  id: number;
  title: string;
  date: string;
  time: string;
  type: string;
  color: ColorKey;
}

interface HeaderFixedProps {
  onNavigate?: (path: string) => void;
  onMobileMenuToggle?: () => void;
  isMobileMenuOpen?: boolean;
}

export const HeaderFixed = memo(function HeaderFixed({ onNavigate, onMobileMenuToggle, isMobileMenuOpen }: HeaderFixedProps) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showAddCommunity, setShowAddCommunity] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const isMobile = useIsMobile();
  const shouldReduceMotion = useReducedMotion();
  const [notifications, setNotifications] = useState<Notification[]>([
    { id: 1, type: 'message', title: 'New message from Sarah', content: 'Cooperation Circle meeting confirmed for Thursday', time: '5m ago', unread: true, icon: MessageSquare, color: 'cyan' },
    { id: 2, type: 'alert', title: 'Milestone achieved!', content: 'Your pod reached 87% cooperation score', time: '1h ago', unread: true, icon: TrendingUp, color: 'emerald' },
    { id: 3, type: 'info', title: 'Blueprint DNA update', content: 'New regenerative principles added to framework', time: '3h ago', unread: false, icon: AlertCircle, color: 'blue' },
    { id: 4, type: 'message', title: 'Community invitation', content: 'Portland Central Pod invites you to collaborate', time: '5h ago', unread: false, icon: Mail, color: 'purple' },
  ]);

  // WebSocket for real-time notifications
  const { status: wsStatus, lastMessage } = useWebSocket({
    url: 'wss://api.bluevoice.local/notifications', // Mock URL
    reconnect: true,
    reconnectInterval: 3000,
    reconnectAttempts: 5,
    onMessage: (data) => {
      if (data.type === 'message' || data.type === 'achievement' || data.type === 'system' || data.type === 'invitation') {
        // Map icon names to components
        const iconMap: Record<string, LucideIcon> = {
          MessageSquare,
          TrendingUp,
          AlertCircle,
          Mail,
        };
        
        const newNotification: Notification = {
          ...data.data,
          icon: iconMap[data.data.icon] || MessageSquare,
        };
        
        setNotifications(prev => [newNotification, ...prev].slice(0, 20)); // Keep last 20
        
        // Show browser notification if supported
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification(newNotification.title, {
            body: newNotification.content,
            icon: '/logo.png',
            badge: '/logo.png',
          });
        }
      }
    },
  });

  // Request notification permission
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const unreadCount = notifications.filter(n => n.unread).length;

  // Focus trap for modals
  const modalRef = useFocusTrap(showAddCommunity);

  // Keyboard navigation
  useKeyboardNav({ isOpen: showNotifications, onClose: () => setShowNotifications(false) });
  useKeyboardNav({ isOpen: showCalendar, onClose: () => setShowCalendar(false) });
  useKeyboardNav({ isOpen: showAddCommunity, onClose: () => setShowAddCommunity(false) });

  const markAsRead = (id: number) => {
    setNotifications(notifications.map(n => 
      n.id === id ? { ...n, unread: false } : n
    ));
  };

  const markAllAsRead = () => {
    setNotifications(notifications.map(n => ({ ...n, unread: false })));
  };

  // Calendar events
  const calendarEvents: CalendarEvent[] = [
    { id: 1, title: 'Cooperation Circle', date: 'Today', time: '2:00 PM', type: 'meeting', color: 'cyan' },
    { id: 2, title: 'Economic Distribution Review', date: 'Tomorrow', time: '10:00 AM', type: 'review', color: 'emerald' },
    { id: 3, title: 'Blueprint DNA Workshop', date: 'Thu, Nov 28', time: '3:00 PM', type: 'workshop', color: 'purple' },
    { id: 4, title: 'Community Summit Planning', date: 'Fri, Nov 29', time: '11:00 AM', type: 'planning', color: 'blue' },
    { id: 5, title: 'Pod Collaboration Session', date: 'Mon, Dec 2', time: '1:00 PM', type: 'collaboration', color: 'pink' },
  ];

  const today = new Date();
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1).getDay();

  // Community member form
  const [newMember, setNewMember] = useState({
    name: '',
    email: '',
    role: 'member',
    pod: 'portland-central'
  });
  const [formErrors, setFormErrors] = useState<{ name?: string; email?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateForm = () => {
    const errors: { name?: string; email?: string } = {};
    
    if (!newMember.name.trim()) {
      errors.name = 'Name is required';
    } else if (newMember.name.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters';
    }
    
    if (!newMember.email.trim()) {
      errors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newMember.email)) {
      errors.email = 'Please enter a valid email address';
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAddMember = async () => {
    if (!validateForm()) return;
    
    setIsSubmitting(true);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setShowAddCommunity(false);
    setNewMember({ name: '', email: '', role: 'member', pod: 'portland-central' });
    setFormErrors({});
    setIsSubmitting(false);
    
    // Show success notification
    setNotifications([
      { 
        id: Date.now(), 
        type: 'info', 
        title: 'Member invited!', 
        content: `Invitation sent to ${newMember.name}`, 
        time: 'Just now', 
        unread: true, 
        icon: Check, 
        color: 'emerald' 
      },
      ...notifications
    ]);
  };

  return (
    <motion.header
      initial={{ y: -50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="border-b border-white/5 bg-black/20 backdrop-blur-2xl sticky top-0 z-[var(--z-sticky)]"
      role="banner"
    >
      <div className="flex items-center justify-between px-4 md:px-8 py-4">
        {/* Mobile Menu Button */}
        <div className="flex items-center gap-3">
          {isMobile && onMobileMenuToggle && (
            <motion.button
              whileHover={shouldReduceMotion ? {} : { scale: 1.05 }}
              whileTap={shouldReduceMotion ? {} : { scale: 0.95 }}
              onClick={onMobileMenuToggle}
              className="w-11 h-11 rounded-full glass-button flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-black touch-target"
              aria-label={isMobileMenuOpen ? 'Close mobile menu' : 'Open mobile menu'}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-navigation"
            >
              {isMobileMenuOpen ? (
                <X size={20} className="text-gray-300" aria-hidden="true" />
              ) : (
                <Menu size={20} className="text-gray-300" aria-hidden="true" />
              )}
            </motion.button>
          )}
          
          {/* Search */}
          <motion.button
            whileHover={shouldReduceMotion ? {} : { scale: 1.05 }}
            whileTap={shouldReduceMotion ? {} : { scale: 0.95 }}
            onClick={() => setShowSearch(true)}
            className="flex items-center gap-2 px-3 md:px-4 py-2 glass-button rounded-full cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-black touch-target"
            aria-label="Open advanced search"
          >
            <Search size={16} className="text-gray-400 flex-shrink-0" aria-hidden="true" />
            <span className="text-sm text-gray-500 w-24 sm:w-32 md:w-48 text-left hidden sm:inline">Search...</span>
            <kbd className="hidden lg:inline-block px-2 py-0.5 bg-white/5 border border-white/10 rounded text-xs text-gray-600">
              ⌘K
            </kbd>
          </motion.button>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Notifications Button */}
          <div className="relative">
            <motion.button
              whileHover={shouldReduceMotion ? {} : { scale: 1.1 }}
              whileTap={shouldReduceMotion ? {} : { scale: 0.9 }}
              onClick={() => {
                setShowNotifications(!showNotifications);
                setShowCalendar(false);
              }}
              aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
              aria-expanded={showNotifications}
              aria-haspopup="true"
              aria-controls="notifications-dropdown"
              className="w-11 h-11 rounded-full glass-button flex items-center justify-center relative focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-black touch-target"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <>
                  <motion.span 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute top-1.5 right-1.5 w-2 h-2 bg-gradient-to-br from-pink-400 to-orange-400 rounded-full"
                    aria-hidden="true"
                  />
                  <span className="sr-only">{unreadCount} unread notifications</span>
                </>
              )}
            </motion.button>

            {/* Notifications Dropdown */}
            <AnimatePresence>
              {showNotifications && (
                <>
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setShowNotifications(false)}
                    className="fixed inset-0 z-[var(--z-dropdown)]"
                    aria-hidden="true"
                  />
                  <motion.div
                    id="notifications-dropdown"
                    role="region"
                    aria-label="Notifications"
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    className="absolute right-0 top-14 w-full max-w-[calc(100vw-2rem)] sm:w-96 bg-black/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-[var(--z-dropdown)]"
                  >
                    {/* Header */}
                    <div className="p-4 border-b border-white/5 flex items-center justify-between">
                      <div>
                        <h3 className="text-lg" id="notifications-heading">Notifications</h3>
                        <p className="text-xs text-gray-400">{unreadCount} unread</p>
                      </div>
                      {unreadCount > 0 && (
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={markAllAsRead}
                          className="text-xs text-cyan-400 hover:text-cyan-300 transition-colors px-3 py-1.5 rounded-lg hover:bg-white/5"
                          aria-label="Mark all notifications as read"
                        >
                          Mark all read
                        </motion.button>
                      )}
                    </div>

                    {/* Notifications List */}
                    <div className="max-h-[400px] overflow-y-auto" role="list" aria-labelledby="notifications-heading">
                      {notifications.map((notification, index) => {
                        const colorClasses = COLOR_CLASSES[notification.color];
                        return (
                          <motion.div
                            key={notification.id}
                            role="listitem"
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.05 }}
                            onClick={() => markAsRead(notification.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                markAsRead(notification.id);
                              }
                            }}
                            tabIndex={0}
                            className={`p-4 border-b border-white/5 hover:bg-white/5 transition-colors cursor-pointer focus:outline-none focus:bg-white/5 ${
                              notification.unread ? 'bg-white/[0.02]' : ''
                            }`}
                            aria-label={`${notification.title}. ${notification.content}. ${notification.time}. ${notification.unread ? 'Unread' : 'Read'}`}
                          >
                            <div className="flex items-start gap-3">
                              <div className={`w-10 h-10 rounded-full ${colorClasses.bg} border ${colorClasses.border} flex items-center justify-center flex-shrink-0`}>
                                <notification.icon size={18} className={colorClasses.text} aria-hidden="true" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-sm">{notification.title}</p>
                                  {notification.unread && (
                                    <>
                                      <div className="w-2 h-2 bg-cyan-400 rounded-full flex-shrink-0 mt-1.5" aria-hidden="true" />
                                      <span className="sr-only">Unread</span>
                                    </>
                                  )}
                                </div>
                                <p className="text-xs text-gray-400 mt-1">{notification.content}</p>
                                <p className="text-xs text-gray-500 mt-2">{notification.time}</p>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>

                    {/* Footer */}
                    <div className="p-3 border-t border-white/5 bg-black/40">
                      <button 
                        className="w-full text-sm text-cyan-400 hover:text-cyan-300 transition-colors flex items-center justify-center gap-2 py-2 rounded-lg hover:bg-white/5"
                        aria-label="View all notifications"
                      >
                        View all notifications
                        <ChevronRight size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          {/* Calendar Button - Continuing in next part... */}
          <div className="relative hidden md:block">
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => {
                setShowCalendar(!showCalendar);
                setShowNotifications(false);
              }}
              aria-label="Calendar and upcoming events"
              aria-expanded={showCalendar}
              aria-haspopup="true"
              aria-controls="calendar-dropdown"
              className="w-11 h-11 rounded-full glass-button flex items-center justify-center"
            >
              <Calendar size={18} />
            </motion.button>

            {/* Calendar Dropdown */}
            <AnimatePresence>
              {showCalendar && (
                <>
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setShowCalendar(false)}
                    className="fixed inset-0 z-[var(--z-dropdown)]"
                    aria-hidden="true"
                  />
                  <motion.div
                    id="calendar-dropdown"
                    role="region"
                    aria-label="Calendar"
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    className="absolute right-0 top-14 w-full max-w-[calc(100vw-2rem)] sm:w-[420px] bg-black/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-[var(--z-dropdown)] max-h-[calc(100vh-6rem)] overflow-y-auto"
                  >
                    {/* Header */}
                    <div className="p-4 border-b border-white/5">
                      <h3 className="text-lg" id="calendar-heading">Calendar</h3>
                      <p className="text-xs text-gray-400">November 2025</p>
                    </div>

                    {/* Mini Calendar */}
                    <div className="p-4 border-b border-white/5">
                      <div className="grid grid-cols-7 gap-1 mb-2">
                        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
                          <div key={`day-${i}`} className="text-xs text-gray-500 text-center p-1" aria-hidden="true">
                            {day}
                          </div>
                        ))}
                      </div>
                      <div className="grid grid-cols-7 gap-1" role="grid" aria-label="November 2025 calendar">
                        {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                          <div key={`empty-${i}`} className="aspect-square" role="gridcell" aria-hidden="true" />
                        ))}
                        {Array.from({ length: daysInMonth }).map((_, i) => {
                          const day = i + 1;
                          const isToday = day === today.getDate();
                          const hasEvent = day === today.getDate() || day === today.getDate() + 1 || day === 28 || day === 29;
                          return (
                            <motion.button
                              key={day}
                              whileHover={{ scale: 1.1 }}
                              role="gridcell"
                              aria-label={`${day} ${isToday ? '(today)' : ''}${hasEvent ? ', has events' : ''}`}
                              aria-current={isToday ? 'date' : undefined}
                              className={`aspect-square rounded-lg flex items-center justify-center text-xs transition-colors relative ${
                                isToday 
                                  ? 'bg-cyan-500/20 border border-cyan-500/50 text-cyan-400' 
                                  : hasEvent
                                  ? 'bg-white/5 hover:bg-white/10'
                                  : 'hover:bg-white/5'
                              }`}
                            >
                              {day}
                              {hasEvent && !isToday && (
                                <div className="absolute bottom-1 w-1 h-1 bg-cyan-400/50 rounded-full" aria-hidden="true" />
                              )}
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Upcoming Events */}
                    <div className="p-4">
                      <h4 className="text-sm text-gray-400 mb-3" id="upcoming-events-heading">Upcoming Events</h4>
                      <div className="space-y-2" role="list" aria-labelledby="upcoming-events-heading">
                        {calendarEvents.map((event, index) => {
                          const colorClasses = COLOR_CLASSES[event.color];
                          return (
                            <motion.div
                              key={event.id}
                              role="listitem"
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: index * 0.05 }}
                              whileHover={{ scale: 1.02, x: 5 }}
                              tabIndex={0}
                              className="p-3 rounded-xl bg-white/5 border border-white/10 hover:border-cyan-500/30 transition-all cursor-pointer focus:outline-none focus:border-cyan-500/50"
                              aria-label={`${event.title}, ${event.date} at ${event.time}`}
                            >
                              <div className="flex items-start gap-3">
                                <div className={`w-1 h-full ${colorClasses.indicator} rounded-full`} aria-hidden="true" />
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm">{event.title}</p>
                                  <div className="flex items-center gap-2 mt-1">
                                    <p className="text-xs text-gray-400">{event.date}</p>
                                    <span className="text-xs text-gray-600" aria-hidden="true">•</span>
                                    <p className="text-xs text-gray-400">{event.time}</p>
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Footer */}
                    <div className="p-3 border-t border-white/5 bg-black/40">
                      <button 
                        className="w-full text-sm text-cyan-400 hover:text-cyan-300 transition-colors flex items-center justify-center gap-2 py-2 rounded-lg hover:bg-white/5"
                        aria-label="View full calendar"
                      >
                        View full calendar
                        <ChevronRight size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          {/* Add Community Button */}
          <motion.button
            onClick={() => setShowAddCommunity(true)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            aria-label="Invite community member"
            className="hidden md:flex items-center gap-2 glass-button rounded-full px-4 h-11"
          >
            <Users size={18} aria-hidden="true" />
            <span className="text-sm">Community</span>
            <motion.div
              whileHover={{ scale: 1.2, rotate: 90 }}
              whileTap={{ scale: 0.8 }}
              className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center"
              aria-hidden="true"
            >
              <Plus size={14} />
            </motion.div>
          </motion.button>
        </div>
      </div>

      {/* Add Community Modal */}
      <AnimatePresence>
        {showAddCommunity && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddCommunity(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[var(--z-modal)]"
              aria-hidden="true"
            />
            <motion.div
              ref={modalRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="invite-member-title"
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: "spring", damping: 25 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md mx-4 bg-black/95 backdrop-blur-xl border border-white/10 rounded-3xl shadow-2xl z-[var(--z-modal)] overflow-hidden"
            >
              {/* Header */}
              <div className="relative p-6 border-b border-white/5 bg-gradient-to-br from-blue-500/10 via-purple-500/10 to-transparent">
                <motion.div
                  animate={{
                    opacity: [0.1, 0.2, 0.1],
                  }}
                  transition={{
                    duration: 3,
                    repeat: Infinity,
                  }}
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-gradient-to-br from-blue-500/20 via-purple-500/20 to-pink-500/20 rounded-full blur-[80px]"
                  aria-hidden="true"
                />
                <div className="relative flex items-center justify-between">
                  <div>
                    <h2 id="invite-member-title" className="text-2xl flex items-center gap-2">
                      <Users size={24} className="text-blue-400" aria-hidden="true" />
                      Invite Member
                    </h2>
                    <p className="text-sm text-gray-400 mt-1">Add a new member to your community</p>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.1, rotate: 90 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setShowAddCommunity(false)}
                    aria-label="Close dialog"
                    className="w-11 h-11 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
                  >
                    <X size={18} />
                  </motion.button>
                </div>
              </div>

              {/* Form */}
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAddMember();
                }}
                className="p-6 space-y-4"
              >
                <div>
                  <label htmlFor="member-name" className="text-sm text-gray-400 mb-2 block">
                    Full Name <span className="text-red-400">*</span>
                  </label>
                  <input
                    id="member-name"
                    type="text"
                    value={newMember.name}
                    onChange={(e) => {
                      setNewMember({ ...newMember, name: e.target.value });
                      if (formErrors.name) setFormErrors({ ...formErrors, name: undefined });
                    }}
                    placeholder="Enter member name"
                    aria-invalid={!!formErrors.name}
                    aria-describedby={formErrors.name ? "name-error" : undefined}
                    className={`w-full px-4 py-3 bg-white/5 border rounded-xl focus:outline-none transition-colors ${
                      formErrors.name 
                        ? 'border-red-500/50 focus:border-red-500' 
                        : 'border-white/10 focus:border-cyan-500/50'
                    }`}
                  />
                  {formErrors.name && (
                    <p id="name-error" className="text-xs text-red-400 mt-1" role="alert">
                      {formErrors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="member-email" className="text-sm text-gray-400 mb-2 block">
                    Email Address <span className="text-red-400">*</span>
                  </label>
                  <input
                    id="member-email"
                    type="email"
                    value={newMember.email}
                    onChange={(e) => {
                      setNewMember({ ...newMember, email: e.target.value });
                      if (formErrors.email) setFormErrors({ ...formErrors, email: undefined });
                    }}
                    placeholder="member@example.com"
                    aria-invalid={!!formErrors.email}
                    aria-describedby={formErrors.email ? "email-error" : undefined}
                    className={`w-full px-4 py-3 bg-white/5 border rounded-xl focus:outline-none transition-colors ${
                      formErrors.email 
                        ? 'border-red-500/50 focus:border-red-500' 
                        : 'border-white/10 focus:border-cyan-500/50'
                    }`}
                  />
                  {formErrors.email && (
                    <p id="email-error" className="text-xs text-red-400 mt-1" role="alert">
                      {formErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="member-role" className="text-sm text-gray-400 mb-2 block">
                    Role
                  </label>
                  <select
                    id="member-role"
                    value={newMember.role}
                    onChange={(e) => setNewMember({ ...newMember, role: e.target.value })}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:border-cyan-500/50 transition-colors"
                  >
                    <option value="member">Member</option>
                    <option value="coordinator">Coordinator</option>
                    <option value="facilitator">Facilitator</option>
                    <option value="orchestrator">Orchestrator</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="member-pod" className="text-sm text-gray-400 mb-2 block">
                    Pod
                  </label>
                  <select
                    id="member-pod"
                    value={newMember.pod}
                    onChange={(e) => setNewMember({ ...newMember, pod: e.target.value })}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:border-cyan-500/50 transition-colors"
                  >
                    <option value="portland-central">Portland Central</option>
                    <option value="portland-east">Portland East</option>
                    <option value="portland-west">Portland West</option>
                    <option value="beaverton">Beaverton</option>
                    <option value="hillsboro">Hillsboro</option>
                  </select>
                </div>

                {/* Footer */}
                <div className="pt-2 flex gap-3">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setShowAddCommunity(false)}
                    className="flex-1 px-6 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl transition-colors"
                  >
                    Cancel
                  </motion.button>
                  <motion.button
                    type="submit"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    disabled={isSubmitting}
                    className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/20 relative overflow-hidden"
                  >
                    {isSubmitting ? (
                      <>
                        <span className="opacity-0">Send Invitation</span>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        </div>
                      </>
                    ) : (
                      'Send Invitation'
                    )}
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Advanced Search */}
      <AdvancedSearch 
        isOpen={showSearch} 
        onClose={() => setShowSearch(false)} 
        onNavigate={onNavigate}
      />
    </motion.header>
  );
});