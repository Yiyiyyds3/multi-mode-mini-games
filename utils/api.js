import { storageManager, initMockData } from './storage';

// 初始化Mock数据（只在首次运行时执行）
const initData = () => {
  try {
    const data = uni.getStorageSync('game_leaderboard');
    if (!data) {
      initMockData();
    }
  } catch (e) {
    console.error('初始化数据失败:', e);
  }
};

// 页面加载时自动初始化
initData();

// 获取排行榜数据
export const getLeaderboardData = (difficulty) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const data = storageManager.getLeaderboard(difficulty);
      resolve(data);
    }, 100);
  });
};

// 添加新的排行榜记录
export const addLeaderboardRecord = (difficulty, record) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const updated = storageManager.addRecord(difficulty, record);
      resolve(updated);
    }, 100);
  });
};

// 获取所有排行榜数据
export const getAllLeaderboardData = () => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const data = storageManager.getAllLeaderboard();
      resolve(data);
    }, 100);
  });
};

// 获取用户信息
export const getUserInfo = () => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const user = storageManager.getUser();
      resolve(user);
    }, 50);
  });
};

// 保存用户信息
export const saveUserInfo = (user) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const success = storageManager.setUser(user);
      resolve(success);
    }, 50);
  });
};