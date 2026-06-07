<template>
  <view>
    <radio-group @change="selectDifficulty">
      <label v-for="difficulty in difficulties" :key="difficulty.value">
        <radio 
          :value="difficulty.value" 
          :checked="difficulty.value === selectedDifficulty"
          :color="difficulty.value === 'hell' ? '#8B0000' : '#007AFF'"
        />
        <text :style="difficulty.value === 'hell' ? 'color: #8B0000; font-weight: bold;' : ''">
          {{ difficulty.label }}
        </text>
      </label>
    </radio-group>
    
    <!-- 根据难度显示不同轮盘 -->
    <LotteryWheel v-if="selectedDifficulty === 'normal'" />
    <HellWheel v-if="selectedDifficulty === 'hell'" />
  </view>
</template>

<script>
import LotteryWheel from '../LotteryWheel/LotteryWheel.vue'
import HellWheel from '../HellWheel/HellWheel.vue'

export default { 
  components: {
    LotteryWheel,
    HellWheel
  },
  data() { 
    return { 
      difficulties: [ 
        { value: 'normal', label: '普通难度' }, 
        { value: 'hell', label: '地狱难度' } 
      ], 
      selectedDifficulty: 'normal' 
    }; 
  }, 
  methods: { 
    selectDifficulty(e) { 
      this.selectedDifficulty = e.detail.value; 
      // 通知父组件难度已更改 
      this.$emit('difficulty-changed', this.selectedDifficulty); 
    } 
  } 
};
</script>

<style>
radio-group {
  margin-bottom: 20px;
}
label {
  display: flex;
  align-items: center;
  margin: 10px 0;
}
text {
  margin-left: 10px;
}
</style>