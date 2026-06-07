// 本地存储工具类
class StorageManager {
  constructor() {
    this.LEADERBOARD_KEY = 'game_leaderboard';
    this.USER_KEY = 'game_user';
  }

  // 获取排行榜数据
  getLeaderboard(difficulty = 'normal', gameId = null) {
    try {
      const data = uni.getStorageSync(this.LEADERBOARD_KEY);
      if (data) {
        const leaderboard = JSON.parse(data);
        let records = leaderboard[difficulty] || [];
        // 如果指定了游戏ID，则过滤对应游戏的记录
        if (gameId) {
          records = records.filter(r => r.gameId === gameId);
        }
        return records;
      }
    } catch (e) {
      console.error('读取排行榜失败:', e);
    }
    return [];
  }

  // 保存排行榜数据
  setLeaderboard(difficulty, data) {
    try {
      const existing = this.getAllLeaderboard();
      existing[difficulty] = data;
      uni.setStorageSync(this.LEADERBOARD_KEY, JSON.stringify(existing));
      return true;
    } catch (e) {
      console.error('保存排行榜失败:', e);
      return false;
    }
  }

  // 获取所有排行榜数据
  getAllLeaderboard() {
    try {
      const data = uni.getStorageSync(this.LEADERBOARD_KEY);
      return data ? JSON.parse(data) : { normal: [], hell: [] };
    } catch (e) {
      return { normal: [], hell: [] };
    }
  }

  // 添加新记录
  addRecord(difficulty, record) {
    const records = this.getLeaderboard(difficulty);
    const newRecord = {
      ...record,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      difficulty: difficulty === 'normal' ? '普通' : '地狱'
    };
    records.push(newRecord);
    // 按分数排序，取前50名
    records.sort((a, b) => b.score - a.score);
    const topRecords = records.slice(0, 50);
    this.setLeaderboard(difficulty, topRecords);
    return topRecords;
  }

  // 获取用户信息
  getUser() {
    try {
      const data = uni.getStorageSync(this.USER_KEY);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      return null;
    }
  }

  // 保存用户信息
  setUser(user) {
    try {
      uni.setStorageSync(this.USER_KEY, JSON.stringify(user));
      return true;
    } catch (e) {
      console.error('保存用户信息失败:', e);
      return false;
    }
  }

  // 清除所有数据
  clearAll() {
    try {
      uni.removeStorageSync(this.LEADERBOARD_KEY);
      uni.removeStorageSync(this.USER_KEY);
      return true;
    } catch (e) {
      return false;
    }
  }
}

export const storageManager = new StorageManager();

// Mock初始数据
export const initMockData = () => {
  const storage = new StorageManager();
  const existing = storage.getAllLeaderboard();
  
  // 如果已有数据则不初始化
  if (existing.normal.length > 0) return;

  const mockNormalData = [
    { name: '玩家A', score: 9850, clearTime: 60, clearCount: 10, noDamageClear: true, totalClear: 20, gameId: 'tetris', isWin: true },
    { name: '玩家B', score: 8720, clearTime: 75, clearCount: 8, noDamageClear: true, totalClear: 18, gameId: 'tetris', isWin: true },
    { name: '玩家C', score: 7650, clearTime: 90, clearCount: 6, noDamageClear: false, totalClear: 15, gameId: 'tetris', isWin: true },
    { name: '玩家D', score: 6580, clearTime: 105, clearCount: 5, noDamageClear: false, totalClear: 12, gameId: 'game2048', isWin: true },
    { name: '玩家E', score: 5420, clearTime: 120, clearCount: 4, noDamageClear: false, totalClear: 10, gameId: 'game2048', isWin: true }
  ];

  const mockHellData = [
    { name: '地狱王者', score: 15200, clearTime: 120, clearCount: 5, noDamageClear: true, totalClear: 10, gameId: 'tetris', isWin: true },
    { name: '地狱宗师', score: 12800, clearTime: 150, clearCount: 4, noDamageClear: false, totalClear: 8, gameId: 'tetris', isWin: true },
    { name: '地狱大师', score: 10500, clearTime: 180, clearCount: 3, noDamageClear: false, totalClear: 6, gameId: 'game2048', isWin: true },
    { name: '地狱精英', score: 8200, clearTime: 210, clearCount: 2, noDamageClear: false, totalClear: 4, gameId: 'game2048', isWin: true },
    { name: '挑战者', score: 6100, clearTime: 240, clearCount: 1, noDamageClear: false, totalClear: 2, gameId: 'concentration', isWin: true }
  ];

  const now = new Date().toISOString();
  
  storage.setLeaderboard('normal', mockNormalData.map((item, index) => ({
    ...item,
    id: `normal_${index}_${Date.now()}`,
    createdAt: now,
    difficulty: '普通'
  })));

  storage.setLeaderboard('hell', mockHellData.map((item, index) => ({
    ...item,
    id: `hell_${index}_${Date.now()}`,
    createdAt: now,
    difficulty: '地狱'
  })));
};