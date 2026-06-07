/**
 * 游戏胜利条件检查模块
 * 支持每个游戏自定义胜利分数，适配普通和地狱难度
 */

class GameWinChecker {
  constructor() {
    // 默认胜利分数配置
    this.winConfigs = {
      // 游戏ID: { 难度: 胜利分数 }
      tetris: {
        normal: 2000,
        hell: 5000
      },
      'happy-elimination': {
        normal: 1000,
        hell: 3000
      },
      game2048: {
        normal: 2048,
        hell: 8192
      },
      concentration: {
        normal: 100,
        hell: 200
      },
      quiz: {
        normal: 60,
        hell: 80
      }
    };
  }

  /**
   * 设置游戏胜利分数配置
   * @param {string} gameId - 游戏标识
   * @param {object} config - 配置对象 { normal: number, hell: number }
   */
  setWinConfig(gameId, config) {
    if (!gameId || !config) {
      console.error('Invalid parameters for setWinConfig');
      return;
    }
    this.winConfigs[gameId] = {
      normal: config.normal || 0,
      hell: config.hell || 0
    };
  }

  /**
   * 获取指定游戏和难度的胜利分数
   * @param {string} gameId - 游戏标识
   * @param {string} difficulty - 难度 'normal' 或 'hell'
   * @returns {number} 胜利分数
   */
  getWinScore(gameId, difficulty = 'normal') {
    const config = this.winConfigs[gameId];
    if (!config) {
      console.warn(`No win config found for game: ${gameId}`);
      return 0;
    }
    return config[difficulty] || config.normal || 0;
  }

  /**
   * 检查是否达成胜利条件
   * @param {string} gameId - 游戏标识
   * @param {number} currentScore - 当前分数
   * @param {string} difficulty - 难度 'normal' 或 'hell'
   * @returns {object} { isWin: boolean, currentScore: number, winScore: number, remaining: number }
   */
  checkWin(gameId, currentScore, difficulty = 'normal') {
    const winScore = this.getWinScore(gameId, difficulty);
    const isWin = currentScore >= winScore && winScore > 0;
    const remaining = Math.max(0, winScore - currentScore);

    return {
      isWin,
      currentScore,
      winScore,
      remaining,
      progress: winScore > 0 ? Math.min(100, Math.floor((currentScore / winScore) * 100)) : 0,
      difficulty,
      gameId
    };
  }

  /**
   * 检查是否达成里程碑（用于显示进度提示）
   * @param {string} gameId - 游戏标识
   * @param {number} currentScore - 当前分数
   * @param {string} difficulty - 难度
   * @returns {object|null} 里程碑信息
   */
  checkMilestone(gameId, currentScore, difficulty = 'normal') {
    const winScore = this.getWinScore(gameId, difficulty);
    if (winScore <= 0) return null;

    const milestones = [25, 50, 75, 100]; // 25%, 50%, 75%, 100%
    const currentProgress = (currentScore / winScore) * 100;

    for (const milestone of milestones) {
      if (currentProgress >= milestone && currentProgress < milestone + 5) {
        return {
          milestone,
          message: this.getMilestoneMessage(milestone),
          currentScore,
          winScore,
          progress: Math.floor(currentProgress)
        };
      }
    }
    return null;
  }

  /**
   * 获取里程碑提示消息
   * @param {number} milestone - 里程碑百分比
   * @returns {string} 提示消息
   */
  getMilestoneMessage(milestone) {
    const messages = {
      25: '🎉 已完成四分之一！继续加油！',
      50: '👏 已完成一半！胜利就在眼前！',
      75: '💪 已完成四分之三！马上就要胜利了！',
      100: '🏆 恭喜达成胜利条件！'
    };
    return messages[milestone] || '';
  }

  /**
   * 获取所有游戏的胜利配置
   * @returns {object} 所有配置
   */
  getAllWinConfigs() {
    return { ...this.winConfigs };
  }

  /**
   * 获取指定游戏的配置
   * @param {string} gameId - 游戏标识
   * @returns {object|null}
   */
  getGameConfig(gameId) {
    return this.winConfigs[gameId] || null;
  }
}

// 创建单例实例
const gameWinChecker = new GameWinChecker();

// 导出模块
export default gameWinChecker;

export {
  GameWinChecker
};