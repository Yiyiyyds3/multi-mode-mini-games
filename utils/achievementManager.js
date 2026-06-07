/**
 * 游戏成就系统模块
 * 负责记录游戏进程、管理成就解锁、支持游客模式
 */

class AchievementManager {
  constructor() {
    // 成就配置定义
    this.achievements = {
      // 俄罗斯方块成就
      tetris: [
        { id: 'tetris_first_win', name: '初尝胜利', description: '首次完成俄罗斯方块', points: 100, icon: '🏆' },
        { id: 'tetris_hell_win', name: '地狱征服者', description: '在地狱难度完成俄罗斯方块', points: 300, icon: '👑' },
        { id: 'tetris_high_score', name: '高分达人', description: '俄罗斯方块得分超过10000', points: 500, icon: '⭐' },
        { id: 'tetris_50_lines', name: '消除大师', description: '单局消除50行', points: 200, icon: '🔥' }
      ],
      // 开心消消乐成就
      'happy-elimination': [
        { id: 'elim_first_win', name: '消除新手', description: '首次完成开心消消乐', points: 100, icon: '💎' },
        { id: 'elim_hell_win', name: '消消乐地狱', description: '在地狱难度完成开心消消乐', points: 300, icon: '👑' },
        { id: 'elim_combo', name: '连击高手', description: '达成10连击', points: 200, icon: '⚡' },
        { id: 'elim_perfect', name: '完美消除', description: '单局获得5000分', points: 500, icon: '⭐' }
      ],
      // 记忆力游戏成就
      concentration: [
        { id: 'con_first_win', name: '记忆新星', description: '首次完成记忆力游戏', points: 100, icon: '🧠' },
        { id: 'con_hell_win', name: '记忆大师', description: '在地狱难度完成记忆力游戏', points: 300, icon: '👑' },
        { id: 'con_speed', name: '速记达人', description: '60秒内完成游戏', points: 200, icon: '⚡' },
        { id: 'con_perfect', name: '完美记忆', description: '零错误完成游戏', points: 500, icon: '⭐' }
      ],
      // 答题游戏成就
      quiz: [
        { id: 'quiz_first_win', name: '答题新手', description: '首次完成答题游戏', points: 100, icon: '📝' },
        { id: 'quiz_hell_win', name: '答题王者', description: '在地狱难度完成答题游戏', points: 300, icon: '👑' },
        { id: 'quiz_all_correct', name: '全对达人', description: '全部题目答对', points: 500, icon: '⭐' },
        { id: 'quiz_speed', name: '快答高手', description: '平均每题用时少于10秒', points: 200, icon: '⚡' }
      ],
      // 2048游戏成就
      game2048: [
        { id: '2048_first_win', name: '2048入门', description: '首次达成2048', points: 100, icon: '🔢' },
        { id: '2048_hell_win', name: '2048地狱', description: '达成8192', points: 500, icon: '👑' },
        { id: '2048_high_score', name: '高分玩家', description: '得分超过50000', points: 300, icon: '⭐' }
      ],
      // 综合成就
      global: [
        { id: 'all_games', name: '全能玩家', description: '完成所有游戏', points: 1000, icon: '🏅' },
        { id: 'all_hell', name: '地狱之王', description: '在地狱难度完成所有游戏', points: 2000, icon: '👑' },
        { id: 'total_score', name: '积分富豪', description: '累计获得10000分', points: 500, icon: '💰' },
        { id: 'play_count', name: '游戏达人', description: '累计游玩50次', points: 300, icon: '🎮' }
      ]
    };

    // 存储键名前缀
    this.PROGRESS_KEY_PREFIX = 'game_progress_';
    this.UNLOCKED_KEY_PREFIX = 'unlocked_achievements_';
    this.UNLOCKED_DETAILS_KEY_PREFIX = 'unlocked_achievements_details_';
    this.USER_BIND_KEY = 'user_bind_info';

    // 当前绑定的用户ID（支持游客）
    this.currentUserId = null;

    // 初始化数据
    this.init();
  }

  /**
   * 获取用户特定的存储键名
   * @param {string} prefix - 键名前缀
   * @returns {string} 用户特定的存储键名
   */
  _getUserKey(prefix) {
    const userId = this.currentUserId || this._getGuestId();
    return prefix + userId;
  }

  /**
   * 获取或生成游客ID
   * @returns {string} 游客ID
   */
  _getGuestId() {
    let guestId = uni.getStorageSync('guest_user_id');
    if (!guestId) {
      guestId = 'guest_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
      uni.setStorageSync('guest_user_id', guestId);
    }
    return guestId;
  }

  /**
   * 初始化数据
   */
  init() {
    // 尝试从userManager获取当前用户
    this._syncWithUserManager();
    
    if (!this.getProgress()) {
      this.setProgress({});
    }
    if (!this.getUnlockedAchievements()) {
      this.setUnlockedAchievements([]);
    }
  }

  /**
   * 与用户管理器同步
   */
  _syncWithUserManager() {
    try {
      // 尝试获取用户管理器
      const userInfo = uni.getStorageSync('game_user_info');
      if (userInfo) {
        const user = JSON.parse(userInfo);
        if (user.id) {
          this.currentUserId = user.id;
        }
      }
    } catch (e) {
      console.log('未找到用户管理器，使用游客模式');
    }
  }

  // ==================== 用户绑定接口 ====================

  /**
   * 绑定用户ID
   * @param {string} userId - 用户标识
   * @param {object} userInfo - 用户信息（可选）
   */
  bindUser(userId, userInfo = {}) {
    const oldUserId = this.currentUserId || this._getGuestId();
    this.currentUserId = userId;
    
    const bindInfo = {
      userId,
      bindTime: new Date().toISOString(),
      previousUserId: oldUserId,
      ...userInfo
    };
    
    try {
      uni.setStorageSync(this.USER_BIND_KEY, JSON.stringify(bindInfo));
      
      // 修复：只有从游客升级到正式用户时才迁移数据
      // 避免从正式用户退出到游客时尝试迁移导致错误
      if (oldUserId.startsWith('guest_') && !userId.startsWith('guest_')) {
        this._migrateGuestData(oldUserId, userId);
      }
      
      console.log('用户绑定成功:', userId);
      return true;
    } catch (e) {
      console.error('用户绑定失败:', e);
      return false;
    }
  }

  /**
   * 迁移游客数据到正式用户
   * @param {string} oldUserId - 旧用户ID（游客）
   * @param {string} newUserId - 新用户ID
   */
  _migrateGuestData(oldUserId, newUserId) {
    try {
      // 迁移游戏进度
      const oldProgressKey = this.PROGRESS_KEY_PREFIX + oldUserId;
      const oldProgressData = uni.getStorageSync(oldProgressKey);
      if (oldProgressData) {
        const newProgressKey = this.PROGRESS_KEY_PREFIX + newUserId;
        uni.setStorageSync(newProgressKey, oldProgressData);
        console.log('迁移游戏进度:', oldProgressKey, '->', newProgressKey);
      }
      
      // 迁移已解锁成就
      const oldUnlockedKey = this.UNLOCKED_KEY_PREFIX + oldUserId;
      const oldUnlockedData = uni.getStorageSync(oldUnlockedKey);
      if (oldUnlockedData) {
        const newUnlockedKey = this.UNLOCKED_KEY_PREFIX + newUserId;
        uni.setStorageSync(newUnlockedKey, oldUnlockedData);
        console.log('迁移已解锁成就:', oldUnlockedKey, '->', newUnlockedKey);
      }
      
      // 迁移解锁详情
      const oldDetailsKey = this.UNLOCKED_DETAILS_KEY_PREFIX + oldUserId;
      const oldDetailsData = uni.getStorageSync(oldDetailsKey);
      if (oldDetailsData) {
        const newDetailsKey = this.UNLOCKED_DETAILS_KEY_PREFIX + newUserId;
        uni.setStorageSync(newDetailsKey, oldDetailsData);
        console.log('迁移解锁详情:', oldDetailsKey, '->', newDetailsKey);
      }
      
      // 清理游客数据
      uni.removeStorageSync(oldProgressKey);
      uni.removeStorageSync(oldUnlockedKey);
      uni.removeStorageSync(oldDetailsKey);
      
      console.log('游客数据迁移完成');
    } catch (e) {
      console.error('迁移游客数据失败:', e);
    }
  }

  /**
   * 获取当前绑定的用户信息
   * @returns {object|null}
   */
  getBoundUser() {
    try {
      const data = uni.getStorageSync(this.USER_BIND_KEY);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      return null;
    }
  }

  /**
   * 解绑用户（回到游客模式）
   */
  unbindUser() {
    this.currentUserId = null;
    try {
      uni.removeStorageSync(this.USER_BIND_KEY);
      console.log('已解绑用户，切换到游客模式');
      return true;
    } catch (e) {
      return false;
    }
  }

  /**
   * 获取当前用户ID（游客或登录用户）
   * @returns {string}
   */
  getCurrentUserId() {
    return this.currentUserId || this._getGuestId();
  }

  /**
   * 判断是否为游客模式
   * @returns {boolean}
   */
  isGuestMode() {
    return !this.currentUserId || this.currentUserId.startsWith('guest_');
  }

  // ==================== 游戏进程记录 ====================

  /**
   * 记录游戏进程
   * @param {string} gameId - 游戏标识
   * @param {object} progress - 进程数据
   */
  recordProgress(gameId, progress) {
    const allProgress = this.getProgress();
    if (!allProgress[gameId]) {
      allProgress[gameId] = {
        playCount: 0,
        bestScore: 0,
        totalScore: 0,
        wins: 0,
        hellWins: 0,
        maxCombo: 0,
        fastestTime: Infinity,
        records: []
      };
    }

    const gameProgress = allProgress[gameId];
    gameProgress.playCount++;
    
    if (progress.score !== undefined) {
      gameProgress.totalScore += progress.score;
      if (progress.score > gameProgress.bestScore) {
        gameProgress.bestScore = progress.score;
      }
    }

    if (progress.isWin) {
      if (progress.difficulty === 'hell') {
        gameProgress.hellWins++;
      } else {
        gameProgress.wins++;
      }
    }

    if (progress.combo !== undefined && progress.combo > gameProgress.maxCombo) {
      gameProgress.maxCombo = progress.combo;
    }

    if (progress.time !== undefined && progress.time < gameProgress.fastestTime) {
      gameProgress.fastestTime = progress.time;
    }

    // 保存最近10条记录
    gameProgress.records.unshift({
      ...progress,
      timestamp: new Date().toISOString()
    });
    if (gameProgress.records.length > 10) {
      gameProgress.records.pop();
    }

    this.setProgress(allProgress);

    // 检查成就解锁
    return this.checkAchievements(gameId, gameProgress);
  }

  /**
   * 获取指定游戏的进程数据
   * @param {string} gameId - 游戏标识
   * @returns {object}
   */
  getGameProgress(gameId) {
    const allProgress = this.getProgress();
    return allProgress[gameId] || {
      playCount: 0,
      bestScore: 0,
      totalScore: 0,
      wins: 0,
      hellWins: 0,
      maxCombo: 0,
      fastestTime: Infinity,
      records: []
    };
  }

  /**
   * 获取所有游戏的进程数据
   * @returns {object}
   */
  getAllProgress() {
    return this.getProgress();
  }

  // ==================== 成就解锁 ====================

  /**
   * 检查并解锁成就
   * @param {string} gameId - 游戏标识
   * @param {object} progress - 进程数据
   * @returns {array} 新解锁的成就列表
   */
  checkAchievements(gameId, progress) {
    const unlocked = this.getUnlockedAchievements();
    const newUnlocked = [];
    const gameAchievements = this.achievements[gameId] || [];

    // 检查当前游戏的成就
    for (const achievement of gameAchievements) {
      if (unlocked.includes(achievement.id)) continue;

      if (this.checkAchievementCondition(gameId, achievement.id, progress)) {
        unlocked.push(achievement.id);
        newUnlocked.push(achievement);
      }
    }

    // 检查综合成就
    const globalAchievements = this.achievements.global || [];
    for (const achievement of globalAchievements) {
      if (unlocked.includes(achievement.id)) continue;

      if (this.checkGlobalAchievement(achievement.id)) {
        unlocked.push(achievement.id);
        newUnlocked.push(achievement);
      }
    }

    if (newUnlocked.length > 0) {
      this.setUnlockedAchievements(unlocked);
      // 记录解锁详情（包含时间）
      newUnlocked.forEach(achievement => {
        this.recordUnlockDetail(achievement.id);
      });
      console.log('新解锁成就:', newUnlocked);
    }

    return newUnlocked;
  }

  /**
   * 检查单个成就条件
   * @param {string} gameId - 游戏标识
   * @param {string} achievementId - 成就ID
   * @param {object} progress - 进程数据
   * @returns {boolean}
   */
  checkAchievementCondition(gameId, achievementId, progress) {
    switch (achievementId) {
      // 俄罗斯方块
      case 'tetris_first_win':
        return progress.wins >= 1;
      case 'tetris_hell_win':
        return progress.hellWins >= 1;
      case 'tetris_high_score':
        return progress.bestScore >= 10000;
      case 'tetris_50_lines':
        return progress.maxCombo >= 50;

      // 开心消消乐
      case 'elim_first_win':
        return progress.wins >= 1;
      case 'elim_hell_win':
        return progress.hellWins >= 1;
      case 'elim_combo':
        return progress.maxCombo >= 10;
      case 'elim_perfect':
        return progress.bestScore >= 5000;

      // 记忆力游戏
      case 'con_first_win':
        return progress.wins >= 1;
      case 'con_hell_win':
        return progress.hellWins >= 1;
      case 'con_speed':
        return progress.fastestTime <= 60;
      case 'con_perfect':
        return progress.records?.some(r => r.errors === 0) || false;

      // 答题游戏
      case 'quiz_first_win':
        return progress.wins >= 1;
      case 'quiz_hell_win':
        return progress.hellWins >= 1;
      case 'quiz_all_correct':
        return progress.records?.some(r => r.correctCount === r.totalCount) || false;
      case 'quiz_speed':
        return progress.fastestTime <= (progress.records?.[0]?.totalCount || 10) * 10;

      // 2048游戏
      case '2048_first_win':
        return progress.wins >= 1;
      case '2048_hell_win':
        return progress.hellWins >= 1;
      case '2048_high_score':
        return progress.bestScore >= 50000;

      default:
        return false;
    }
  }

  /**
   * 检查综合成就
   * @param {string} achievementId - 成就ID
   * @returns {boolean}
   */
  checkGlobalAchievement(achievementId) {
    const allProgress = this.getProgress();
    const gameIds = ['tetris', 'happy-elimination', 'concentration', 'quiz', 'game2048'];

    switch (achievementId) {
      case 'all_games':
        return gameIds.every(id => allProgress[id]?.wins >= 1);

      case 'all_hell':
        return gameIds.every(id => allProgress[id]?.hellWins >= 1);

      case 'total_score': {
        const total = gameIds.reduce((sum, id) => sum + (allProgress[id]?.totalScore || 0), 0);
        return total >= 10000;
      }

      case 'play_count': {
        const total = gameIds.reduce((sum, id) => sum + (allProgress[id]?.playCount || 0), 0);
        return total >= 50;
      }

      default:
        return false;
    }
  }

  /**
   * 获取所有成就列表
   * @returns {object}
   */
  getAllAchievements() {
    return this.achievements;
  }

  /**
   * 获取已解锁的成就
   * @returns {array}
   */
  getUnlockedAchievements() {
    try {
      const key = this._getUserKey(this.UNLOCKED_KEY_PREFIX);
      const data = uni.getStorageSync(key);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  }

  /**
   * 获取成就详情
   * @param {string} achievementId - 成就ID
   * @returns {object|null}
   */
  getAchievementById(achievementId) {
    for (const gameId of Object.keys(this.achievements)) {
      const achievement = this.achievements[gameId].find(a => a.id === achievementId);
      if (achievement) {
        return { ...achievement, gameId };
      }
    }
    return null;
  }

  /**
   * 获取用户成就统计
   * @returns {object}
   */
  getAchievementStats() {
    const unlocked = this.getUnlockedAchievements();
    const allAchievements = [];
    
    for (const gameId of Object.keys(this.achievements)) {
      allAchievements.push(...this.achievements[gameId]);
    }

    const totalPoints = unlocked.reduce((sum, id) => {
      const achievement = this.getAchievementById(id);
      return sum + (achievement?.points || 0);
    }, 0);

    return {
      totalCount: allAchievements.length,
      unlockedCount: unlocked.length,
      lockedCount: allAchievements.length - unlocked.length,
      totalPoints,
      unlockedAchievements: unlocked.map(id => this.getAchievementById(id)).filter(Boolean)
    };
  }

  /**
   * 获取按游戏分类的成就列表（包含解锁状态）
   * @returns {object}
   */
  getAchievementsGroupedByGame() {
    const unlocked = this.getUnlockedAchievements();
    const grouped = {};
    
    for (const gameId of Object.keys(this.achievements)) {
      grouped[gameId] = this.achievements[gameId].map(achievement => ({
        ...achievement,
        unlocked: unlocked.includes(achievement.id),
        gameId
      }));
    }
    
    return grouped;
  }

  /**
   * 记录成就解锁详情（包含时间）
   * @param {string} achievementId - 成就ID
   */
  recordUnlockDetail(achievementId) {
    const details = this.getUnlockDetails();
    if (!details[achievementId]) {
      details[achievementId] = {
        unlockTime: new Date().toISOString(),
        unlocked: true
      };
      try {
        const key = this._getUserKey(this.UNLOCKED_DETAILS_KEY_PREFIX);
        uni.setStorageSync(key, JSON.stringify(details));
      } catch (e) {
        console.error('保存解锁详情失败:', e);
      }
    }
  }

  /**
   * 获取成就解锁详情
   * @returns {object}
   */
  getUnlockDetails() {
    try {
      const key = this._getUserKey(this.UNLOCKED_DETAILS_KEY_PREFIX);
      const data = uni.getStorageSync(key);
      return data ? JSON.parse(data) : {};
    } catch (e) {
      return {};
    }
  }

  /**
   * 获取最近解锁的成就
   * @param {number} limit - 返回数量限制
   * @returns {array}
   */
  getRecentUnlockedAchievements(limit = 3) {
    const unlocked = this.getUnlockedAchievements();
    const details = this.getUnlockDetails();
    
    const recent = unlocked
      .map(id => {
        const achievement = this.getAchievementById(id);
        if (!achievement) return null;
        return {
          ...achievement,
          unlocked: true,
          unlockTime: details[id]?.unlockTime || ''
        };
      })
      .filter(Boolean)
      .sort((a, b) => new Date(b.unlockTime) - new Date(a.unlockTime))
      .slice(0, limit);
    
    return recent;
  }

  /**
   * 获取成就获取条件说明
   * @param {string} achievementId - 成就ID
   * @returns {string}
   */
  getAchievementCondition(achievementId) {
    const conditions = {
      // 俄罗斯方块
      tetris_first_win: '首次完成俄罗斯方块',
      tetris_hell_win: '在地狱难度完成俄罗斯方块',
      tetris_high_score: '俄罗斯方块得分超过10000',
      tetris_50_lines: '单局消除50行',
      
      // 开心消消乐
      elim_first_win: '首次完成开心消消乐',
      elim_hell_win: '在地狱难度完成开心消消乐',
      elim_combo: '达成10连击',
      elim_perfect: '单局获得5000分',
      
      // 记忆力游戏
      con_first_win: '首次完成记忆力游戏',
      con_hell_win: '在地狱难度完成记忆力游戏',
      con_speed: '60秒内完成游戏',
      con_perfect: '零错误完成游戏',
      
      // 答题游戏
      quiz_first_win: '首次完成答题游戏',
      quiz_hell_win: '在地狱难度完成答题游戏',
      quiz_all_correct: '全部题目答对',
      quiz_speed: '平均每题用时少于10秒',
      
      // 2048游戏
      '2048_first_win': '首次达成2048',
      '2048_hell_win': '达成8192',
      '2048_high_score': '得分超过50000',
      
      // 综合成就
      all_games: '完成所有游戏',
      all_hell: '在地狱难度完成所有游戏',
      total_score: '累计获得10000分',
      play_count: '累计游玩50次'
    };
    return conditions[achievementId] || '达成条件未知';
  }

  /**
   * 重置成就数据
   */
  resetAchievements() {
    this.setProgress({});
    this.setUnlockedAchievements([]);
    try {
      const key = this._getUserKey(this.UNLOCKED_DETAILS_KEY_PREFIX);
      uni.removeStorageSync(key);
    } catch (e) {
      console.error('清除解锁详情失败:', e);
    }
  }

  // ==================== 私有方法 ====================

  /**
   * 获取进度数据
   */
  getProgress() {
    try {
      const key = this._getUserKey(this.PROGRESS_KEY_PREFIX);
      const data = uni.getStorageSync(key);
      return data ? JSON.parse(data) : {};
    } catch (e) {
      return {};
    }
  }

  /**
   * 保存进度数据
   */
  setProgress(progress) {
    try {
      const key = this._getUserKey(this.PROGRESS_KEY_PREFIX);
      uni.setStorageSync(key, JSON.stringify(progress));
      return true;
    } catch (e) {
      console.error('保存进度失败:', e);
      return false;
    }
  }

  /**
   * 保存已解锁成就
   */
  setUnlockedAchievements(unlocked) {
    try {
      const key = this._getUserKey(this.UNLOCKED_KEY_PREFIX);
      uni.setStorageSync(key, JSON.stringify(unlocked));
      return true;
    } catch (e) {
      console.error('保存成就失败:', e);
      return false;
    }
  }
}

// 创建单例实例
export const achievementManager = new AchievementManager();

// 默认导出
export default achievementManager;