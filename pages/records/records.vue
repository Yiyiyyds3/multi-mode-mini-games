<template>
  <view class="records-container">
    <!-- 页面头部 -->
    <view class="page-header">
      <text class="page-title">📊 游戏记录</text>
      <text class="page-subtitle">共 {{ totalRecords }} 场游戏</text>
    </view>

    <!-- 统计概览 -->
    <view class="stats-card">
      <view class="stat-item">
        <text class="stat-value">{{ totalPlayCount }}</text>
        <text class="stat-label">总场次</text>
      </view>
      <view class="stat-item">
        <text class="stat-value win">{{ totalWins }}</text>
        <text class="stat-label">获胜</text>
      </view>
      <view class="stat-item">
        <text class="stat-value score">{{ totalScore }}</text>
        <text class="stat-label">总得分</text>
      </view>
    </view>

    <!-- 游戏分类标签 -->
    <scroll-view class="tabs-scroll" scroll-x>
      <view class="tabs">
        <view 
          class="tab-item" 
          :class="{ active: currentTab === 'all' }"
          @click="currentTab = 'all'"
        >
          全部
        </view>
        <view 
          v-for="game in gameList" 
          :key="game.id"
          class="tab-item" 
          :class="{ active: currentTab === game.id }"
          @click="currentTab = game.id"
        >
          {{ game.icon }} {{ game.name }}
        </view>
      </view>
    </scroll-view>

    <!-- 游戏记录列表 -->
    <view class="records-list">
      <view 
        v-for="(record, index) in filteredRecords" 
        :key="record.timestamp + index"
        class="record-item"
      >
        <view class="record-game">
          <view class="game-icon" :style="{ backgroundColor: getGameColor(record.gameId) }">
            {{ getGameIcon(record.gameId) }}
          </view>
          <view class="game-info">
            <text class="game-name">{{ getGameName(record.gameId) }}</text>
            <text class="game-time">{{ formatDateTime(record.timestamp) }}</text>
          </view>
        </view>
        
        <view class="record-details">
          <view class="detail-row">
            <text class="detail-label">难度</text>
            <text class="detail-value difficulty" :class="record.difficulty">
              {{ getDifficultyName(record.difficulty) }}
            </text>
          </view>
          <view class="detail-row">
            <text class="detail-label">得分</text>
            <text class="detail-value score">{{ record.score || 0 }}</text>
          </view>
          <view class="detail-row">
            <text class="detail-label">用时</text>
            <text class="detail-value">{{ formatTime(record.time) }}</text>
          </view>
          <view class="detail-row">
            <text class="detail-label">结果</text>
            <text class="detail-value result" :class="record.isWin ? 'win' : 'lose'">
              {{ record.isWin ? '胜利 ✨' : '失败' }}
            </text>
          </view>
        </view>
      </view>

      <!-- 空状态 -->
      <view v-if="filteredRecords.length === 0" class="empty-state">
        <text class="empty-icon">🎮</text>
        <text class="empty-text">暂无游戏记录</text>
        <text class="empty-hint">去玩一局游戏吧！</text>
      </view>
    </view>
  </view>
</template>

<script>
import { achievementManager } from '@/utils/achievementManager';

export default {
  data() {
    return {
      currentTab: 'all',
      gameList: [
        { id: 'tetris', name: '俄罗斯方块', icon: '🧱' },
        { id: 'concentration', name: '记忆力', icon: '🧠' },
        { id: 'quiz', name: '答题', icon: '📝' },
        { id: 'game2048', name: '2048', icon: '🔢' },
        { id: 'happy-elimination', name: '开心消消乐', icon: '💎' }
      ],
      allRecords: [],
      totalPlayCount: 0,
      totalWins: 0,
      totalScore: 0,
      totalRecords: 0
    };
  },
  onLoad() {
    this.loadAllRecords();
  },
  onShow() {
    this.loadAllRecords();
  },
  computed: {
    filteredRecords() {
      if (this.currentTab === 'all') {
        return this.allRecords;
      }
      return this.allRecords.filter(record => record.gameId === this.currentTab);
    }
  },
  methods: {
    loadAllRecords() {
      const allProgress = achievementManager.getAllProgress();
      const records = [];
      let playCount = 0;
      let wins = 0;
      let score = 0;

      for (const gameId of Object.keys(allProgress)) {
        const gameProgress = allProgress[gameId];
        playCount += gameProgress.playCount || 0;
        wins += (gameProgress.wins || 0) + (gameProgress.hellWins || 0);
        score += gameProgress.totalScore || 0;

        // 获取该游戏的记录
        if (gameProgress.records && gameProgress.records.length > 0) {
          gameProgress.records.forEach(record => {
            records.push({
              gameId,
              ...record
            });
          });
        }
      }

      // 按时间排序（最新的在前）
      records.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

      this.allRecords = records;
      this.totalPlayCount = playCount;
      this.totalWins = wins;
      this.totalScore = score;
      this.totalRecords = records.length;
    },
    getGameName(gameId) {
      const names = {
        tetris: '俄罗斯方块',
        concentration: '记忆力',
        quiz: '答题',
        game2048: '2048',
        'happy-elimination': '开心消消乐'
      };
      return names[gameId] || gameId;
    },
    getGameIcon(gameId) {
      const icons = {
        tetris: '🧱',
        concentration: '🧠',
        quiz: '📝',
        game2048: '🔢',
        'happy-elimination': '💎'
      };
      return icons[gameId] || '🎮';
    },
    getGameColor(gameId) {
      const colors = {
        tetris: '#2196F3',
        concentration: '#9C27B0',
        quiz: '#FF9800',
        game2048: '#4CAF50',
        'happy-elimination': '#F44336'
      };
      return colors[gameId] || '#666';
    },
    getDifficultyName(difficulty) {
      const names = {
        easy: '简单',
        normal: '普通',
        hard: '困难',
        hell: '地狱'
      };
      return names[difficulty] || difficulty || '未知';
    },
    formatTime(seconds) {
      if (!seconds || seconds === Infinity) return '-';
      const mins = Math.floor(seconds / 60);
      const secs = Math.floor(seconds % 60);
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    },
    formatDateTime(timestamp) {
      if (!timestamp) return '-';
      const date = new Date(timestamp);
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const day = date.getDate().toString().padStart(2, '0');
      const hour = date.getHours().toString().padStart(2, '0');
      const minute = date.getMinutes().toString().padStart(2, '0');
      return `${month}-${day} ${hour}:${minute}`;
    }
  }
};
</script>

<style scoped>
.records-container {
  min-height: 100vh;
  background: #f5f5f5;
  padding-bottom: 60rpx;
}

.page-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 60rpx 30rpx 40rpx;
  text-align: center;
}

.page-title {
  display: block;
  font-size: 48rpx;
  font-weight: bold;
  color: white;
  margin-bottom: 10rpx;
}

.page-subtitle {
  font-size: 28rpx;
  color: rgba(255, 255, 255, 0.8);
}

.stats-card {
  display: flex;
  justify-content: space-around;
  background: white;
  margin: -30rpx 20rpx 20rpx;
  padding: 30rpx;
  border-radius: 20rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.1);
}

.stat-item {
  text-align: center;
}

.stat-value {
  display: block;
  font-size: 44rpx;
  font-weight: bold;
  color: #333;
}

.stat-value.win {
  color: #4CAF50;
}

.stat-value.score {
  color: #FF9800;
}

.stat-label {
  font-size: 24rpx;
  color: #999;
}

.tabs-scroll {
  white-space: nowrap;
  margin-bottom: 10rpx;
}

.tabs {
  display: inline-flex;
  padding: 10rpx 20rpx;
  gap: 15rpx;
}

.tab-item {
  padding: 15rpx 30rpx;
  background: white;
  border-radius: 30rpx;
  font-size: 26rpx;
  color: #666;
  transition: all 0.3s;
}

.tab-item.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.records-list {
  padding: 0 20rpx;
}

.record-item {
  background: white;
  border-radius: 15rpx;
  padding: 25rpx;
  margin-bottom: 15rpx;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
}

.record-game {
  display: flex;
  align-items: center;
  margin-bottom: 20rpx;
  padding-bottom: 20rpx;
  border-bottom: 1rpx solid #f0f0f0;
}

.game-icon {
  width: 70rpx;
  height: 70rpx;
  border-radius: 15rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32rpx;
  margin-right: 20rpx;
}

.game-info {
  flex: 1;
}

.game-name {
  display: block;
  font-size: 30rpx;
  font-weight: bold;
  color: #333;
  margin-bottom: 5rpx;
}

.game-time {
  font-size: 24rpx;
  color: #999;
}

.record-details {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15rpx;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.detail-label {
  font-size: 24rpx;
  color: #999;
}

.detail-value {
  font-size: 24rpx;
  color: #333;
}

.detail-value.score {
  color: #FF9800;
  font-weight: bold;
}

.detail-value.result.win {
  color: #4CAF50;
  font-weight: bold;
}

.detail-value.result.lose {
  color: #F44336;
}

.detail-value.difficulty.easy {
  color: #4CAF50;
}

.detail-value.difficulty.normal {
  color: #2196F3;
}

.detail-value.difficulty.hard {
  color: #FF9800;
}

.detail-value.difficulty.hell {
  color: #F44336;
  font-weight: bold;
}

.empty-state {
  text-align: center;
  padding: 100rpx 40rpx;
}

.empty-icon {
  display: block;
  font-size: 80rpx;
  margin-bottom: 20rpx;
}

.empty-text {
  display: block;
  font-size: 30rpx;
  color: #666;
  margin-bottom: 10rpx;
}

.empty-hint {
  font-size: 26rpx;
  color: #999;
}
</style>