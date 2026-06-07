<template>
  <view class="container" :class="{ 'hell-mode': isHellMode }">
    <view class="score">得分: {{ score }}</view>
    <view class="timer">剩余时间: {{ time }} 秒</view>

    <!-- 新增进度条 -->
    <view class="progress-container">
      <view class="progress-bar">
        <view class="progress-fill" :style="{ width: winProgress + '%' }"></view>
      </view>
      <view class="progress-info">
        进度: {{ winProgress.toFixed(1) }}% | 剩余: {{ remainingScore }}对
      </view>
    </view>
  
    <view class="card-grid">
      <view
        v-for="(card, index) in cards"
        :key="index"
        class="card"
        :class="{ 'flipped': card.flipped, 'matched': card.matched }"
        @click="!card.flipped && !card.matched && !isChecking ? flipCard(index) : null"
      >
        <view class="card-inner">
          <view class="card-front"></view>
          <view class="card-back">{{ card.value }}</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import gameWinChecker from '@/utils/gameWinChecker.js'
import achievementManager from '@/utils/achievementManager.js'
import { addLeaderboardRecord } from '@/utils/api';
import userManager from '@/utils/userManager';

const SUITS = ['♥', '♦', '♣', '♠']
const VALUES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
const NORMAL_GAME_TIME = 60
const HELL_GAME_TIME = 30

export default {
  data() {
    return {
      cards: [],
      flippedCards: [],
      score: 0,
      time: NORMAL_GAME_TIME,
      timer: null,
      isChecking: false,
      isHellMode: false,
      winProgress: 0,
      remainingScore: 0,
      gameWon: false
    }
  },

  onLoad(options) {
    this.isHellMode = options.mode === 'hell'
    this.time = this.isHellMode ? HELL_GAME_TIME : NORMAL_GAME_TIME
  },

  mounted() {
    gameWinChecker.setWinConfig('concentration', {
      normal: 12,
      hell: 14
    })

    this.initGame()
    this.startTimer()
    this.updateProgress()
  },

  methods: {
    initGame() {
      let deck1 = []
      let deck2 = []

      SUITS.forEach(suit => {
        VALUES.forEach(value => {
          deck1.push({ value: `${value}${suit}`, flipped: false, matched: false, group: 1 })
          deck2.push({ value: `${value}${suit}`, flipped: false, matched: false, group: 2 })
        })
      })

      deck1 = this.shuffle(deck1).slice(0, 16)
      deck2 = this.shuffle(deck2).slice(0, 16)
      this.cards = this.shuffle([...deck1, ...deck2])
    },

    shuffle(array) {
      for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[array[i], array[j]] = [array[j], array[i]]
      }
      return array
    },

    flipCard(index) {
      if (this.isChecking || this.flippedCards.length >= 2) return

      this.cards[index].flipped = true
      this.flippedCards.push(index)

      if (this.flippedCards.length === 2) {
        this.isChecking = true

        const [firstIndex, secondIndex] = this.flippedCards
        const firstCard = this.cards[firstIndex]
        const secondCard = this.cards[secondIndex]

        if (firstCard.value === secondCard.value) {
          firstCard.matched = true
          secondCard.matched = true
          this.score++

          this.checkGameStatus()

          if (this.checkGameOver()) {
            clearInterval(this.timer)
            // 保存到排行榜
            this.saveToLeaderboard(true);
            uni.showToast({
              title: `游戏结束，得分: ${this.score}`,
              icon: 'none'
            })
          }
        } else {
          setTimeout(() => {
            firstCard.flipped = false
            secondCard.flipped = false
          }, 1000)
        }

        this.flippedCards = []
        this.isChecking = false
      }
    },

    checkGameOver() {
      return this.cards.every(card => card.matched)
    },

    startTimer() {
      this.timer = setInterval(() => {
        this.time--
        if (this.time <= 0) {
          clearInterval(this.timer)
          // 保存到排行榜（时间到失败）
          this.saveToLeaderboard(false);
          uni.showToast({
            title: `${this.isHellMode ? '地狱模式' : ''}时间到，得分: ${this.score}`,
            icon: 'none'
          })
        }
      }, 1000)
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
     * @param {boolean} isWin - 是否获胜
     */
    saveToLeaderboard(isWin) {
      const currentUser = userManager.getCurrentUser();
      const difficulty = this.isHellMode ? 'hell' : 'normal';
      
      addLeaderboardRecord(difficulty, {
        gameId: 'concentration',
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

    updateProgress() {
      const result = gameWinChecker.checkWin(
        'concentration',
        this.score,
        this.isHellMode ? 'hell' : 'normal'
      )
      this.winProgress = result.progress
      this.remainingScore = result.remaining
    },

    checkGameStatus() {
      this.updateProgress()

      const milestone = gameWinChecker.checkMilestone(
        'concentration',
        this.score,
        this.isHellMode ? 'hell' : 'normal'
      )

      if (milestone) {
        uni.showToast({
          title: milestone.message,
          icon: 'none'
        })
      }

      const winResult = gameWinChecker.checkWin(
        'concentration',
        this.score,
        this.isHellMode ? 'hell' : 'normal'
      )

      if (winResult.isWin && !this.gameWon) {
        this.gameWon = true
        clearInterval(this.timer)

        achievementManager.recordProgress('concentration', {
          score: this.score,
          isWin: true,
          difficulty: this.isHellMode ? 'hell' : 'normal',
          duration: NORMAL_GAME_TIME - this.time
        })
        
        // 保存到排行榜
        this.saveToLeaderboard(true);

        uni.showModal({
          title: '🎉 恭喜获胜！',
          content: `你在${this.isHellMode ? '地狱' : '普通'}模式下达成胜利！最终得分: ${this.score}`,
          showCancel: false,
          confirmText: '确定'
        })
      }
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
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 20px;
}

.container.hell-mode {
  background-color: #ffe6e6;
}

.score,
.timer {
  margin: 10px 0;
  font-size: 18px;
  font-weight: bold;
}

.container.hell-mode .score,
.container.hell-mode .timer {
  color: #ff0000;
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
  background: linear-gradient(90deg, #4caf50, #8bc34a);
  border-radius: 8px;
  transition: width 0.3s ease;
}

.progress-info {
  font-size: 14px;
  text-align: center;
  margin-top: 5px;
  color: #666;
}

.card-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}

.card {
  width: 80px;
  height: 120px;
  perspective: 1000px;
}

.card-inner {
  position: relative;
  width: 100%;
  height: 100%;
  text-align: center;
  transition: transform 0.6s;
  transform-style: preserve-3d;
}

.card.flipped .card-inner {
  transform: rotateY(180deg);
}

.card-front,
.card-back {
  position: absolute;
  width: 100%;
  height: 100%;
  backface-visibility: hidden;
  border: 1px solid #ccc;
  border-radius: 5px;
}

.card-front {
  background-color: #bbb;
}

.card-back {
  background-color: white;
  transform: rotateY(180deg);
  display: flex;
  align-items: center;
  justify-content: center;
}

.card.matched .card-back {
  background-color: #90ee90;
}

.container.hell-mode .card.matched .card-back {
  background-color: #ff9999;
}
</style>