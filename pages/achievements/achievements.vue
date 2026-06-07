<template>
  <view class="achievements-container">
    <!-- 头部统计 -->
    <view class="stats-header">
      <view class="stats-card">
        <text class="stats-value">{{ achievementStats.unlockedCount }}</text>
        <text class="stats-label">已解锁</text>
      </view>
      <view class="stats-divider"></view>
      <view class="stats-card">
        <text class="stats-value">{{ achievementStats.totalCount }}</text>
        <text class="stats-label">总成就</text>
      </view>
      <view class="stats-divider"></view>
      <view class="stats-card">
        <text class="stats-value">{{ achievementStats.totalPoints }}</text>
        <text class="stats-label">成就积分</text>
      </view>
    </view>

    <!-- 进度条 -->
    <view class="progress-section">
      <view class="progress-bar">
        <view 
          class="progress-fill" 
          :style="{ width: progressPercent + '%' }"
        ></view>
      </view>
      <text class="progress-text">成就完成度 {{ progressPercent }}%</text>
    </view>

    <!-- 成就分类列表 -->
    <view class="achievement-sections">
      <!-- 综合成就 -->
      <view class="section" v-for="(achievements, gameId) in groupedAchievements" :key="gameId">
        <view class="section-header">
          <text class="section-icon">{{ getGameIcon(gameId) }}</text>
          <text class="section-title">{{ getSectionTitle(gameId) }}</text>
          <text class="section-progress">
            {{ achievements.filter(a => a.unlocked).length }}/{{ achievements.length }}
          </text>
        </view>
        <view class="achievement-list">
          <view 
            class="achievement-card" 
            v-for="achievement in achievements" 
            :key="achievement.id"
            :class="{ unlocked: achievement.unlocked, locked: !achievement.unlocked }"
            @click="showAchievementDetail(achievement)"
          >
            <view class="card-icon">
              {{ achievement.unlocked ? achievement.icon : '❓' }}
            </view>
            <view class="card-info">
              <text class="card-name">{{ achievement.unlocked ? achievement.name : '???' }}</text>
              <text class="card-desc">{{ achievement.unlocked ? achievement.description : getAchievementCondition(achievement.id) }}</text>
            </view>
            <view class="card-status">
              <text v-if="achievement.unlocked" class="status-unlocked">✓</text>
              <text v-else class="status-locked">🔒</text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 成就详情弹窗 -->
    <view class="modal" v-if="showDetailModal" @click="closeDetailModal">
      <view class="modal-content" @click.stop>
        <view class="detail-header">
          <view class="detail-icon" :class="{ unlocked: selectedAchievement?.unlocked }">
            {{ selectedAchievement?.unlocked ? selectedAchievement?.icon : '❓' }}
          </view>
          <view class="detail-badge" v-if="selectedAchievement?.unlocked">已解锁</view>
        </view>
        <text class="detail-name">{{ selectedAchievement?.unlocked ? selectedAchievement?.name : '未解锁' }}</text>
        <text class="detail-desc">{{ selectedAchievement?.description }}</text>
        <view class="detail-condition">
          <text class="condition-title">📋 达成条件</text>
          <text class="condition-text">{{ getAchievementCondition(selectedAchievement?.id) }}</text>
        </view>
        <view class="detail-points">
          <text class="points-label">奖励积分</text>
          <text class="points-value">+{{ selectedAchievement?.points }}</text>
        </view>
        <view class="detail-time" v-if="selectedAchievement?.unlocked && selectedAchievement?.unlockedAt">
          <text class="time-label">解锁时间</text>
          <text class="time-value">{{ formatDate(selectedAchievement?.unlockedAt) }}</text>
        </view>
        <view class="btn-close" @click="closeDetailModal">关闭</view>
      </view>
    </view>
  </view>
</template>

<script>
import { achievementManager } from '@/utils/achievementManager';

export default {
  data() {
    return {
      achievementStats: {
        totalCount: 0,
        unlockedCount: 0,
        totalPoints: 0
      },
      groupedAchievements: {},
      showDetailModal: false,
      selectedAchievement: null
    };
  },
  computed: {
    progressPercent() {
      if (!this.achievementStats.totalCount) return 0;
      return Math.round((this.achievementStats.unlockedCount / this.achievementStats.totalCount) * 100);
    }
  },
  onLoad() {
    this.loadAchievements();
  },
  methods: {
    loadAchievements() {
      this.achievementStats = achievementManager.getAchievementStats();
      this.groupedAchievements = achievementManager.getAchievementsGroupedByGame();
    },
    showAchievementDetail(achievement) {
      // 获取解锁时间
      const details = achievementManager.getUnlockedAchievementsDetails();
      this.selectedAchievement = {
        ...achievement,
        unlockedAt: details[achievement.id]?.unlockedAt || null
      };
      this.showDetailModal = true;
    },
    closeDetailModal() {
      this.showDetailModal = false;
      this.selectedAchievement = null;
    },
    getGameIcon(gameId) {
      const icons = {
        tetris: '🧱',
        'happy-elimination': '💎',
        concentration: '🧠',
        quiz: '📝',
        game2048: '🔢',
        global: '🏆'
      };
      return icons[gameId] || '🎮';
    },
    getSectionTitle(gameId) {
      const titles = {
        tetris: '俄罗斯方块',
        'happy-elimination': '开心消消乐',
        concentration: '记忆力',
        quiz: '答题',
        game2048: '2048',
        global: '综合成就'
      };
      return titles[gameId] || gameId;
    },
    getAchievementCondition(achievementId) {
      if (!achievementId) return '';
      
      const conditions = {
        // 俄罗斯方块
        'tetris_first_win': '首次完成俄罗斯方块游戏',
        'tetris_hell_win': '在地狱难度下完成俄罗斯方块',
        'tetris_high_score': '俄罗斯方块单局得分超过10000分',
        'tetris_50_lines': '单局消除50行',
        
        // 开心消消乐
        'elim_first_win': '首次完成开心消消乐游戏',
        'elim_hell_win': '在地狱难度下完成开心消消乐',
        'elim_combo': '达成10连击',
        'elim_perfect': '单局获得5000分',
        
        // 记忆力
        'con_first_win': '首次完成记忆力游戏',
        'con_hell_win': '在地狱难度下完成记忆力游戏',
        'con_speed': '60秒内完成游戏',
        'con_perfect': '零错误完成游戏',
        
        // 答题
        'quiz_first_win': '首次完成答题游戏',
        'quiz_hell_win': '在地狱难度下完成答题游戏',
        'quiz_all_correct': '全部题目答对',
        'quiz_speed': '平均每题用时少于10秒',
        
        // 2048
        '2048_first_win': '首次达成2048',
        '2048_hell_win': '达成8192',
        '2048_high_score': '得分超过50000',
        
        // 综合
        'all_games': '完成所有游戏',
        'all_hell': '在地狱难度下完成所有游戏',
        'total_score': '累计获得10000分',
        'play_count': '累计游玩50次'
      };
      
      return conditions[achievementId] || '达成条件未知';
    },
    formatDate(dateStr) {
      if (!dateStr) return '';
      const date = new Date(dateStr);
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const day = date.getDate().toString().padStart(2, '0');
      const hour = date.getHours().toString().padStart(2, '0');
      const minute = date.getMinutes().toString().padStart(2, '0');
      return `${month}月${day}日 ${hour}:${minute}`;
    }
  }
};
</script>

<style scoped>
.achievements-container {
  min-height: 100vh;
  background: #f5f5f5;
  padding: 20px;
  padding-bottom: 40px;
}

.stats-header {
  display: flex;
  background: white;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.05);
}

.stats-card {
  flex: 1;
  text-align: center;
}

.stats-value {
  display: block;
  font-size: 28px;
  font-weight: bold;
  color: #ff9800;
}

.stats-label {
  display: block;
  font-size: 12px;
  color: #999;
  margin-top: 4px;
}

.stats-divider {
  width: 1px;
  background: #eee;
  margin: 0 10px;
}

.progress-section {
  background: white;
  border-radius: 12px;
  padding: 15px 20px;
  margin-bottom: 20px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.05);
}

.progress-bar {
  height: 8px;
  background: #f0f0f0;
  border-radius: 4px;
  overflow: hidden;
  margin-bottom: 10px;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #ff9800 0%, #ffc107 100%);
  border-radius: 4px;
  transition: width 0.5s;
}

.progress-text {
  font-size: 14px;
  color: #666;
}

.achievement-sections {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.section {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 10px rgba(0,0,0,0.05);
}

.section-header {
  display: flex;
  align-items: center;
  padding: 15px 20px;
  background: #fafafa;
  border-bottom: 1px solid #eee;
}

.section-icon {
  font-size: 20px;
  margin-right: 10px;
}

.section-title {
  flex: 1;
  font-size: 16px;
  font-weight: bold;
  color: #333;
}

.section-progress {
  font-size: 14px;
  color: #ff9800;
  font-weight: bold;
}

.achievement-list {
  padding: 10px;
}

.achievement-card {
  display: flex;
  align-items: center;
  padding: 12px;
  border-radius: 8px;
  margin-bottom: 8px;
  transition: all 0.3s;
}

.achievement-card:last-child {
  margin-bottom: 0;
}

.achievement-card.unlocked {
  background: linear-gradient(135deg, #fff8e1 0%, #fff3e0 100%);
  border: 1px solid #ffe0b2;
}

.achievement-card.locked {
  background: #fafafa;
  opacity: 0.7;
}

.card-icon {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  background: #f0f0f0;
  margin-right: 12px;
}

.achievement-card.unlocked .card-icon {
  background: linear-gradient(135deg, #ffc107 0%, #ff9800 100%);
  color: white;
}

.card-info {
  flex: 1;
}

.card-name {
  display: block;
  font-size: 14px;
  font-weight: bold;
  color: #333;
  margin-bottom: 4px;
}

.card-desc {
  display: block;
  font-size: 12px;
  color: #999;
}

.card-status {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.status-unlocked {
  color: #4caf50;
  font-weight: bold;
}

.status-locked {
  font-size: 16px;
}

/* 弹窗样式 */
.modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  width: 85%;
  max-width: 340px;
  background: white;
  border-radius: 16px;
  padding: 30px 20px;
  text-align: center;
}

.detail-header {
  position: relative;
  margin-bottom: 20px;
}

.detail-icon {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 40px;
  margin: 0 auto;
  background: #f0f0f0;
  border: 3px solid #ddd;
}

.detail-icon.unlocked {
  background: linear-gradient(135deg, #fff8e1 0%, #ffecb3 100%);
  border-color: #ffc107;
}

.detail-badge {
  position: absolute;
  top: -5px;
  right: 50%;
  transform: translateX(30px);
  background: #4caf50;
  color: white;
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 10px;
}

.detail-name {
  display: block;
  font-size: 22px;
  font-weight: bold;
  color: #333;
  margin-bottom: 12px;
}

.detail-desc {
  display: block;
  font-size: 14px;
  color: #666;
  line-height: 1.6;
  margin-bottom: 20px;
}

.detail-condition {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 15px;
  margin-bottom: 15px;
  text-align: left;
}

.condition-title {
  display: block;
  font-size: 13px;
  font-weight: bold;
  color: #333;
  margin-bottom: 8px;
}

.condition-text {
  display: block;
  font-size: 13px;
  color: #666;
  line-height: 1.5;
}

.detail-points {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 15px;
  margin-bottom: 12px;
}

.points-label {
  font-size: 14px;
  color: #666;
}

.points-value {
  font-size: 24px;
  font-weight: bold;
  color: #ff9800;
}

.detail-time {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 15px;
  margin-bottom: 20px;
  padding-top: 15px;
  border-top: 1px solid #eee;
}

.time-label {
  font-size: 14px;
  color: #666;
}

.time-value {
  font-size: 14px;
  color: #333;
}

.btn-close {
  background: #ff9800;
  color: white;
  padding: 12px 40px;
  border-radius: 25px;
  font-size: 16px;
}
</style>