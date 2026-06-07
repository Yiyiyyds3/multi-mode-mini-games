<template>
  <view class="container" :class="{ 'hell-mode': isHellMode }">
    <view class="timer">剩余时间: {{ timeLeft }} 秒</view>
    <view class="question-count">剩余题目: {{ questionsLeft }} 道</view>
    <view class="question">题目: {{ question }}</view>
    <view class="input-group">
      <input v-model="answer" type="number" placeholder="请输入答案" />
      <button @click="checkAnswer" :disabled="timeLeft <= 0 || questionsLeft <= 0">提交答案</button>
    </view>
    <view class="result" v-if="result !== null">
      {{ result ? '回答正确！' : '回答错误！正确答案是 ' + correctAnswer }}
    </view>
    <view class="score">得分: {{ score }}</view>
    
    <!-- 新增进度条 -->
    <view class="progress-container">
      <view class="progress-bar">
        <view class="progress-fill" :style="{ width: winProgress + '%' }"></view>
      </view>
      <view class="progress-info">
        进度: {{ winProgress.toFixed(1) }}% | 剩余: {{ remainingScore }}题
      </view>
    </view>
    
    <button @click="newQuestion" :disabled="timeLeft <= 0 || questionsLeft <= 0">下一题</button>
    <view class="game-over" v-if="isGameOver">
      {{ isHellMode ? '地狱模式' : '' }}游戏结束！最终得分: {{ score }}
    </view>
  </view>
</template>

<script>
import gameWinChecker from '@/utils/gameWinChecker.js'
import achievementManager from '@/utils/achievementManager.js'
import { addLeaderboardRecord } from '@/utils/api';
import userManager from '@/utils/userManager';

export default {
  data() {
    return {
      question: '',
      answer: '',
      correctAnswer: null,
      result: null,
      score: 0,
      timeLeft: 60,
      questionsLeft: 10,
      timer: null,
      isGameOver: false,
      isHellMode: false,
      winProgress: 0,
      remainingScore: 0,
      gameWon: false
    }
  },
  onLoad(options) {
    this.isHellMode = options.mode === 'hell';
    this.timeLeft = this.isHellMode ? 30 : 60;
    this.questionsLeft = this.isHellMode ? 5 : 10;
  },
  mounted() {
    // 设置游戏胜利分数配置（答题游戏以答对题目数量计算）
    gameWinChecker.setWinConfig('quiz', {
      normal: 6,   // 普通模式答对6题获胜
      hell: 4      // 地狱模式答对4题获胜
    });
    
    this.newQuestion()
    this.startTimer()
    this.updateProgress()
  },
  onBackPress() {
    this.exitGame();
    return true; // 阻止默认返回行为
  },
  methods: {
    generateQuestion() {
      let num1 = Math.floor(Math.random() * 100) + 1
      let num2 = Math.floor(Math.random() * 100) + 1
      const operators = ['+', '-', '*', '/']
      const operator = operators[Math.floor(Math.random() * operators.length)]

      if (operator === '/') {
        num2 = Math.floor(Math.random() * 9) + 1
        const quotient = Math.floor(num1 / num2)
        num1 = quotient * num2
      }

      if (this.isHellMode) {
        num1 = Math.floor(Math.random() * 200) + 50
        num2 = Math.floor(Math.random() * 200) + 50
      }

      this.question = `${num1} ${operator} ${num2}`
      this.correctAnswer = eval(this.question)
    },
    checkAnswer() {
      if (this.questionsLeft <= 0 || this.timeLeft <= 0) return
      const userAnswer = parseFloat(this.answer)
      this.result = userAnswer === this.correctAnswer
      if (this.result) {
        this.score++
        // 答题正确后检查胜利条件
        this.checkGameStatus()
      }
    },
    newQuestion() {
      if (this.questionsLeft <= 0 || this.timeLeft <= 0) return
      this.generateQuestion()
      this.answer = ''
      this.result = null
      this.questionsLeft--
      if (this.questionsLeft <= 0) {
        this.endGame()
      }
    },
    startTimer() {
      this.timer = setInterval(() => {
        this.timeLeft--
        if (this.timeLeft <= 0) {
          this.endGame()
        }
      }, 1000)
    },
    // 更新进度
    updateProgress() {
      const result = gameWinChecker.checkWin('quiz', this.score, this.isHellMode ? 'hell' : 'normal');
      this.winProgress = result.progress;
      this.remainingScore = result.remaining;
    },
    // 检查游戏状态
    checkGameStatus() {
      this.updateProgress();
      
      // 检查里程碑
      const milestone = gameWinChecker.checkMilestone('quiz', this.score, this.isHellMode ? 'hell' : 'normal');
      if (milestone) {
        uni.showToast({
          title: milestone.message,
          icon: 'none'
        });
      }
      
      // 检查胜利
      const winResult = gameWinChecker.checkWin('quiz', this.score, this.isHellMode ? 'hell' : 'normal');
      if (winResult.isWin && !this.gameWon) {
        this.gameWon = true;
        clearInterval(this.timer);
        
        // 记录成就进度
        achievementManager.recordProgress('quiz', {
          score: this.score,
          isWin: true,
          difficulty: this.isHellMode ? 'hell' : 'normal'
        });
        
        // 保存到排行榜
        this.saveToLeaderboard(true);
        
        uni.showModal({
          title: '🎉 恭喜获胜！',
          content: `你在${this.isHellMode ? '地狱' : '普通'}模式下达成胜利！最终得分: ${this.score}`,
          showCancel: false,
          confirmText: '确定'
        });
      }
    },
    endGame() {
      clearInterval(this.timer)
      this.isGameOver = true
      
      // 记录成就进度（时间到或题目用完，且未获胜）
      if (!this.gameWon) {
        achievementManager.recordProgress('quiz', {
          score: this.score,
          isWin: false,
          difficulty: this.isHellMode ? 'hell' : 'normal'
        });
      }
      
      // 保存到排行榜
      this.saveToLeaderboard(this.gameWon);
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
     * 保存游戏记录到排行榜
     * @param {boolean} isWin - 是否获胜
     */
    saveToLeaderboard(isWin) {
      const currentUser = userManager.getCurrentUser();
      const difficulty = this.isHellMode ? 'hell' : 'normal';
      
      addLeaderboardRecord(difficulty, {
        gameId: 'quiz',
        score: this.score,
        isWin: isWin,
        userId: currentUser?.id || '',
        name: currentUser?.nickname || '匿名用户'
      }).then(() => {
        console.log('排行榜记录保存成功');
      }).catch((error) => {
        console.error('保存排行榜失败:', error);
      });
    }
  }
}
</script>

<style scoped>
.container {
  padding: 20px;
}
.container.hell-mode {
  background-color: #ffe6e6;
}
.question {
  font-size: 24px;
  margin-bottom: 20px;
}
.input-group {
  margin-bottom: 20px;
}
input {
  border: 1px solid #ccc;
  padding: 10px;
  margin-right: 10px;
}
button {
  background-color: #007AFF;
  color: white;
  padding: 10px 20px;
  border: none;
  border-radius: 5px;
}
.container.hell-mode button {
  background-color: #ff3333;
}
.result {
  font-size: 18px;
  margin-bottom: 20px;
}
.score {
  font-size: 18px;
  margin-bottom: 20px;
}
.timer {
  font-size: 18px;
  margin-bottom: 10px;
}
.container.hell-mode .timer {
  color: #ff0000;
}
.question-count {
  font-size: 18px;
  margin-bottom: 10px;
}
.container.hell-mode .question-count {
  color: #ff0000;
}
.game-over {
  font-size: 24px;
  color: red;
  margin-top: 20px;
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
</style>