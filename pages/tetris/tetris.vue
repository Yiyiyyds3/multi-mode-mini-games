<template>
  <view class="container">
    <view v-if="isHellMode" class="hell-mode-banner">地狱模式 - 剩余时间: {{ remainingTime }}秒</view>
    <canvas canvas-id="tetrisCanvas" style="width: 300px; height: 600px;"></canvas>
    <view class="score">分数: {{ score }}</view>
    <!-- 新增进度条 -->
    <view class="progress-container">
      <view class="progress-bar">
        <view class="progress-fill" :style="{ width: winProgress + '%' }"></view>
      </view>
      <view class="progress-info">
        进度: {{ winProgress.toFixed(1) }}% | 剩余: {{ remainingScore }}分
      </view>
    </view>
    <view class="controls">
      <button @click="moveLeft">左移</button>
      <button @click="moveRight">右移</button>
      <button @click="rotate">旋转</button>
      <button @click="moveDown">加速下落</button>
    </view>
  </view>
</template>

<script>
import gameWinChecker from '@/utils/gameWinChecker.js'
import achievementManager from '@/utils/achievementManager.js'
import { addLeaderboardRecord } from '@/utils/api';
import userManager from '@/utils/userManager.js'

const BLOCK_SIZE = 30;
const BOARD_WIDTH = 10;
const BOARD_HEIGHT = 20;
const HELL_MODE_TIME_LIMIT = 120;
const HELL_MODE_SPEED = 300;
const NORMAL_MODE_SPEED = 500;

const SHAPES = [
  [[1, 1, 1, 1]],
  [[1, 1], [1, 1]],
  [[1, 1, 0], [0, 1, 1]],
  [[0, 1, 1], [1, 1, 0]],
  [[1, 1, 1], [0, 1, 0]],
  [[1, 1, 1], [1, 0, 0]],
  [[1, 1, 1], [0, 0, 1]]
];

export default {
  data() {
    return {
      board: [],
      currentPiece: null,
      currentX: 0,
      currentY: 0,
      timer: null,
      score: 0,
      isHellMode: false,
      remainingTime: HELL_MODE_TIME_LIMIT,
      timeInterval: null,
      winProgress: 0,
      remainingScore: 0,
      gameWon: false,
      combo: 0,
      startTime: null,
      endTime: null
    };
  },
  mounted() {
    const pages = getCurrentPages();
    const currentPage = pages[pages.length - 1];
    const options = currentPage.options;
    
    if (options.mode === 'hell') {
      this.isHellMode = true;
      this.startHellModeTimer();
    }
    
    // 设置游戏胜利分数配置
    gameWinChecker.setWinConfig('tetris', {
      normal: 500,   // 普通模式500分获胜
      hell: 1000     // 地狱模式1000分获胜
    });
    
    // 记录游戏开始时间
    this.startTime = Date.now();
    
    this.initBoard();
    this.newPiece();
    this.startGame();
    this.updateProgress();
    
    // 初始化用户管理器（确保游客模式可用）
    this.initUserManager();
    
    uni.onKeyDown((e) => {
      switch (e.keyCode) {
        case 37: this.moveLeft(); break;
        case 38: this.rotate(); break;
        case 39: this.moveRight(); break;
        case 40: this.moveDown(); break;
      }
    });
  },
  beforeDestroy() {
    clearInterval(this.timer);
    clearInterval(this.timeInterval);
    uni.offKeyDown();
  },
  onBackPress() {
    this.exitGame();
    return true; // 阻止默认返回行为
  },
  methods: {
    /**
     * 初始化用户管理器
     * 确保游客也能正常使用游戏
     */
    initUserManager() {
      const currentUser = userManager.getCurrentUser();
      if (!currentUser) {
        console.log('当前无用户，创建游客账号');
        userManager.createGuestUser();
      } else {
        console.log('当前用户:', currentUser.nickname, currentUser.isGuest ? '(游客)' : '(登录用户)');
      }
    },
    
    startHellModeTimer() {
      this.timeInterval = setInterval(() => {
        this.remainingTime--;
        if (this.remainingTime <= 0) {
          this.gameOver();
        }
      }, 1000);
    },
    startGame() {
      const speed = this.isHellMode ? HELL_MODE_SPEED : NORMAL_MODE_SPEED;
      this.timer = setInterval(() => {
        this.moveDown();
      }, speed);
    },
    initBoard() {
      for (let y = 0; y < BOARD_HEIGHT; y++) {
        this.board[y] = [];
        for (let x = 0; x < BOARD_WIDTH; x++) {
          this.board[y][x] = 0;
        }
      }
    },
    newPiece() {
      const randomShape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
      // 创建二维数组的深拷贝
      this.currentPiece = randomShape.map(row => [...row]);
      this.currentX = Math.floor(BOARD_WIDTH / 2) - Math.floor(randomShape[0].length / 2);
      this.currentY = 0;
    
      if (this.collision()) {
        this.gameOver();
      }
    },
    /**
     * 碰撞检测算法
     * 检测当前方块是否与边界或已固定方块发生碰撞
     * @param {number} offsetX - X方向偏移（可选，用于预检测）
     * @param {number} offsetY - Y方向偏移（可选，用于预检测）
     * @param {Array} piece - 方块形状（可选，用于预检测）
     * @returns {boolean} 是否发生碰撞
     */
    collision(offsetX = 0, offsetY = 0, piece = null) {
      const p = piece || this.currentPiece;
      const x = this.currentX + offsetX;
      const y = this.currentY + offsetY;
      
      for (let py = 0; py < p.length; py++) {
        for (let px = 0; px < p[py].length; px++) {
          if (p[py][px]) {
            const newX = x + px;
            const newY = y + py;
            
            // 检查边界碰撞
            if (newX < 0 || newX >= BOARD_WIDTH || newY >= BOARD_HEIGHT) {
              return true;
            }
            
            // 检查与已固定方块的碰撞（忽略空中检测）
            if (newY >= 0 && this.board[newY][newX]) {
              return true;
            }
          }
        }
      }
      return false;
    },
    mergePiece() {
      for (let y = 0; y < this.currentPiece.length; y++) {
        for (let x = 0; x < this.currentPiece[y].length; x++) {
          if (this.currentPiece[y][x]) {
            this.board[this	.currentY + y][this.currentX + x] = 1;
          }
        }
      }
      const clearedLines = this.clearLines();
      
      // 更新连击数
      if (clearedLines > 0) {
        this.combo += clearedLines;
        this.score += clearedLines * (this.isHellMode ? 200 : 100);
      } else {
        this.combo = 0;
      }
      
      // 检查胜利条件和里程碑
      this.checkGameStatus();
      
      this.newPiece();
    },
    clearLines() {
      let clearedLines = 0;
      for (let y = BOARD_HEIGHT - 1; y >= 0; y--) {
        let isLineFull = true;
        for (let x = 0; x < BOARD_WIDTH; x++) {
          if (!this.board[y][x]) {
            isLineFull = false;
            break;
          }
        }
        if (isLineFull) {
          this.board.splice(y, 1);
          this.board.unshift(new Array(BOARD_WIDTH).fill(0));
          y++;
          clearedLines++;
        }
      }
      return clearedLines;
    },
    moveDown() {
      this.currentY++;
      if (this.collision()) {
        this.currentY--;
        this.mergePiece();
      }
      this.draw();
    },
    moveLeft() {
      this.currentX--;
      if (this.collision()) {
        this.currentX++;
      }
      this.draw();
    },
    moveRight() {
      this.currentX++;
      if (this.collision()) {
        this.currentX--;
      }
      this.draw();
    },
    /**
     * 旋转方块（带墙踢机制）
     * 墙踢（Wall Kick）是俄罗斯方块中当方块贴墙旋转时的位置微调机制
     * 尝试多个偏移位置，找到第一个不碰撞的位置
     */
    rotate() {
      // 计算旋转后的方块形状
      const rotatedPiece = this.rotateMatrix(this.currentPiece);
      
      // 墙踢偏移列表（按优先级排序）
      const wallKickOffsets = [
        { x: 0, y: 0 },    // 原位置
        { x: -1, y: 0 },   // 左移1格
        { x: 1, y: 0 },    // 右移1格
        { x: -2, y: 0 },   // 左移2格
        { x: 2, y: 0 },    // 右移2格
        { x: 0, y: -1 },   // 上移1格（防止卡顶）
        { x: -1, y: -1 },  // 左上
        { x: 1, y: -1 }    // 右上
      ];
      
      // 尝试墙踢偏移
      for (const offset of wallKickOffsets) {
        if (!this.collision(offset.x, offset.y, rotatedPiece)) {
          this.currentPiece = rotatedPiece;
          this.currentX += offset.x;
          this.currentY += offset.y;
          this.draw();
          return;
        }
      }
      
      // 所有偏移都碰撞，保持原形状
      this.draw();
    },
    
    /**
     * 矩阵旋转辅助函数
     * 将二维数组顺时针旋转90度
     * @param {Array} matrix - 原始矩阵
     * @returns {Array} 旋转后的矩阵
     */
    rotateMatrix(matrix) {
      const rows = matrix.length;
      const cols = matrix[0].length;
      const rotated = [];
      
      for (let c = 0; c < cols; c++) {
        rotated[c] = [];
        for (let r = rows - 1; r >= 0; r--) {
          rotated[c][rows - 1 - r] = matrix[r][c];
        }
      }
      return rotated;
    },
    draw() {
      const ctx = uni.createCanvasContext('tetrisCanvas');
      ctx.clearRect(0, 0, BOARD_WIDTH * BLOCK_SIZE, BOARD_HEIGHT * BLOCK_SIZE);
      
      if (this.isHellMode) {
        ctx.setFillStyle('#330000');
      } else {
        ctx.setFillStyle('#FFFFFF');
      }
      ctx.fillRect(0, 0, BOARD_WIDTH * BLOCK_SIZE, BOARD_HEIGHT * BLOCK_SIZE);
      
      ctx.setStrokeStyle(this.isHellMode ? '#FF0000' : '#000000');
      ctx.setLineWidth(2);
      ctx.strokeRect(0, 0, BOARD_WIDTH * BLOCK_SIZE, BOARD_HEIGHT * BLOCK_SIZE);
      
      for (let y = 0; y < BOARD_HEIGHT; y++) {
        for (let x = 0; x < BOARD_WIDTH; x++) {
          if (this.board[y][x]) {
            ctx.setFillStyle(this.isHellMode ? '#FF0000' : '#000000');
            ctx.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
          }
        }
      }
      
      for (let y = 0; y < this.currentPiece.length; y++) {
        for (let x = 0; x < this.currentPiece[y].length; x++) {
          if (this.currentPiece[y][x]) {
            ctx.setFillStyle(this.isHellMode ? '#990000' : '#FF0000');
            ctx.fillRect((this.currentX + x) * BLOCK_SIZE, (this.currentY + y) * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
          }
        }
      }
      ctx.draw();
    },
    // 更新进度
    updateProgress() {
      const result = gameWinChecker.checkWin('tetris', this.score, this.isHellMode ? 'hell' : 'normal');
      this.winProgress = result.progress;
      this.remainingScore = result.remaining;
    },
    // 检查游戏状态
    checkGameStatus() {
      this.updateProgress();
      
      // 检查里程碑
      const milestone = gameWinChecker.checkMilestone('tetris', this.score, this.isHellMode ? 'hell' : 'normal');
      if (milestone) {
        uni.showToast({
          title: milestone.message,
          icon: 'none'
        });
      }
      
      // 检查胜利
      const winResult = gameWinChecker.checkWin('tetris', this.score, this.isHellMode ? 'hell' : 'normal');
      if (winResult.isWin && !this.gameWon) {
        this.gameWon = true;
        clearInterval(this.timer);
        if (this.isHellMode) clearInterval(this.timeInterval);
        uni.showModal({
          title: '🎉 恭喜获胜！',
          content: `你在${this.isHellMode ? '地狱' : '普通'}模式下达成胜利！最终得分: ${Math.floor(this.score)}`,
          showCancel: false,
          confirmText: '确定',
          success: () => {
            // 胜利后记录游戏进程
            this.recordGameResult();
          }
        });
      }
    },
    /**
     * 记录游戏结果
     */
    recordGameResult() {
      // 计算游戏时长
      this.endTime = Date.now();
      const gameTime = Math.floor((this.endTime - this.startTime) / 1000);
      
      // 记录到成就系统
      const newAchievements = achievementManager.recordProgress('tetris', {
        score: Math.floor(this.score),
        isWin: this.gameWon,
        difficulty: this.isHellMode ? 'hell' : 'normal',
        combo: this.combo,
        time: gameTime
      });
      
      // 如果有新成就解锁，显示提示
      if (newAchievements && newAchievements.length > 0) {
        const achievementNames = newAchievements.map(a => a.name).join('、');
        uni.showToast({
          title: `🏆 解锁成就: ${achievementNames}`,
          icon: 'none',
          duration: 3000
        });
      }
      
      // 更新用户统计数据
      this.updateUserStats(Math.floor(this.score), this.gameWon);
      
      // 保存到排行榜
      this.saveToLeaderboard(Math.floor(this.score), this.gameWon, gameTime);
    },
    /**
     * 保存游戏记录到排行榜
     * @param {number} score - 游戏得分
     * @param {boolean} isWin - 是否获胜
     * @param {number} gameTime - 游戏时长（秒）
     */
    saveToLeaderboard(score, isWin, gameTime) {
      const currentUser = userManager.getCurrentUser();
      const difficulty = this.isHellMode ? 'hell' : 'normal';
      
      addLeaderboardRecord(difficulty, {
        gameId: 'tetris',
        score: score,
        isWin: isWin,
        clearTime: gameTime,
        clearCount: this.linesCleared,
        noDamageClear: this.noDamage,
        totalClear: this.totalLines,
        userId: currentUser?.id || '',
        name: currentUser?.nickname || '匿名用户'
      }).then(() => {
        console.log('排行榜记录保存成功');
      }).catch((error) => {
        console.error('保存排行榜失败:', error);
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
            if (this.timeInterval) clearInterval(this.timeInterval);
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
     * 更新用户统计数据
     * @param {number} score - 游戏得分
     * @param {boolean} isWin - 是否获胜
     */
    updateUserStats(score, isWin) {
      userManager.updateUserStats({
        score: score,
        isWin: isWin,
        gameId: 'tetris'
      });
      
      console.log('用户统计已更新');
    },
    gameOver() {
      clearInterval(this.timer);
      
      // 记录游戏结果
      this.recordGameResult();
      
      if (this.isHellMode) {
        clearInterval(this.timeInterval);
        uni.showModal({
          title: '游戏结束',
          content: `地狱模式结束！最终得分: ${Math.floor(this.score)}`,
          showCancel: false,
          confirmText: '确定'
        });
      } else {
        uni.showModal({
          title: '游戏结束',
          content: `游戏结束！最终得分: ${Math.floor(this.score)}`,
          showCancel: false,
          confirmText: '确定'
        });
      }
    },
    exitGame() {
  uni.showModal({
    title: '确认退出',
    content: '退出后游戏数据将不会保存，确定要退出吗？',
    success: (res) => {
      if (res.confirm) {
        clearInterval(this.timer);
        clearInterval(this.timeInterval);
        uni.reLaunch({
          url: '/pages/index/index'
        });
      }
    }
  });
}
    }
};
</script>

<style>
.container {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.hell-mode-banner {
  color: #FF0000;
  font-weight: bold;
  font-size: 18px;
  margin-bottom: 10px;
  padding: 5px 10px;
  background-color: #330000;
  border-radius: 5px;
}
.score {
  margin: 10px 0;
  font-size: 16px;
  font-weight: bold;
}
.progress-container {
  width: 280px;
  margin: 10px 0;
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
.controls {
  display: flex;
  gap: 10px;
  margin-top: 10px;
}
.controls button {
  padding: 8px 15px;
  background-color: #007AFF;
  color: white;
  border: none;
  border-radius: 5px;
}
.controls button:active {
  opacity: 0.8;
}
</style>