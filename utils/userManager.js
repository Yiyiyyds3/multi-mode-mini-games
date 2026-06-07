/**
 * 用户管理模块
 * 支持游客登录、用户注册、登录功能
 * 为后续完整的用户系统预留接口
 */

class UserManager {
  constructor() {
    // 存储键名
    this.USER_INFO_KEY = 'game_user_info';
    this.GUEST_PREFIX = 'guest_';
    this.REGISTERED_USERS_KEY = 'registered_users';
    
    // 当前用户
    this.currentUser = null;
    
    // 初始化
    this.init();
  }

  /**
   * 初始化用户状态
   */
  init() {
    const savedUser = this._getSavedUser();
    if (savedUser) {
      this.currentUser = savedUser;
      // 异步绑定成就系统，不阻塞初始化
      this._bindToAchievementManager();
    } else {
      // 如果没有保存的用户，自动创建游客账号
      this.createGuestUser();
    }
  }

  /**
   * 获取保存的用户信息
   */
  _getSavedUser() {
    try {
      const data = uni.getStorageSync(this.USER_INFO_KEY);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      console.error('读取用户信息失败:', e);
      return null;
    }
  }

  /**
   * 保存用户信息
   */
  _saveUser(user) {
    try {
      uni.setStorageSync(this.USER_INFO_KEY, JSON.stringify(user));
      return true;
    } catch (e) {
      console.error('保存用户信息失败:', e);
      return false;
    }
  }

  /**
   * 获取注册用户列表
   */
  _getRegisteredUsers() {
    try {
      const data = uni.getStorageSync(this.REGISTERED_USERS_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('读取注册用户列表失败:', e);
      return [];
    }
  }

  /**
   * 保存注册用户列表
   */
  _saveRegisteredUsers(users) {
    try {
      uni.setStorageSync(this.REGISTERED_USERS_KEY, JSON.stringify(users));
      return true;
    } catch (e) {
      console.error('保存注册用户列表失败:', e);
      return false;
    }
  }

  /**
   * 创建游客账号
   * 自动生成唯一游客ID
   */
  createGuestUser() {
    const guestId = this.GUEST_PREFIX + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    
    this.currentUser = {
      id: guestId,
      nickname: '游客_' + guestId.substr(-6),
      avatar: null,
      isGuest: true,
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
      totalScore: 0,
      winCount: 0,
      playCount: 0
    };
    
    this._saveUser(this.currentUser);
    console.log('创建游客账号:', this.currentUser);
    
    // 异步绑定成就系统
    this._bindToAchievementManager();
    
    return this.currentUser;
  }

  /**
   * 获取当前用户
   */
  getCurrentUser() {
    return this.currentUser;
  }

  /**
   * 判断是否为游客
   */
  isGuest() {
    return this.currentUser?.isGuest || false;
  }

  /**
   * 用户注册（预留接口）
   * @param {object} userData - 用户注册数据
   */
  async register(userData) {
    // 先检查用户名是否已存在
    const registeredUsers = this._getRegisteredUsers();
    if (registeredUsers.some(u => u.username === userData.username)) {
      return { success: false, message: '用户名已存在' };
    }
    
    const newUser = {
      id: 'user_' + Date.now(),
      username: userData.username,
      password: userData.password,
      nickname: userData.nickname || userData.username,
      avatar: null,
      isGuest: false,
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
      totalScore: 0,
      winCount: 0,
      playCount: 0
    };
    
    // 保存到注册用户列表
    registeredUsers.push(newUser);
    this._saveRegisteredUsers(registeredUsers);
    
    this.currentUser = newUser;
    this._saveUser(newUser);
    this._bindToAchievementManager();
    
    return { success: true, user: newUser, message: '注册成功' };
  }

  /**
   * 用户登录（预留接口）
   * @param {object} loginData - 登录数据
   */
  async login(loginData) {
    const registeredUsers = this._getRegisteredUsers();
    
    // 查找匹配的用户
    const user = registeredUsers.find(u => 
      u.username === loginData.username && u.password === loginData.password
    );
    
    if (!user) {
      return { success: false, message: '用户名或密码错误' };
    }
    
    // 更新登录时间
    user.lastLoginAt = new Date().toISOString();
    
    // 保存更新
    this._saveRegisteredUsers(registeredUsers);
    
    this.currentUser = user;
    this._saveUser(user);
    this._bindToAchievementManager();
    
    return { success: true, user: user, message: '登录成功' };
  }

  /**
   * 游客升级为正式用户（预留接口）
   * @param {object} userData - 用户数据
   */
  async upgradeFromGuest(userData) {
    if (!this.isGuest()) {
      return { success: false, message: '当前不是游客账号' };
    }
    
    // 检查用户名是否已存在
    const registeredUsers = this._getRegisteredUsers();
    if (registeredUsers.some(u => u.username === userData.username)) {
      return { success: false, message: '用户名已存在' };
    }
    
    const upgradedUser = {
      ...this.currentUser,
      id: 'user_' + Date.now(),
      username: userData.username,
      password: userData.password,
      nickname: userData.nickname || userData.username,
      isGuest: false,
      lastLoginAt: new Date().toISOString()
    };
    
    // 保存到注册用户列表
    registeredUsers.push(upgradedUser);
    this._saveRegisteredUsers(registeredUsers);
    
    this.currentUser = upgradedUser;
    this._saveUser(upgradedUser);
    
    return { success: true, user: upgradedUser, message: '升级成功' };
  }

  /**
   * 更新用户信息
   */
  updateUserInfo(info) {
    if (!this.currentUser) return false;
    
    this.currentUser = { ...this.currentUser, ...info };
    
    // 如果是正式用户，同步更新注册列表中的数据
    if (!this.currentUser.isGuest) {
      const registeredUsers = this._getRegisteredUsers();
      const index = registeredUsers.findIndex(u => u.id === this.currentUser.id);
      if (index !== -1) {
        registeredUsers[index] = this.currentUser;
        this._saveRegisteredUsers(registeredUsers);
      }
    }
    
    return this._saveUser(this.currentUser);
  }

  /**
   * 更新用户统计数据
   */
  updateStats(stats) {
    if (!this.currentUser) return false;
    
    if (stats.score !== undefined) {
      this.currentUser.totalScore = (this.currentUser.totalScore || 0) + stats.score;
    }
    if (stats.isWin) {
      this.currentUser.winCount = (this.currentUser.winCount || 0) + 1;
    }
    if (stats.isPlay) {
      this.currentUser.playCount = (this.currentUser.playCount || 0) + 1;
    }
    
    // 如果是正式用户，同步更新注册列表中的数据
    if (!this.currentUser.isGuest) {
      const registeredUsers = this._getRegisteredUsers();
      const index = registeredUsers.findIndex(u => u.id === this.currentUser.id);
      if (index !== -1) {
        registeredUsers[index] = this.currentUser;
        this._saveRegisteredUsers(registeredUsers);
      }
    }
    
    return this._saveUser(this.currentUser);
  }

  /**
   * 退出登录（返回游客状态）
   */
  logout() {
    this.createGuestUser();
  }

  /**
   * 绑定到成就系统
   * 使用 ES6 动态 import 替代 require，兼容 H5 环境
   */
  async _bindToAchievementManager() {
    try {
      // 使用 ES6 动态 import，兼容 H5 环境
      const module = await import('./achievementManager.js');
      const achievementManager = module.default;
      if (achievementManager && this.currentUser) {
        achievementManager.bindUser(this.currentUser.id);
        console.log('成就系统绑定成功:', this.currentUser.id);
      }
    } catch (e) {
      console.warn('绑定成就系统失败:', e);
    }
  }

  /**
   * 获取用户统计数据
   */
  getUserStats() {
    return {
      totalScore: this.currentUser?.totalScore || 0,
      winCount: this.currentUser?.winCount || 0,
      playCount: this.currentUser?.playCount || 0
    };
  }
}

// 创建单例实例
const userManager = new UserManager();

export default userManager;
export { UserManager };