import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMuseumStore } from '../store/useMuseumStore';
import { getBadgeById } from '../utils/badges';
import { formatDate } from '../utils/storage';

export default function BadgeUnlockPopup() {
  const pendingBadgePopups = useMuseumStore(s => s.pendingBadgePopups);
  const dismissPendingBadge = useMuseumStore(s => s.dismissPendingBadge);
  const [visible, setVisible] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (pendingBadgePopups.length > 0) {
      setCurrentIndex(0);
      setVisible(true);
    }
  }, [pendingBadgePopups.length]);

  useEffect(() => {
    if (visible && pendingBadgePopups.length === 0) {
      setVisible(false);
    }
  }, [pendingBadgePopups, visible]);

  const handleDismiss = () => {
    dismissPendingBadge();
    if (currentIndex < pendingBadgePopups.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      setVisible(false);
    }
  };

  const currentBadgeId = pendingBadgePopups[currentIndex];
  const badge = currentBadgeId ? getBadgeById(currentBadgeId) : undefined;

  if (!badge || !visible) return null;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={currentBadgeId}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-6"
        onClick={handleDismiss}
      >
        <motion.div
          initial={{ scale: 0.5, opacity: 0, y: 50 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.8, opacity: 0, y: -30 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          className="bg-white rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl"
          onClick={e => e.stopPropagation()}
        >
          <motion.div
            animate={{
              scale: [1, 1.15, 1],
              rotate: [0, 5, -5, 0],
            }}
            transition={{ repeat: Infinity, duration: 2, repeatDelay: 1 }}
            className="text-7xl mb-4"
          >
            {badge.emoji}
          </motion.div>

          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: 'spring', stiffness: 400 }}
            className="mb-4"
          >
            <span className="inline-block px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-sm font-bold">
              🎉 徽章解锁！
            </span>
          </motion.div>

          <h3 className="text-2xl font-bold text-gray-800 mb-2">{badge.name}</h3>
          <p className="text-gray-500 mb-4">{badge.description}</p>
          <p className="text-xs text-gray-400 mb-6">
            获得日期：{formatDate(Date.now())}
          </p>

          {pendingBadgePopups.length > 1 && (
            <p className="text-xs text-primary-500 mb-3">
              还有 {pendingBadgePopups.length - currentIndex - 1} 个新徽章
            </p>
          )}

          <button
            onClick={handleDismiss}
            className="w-full py-3 bg-gradient-to-r from-primary-400 to-primary-600 text-white rounded-2xl font-medium hover:shadow-lg transition-all btn-bounce"
          >
            {pendingBadgePopups.length > 1 && currentIndex < pendingBadgePopups.length - 1
              ? '查看下一个'
              : '太棒了！'}
          </button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
