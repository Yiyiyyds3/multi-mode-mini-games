<template>
  <view class="container" :class="{ 'hell-mode': isHellMode }">
    <view class="header">
      <view class="title">{{ isHellMode ? '地狱2048' : '2048 小游戏' }}</view>
      <view class="score">分数: {{ score }}</view>
      <view class="timer">剩余时间: {{ timeLeft }} 秒</view>
    </view>
    <!-- 进度条显示 -->
    <view class="progress-bar">
      <view class="progress-fill" :style="{ width: winProgress + '%' }"></view>
    </view>
    <view class="progress-info">
      目标进度: {{ winProgress }}% | 还差 {{ remainingScore }} 分
    </view>
    <view class="board">
      <view
        v-for="(row, rowIndex) in board"
        :key="rowIndex"
        class="row"
      >
        <view
          v-for="(cell, colIndex) in row"
          :key="colIndex"
          class="cell"
          :class="`cell-${cell}`"
        >
          {{ cell === 0 ? '' : cell }}
        </view>
      </view>
    </view>
    <view class="controls">
      <view class="control-up" @click="handleMove('up')">↑</view>
      <view class="control-left-right">
        <view class="control-left" @click="handleMove('left')">←</view>
        <view class="control-right" @click="handleMove('right')">→</view>
      </view>
      <view class="control-down" @click="handleMove('down')">↓</view>
    </view>
  </view>
</template>

<script>
import gameWinChecker from '@/utils/gameWinChecker';
import achievementManager from '@/utils/achievementManager.js';
import { addLeaderboardRecord } from '@/utils/api';
import userManager from '@/utils/userManager';

const SIZE = 4;
const NORMAL_TIME_LIMIT = 60; // 普通模式时间限制（秒）
const HELL_TIME_LIMIT = 30;   // 地狱模式时间限制（秒）

export default {
  data() {
    return {
      board: [],
      score: 0,
      timeLeft: NORMAL_TIME_LIMIT,
      timer: null,
      isHellMode: false,
      winProgress: 0,
      remainingScore: 0,
      gameWon: false
    };
  },
  onLoad(options) {
    this.isHellMode = options.mode === 'hell';
    this.timeLeft = this.isHellMode ? HELL_TIME_LIMIT : NORMAL_TIME_LIMIT;
    
    // 设置自定义胜利分数
    gameWinChecker.setWinConfig('game2048', {
      normal: 2048,
      hell: 4096
    });
  },
  mounted() {
    this.initGame();
    this.startTimer();
    uni.onKeyDown(this.handleKeyDown);
  },
  methods: {
    initGame() {
      this.board = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
      this.score = 0;
      this.gameWon = false;
      this.timeLeft = this.isHellMode ? HELL_TIME_LIMIT : NORMAL_TIME_LIMIT;
      this.addRandomTile();
      this.addRandomTile();
      this.updateProgress();
    },
    startTimer() {
      this.timer = setInterval(() => {
        this.timeLeft--;
        if (this.timeLeft <= 0) {
          this.gameOver(false);
        }
      }, 1000);
    },
    updateProgress() {
      const result = gameWinChecker.checkWin('game2048', this.score, this.isHellMode ? 'hell' : 'normal');
      this.winProgress = result.progress;
      this.remainingScore = result.remaining;
    },
    addRandomTile() {
      const emptyCells = [];
      for (let i = 0; i < SIZE; i++) {
        for (let j = 0; j < SIZE; j++) {
          if (this.board[i][j] === 0) {
            emptyCells.push({ x: i, y: j });
          }
        }
      }
      if (emptyCells.length > 0) {
        const randomCell = emptyCells[Math.floor(Math.random() * emptyCells.length)];
        // 地狱模式下初始数字更大
        if (this.isHellMode) {
          this.board[randomCell.x][randomCell.y] = Math.random() < 0.7 ? 4 : 8;
        } else {
          this.board[randomCell.x][randomCell.y] = Math.random() < 0.9 ? 2 : 4;
        }
      }
    },
    handleKeyDown(e) {
      if (this.isGameOver() || this.gameWon) return;
      let moved = false;
      switch (e.keyCode) {
        case 37: // 左
          moved = this.moveLeft();
          break;
        case 38: // 上
          moved = this.moveUp();
          break;
        case 39: // 右
          moved = this.moveRight();
          break;
        case 40: // 下
          moved = this.moveDown();
          break;
      }
      if (moved) {
        this.addRandomTile();
        this.checkGameStatus();
      }
    },
    handleMove(direction) {
      if (this.isGameOver() || this.gameWon) return;
      let moved = false;
      switch (direction) {
        case 'left':
          moved = this.moveLeft();
          break;
        case 'up':
          moved = this.moveUp();
          break;
        case 'right':
          moved = this.moveRight();
          break;
        case 'down':
          moved = this.moveDown();
          break;
      }
      if (moved) {
        this.addRandomTile();
        this.checkGameStatus();
      }
    },
    checkGameStatus() {
      // 检查胜利条件
      const winResult = gameWinChecker.checkWin('game2048', this.score, this.isHellMode ? 'hell' : 'normal');
      
      if (winResult.isWin && !this.gameWon) {
        this.gameWon = true;
        this.gameOver(true);
        return;
      }
      
      // 检查里程碑进度提示
      const milestone = gameWinChecker.checkMilestone('game2048', this.score, this.isHellMode ? 'hell' : 'normal');
      if (milestone) {
        uni.showToast({
          title: milestone.message,
          icon: 'none',
          duration: 2000
        });
      }
      
      // 更新进度显示
      this.updateProgress();
      
      // 检查游戏是否结束
      if (this.isGameOver()) {
        this.gameOver(false);
      }
    },
    /**
     * 向左移动（策略模式实现）
     * 通过矩阵变换，将所有方向的移动统一为向左移动
     * @returns {boolean} 是否发生了移动
     */
    moveLeft() {
      let moved = false;
      const newBoard = this.board.map(row => {
        const newRow = this.merge(row);
        if (newRow.join('') !== row.join('')) {
          moved = true;
        }
        return newRow;
      });
      this.board = newBoard;
      return moved;
    },
    
    /**
     * 向右移动
     * 策略：反转矩阵 → 向左移动 → 再次反转
     */
    moveRight() {
      this.board = this.reverseArray(this.board);
      const moved = this.moveLeft();
      this.board = this.reverseArray(this.board);
      return moved;
    },
    
    /**
     * 向上移动
     * 策略：转置矩阵 → 向左移动 → 再次转置
     */
    moveUp() {
      this.board = this.transpose(this.board);
      const moved = this.moveLeft();
      this.board = this.transpose(this.board);
      return moved;
    },
    
    /**
     * 向下移动
     * 策略：转置 → 反转 → 向左移动 → 反转 → 转置
     */
    moveDown() {
      this.board = this.transpose(this.board);
      this.board = this.reverseArray(this.board);
      const moved = this.moveLeft();
      this.board = this.reverseArray(this.board);
      this.board = this.transpose(this.board);
      return moved;
    },
    /**
     * 核心合并算法
     * 将一行/列的数字进行合并操作
     * 算法流程：过滤非零 → 遍历合并 → 填充零
     * @param {Array} arr - 待合并的数组
     * @returns {Array} 合并后的数组
     */
    merge(arr) {
      // 第一步：过滤掉所有零元素
      const nonZero = arr.filter(num => num !== 0);
      const result = [];
      let i = 0;
      
      // 第二步：遍历合并相邻相同数字
      while (i < nonZero.length) {
        // 如果当前数字与下一个数字相同，则合并
        if (i < nonZero.length - 1 && nonZero[i] === nonZero[i + 1]) {
          const mergedValue = nonZero[i] * 2;
          result.push(mergedValue);
          // 根据难度模式计算分数（地狱模式双倍分数）
          this.score += mergedValue * (this.isHellMode ? 2 : 1);
          i += 2;
        } else {
          // 否则保留原数字
          result.push(nonZero[i]);
          i += 1;
        }
      }
      
      // 第三步：在末尾填充零，保持数组长度
      while (result.length < SIZE) {
        result.push(0);
      }
      
      return result;
    },
    
    /**
     * 矩阵转置辅助函数
     * 将矩阵的行和列互换
     * @param {Array} matrix - 原始矩阵
     * @returns {Array} 转置后的矩阵
     */
    transpose(matrix) {
      return matrix[0].map((_, colIndex) => matrix.map(row => row[colIndex]));
    },
    
    /**
     * 数组反转辅助函数
     * @param {Array} arr - 原始数组
     * @returns {Array} 反转后的数组
     */
    reverseArray(arr) {
      return arr.map(row => [...row].reverse());
    },
    isGameOver() {
      // 检查是否有空格
      for (let i = 0; i < SIZE; i++) {
        for (let j = 0; j < SIZE; j++) {
          if (this.board[i][j] === 0) {
            return false;
          }
        }
      }
      // 检查是否有相邻相同数字
      for (let i = 0; i < SIZE; i++) {
        for (let j = 0; j < SIZE - 1; j++) {
          if (this.board[i][j] === this.board[i][j + 1]) {
            return false;
          }
        }
      }
      for (let j = 0; j < SIZE; j++) {
        for (let i = 0; i < SIZE - 1; i++) {
          if (this.board[i][j] === this.board[i + 1][j]) {
            return false;
          }
        }
      }
      return true;
    },
    gameOver(isWin) {
      clearInterval(this.timer);
      
      // 记录成就进度
      achievementManager.recordProgress('game2048', {
        score: this.score,
        isWin: isWin,
        difficulty: this.isHellMode ? 'hell' : 'normal'
      });
      
      // 保存到排行榜
      this.saveToLeaderboard(this.score, isWin);
      
      if (isWin) {
        uni.showToast({
          title: '🎉 恭喜胜利！得分: ' + this.score,
          icon: 'success',
          duration: 3000
        });
      } else {
        uni.showToast({
          title: `${this.isHellMode ? '地狱模式' : ''}游戏结束！最终得分: ${this.score}`,
          icon: 'none'
        });
      }
    },
    /**
     * 退出游戏（不记录数据）
     */
    exitGame() {
      uni.showModal({
        title: '确认退出',
        content: '退出后本次游戏数据不会保存，确定退出吗？',
        success: (res) => {
          if (res.confirm) {
            // 清除定时器
            if (this.timer) clearInterval(this.timer);
            // 返回到主页，不记录任何数据
            uni.reLaunch({
              url: '/pages/index/index'
            });
          }
        }
      });
    },
    /**
     * 拦截返回按钮事件
     */
    onBackPress() {
      this.exitGame();
      return true; // 阻止默认返回行为
    },
    /**
     * 保存游戏记录到排行榜
     * @param {number} score - 游戏得分
     * @param {boolean} isWin - 是否获胜
     */
    saveToLeaderboard(score, isWin) {
      const currentUser = userManager.getCurrentUser();
      const difficulty = this.isHellMode ? 'hell' : 'normal';
      
      addLeaderboardRecord(difficulty, {
        gameId: 'game2048',
        score: score,
        isWin: isWin,
        userId: currentUser?.id || '',
        name: currentUser?.nickname || '匿名用户'
      }).then(() => {
        console.log('排行榜记录保存成功');
      }).catch((error) => {
        console.error('保存排行榜失败:', error);
      });
    },
    exitGame() {
      uni.showModal({
        title: '确认退出',
        content: '退出后游戏数据将不会保存，确定要退出吗？',
        success: (res) => {
          if (res.confirm) {
            // 清除定时器
            clearInterval(this.timer);
            // 直接返回首页，不记录游戏数据
            uni.reLaunch({
              url: '/pages/index/index'
            });
          }
        }
      });
    }
  },
  onBackPress() {
    this.exitGame();
    return true; // 阻止默认返回行为
  }
};
</script>

<style scoped>
.container {
  padding: 20px;
}
.container.hell-mode {
  background-color: #ffe6e6;
}
.header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 20px;
}
.title {
  font-size: 24px;
  font-weight: bold;
}
.container.hell-mode .title {
  color: #ff0000;
}
.score, .timer {
  font-size: 18px;
}
.container.hell-mode .score,
.container.hell-mode .timer {
  color: #ff0000;
}
/* 进度条样式 */
.progress-bar {
  height: 10px;
  background-color: #ddd;
  border-radius: 5px;
  margin-bottom: 5px;
  overflow: hidden;
}
.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #4CAF50, #8BC34A);
  transition: width 0.3s ease;
}
.progress-info {
  font-size: 14px;
  color: #666;
  text-align: center;
  margin-bottom: 15px;
}
.board {
  background-color: #bbada0;
  border-radius: 6px;
  padding: 10px;
  margin-bottom: 20px;
}
.row {
  display: flex;
  margin-bottom: 10px;
}
.row:last-child {
  margin-bottom: 0;
}
.cell {
  width: 70px;
  height: 70px;
  margin-right: 10px;
  background-color: #cdc1b4;
  border-radius: 3px;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 24px;
  font-weight: bold;
}
.cell:last-child {
  margin-right: 0;
}
.cell-2 { background-color: #eee4da; color: #776e65; }
.cell-4 { background-color: #ede0c8; color: #776e65; }
.cell-8 { background-color: #f2b179; color: #f9f6f2; }
.cell-16 { background-color: #f59563; color: #f9f6f2; }
.cell-32 { background-color: #f67c5f; color: #f9f6f2; }
.cell-64 { background-color: #f65e3b; color: #f9f6f2; }
.cell-128 { background-color: #edcf72; color: #f9f6f2; }
.cell-256 { background-color: #edcc61; color: #f9f6f2; }
.cell-512 { background-color: #edc850; color: #f9f6f2; }
.cell-1024 { background-color: #edc53f; color: #f9f6f2; }
.cell-2048 { background-color: #edc22e; color: #f9f6f2; }
.controls {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.control-up, .control-down {
  width: 60px;
  height: 60px;
  background-color: #8f7a66;
  border-radius: 5px;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 24px;
  color: white;
  margin: 5px;
}
.container.hell-mode .control-up,
.container.hell-mode .control-down {
  background-color: #ff3333;
}
.control-left-right {
  display: flex;
}
.control-left, .control-right {
  width: 60px;
  height: 60px;
  background-color: #8f7a66;
  border-radius: 5px;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 24px;
  color: white;
  margin: 5px;
}
.container.hell-mode .control-left,
.container.hell-mode .control-right {
  background-color: #ff3333;
}
</style>