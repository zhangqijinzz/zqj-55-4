import { create } from 'zustand';
import type { Exhibit, Exhibition, ChallengeRecord, UnlockedBadge, AppState } from '../types';
import { loadFromStorage, saveToStorage, generateId, getToday } from '../utils/storage';
import { mockExhibits, mockExhibitions } from '../utils/mockData';
import { BADGE_DEFINITIONS, getStatsForCategory } from '../utils/badges';

interface MuseumStore extends AppState {
  isInitialized: boolean;

  init: () => void;

  addExhibit: (exhibit: Omit<Exhibit, 'id' | 'createdAt' | 'updatedAt' | 'visitOrder'>) => void;
  updateExhibit: (id: string, updates: Partial<Exhibit>) => void;
  deleteExhibit: (id: string) => void;
  getExhibitById: (id: string) => Exhibit | undefined;

  addExhibition: (exhibition: Omit<Exhibition, 'id' | 'createdAt' | 'updatedAt' | 'exhibitIds'>) => void;
  updateExhibition: (id: string, updates: Partial<Exhibition>) => void;
  deleteExhibition: (id: string) => void;
  addExhibitToExhibition: (exhibitionId: string, exhibitId: string) => void;
  removeExhibitFromExhibition: (exhibitionId: string, exhibitId: string) => void;
  getExhibitionById: (id: string) => Exhibition | undefined;

  addChallengeRecord: (record: Omit<ChallengeRecord, 'id' | 'completedAt'>) => void;
  getChallengeStats: () => { total: number; streak: number };

  getVisitRecords: () => { date: string; count: number }[];
  getTodayVisits: () => Exhibit[];
  getAllTags: () => string[];

  checkAndUnlockBadges: () => string[];
  dismissPendingBadge: () => void;
  isBadgeUnlocked: (badgeId: string) => boolean;
  getLatestUnlockedBadge: () => UnlockedBadge | undefined;
  getBadgeStats: () => { exhibitCount: number; streak: number; challengeCount: number; exhibitionCount: number };
}

const STORAGE_KEY_EXHIBITS = 'exhibits';
const STORAGE_KEY_EXHIBITIONS = 'exhibitions';
const STORAGE_KEY_CHALLENGES = 'challenges';
const STORAGE_KEY_BADGES = 'badges';
const STORAGE_KEY_INIT = 'initialized';

const TIER_ORDER = ['bronze', 'silver', 'gold', 'diamond'] as const;

export const useMuseumStore = create<MuseumStore>((set, get) => ({
  exhibits: [],
  exhibitions: [],
  challengeRecords: [],
  unlockedBadges: [],
  pendingBadgePopups: [],
  isInitialized: false,

  init: () => {
    const isInited = loadFromStorage<boolean>(STORAGE_KEY_INIT, false);

    let exhibits: Exhibit[];
    let exhibitions: Exhibition[];

    if (isInited) {
      exhibits = loadFromStorage<Exhibit[]>(STORAGE_KEY_EXHIBITS, []);
      exhibitions = loadFromStorage<Exhibition[]>(STORAGE_KEY_EXHIBITIONS, []);
    } else {
      exhibits = mockExhibits;
      exhibitions = mockExhibitions;

      if (exhibits.length > 0) {
        exhibitions[0].exhibitIds = [exhibits[0].id, exhibits[5].id];
        exhibitions[1].exhibitIds = [exhibits[1].id, exhibits[2].id];
      }

      saveToStorage(STORAGE_KEY_EXHIBITS, exhibits);
      saveToStorage(STORAGE_KEY_EXHIBITIONS, exhibitions);
      saveToStorage(STORAGE_KEY_INIT, true);
    }

    const challengeRecords = loadFromStorage<ChallengeRecord[]>(STORAGE_KEY_CHALLENGES, []);
    const unlockedBadges = loadFromStorage<UnlockedBadge[]>(STORAGE_KEY_BADGES, []);

    set({
      exhibits,
      exhibitions,
      challengeRecords,
      unlockedBadges,
      pendingBadgePopups: [],
      isInitialized: true,
    });

    const newBadges = get().checkAndUnlockBadges();
    if (newBadges.length > 0) {
      set({ pendingBadgePopups: newBadges });
    }
  },

  addExhibit: (exhibitData) => {
    const { exhibits } = get();
    const today = getToday();
    const todayVisits = exhibits.filter(e => e.visitDate === today);
    const visitOrder = todayVisits.length + 1;

    const newExhibit: Exhibit = {
      ...exhibitData,
      id: generateId(),
      visitOrder,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const updated = [...exhibits, newExhibit];
    set({ exhibits: updated });
    saveToStorage(STORAGE_KEY_EXHIBITS, updated);

    const newBadges = get().checkAndUnlockBadges();
    if (newBadges.length > 0) {
      set({ pendingBadgePopups: newBadges });
    }
  },

  updateExhibit: (id, updates) => {
    const { exhibits } = get();
    const updated = exhibits.map(e =>
      e.id === id ? { ...e, ...updates, updatedAt: Date.now() } : e
    );
    set({ exhibits: updated });
    saveToStorage(STORAGE_KEY_EXHIBITS, updated);
  },

  deleteExhibit: (id) => {
    const { exhibits, exhibitions } = get();
    const updatedExhibits = exhibits.filter(e => e.id !== id);

    const updatedExhibitions = exhibitions.map(ex => ({
      ...ex,
      exhibitIds: ex.exhibitIds.filter(eid => eid !== id),
    }));

    set({ exhibits: updatedExhibits, exhibitions: updatedExhibitions });
    saveToStorage(STORAGE_KEY_EXHIBITS, updatedExhibits);
    saveToStorage(STORAGE_KEY_EXHIBITIONS, updatedExhibitions);
  },

  getExhibitById: (id) => {
    return get().exhibits.find(e => e.id === id);
  },

  addExhibition: (exhibitionData) => {
    const { exhibitions } = get();
    const newExhibition: Exhibition = {
      ...exhibitionData,
      id: generateId(),
      exhibitIds: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const updated = [...exhibitions, newExhibition];
    set({ exhibitions: updated });
    saveToStorage(STORAGE_KEY_EXHIBITIONS, updated);

    const newBadges = get().checkAndUnlockBadges();
    if (newBadges.length > 0) {
      set({ pendingBadgePopups: newBadges });
    }
  },

  updateExhibition: (id, updates) => {
    const { exhibitions } = get();
    const updated = exhibitions.map(e =>
      e.id === id ? { ...e, ...updates, updatedAt: Date.now() } : e
    );
    set({ exhibitions: updated });
    saveToStorage(STORAGE_KEY_EXHIBITIONS, updated);
  },

  deleteExhibition: (id) => {
    const { exhibitions } = get();
    const updated = exhibitions.filter(e => e.id !== id);
    set({ exhibitions: updated });
    saveToStorage(STORAGE_KEY_EXHIBITIONS, updated);
  },

  addExhibitToExhibition: (exhibitionId, exhibitId) => {
    const { exhibitions } = get();
    const updated = exhibitions.map(e => {
      if (e.id === exhibitionId && !e.exhibitIds.includes(exhibitId)) {
        return { ...e, exhibitIds: [...e.exhibitIds, exhibitId], updatedAt: Date.now() };
      }
      return e;
    });
    set({ exhibitions: updated });
    saveToStorage(STORAGE_KEY_EXHIBITIONS, updated);
  },

  removeExhibitFromExhibition: (exhibitionId, exhibitId) => {
    const { exhibitions } = get();
    const updated = exhibitions.map(e => {
      if (e.id === exhibitionId) {
        return { ...e, exhibitIds: e.exhibitIds.filter(id => id !== exhibitId), updatedAt: Date.now() };
      }
      return e;
    });
    set({ exhibitions: updated });
    saveToStorage(STORAGE_KEY_EXHIBITIONS, updated);
  },

  getExhibitionById: (id) => {
    return get().exhibitions.find(e => e.id === id);
  },

  addChallengeRecord: (recordData) => {
    const { challengeRecords } = get();
    const newRecord: ChallengeRecord = {
      ...recordData,
      id: generateId(),
      completedAt: Date.now(),
    };

    const updated = [...challengeRecords, newRecord];
    set({ challengeRecords: updated });
    saveToStorage(STORAGE_KEY_CHALLENGES, updated);

    const newBadges = get().checkAndUnlockBadges();
    if (newBadges.length > 0) {
      set({ pendingBadgePopups: newBadges });
    }
  },

  getChallengeStats: () => {
    const { challengeRecords } = get();
    const total = challengeRecords.length;

    let streak = 0;
    if (total > 0) {
      const uniqueDates = new Set<string>();
      challengeRecords.forEach(record => {
        const d = new Date(record.completedAt);
        const dateStr = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
        uniqueDates.add(dateStr);
      });

      const sortedDates = Array.from(uniqueDates).sort().reverse();
      const today = getToday();

      let currentDate = new Date();
      const todayStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth()+1).padStart(2,'0')}-${String(currentDate.getDate()).padStart(2,'0')}`;

      if (sortedDates[0] === todayStr) {
        streak = 1;
        for (let i = 1; i < sortedDates.length; i++) {
          currentDate.setDate(currentDate.getDate() - 1);
          const prevDateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth()+1).padStart(2,'0')}-${String(currentDate.getDate()).padStart(2,'0')}`;

          if (sortedDates[i] === prevDateStr) {
            streak++;
          } else {
            break;
          }
        }
      } else {
        let yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth()+1).padStart(2,'0')}-${String(yesterday.getDate()).padStart(2,'0')}`;

        if (sortedDates[0] === yesterdayStr) {
          streak = 1;
          currentDate = yesterday;
          for (let i = 1; i < sortedDates.length; i++) {
            currentDate.setDate(currentDate.getDate() - 1);
            const prevDateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth()+1).padStart(2,'0')}-${String(currentDate.getDate()).padStart(2,'0')}`;

            if (sortedDates[i] === prevDateStr) {
              streak++;
            } else {
              break;
            }
          }
        }
      }
    }

    return { total, streak };
  },

  getVisitRecords: () => {
    const { exhibits } = get();
    const dateMap = new Map<string, number>();

    exhibits.forEach(e => {
      const count = dateMap.get(e.visitDate) || 0;
      dateMap.set(e.visitDate, count + 1);
    });

    return Array.from(dateMap.entries())
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => b.date.localeCompare(a.date));
  },

  getTodayVisits: () => {
    const { exhibits } = get();
    const today = getToday();
    return exhibits
      .filter(e => e.visitDate === today)
      .sort((a, b) => a.visitOrder - b.visitOrder);
  },

  getAllTags: () => {
    const { exhibits } = get();
    const tagSet = new Set<string>();
    exhibits.forEach(e => e.tags.forEach(t => tagSet.add(t)));
    return Array.from(tagSet);
  },

  getBadgeStats: () => {
    const { exhibits, exhibitions, challengeRecords } = get();
    const { streak } = get().getChallengeStats();
    return {
      exhibitCount: exhibits.length,
      streak,
      challengeCount: challengeRecords.length,
      exhibitionCount: exhibitions.length,
    };
  },

  checkAndUnlockBadges: () => {
    const { unlockedBadges } = get();
    const stats = get().getBadgeStats();
    const existingIds = new Set(unlockedBadges.map(b => b.badgeId));
    const newlyUnlocked: UnlockedBadge[] = [];

    for (const category of ['collection', 'streak', 'challenge', 'exhibition'] as const) {
      const currentStat = getStatsForCategory(category, stats);
      const categoryBadges = BADGE_DEFINITIONS
        .filter(b => b.category === category)
        .sort((a, b) => TIER_ORDER.indexOf(a.tier) - TIER_ORDER.indexOf(b.tier));

      for (const badge of categoryBadges) {
        if (!existingIds.has(badge.id) && currentStat >= badge.threshold) {
          const unlock: UnlockedBadge = {
            badgeId: badge.id,
            unlockedAt: Date.now(),
          };
          newlyUnlocked.push(unlock);
          existingIds.add(badge.id);
        }
      }
    }

    if (newlyUnlocked.length > 0) {
      const updated = [...unlockedBadges, ...newlyUnlocked];
      set({ unlockedBadges: updated });
      saveToStorage(STORAGE_KEY_BADGES, updated);
    }

    return newlyUnlocked.map(b => b.badgeId);
  },

  dismissPendingBadge: () => {
    const { pendingBadgePopups } = get();
    if (pendingBadgePopups.length > 0) {
      set({ pendingBadgePopups: pendingBadgePopups.slice(1) });
    }
  },

  isBadgeUnlocked: (badgeId: string) => {
    return get().unlockedBadges.some(b => b.badgeId === badgeId);
  },

  getLatestUnlockedBadge: () => {
    const { unlockedBadges } = get();
    if (unlockedBadges.length === 0) return undefined;
    return [...unlockedBadges].sort((a, b) => b.unlockedAt - a.unlockedAt)[0];
  },
}));
