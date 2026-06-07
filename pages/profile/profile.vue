<template>
  <view class="profile-container">
    <!-- 用户信息区域 -->
    <view class="user-card">
      <view class="avatar-wrapper">
        <view class="avatar" :style="{ backgroundColor: avatarColor }">
          {{ userInfo.nickname?.charAt(0) || '?' }}
        </view>
        <view class="edit-icon" @click="editNickname">编辑</view>
      </view>
      <view class="user-info">
        <text class="nickname">{{ userInfo.nickname || '游客' }}</text>
        <text class="level">Lv.{{ userLevel }}</text>
      </view>
      <view class="user-stats">
        <view class="stat-item">
          <text class="stat-value">{{ totalScore }}</text>
          <text class="stat-label">总分数</text>
        </view>
        <view class="stat-item">
          <text class="stat-value">{{ gameCount }}</text>
          <text class="stat-label">游戏次数</text>
        </view>
        <view class="stat-item">
          <text class="stat-value">{{ winCount }}</text>
          <text class="stat-label">获胜次数</text>
        </view>
      </view>
	  <view v-if="isGuest" class="login-prompt">
	    <button class="btn-login" @click="goToLogin">登录/注册</button>
	    <text class="guest-tip">当前为游客身份，登录后可保存进度</text>
	  </view>
    </view>

    <!-- 成就展示区域 -->
    <view class="section">
      <view class="section-header">
        <text class="section-title">🏆 成就</text>
        <text class="section-more" @click="viewAllAchievements">
          查看全部 ›
        </text>
      </view>
      <view class="achievement-grid">
        <view 
          class="achievement-item" 
          v-for="achievement in recentAchievements" 
          :key="achievement.id"
          :class="{ unlocked: achievement.unlocked }"
          @click="showAchievementDetail(achievement)"
        >
          <view class="achievement-icon">
            {{ achievement.icon }}
          </view>
          <text class="achievement-name">{{ achievement.name }}</text>
          <text class="achievement-time">{{ formatUnlockTime(achievement.unlockTime) }}</text>
        </view>
        <view v-if="recentAchievements.length === 0" class="no-achievement">
          <text class="no-achievement-icon">🎁</text>
          <text class="no-achievement-text">还没有获得成就</text>
        </view>
      </view>
      <view class="achievement-summary">
        <text class="achievement-points">成就积分: {{ achievementStats.totalPoints }}</text>
        <text class="achievement-count">
          已解锁 {{ achievementStats.unlockedCount }}/{{ achievementStats.totalCount }}
        </text>
      </view>
    </view>

    <!-- 游戏记录 -->
    <view class="section">
      <view class="section-header">
        <text class="section-title">游戏记录</text>
        <text class="section-more" @click="viewAllRecords">查看全部</text>
      </view>
      <view class="game-history">
        <view class="history-item" v-for="record in recentRecords" :key="record.id">
          <view class="game-icon" :style="{ backgroundColor: getGameColor(record.game) }">
            {{ getGameIcon(record.game) }}
          </view>
          <view class="history-info">
            <text class="game-name">{{ getGameName(record.game) }}</text>
            <text class="game-desc">{{ record.difficulty }}模式 · {{ formatTime(record.time) }}</text>
          </view>
          <view class="history-score">
            <text class="score-value">{{ record.score }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 设置菜单 -->
    <view class="section">
      <view class="menu-list">
        <view class="menu-item" @click="goToSettings">
          <view class="menu-icon">⚙️</view>
          <text class="menu-text">设置</text>
          <text class="menu-arrow">›</text>
        </view>
        <view class="menu-item" @click="goToHelp">
          <view class="menu-icon">❓</view>
          <text class="menu-text">帮助与反馈</text>
          <text class="menu-arrow">›</text>
        </view>
        <view class="menu-item" @click="clearData">
          <view class="menu-icon">🗑️</view>
          <text class="menu-text">清除数据</text>
          <text class="menu-arrow">›</text>
        </view>
        <view v-if="!isGuest" class="menu-item logout-item" @click="logout">
          <view class="menu-icon">🚪</view>
          <text class="menu-text">退出登录</text>
          <text class="menu-arrow">›</text>
        </view>
      </view>
    </view>

    <!-- 编辑昵称弹窗 -->
    <view class="modal" v-if="showEditModal" @click="closeModal">
      <view class="modal-content" @click.stop>
        <text class="modal-title">修改昵称</text>
        <input class="modal-input" v-model="newNickname" placeholder="请输入昵称" maxlength="10" />
        <view class="modal-buttons">
          <view class="btn-cancel" @click="closeModal">取消</view>
          <view class="btn-confirm" @click="saveNickname">确认</view>
        </view>
      </view>
    </view>

    <!-- 成就详情弹窗 -->
    <view class="modal" v-if="showAchievementModal" @click="closeAchievementModal">
      <view class="modal-content achievement-modal" @click.stop>
        <view class="achievement-detail-header">
          <view class="detail-icon">
            {{ selectedAchievement?.icon }}
          </view>
        </view>
        <text class="detail-name">{{ selectedAchievement?.name }}</text>
        <text class="detail-desc">{{ selectedAchievement?.description }}</text>
        <view class="detail-condition">
          <text class="condition-label">获取条件</text>
          <text class="condition-value">{{ getAchievementCondition(selectedAchievement?.id) }}</text>
        </view>
        <view class="detail-points">
          <text class="points-label">积分奖励</text>
          <text class="points-value">+{{ selectedAchievement?.points }}</text>
        </view>
        <view class="btn-close" @click="closeAchievementModal">关闭</view>
      </view>
    </view>
  </view>
</template>

<script>
import userManager from '@/utils/userManager.js';
import { achievementManager } from '@/utils/achievementManager';

export default {
  data() {
    return {
      userInfo: {},
      userLevel: 1,
      totalScore: 0,
      gameCount: 0,
      winCount: 0,
      recentRecords: [],
      showEditModal: false,
      showAchievementModal: false,
      newNickname: '',
      avatarColor: '#4CAF50',
      achievementStats: {
        totalCount: 0,
        unlockedCount: 0,
        lockedCount: 0,
        totalPoints: 0,
        unlockedAchievements: []
      },
      recentAchievements: [],
      selectedAchievement: null,
      isGuest: false
    };
  },
  onLoad() {
    this.loadUserInfo();
    this.loadGameStats();
    this.loadRecentRecords();
    this.loadAchievements();
  },
  onShow() {
    this.loadUserInfo();
    this.loadGameStats();
    this.loadAchievements();
  },
  methods: {
    async loadUserInfo() {
      const user = await userManager.getCurrentUser();
      this.userInfo = user || { nickname: '游客' };
      this.isGuest = userManager.isGuest();
      this.avatarColor = this.getAvatarColor(this.userInfo.nickname || '游客');
    },
	goToLogin() {
	  uni.navigateTo({ url: '/pages/login/login' });
	},
    loadGameStats() {
      // 从achievementManager获取统计数据，与records页面保持一致
      const allProgress = achievementManager.getAllProgress();
      let totalScore = 0;
      let gameCount = 0;
      let winCount = 0;

      for (const gameId of Object.keys(allProgress)) {
        const gameProgress = allProgress[gameId];
        gameCount += gameProgress.playCount || 0;
        winCount += (gameProgress.wins || 0) + (gameProgress.hellWins || 0);
        totalScore += gameProgress.totalScore || 0;
      }

      this.totalScore = totalScore;
      this.gameCount = gameCount;
      this.winCount = winCount;
      this.userLevel = Math.floor(this.totalScore / 1000) + 1;
    },
    loadRecentRecords() {
      const records = uni.getStorageSync('game_records') || [];
      this.recentRecords = records.slice(0, 5);
    },
    loadAchievements() {
      this.achievementStats = achievementManager.getAchievementStats();
      this.recentAchievements = achievementManager.getRecentUnlockedAchievements(3);
    },
    showAchievementDetail(achievement) {
      this.selectedAchievement = achievement;
      this.showAchievementModal = true;
    },
    closeAchievementModal() {
      this.showAchievementModal = false;
      this.selectedAchievement = null;
    },
    viewAllAchievements() {
      uni.navigateTo({
        url: '/pages/achievements/achievements'
      });
    },
    getAchievementCondition(achievementId) {
      return achievementManager.getAchievementCondition(achievementId);
    },
    formatUnlockTime(unlockTime) {
      if (!unlockTime) return '';
      const date = new Date(unlockTime);
      const month = date.getMonth() + 1;
      const day = date.getDate();
      const hour = date.getHours().toString().padStart(2, '0');
      const minute = date.getMinutes().toString().padStart(2, '0');
      return `${month}月${day}日 ${hour}:${minute}`;
    },
    getAvatarColor(name) {
      const colors = ['#4CAF50', '#2196F3', '#FF9800', '#F44336', '#9C27B0', '#00BCD4'];
      let hash = 0;
      for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
      }
      return colors[Math.abs(hash) % colors.length];
    },
    getGameName(game) {
      const names = {
        tetris: '俄罗斯方块',
        concentration: '记忆力',
        quiz: '答题',
        game2048: '2048',
        'happy-elimination': '开心消消乐'
      };
      return names[game] || game;
    },
    getGameIcon(game) {
      const icons = {
        tetris: '🧱',
        concentration: '🧠',
        quiz: '📝',
        game2048: '🔢',
        'happy-elimination': '💎'
      };
      return icons[game] || '🎮';
    },
    getGameColor(game) {
      const colors = {
        tetris: '#2196F3',
        concentration: '#9C27B0',
        quiz: '#FF9800',
        game2048: '#4CAF50',
        'happy-elimination': '#F44336'
      };
      return colors[game] || '#666';
    },
    formatTime(seconds) {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    },
    editNickname() {
      this.newNickname = this.userInfo.nickname || '';
      this.showEditModal = true;
    },
    closeModal() {
      this.showEditModal = false;
    },
    async saveNickname() {
  if (!this.newNickname.trim()) {
    uni.showToast({ title: '请输入昵称', icon: 'none' });
    return;
  }
  this.userInfo.nickname = this.newNickname.trim();
  // 将 updateUser 改为 updateUserInfo
  await userManager.updateUserInfo({ nickname: this.newNickname.trim() });
  this.avatarColor = this.getAvatarColor(this.userInfo.nickname);
  this.showEditModal = false;
  uni.showToast({ title: '修改成功', icon: 'success' });
},
viewAllRecords() {
  uni.navigateTo({
    url: '/pages/records/records'
  });
},
    goToSettings() {
      uni.showToast({ title: '设置功能开发中', icon: 'none' });
    },
    goToHelp() {
      uni.showToast({ title: '帮助与反馈', icon: 'none' });
    },
    clearData() {
      uni.showModal({
        title: '确认清除',
        content: '清除后所有数据将无法恢复，确定要清除吗？',
        success: (res) => {
          if (res.confirm) {
            uni.removeStorageSync('game_stats');
            uni.removeStorageSync('game_records');
            achievementManager.resetAchievements();
            this.totalScore = 0;
            this.gameCount = 0;
            this.winCount = 0;
            this.userLevel = 1;
            this.recentRecords = [];
            this.loadAchievements();
            uni.showToast({ title: '清除成功', icon: 'success' });
          }
        }
      });
    },
    logout() {
      uni.showModal({
        title: '确认退出',
        content: '退出后将切换为游客身份，确定要退出吗？',
        success: (res) => {
          if (res.confirm) {
            userManager.logout();
            this.loadUserInfo();
            this.loadAchievements();
            uni.showToast({ title: '已退出登录', icon: 'success' });
          }
        }
      });
    }
  }
};
</script>

<style scoped>
.profile-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20rpx;
  padding-bottom: 100rpx;
}
.login-prompt {
  margin-top: 20rpx;
  text-align: center;
}
.btn-login {
  background: #007AFF;
  color: white;
  padding: 15rpx 40rpx;
  border-radius: 40rpx;
  font-size: 28rpx;
  border: none;
}
.guest-tip {
  display: block;
  font-size: 24rpx;
  color: rgba(255, 255, 255, 0.7);
  margin-top: 10rpx;
}
.user-card {
  background: white;
  border-radius: 20rpx;
  padding: 40rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 10rpx 30rpx rgba(0, 0, 0, 0.1);
}
.avatar-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 20rpx;
}
.avatar {
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 48rpx;
  font-weight: bold;
}
.edit-icon {
  margin-left: 20rpx;
  font-size: 26rpx;
  color: #007AFF;
}
.user-info {
  text-align: center;
  margin-bottom: 30rpx;
}
.nickname {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
  display: block;
}
.level {
  font-size: 24rpx;
  color: #999;
}
.user-stats {
  display: flex;
  justify-content: space-around;
  padding-top: 20rpx;
  border-top: 1rpx solid #eee;
}
.stat-item {
  text-align: center;
}
.stat-value {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
  display: block;
}
.stat-label {
  font-size: 22rpx;
  color: #999;
}
.section {
  background: white;
  border-radius: 20rpx;
  padding: 30rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 10rpx 30rpx rgba(0, 0, 0, 0.1);
}
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20rpx;
}
.section-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
}
.section-more {
  font-size: 26rpx;
  color: #007AFF;
}
.achievement-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
}
.achievement-item {
  width: calc(33.33% - 14rpx);
  background: #f8f9fa;
  border-radius: 16rpx;
  padding: 20rpx;
  text-align: center;
  opacity: 0.6;
}
.achievement-item.unlocked {
  opacity: 1;
  background: linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%);
}
.achievement-icon {
  font-size: 48rpx;
  margin-bottom: 10rpx;
}
.achievement-name {
  font-size: 24rpx;
  color: #333;
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.achievement-time {
  font-size: 20rpx;
  color: #999;
  display: block;
  margin-top: 5rpx;
}
.no-achievement {
  width: 100%;
  text-align: center;
  padding: 40rpx;
}
.no-achievement-icon {
  font-size: 64rpx;
  display: block;
  margin-bottom: 10rpx;
}
.no-achievement-text {
  font-size: 26rpx;
  color: #999;
}
.achievement-summary {
  display: flex;
  justify-content: space-between;
  margin-top: 20rpx;
  padding-top: 20rpx;
  border-top: 1rpx solid #eee;
}
.achievement-points {
  font-size: 26rpx;
  color: #FF9800;
  font-weight: bold;
}
.achievement-count {
  font-size: 26rpx;
  color: #999;
}
.game-history {
  display: flex;
  flex-direction: column;
  gap: 15rpx;
}
.history-item {
  display: flex;
  align-items: center;
  padding: 20rpx;
  background: #f8f9fa;
  border-radius: 12rpx;
}
.game-icon {
  width: 60rpx;
  height: 60rpx;
  border-radius: 12rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28rpx;
  margin-right: 20rpx;
}
.history-info {
  flex: 1;
}
.game-name {
  font-size: 28rpx;
  color: #333;
  display: block;
}
.game-desc {
  font-size: 22rpx;
  color: #999;
  display: block;
  margin-top: 5rpx;
}
.history-score {
  text-align: right;
}
.score-value {
  font-size: 32rpx;
  font-weight: bold;
  color: #FF9800;
}
.menu-list {
  display: flex;
  flex-direction: column;
}
.menu-item {
  display: flex;
  align-items: center;
  padding: 30rpx 0;
  border-bottom: 1rpx solid #eee;
}
.menu-item:last-child {
  border-bottom: none;
}
.menu-item.logout-item {
  background: rgba(244, 67, 54, 0.1);
  margin-top: 10rpx;
  padding: 25rpx 20rpx;
  border-radius: 12rpx;
}
.menu-item.logout-item .menu-text {
  color: #F44336;
}
.menu-icon {
  font-size: 36rpx;
  margin-right: 20rpx;
}
.menu-text {
  flex: 1;
  font-size: 30rpx;
  color: #333;
}
.menu-arrow {
  font-size: 32rpx;
  color: #ccc;
}
.modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}
.modal-content {
  background: white;
  width: 600rpx;
  border-radius: 20rpx;
  padding: 40rpx;
}
.modal-title {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
  text-align: center;
  display: block;
  margin-bottom: 30rpx;
}
.modal-input {
  width: 100%;
  height: 80rpx;
  border: 2rpx solid #eee;
  border-radius: 10rpx;
  padding: 0 20rpx;
  font-size: 30rpx;
  box-sizing: border-box;
}
.modal-buttons {
  display: flex;
  margin-top: 30rpx;
}
.btn-cancel,
.btn-confirm {
  flex: 1;
  height: 80rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 10rpx;
  font-size: 30rpx;
}
.btn-cancel {
  background: #f5f5f5;
  color: #666;
  margin-right: 20rpx;
}
.btn-confirm {
  background: #007AFF;
  color: white;
}
.achievement-modal {
  text-align: center;
}
.achievement-detail-header {
  margin-bottom: 20rpx;
}
.detail-icon {
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #FFD700 0%, #FFA500 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 64rpx;
  margin: 0 auto;
}
.detail-name {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
  display: block;
  margin-bottom: 10rpx;
}
.detail-desc {
  font-size: 28rpx;
  color: #666;
  display: block;
  margin-bottom: 20rpx;
}
.detail-condition,
.detail-points {
  display: flex;
  justify-content: space-between;
  padding: 15rpx 20rpx;
  background: #f8f9fa;
  border-radius: 10rpx;
  margin-bottom: 10rpx;
}
.condition-label,
.points-label {
  font-size: 26rpx;
  color: #999;
}
.condition-value {
  font-size: 26rpx;
  color: #333;
}
.points-value {
  font-size: 26rpx;
  color: #FF9800;
  font-weight: bold;
}
.btn-close {
  margin-top: 30rpx;
  height: 80rpx;
  background: #007AFF;
  color: white;
  border-radius: 10rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 30rpx;
}
</style>