import { motion } from 'framer-motion';
import type { BadgeDefinition, UnlockedBadge } from '../types';
import { formatDate } from '../utils/storage';

interface BadgeCardProps {
  badge: BadgeDefinition;
  unlocked?: UnlockedBadge;
  currentProgress: number;
  size?: 'sm' | 'md';
}

export default function BadgeCard({ badge, unlocked, currentProgress, size = 'md' }: BadgeCardProps) {
  const isUnlocked = !!unlocked;
  const progress = Math.min(currentProgress / badge.threshold, 1);
  const isSm = size === 'sm';

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`relative ${isSm ? 'w-20' : 'w-24'} flex-shrink-0`}
    >
      <div
        className={`
          ${isUnlocked ? `${badge.bgColor} ${badge.borderColor}` : 'bg-gray-50 border-gray-200'}
          border rounded-2xl ${isSm ? 'p-2.5' : 'p-3'} text-center
          transition-all duration-300
          ${isUnlocked ? 'shadow-soft' : ''}
        `}
      >
        <div className={`text-${isSm ? '3xl' : '4xl'} mb-1 ${isUnlocked ? '' : 'grayscale opacity-30'}`}>
          {badge.emoji}
        </div>

        <p className={`text-xs font-bold ${isUnlocked ? badge.color : 'text-gray-400'} leading-tight`}>
          {badge.name}
        </p>

        {isUnlocked ? (
          <p className="text-[10px] text-gray-400 mt-1">
            {formatDate(unlocked.unlockedAt)}
          </p>
        ) : (
          <div className="mt-1.5">
            <div className="h-1 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gray-300 rounded-full transition-all duration-500"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
            <p className="text-[10px] text-gray-400 mt-1">
              {currentProgress}/{badge.threshold}
            </p>
          </div>
        )}
      </div>

      {isUnlocked && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute -top-1 -right-1 w-5 h-5 bg-green-400 rounded-full flex items-center justify-center shadow-sm"
        >
          <span className="text-white text-[10px]">✓</span>
        </motion.div>
      )}
    </motion.div>
  );
}
