import { motion } from 'framer-motion';
import { Award } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import BadgeCard from '../components/BadgeCard';
import { useMuseumStore } from '../store/useMuseumStore';
import { getBadgesByCategory, categoryConfig, getStatsForCategory } from '../utils/badges';
import type { BadgeCategory } from '../types';

const categoryOrder: BadgeCategory[] = ['collection', 'streak', 'challenge', 'exhibition'];
const categoryGradients: Record<BadgeCategory, string> = {
  collection: 'from-mint-400 to-mint-600',
  streak: 'from-orange-400 to-orange-600',
  challenge: 'from-lavender-400 to-lavender-600',
  exhibition: 'from-coral-400 to-coral-600',
};

export default function BadgeGrid() {
  const unlockedBadges = useMuseumStore(s => s.unlockedBadges);
  const getBadgeStats = useMuseumStore(s => s.getBadgeStats);
  const stats = getBadgeStats();

  const unlockedMap = new Map(unlockedBadges.map(b => [b.badgeId, b]));
  const totalBadges = 16;
  const unlockedCount = unlockedBadges.length;

  return (
    <div className="min-h-screen pb-28">
      <PageHeader
        title="成就徽章"
        subtitle="收集徽章，记录成长"
        variant="primary"
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="px-4 -mt-4 relative z-10"
      >
        <div className="bg-white rounded-3xl shadow-card p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center">
                <Award size={20} className="text-amber-500" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-800">徽章总览</p>
                <p className="text-xs text-gray-500">已解锁 {unlockedCount}/{totalBadges}</p>
              </div>
            </div>
            <div className="text-2xl font-bold text-amber-500">{unlockedCount}</div>
          </div>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(unlockedCount / totalBadges) * 100}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="h-full bg-gradient-to-r from-amber-400 to-amber-500 rounded-full"
            />
          </div>
        </div>
      </motion.div>

      <div className="px-4 mt-6 space-y-6">
        {categoryOrder.map((category, catIndex) => {
          const badges = getBadgesByCategory(category);
          const catInfo = categoryConfig[category];
          const currentStat = getStatsForCategory(category, stats);

          return (
            <motion.div
              key={category}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + catIndex * 0.1 }}
            >
              <div className="flex items-center gap-2 mb-3">
                <div className={`w-8 h-8 bg-gradient-to-br ${categoryGradients[category]} rounded-xl flex items-center justify-center text-white text-sm`}>
                  {catInfo.emoji}
                </div>
                <h3 className="text-base font-bold text-gray-800">{catInfo.name}</h3>
                <span className="text-xs text-gray-400 ml-auto">
                  {badges.filter(b => unlockedMap.has(b.id)).length}/{badges.length}
                </span>
              </div>

              <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2 -mx-1 px-1">
                {badges.map(badge => (
                  <BadgeCard
                    key={badge.id}
                    badge={badge}
                    unlocked={unlockedMap.get(badge.id)}
                    currentProgress={currentStat}
                    size="sm"
                  />
                ))}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
