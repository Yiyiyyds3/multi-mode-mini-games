<template>
  <view class="container" :class="{ 'hell-mode': difficulty === 'hell' }">
    <view class="header">
      <view class="score">分数: {{ score }}</view>
      <view class="timer">剩余时间: {{ timeLeft }} 秒</view>
      <view class="difficulty">难度: {{ difficulty === 'hell' ? '地狱' : '普通' }}</view>
    </view>
    
    <!-- 新增进度条 -->
    <view class="progress-container">
      <view class="progress-bar">
        <view class="progress-fill" :style="{ width: winProgress + '%' }"></view>
      </view>
      <view class="progress-info">
        进度: {{ winProgress.toFixed(1) }}% | 剩余: {{ remainingScore }}分
      </view>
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
          :class="{
            'eliminating': isEliminating(rowIndex, colIndex),
            'dropping': isDropping(rowIndex, colIndex)
          }"
          :style="{ 
            backgroundColor: getColor(cell),
            transitionDelay: getDropDelay(rowIndex, colIndex)
          }"
          @click="handleCellClick(rowIndex, colIndex)"
        ></view>
      </view>
    </view>
  </view>
</template>

<script>
import gameWinChecker from '@/utils/gameWinChecker.js'
import achievementManager from '@/utils/achievementManager.js'
import { addLeaderboardRecord } from '@/utils/api';
import userManager from '@/utils/userManager';

const ROWS = 8;
const COLS = 8;
const NORMAL_COLORS = ['#FF4D4D', '#4D9FFF', '#4DFF7A', '#FFCF4D', '#FF8C4D'];
const HELL_COLORS = ['#FF4D4D', '#4D9FFF', '#4DFF7A', '#FFCF4D', '#FF8C4D', '#C14DFF', '#FF4DA6'];

export default {
  data() {
    return {
      board: [],
      score: 0,
      timeLeft: 60,
      timer: null,
      autoCheckTimer: null,
      difficulty: 'normal',
      selectedCell: null,
      eliminating: new Set(),
      dropping: new Set(),
      winProgress: 0,
      remainingScore: 0,
      gameWon: false
    };
  },

  onLoad(options) {
    this.initGame(options.mode || 'normal');
  },

  methods: {
    initGame(difficulty) {
      this.difficulty = difficulty;
      const colors = difficulty === 'hell' ? HELL_COLORS : NORMAL_COLORS;

      // 设置游戏胜利分数配置
      gameWinChecker.setWinConfig('happy-elimination', {
        normal: 3000,   // 普通模式3000分获胜
        hell: 6000      // 地狱模式6000分获胜
      });

      this.board = Array.from({ length: ROWS }, () =>
        Array.from({ length: COLS }, () => Math.floor(Math.random() * colors.length))
      );

      this.score = 0;
      this.timeLeft = difficulty === 'hell' ? 30 : 60;
      this.selectedCell = null;
      this.eliminating.clear();
      this.dropping.clear();
      this.gameWon = false;

      if (this.timer) clearInterval(this.timer);
      if (this.autoCheckTimer) clearInterval(this.autoCheckTimer);

      this.startTimer();
      this.startAutoCheck();
      this.updateProgress();
    },

    startTimer() {
      this.timer = setInterval(() => {
        this.timeLeft--;
        if (this.timeLeft <= 0) this.gameOver();
      }, 1000);
    },

    startAutoCheck() {
      this.autoCheckTimer = setInterval(() => {
        const eliminated = this.checkElimination();
        if (eliminated.length > 0) {
          this.playEliminateAnimation(eliminated);
        }
      }, 350);
    },

    playEliminateAnimation(eliminated) {
      this.eliminating = new Set(eliminated.map(item => `${item.row}-${item.col}`));

      setTimeout(() => {
        this.eliminateCells(eliminated);
        this.eliminating.clear();

        this.fillEmptyCellsAndDrop();
        this.updateScore(eliminated.length);
      }, 280);
    },

    fillEmptyCellsAndDrop() {
      this.dropping.clear();
      const colors = this.difficulty === 'hell' ? HELL_COLORS : NORMAL_COLORS;
      const newDropping = new Set();

      for (let c = 0; c < COLS; c++) {
        let newCol = [];

        for (let r = 0; r < ROWS; r++) {
          if (this.board[r][c] !== -1) {
            newCol.push(this.board[r][c]);
          }
        }

        const needAdd = ROWS - newCol.length;

        for (let i = 0; i < needAdd; i++) {
          newCol.unshift(Math.floor(Math.random() * colors.length));
          newDropping.add(`${i}-${c}`);
        }

        for (let r = 0; r < ROWS; r++) {
          this.board[r][c] = newCol[r];
        }
      }

      this.dropping = newDropping;

      setTimeout(() => {
        this.dropping.clear();
      }, 520);
    },

    isEliminating(row, col) {
      return this.eliminating.has(`${row}-${col}`);
    },

    isDropping(row, col) {
      return this.dropping.has(`${row}-${col}`);
    },

    getDropDelay(row, col) {
      return (row * 40) + 'ms';
    },

    getColor(index) {
      if (index < 0) return '#333333';
      const colors = this.difficulty === 'hell' ? HELL_COLORS : NORMAL_COLORS;
      return colors[index];
    },

    handleCellClick(row, col) {
      if (this.selectedCell === null) {
        this.selectedCell = { row, col };
      } else {
        const success = this.swapCells(this.selectedCell.row, this.selectedCell.col, row, col);
        if (!success) {
          uni.showToast({ title: '无法交换，没有可消除组合', icon: 'none' });
        }
        this.selectedCell = null;
      }
    },

    swapCells(r1, c1, r2, c2) {
      if (!this.isAdjacent(r1, c1, r2, c2)) return false;

      [this.board[r1][c1], this.board[r2][c2]] = [this.board[r2][c2], this.board[r1][c1]];

      const eliminated = this.checkElimination();
      if (eliminated.length === 0) {
        [this.board[r1][c1], this.board[r2][c2]] = [this.board[r2][c2], this.board[r1][c1]];
        return false;
      }
      return true;
    },

    isAdjacent(r1, c1, r2, c2) {
      return (Math.abs(r1 - r2) === 1 && c1 === c2) || (Math.abs(c1 - c2) === 1 && r1 === r2);
    },

    /**
     * 检测可消除的方块（标准消消乐规则）
     * 只消除横向或纵向连续≥3个的同色方块
     * @returns {Array} 可消除方块的坐标数组
     */
    checkElimination() {
      const eliminated = new Set();

      // 第一步：检查横向连续方块
      for (let r = 0; r < ROWS; r++) {
        let count = 1;
        for (let c = 1; c < COLS; c++) {
          if (this.board[r][c] === this.board[r][c - 1] && this.board[r][c] !== -1) {
            count++;
          } else {
            if (count >= 3) {
              for (let i = c - count; i < c; i++) {
                eliminated.add(`${r}-${i}`);
              }
            }
            count = 1;
          }
        }
        // 处理行末尾的连续方块
        if (count >= 3) {
          for (let i = COLS - count; i < COLS; i++) {
            eliminated.add(`${r}-${i}`);
          }
        }
      }

      // 第二步：检查纵向连续方块
      for (let c = 0; c < COLS; c++) {
        let count = 1;
        for (let r = 1; r < ROWS; r++) {
          if (this.board[r][c] === this.board[r - 1][c] && this.board[r][c] !== -1) {
            count++;
          } else {
            if (count >= 3) {
              for (let i = r - count; i < r; i++) {
                eliminated.add(`${i}-${c}`);
              }
            }
            count = 1;
          }
        }
        // 处理列末尾的连续方块
        if (count >= 3) {
          for (let i = ROWS - count; i < ROWS; i++) {
            eliminated.add(`${i}-${c}`);
          }
        }
      }

      // 转换为坐标对象数组
      return Array.from(eliminated).map(str => {
        const [row, col] = str.split('-').map(Number);
        return { row, col };
      });
    },

    eliminateCells(eliminated) {
      eliminated.forEach(({ row, col }) => {
        this.board[row][col] = -1;
      });
    },

    updateScore(count) {
      this.score += count * (this.difficulty === 'hell' ? 15 : 10);
      // 检查胜利条件
      this.checkGameStatus();
    },

    // 更新进度
    updateProgress() {
      const result = gameWinChecker.checkWin('happy-elimination', this.score, this.difficulty);
      this.winProgress = result.progress;
      this.remainingScore = result.remaining;
    },

    // 检查游戏状态
    checkGameStatus() {
      this.updateProgress();
      
      // 检查里程碑
      const milestone = gameWinChecker.checkMilestone('happy-elimination', this.score, this.difficulty);
      if (milestone) {
        uni.showToast({
          title: milestone.message,
          icon: 'none'
        });
      }
      
      // 检查胜利
      const winResult = gameWinChecker.checkWin('happy-elimination', this.score, this.difficulty);
      if (winResult.isWin && !this.gameWon) {
        this.gameWon = true;
        if (this.timer) clearInterval(this.timer);
        if (this.autoCheckTimer) clearInterval(this.autoCheckTimer);
        
        // 记录成就进度
        achievementManager.recordProgress('happy-elimination', {
          score: this.score,
          isWin: true,
          difficulty: this.difficulty
        });
        
        // 保存到排行榜
        this.saveToLeaderboard(true);
        
        uni.showModal({
          title: '🎉 恭喜获胜！',
          content: `你在${this.difficulty === 'hell' ? '地狱' : '普通'}模式下达成胜利！最终得分: ${this.score}`,
          showCancel: false,
          confirmText: '确定'
        });
      }
    },

    gameOver() {
      if (this.timer) clearInterval(this.timer);
      if (this.autoCheckTimer) clearInterval(this.autoCheckTimer);
      
      // 记录成就进度（失败情况）
      achievementManager.recordProgress('happy-elimination', {
        score: this.score,
        isWin: false,
        difficulty: this.difficulty
      });
      
      // 保存到排行榜
      this.saveToLeaderboard(false);
      
      uni.showModal({
        title: this.difficulty === 'hell' ? '地狱模式结束' : '游戏结束',
        content: `最终得分：${this.score}`,
        showCancel: false
      });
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
            if (this.autoCheckTimer) clearInterval(this.autoCheckTimer);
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
     * @param {boolean} isWin - 是否获胜
     */
    saveToLeaderboard(isWin) {
      const currentUser = userManager.getCurrentUser();
      
      addLeaderboardRecord(this.difficulty, {
        gameId: 'happy-elimination',
        score: this.score,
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
            // 清除所有定时器
            clearInterval(this.timer);
            clearInterval(this.autoCheckTimer);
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
  padding: 20rpx;
  background-color: #f8f8f8;
}
.hell-mode {
  background-color: #fff0f0;
}

.header {
  display: flex;
  justify-content: space-between;
  padding: 20rpx 0;
  font-size: 32rpx;
}

.progress-container {
  width: 100%;
  margin: 20rpx 0;
}
.progress-bar {
  height: 15px;
  background-color: #ddd;
  border-radius: 8px;
  overflow: hidden;
}
.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #4CAF50, #8BC34A);
  border-radius: 8px;
  transition: width 0.3s ease;
}
.progress-info {
  font-size: 14px;
  text-align: center;
  margin-top: 5px;
  color: #666;
}

.board {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.row {
  display: flex;
}

.cell {
  width: 80rpx;
  height: 80rpx;
  margin: 4rpx;
  border-radius: 12rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.15);
  transition: all 0.25s ease;
  transform-origin: center;
}

.cell.eliminating {
  transform: scale(0.25) rotate(20deg);
  opacity: 0;
  transition: all 0.28s cubic-bezier(0.4, 0, 1, 1);
}

.cell.dropping {
  animation: dropIn 0.52s ease forwards;
}

@keyframes dropIn {
  from {
    transform: translateY(-240rpx);
    opacity: 0.7;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}
</style>