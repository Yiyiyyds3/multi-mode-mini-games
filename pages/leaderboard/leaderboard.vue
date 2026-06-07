<template>
  <view class="container">
    <!-- 页面标题 -->
    <view class="page-header">
      <text class="page-title">🏆 排行榜</text>
    </view>

    <!-- 游戏分类标签 -->
    <scroll-view class="game-tabs" scroll-x>
      <view class="tabs-inner">
        <view 
          class="tab-item" 
          :class="{ active: currentGame === 'all' }"
          @click="switchGame('all')"
        >
          🎮 全部
        </view>
        <view 
          v-for="game in gameList" 
          :key="game.id"
          class="tab-item" 
          :class="{ active: currentGame === game.id }"
          @click="switchGame(game.id)"
        >
          {{ game.icon }} {{ game.name }}
        </view>
      </view>
    </scroll-view>

    <!-- 难度选择 -->
    <view class="difficulty-tabs">
      <view 
        class="diff-item" 
        :class="{ active: currentDifficulty === 'normal' }"
        @click="switchDifficulty('normal')"
      >
        普通模式
      </view>
      <view 
        class="diff-item" 
        :class="{ active: currentDifficulty === 'hell' }"
        @click="switchDifficulty('hell')"
      >
        地狱模式
      </view>
    </view>

    <!-- 排行榜列表 -->
    <scroll-view 
      class="leaderboard-scroll" 
      scroll-y 
      :refresher-enabled="true" 
      :refresher-triggered="isRefreshing" 
      @refresherrefresh="onRefresh"
    >
      <view class="leaderboard-list">
      <view 
        v-for="(item, index) in leaderboardData" 
        :key="item.id"
        class="leaderboard-item"
        :class="{ 'top-three': index < 3 }"
        @click="showPlayerDetail(item)"
      >
        <!-- 排名 -->
        <view class="rank-wrapper">
          <view class="rank" :class="getRankClass(index)">
            <text v-if="index < 3">
              {{ index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉' }}
            </text>
            <text v-else>{{ index + 1 }}</text>
          </view>
        </view>

        <!-- 玩家信息 -->
        <view class="player-info">
          <view class="avatar">
            <text>{{ getAvatar(item.name) }}</text>
          </view>
          <view class="player-detail">
            <text class="player-name">{{ item.name }}</text>
            <text class="player-game">{{ getGameName(item.gameId) }}</text>
          </view>
        </view>

        <!-- 分数信息 -->
        <view class="score-info">
          <text class="score">{{ item.score }}</text>
          <text class="result" :class="item.isWin ? 'win' : ''">
            {{ item.isWin ? '胜利' : '失败' }}
          </text>
        </view>
      </view>

      <!-- 空状态 -->
      <view v-if="leaderboardData.length === 0" class="empty-state">
        <text class="empty-icon">🎯</text>
        <text class="empty-text">暂无排行榜数据</text>
        <text class="empty-hint">快去游戏创造记录吧！</text>
      </view>
      </view>
    </scroll-view>

    <!-- 玩家详情弹窗 -->
    <view v-if="showDetail" class="detail-modal" @click="closeDetail">
      <view class="detail-content" @click.stop>
        <view class="detail-header">
          <text class="detail-title">👤 玩家详情</text>
          <view class="close-btn" @click="closeDetail">✕</view>
        </view>
        <view class="detail-body">
          <view class="detail-avatar">
            <text>{{ getAvatar(selectedPlayer.name) }}</text>
          </view>
          <text class="detail-name">{{ selectedPlayer.name }}</text>
          <view class="detail-stats">
            <view class="stat-item">
              <text class="stat-icon">🏆</text>
              <text class="stat-label">总得分</text>
              <text class="stat-value">{{ selectedPlayer.score }}</text>
            </view>
            <view class="stat-item">
              <text class="stat-icon">🎮</text>
              <text class="stat-label">游戏</text>
              <text class="stat-value">{{ getGameName(selectedPlayer.gameId) }}</text>
            </view>
            <view class="stat-item">
              <text class="stat-icon">✅</text>
              <text class="stat-label">累计通关</text>
              <text class="stat-value">{{ selectedPlayer.totalClear || 0 }} 次</text>
            </view>
            <view class="stat-item">
              <text class="stat-icon">⭐</text>
              <text class="stat-label">通关次数</text>
              <text class="stat-value">{{ selectedPlayer.clearCount || 0 }} 次</text>
            </view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { getLeaderboardData } from '@/utils/api';
import userManager from '@/utils/userManager';

export default {
  data() {
    return {
      currentGame: 'all',
      currentDifficulty: 'normal',
      leaderboardData: [],
      isRefreshing: false,
      showDetail: false,
      selectedPlayer: {},
      gameList: [
        { id: 'tetris', name: '俄罗斯方块', icon: '🧱' },
        { id: 'concentration', name: '记忆力', icon: '🧠' },
        { id: 'quiz', name: '答题', icon: '📝' },
        { id: 'game2048', name: '2048', icon: '🔢' },
        { id: 'happy-elimination', name: '消消乐', icon: '💎' }
      ]
    };
  },
  onLoad() {
    this.loadLeaderboard();
  },
  onShow() {
    this.loadLeaderboard();
  },
  onPullDownRefresh() {
    this.onRefresh();
  },
  methods: {
    onRefresh() {
      this.isRefreshing = true;
      this.loadLeaderboard().then(() => {
        this.isRefreshing = false;
        uni.stopPullDownRefresh();
      }).catch(() => {
        this.isRefreshing = false;
        uni.stopPullDownRefresh();
      });
    },
    async switchGame(gameId) {
      this.currentGame = gameId;
      await this.loadLeaderboard();
    },
    async switchDifficulty(difficulty) {
      this.currentDifficulty = difficulty;
      await this.loadLeaderboard();
    },
    async loadLeaderboard() {
      try {
        const allData = await getLeaderboardData(this.currentDifficulty);
        
        // 如果选择了特定游戏，则过滤
        let filteredData = allData;
        if (this.currentGame !== 'all') {
          filteredData = allData.filter(item => item.gameId === this.currentGame);
        }
        
        // 按分数降序排序
        filteredData.sort((a, b) => b.score - a.score);
        
        this.leaderboardData = filteredData;
      } catch (error) {
        console.error('获取排行榜数据失败:', error);
      }
    },
    getRankClass(index) {
      switch (index) {
        case 0: return 'gold';
        case 1: return 'silver';
        case 2: return 'bronze';
        default: return '';
      }
    },
    getAvatar(name) {
      const icons = ['👨', '👩', '👴', '👵', '🧑', '👨‍💼', '👩‍💼', '🧒'];
      const index = name.charCodeAt(0) % icons.length;
      return icons[index];
    },
    getGameName(gameId) {
      const names = {
        tetris: '俄罗斯方块',
        concentration: '记忆力',
        quiz: '答题',
        game2048: '2048',
        'happy-elimination': '消消乐'
      };
      return names[gameId] || gameId;
    },
    showPlayerDetail(player) {
      this.selectedPlayer = player;
      this.showDetail = true;
    },
    closeDetail() {
      this.showDetail = false;
      this.selectedPlayer = {};
    }
  }
};
</script>

<style scoped>
.container {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20rpx;
}

.page-header {
  text-align: center;
  padding: 40rpx 0;
}

.page-title {
  font-size: 48rpx;
  font-weight: bold;
  color: #fff;
}

.game-tabs {
  white-space: nowrap;
  margin-bottom: 20rpx;
}

.tabs-inner {
  display: inline-flex;
  gap: 15rpx;
  padding: 10rpx;
}

.tab-item {
  padding: 15rpx 30rpx;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 30rpx;
  color: #fff;
  font-size: 28rpx;
}

.tab-item.active {
  background: rgba(255, 255, 255, 0.9);
  color: #667eea;
}

.difficulty-tabs {
  display: flex;
  gap: 20rpx;
  margin-bottom: 30rpx;
}

.diff-item {
  flex: 1;
  text-align: center;
  padding: 20rpx;
  background: rgba(255, 255, 255, 0.15);
  border-radius: 15rpx;
  color: #fff;
  font-size: 30rpx;
}

.diff-item.active {
  background: rgba(255, 255, 255, 0.3);
  border: 2rpx solid rgba(255, 255, 255, 0.5);
}

.leaderboard-list {
  padding-bottom: 40rpx;
}

.leaderboard-item {
  display: flex;
  align-items: center;
  background: #fff;
  border-radius: 20rpx;
  padding: 25rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.1);
}

.leaderboard-item.top-three {
  border: 3rpx solid #ffd700;
}

.rank-wrapper {
  width: 80rpx;
  display: flex;
  justify-content: center;
}

.rank {
  width: 60rpx;
  height: 60rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f5f5;
  border-radius: 50%;
  font-size: 28rpx;
  font-weight: bold;
  color: #666;
}

.rank.gold {
  background: linear-gradient(135deg, #ffd700, #ffb700);
  color: #fff;
}

.rank.silver {
  background: linear-gradient(135deg, #c0c0c0, #a8a8a8);
  color: #fff;
}

.rank.bronze {
  background: linear-gradient(135deg, #cd7f32, #b87333);
  color: #fff;
}

.player-info {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 20rpx;
  margin-left: 20rpx;
}

.avatar {
  width: 80rpx;
  height: 80rpx;
  background: linear-gradient(135deg, #667eea, #764ba2);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 40rpx;
}

.player-detail {
  display: flex;
  flex-direction: column;
}

.player-name {
  font-size: 32rpx;
  font-weight: bold;
  color: #333;
}

.player-game {
  font-size: 24rpx;
  color: #999;
  margin-top: 5rpx;
}

.score-info {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 5rpx;
}

.score {
  font-size: 36rpx;
  font-weight: bold;
  color: #ff6b6b;
}

.result {
  font-size: 24rpx;
  color: #999;
  padding: 5rpx 15rpx;
  background: #f5f5f5;
  border-radius: 15rpx;
}

.result.win {
  background: #e8f5e9;
  color: #4caf50;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 80rpx 40rpx;
}

.empty-icon {
  font-size: 100rpx;
  margin-bottom: 20rpx;
}

.empty-text {
  font-size: 32rpx;
  color: rgba(255, 255, 255, 0.8);
  margin-bottom: 10rpx;
}

.empty-hint {
  font-size: 26rpx;
  color: rgba(255, 255, 255, 0.6);
}

/* 弹窗样式 */
.detail-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 40rpx;
}

.detail-content {
  width: 100%;
  max-width: 600rpx;
  background: #fff;
  border-radius: 30rpx;
  overflow: hidden;
  box-shadow: 0 20rpx 60rpx rgba(0, 0, 0, 0.3);
}

.detail-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 30rpx 40rpx;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.detail-title {
  font-size: 36rpx;
  font-weight: bold;
  color: #fff;
}

.close-btn {
  width: 50rpx;
  height: 50rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 32rpx;
  cursor: pointer;
}

.detail-body {
  padding: 40rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.detail-avatar {
  width: 120rpx;
  height: 120rpx;
  background: linear-gradient(135deg, #667eea, #764ba2);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 60rpx;
  margin-bottom: 20rpx;
}

.detail-name {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 30rpx;
}

.detail-stats {
  width: 100%;
  display: flex;
  flex-wrap: wrap;
  gap: 20rpx;
}

.stat-item {
  flex: 1;
  min-width: calc(50% - 10rpx);
  background: #f8f9fa;
  border-radius: 15rpx;
  padding: 20rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10rpx;
}

.stat-icon {
  font-size: 40rpx;
}

.stat-label {
  font-size: 24rpx;
  color: #666;
}

.stat-value {
  font-size: 30rpx;
  font-weight: bold;
  color: #333;
}

.stat-value.success {
  color: #4caf50;
}

.stat-value.fail {
  color: #ff6b6b;
}
</style>