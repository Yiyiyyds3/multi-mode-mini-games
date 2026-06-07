<template>
  <view class="page-container">
    <!-- 背景装饰层 -->
    <view class="bg-decoration">
      <view class="bg-circle bg-circle-1"></view>
      <view class="bg-circle bg-circle-2"></view>
      <view class="bg-circle bg-circle-3"></view>
      <view class="stars">
        <view v-for="i in 20" :key="i" class="star" :style="getStarStyle(i)"></view>
      </view>
    </view>
    
    <!-- 自定义导航栏 -->
    <view class="custom-nav">
      <view v-for="difficulty in difficulties"
            :key="difficulty.value"
            @click="selectDifficulty(difficulty.value)"
            :class="[{ active: selectedDifficulty === difficulty.value }, difficulty.value]">
        {{ difficulty.label }}
      </view>
      <view class="leaderboard-nav" @click="goToLeaderboard">
        🏆 排行榜
      </view>
      <view class="profile-nav" @click="goToProfile">
        👤 个人中心
      </view>
    </view>
    
    <!-- 页面内容 -->
    <view class="page-content">
      <LotteryWheel v-if="selectedDifficulty === 'normal'" />
      <HellWheel v-if="selectedDifficulty === 'hell'" />
    </view>
  </view>
</template>

<script> 
import LotteryWheel from '@/components/LotteryWheel/LotteryWheel.vue'
import HellWheel from '@/components/HellWheel/HellWheel.vue'

export default { 
  components: { 
    LotteryWheel,
    HellWheel
  }, 
  data() { 
    return { 
      difficulties: [ 
        { value: 'normal', label: '普通' }, 
        { value: 'hell', label: '地狱' } 
      ], 
      selectedDifficulty: 'normal' 
    }; 
  }, 
  methods: { 
    selectDifficulty(difficulty) { 
      this.selectedDifficulty = difficulty;
      console.log('选择的难度:', difficulty); 
    }, 
    goToLeaderboard() { 
      uni.navigateTo({ 
        url: '/pages/leaderboard/leaderboard' 
      }); 
    },
    goToProfile() {
      uni.navigateTo({ url: '/pages/profile/profile' });
    },
    getStarStyle(index) {
      return {
        left: `${Math.random() * 100}%`,
        top: `${Math.random() * 100}%`,
        animationDelay: `${Math.random() * 3}s`,
        animationDuration: `${2 + Math.random() * 3}s`
      };
    }
  } 
}; 
</script> 

<style> 
.page-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%);
  position: relative;
  overflow: hidden;
}

.bg-decoration {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 0;
}

.bg-circle {
  position: absolute;
  border-radius: 50%;
  opacity: 0.3;
  animation: float 8s ease-in-out infinite;
}

.bg-circle-1 {
  width: 300rpx;
  height: 300rpx;
  background: rgba(255, 255, 255, 0.3);
  top: 10%;
  left: 10%;
  animation-delay: 0s;
}

.bg-circle-2 {
  width: 200rpx;
  height: 200rpx;
  background: rgba(138, 43, 226, 0.3);
  top: 60%;
  right: 5%;
  animation-delay: 2s;
}

.bg-circle-3 {
  width: 150rpx;
  height: 150rpx;
  background: rgba(255, 182, 193, 0.4);
  bottom: 20%;
  left: 30%;
  animation-delay: 4s;
}

.stars {
  position: absolute;
  width: 100%;
  height: 100%;
}

.star {
  position: absolute;
  width: 4rpx;
  height: 4rpx;
  background: white;
  border-radius: 50%;
  animation: twinkle 3s ease-in-out infinite;
}

@keyframes float {
  0%, 100% {
    transform: translateY(0) rotate(0deg);
  }
  50% {
    transform: translateY(-30rpx) rotate(5deg);
  }
}

@keyframes twinkle {
  0%, 100% {
    opacity: 0.3;
    transform: scale(1);
  }
  50% {
    opacity: 1;
    transform: scale(1.5);
  }
}

.custom-nav { 
  display: flex; 
  justify-content: space-around; 
  padding: 20rpx; 
  background: rgba(255, 255, 255, 0.9); 
  border-bottom: 1px solid rgba(0, 0, 0, 0.1);
  box-shadow: 0 2rpx 20rpx rgba(0, 0, 0, 0.1);
  position: relative;
  z-index: 10;
}

.custom-nav > view { 
  padding: 16rpx 30rpx; 
  border-radius: 50rpx; 
  cursor: pointer;
  transition: all 0.3s ease;
  font-size: 28rpx;
}

.custom-nav > view.active { 
  background: linear-gradient(135deg, #007aff 0%, #0055cc 100%);
  color: white; 
  box-shadow: 0 4rpx 15rpx rgba(0, 122, 255, 0.4);
}

.custom-nav > view.hell.active {
  background: linear-gradient(135deg, #DC143C 0%, #8B0000 100%);
  box-shadow: 0 4rpx 15rpx rgba(220, 20, 60, 0.4);
}

.leaderboard-nav { 
  padding: 16rpx 30rpx; 
  border-radius: 50rpx; 
  cursor: pointer; 
  background: linear-gradient(135deg, #4CAF50 0%, #388E3C 100%);
  color: white;
  font-size: 28rpx;
  transition: all 0.3s ease;
  box-shadow: 0 4rpx 15rpx rgba(76, 175, 80, 0.4);
} 

.leaderboard-nav:active { 
  transform: scale(0.95);
  box-shadow: 0 2rpx 8rpx rgba(76, 175, 80, 0.3);
} 

.page-content { 
  padding: 40rpx 20rpx;
  display: flex;
  justify-content: center;
  position: relative;
  z-index: 10;
}

.profile-nav {
  padding: 16rpx 30rpx;
  border-radius: 50rpx;
  cursor: pointer;
  background: linear-gradient(135deg, #9C27B0 0%, #7B1FA2 100%);
  color: white;
  font-size: 28rpx;
  transition: all 0.3s ease;
  box-shadow: 0 4rpx 15rpx rgba(156, 39, 176, 0.4);
}

.profile-nav:active {
  transform: scale(0.95);
  box-shadow: 0 2rpx 8rpx rgba(156, 39, 176, 0.3);
}
</style>