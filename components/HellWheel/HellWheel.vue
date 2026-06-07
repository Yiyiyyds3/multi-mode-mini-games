<template>
  <view>
    <text style="font-size: 18px; font-weight: bold; margin-bottom: 20px;">地狱轮盘</text>
    <canvas canvas-id="hellCanvas" style="width: 300px; height: 300px;"></canvas>
    <button @click="startLottery" style="margin-top: 20px;">开始抽奖</button>
  </view>
</template>

<script>
export default {
  data() {
    return {
      prizes: ['地狱消消乐', '地狱2048', '地狱答题', '地狱记忆', '地狱方块'],
      pointerAngle: 0,
      isSpinning: false,
      targetPointerAngle: 0
    };
  },
  mounted() {
    this.initCanvas();
  },
  methods: {
    initCanvas() {
      const ctx = uni.createCanvasContext('hellCanvas');
      const centerX = 150;
      const centerY = 150;
      const radius = 140;
      const anglePerPrize = (2 * Math.PI) / this.prizes.length;

      // 绘制轮盘扇形
      this.prizes.forEach((prize, index) => {
        const startAngle = index * anglePerPrize;
        const endAngle = (index + 1) * anglePerPrize;

        ctx.setFillStyle(this.getColor(index));
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, startAngle, endAngle);
        ctx.closePath();
        ctx.fill();

        // 绘制奖品文字
        ctx.setFillStyle('#000000');
        ctx.setFontSize(14);
        const textAngle = startAngle + anglePerPrize / 2;
        const textX = centerX + (radius * 2 / 3) * Math.cos(textAngle);
        const textY = centerY + (radius * 2 / 3) * Math.sin(textAngle);
        ctx.setTextAlign('center');
        ctx.fillText(prize, textX, textY);
      });

      // 绘制指针
      this.drawPointer(ctx);

      ctx.draw();
    },
    getColor(index) {
      const colors = ['#8B0000', '#4B0082', '#800000', '#2F4F4F', '#550000'];
      return colors[index % colors.length];
    },
    drawPointer(ctx) {
      const centerX = 150;
      const centerY = 150;
      const pointerLength = 120;
      const pointerWidth = 6;
      const pointerTailLength = 20;

      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(this.pointerAngle);

      ctx.setFillStyle('#FF0000');
      ctx.beginPath();
      ctx.moveTo(-pointerTailLength, -pointerWidth / 2);
      ctx.lineTo(pointerLength, 0);
      ctx.lineTo(-pointerTailLength, pointerWidth / 2);
      ctx.closePath();
      ctx.fill();

      ctx.setFillStyle('#FF0000');
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, 2 * Math.PI);
      ctx.fill();

      ctx.restore();
    },
    startLottery() {
      if (this.isSpinning) return;
      this.isSpinning = true;

      const totalSpins = 5 + Math.floor(Math.random() * 5);
      const anglePerPrize = (2 * Math.PI) / this.prizes.length;
      const randomIndex = Math.floor(Math.random() * this.prizes.length);
      this.targetPointerAngle = totalSpins * 2 * Math.PI + randomIndex * anglePerPrize + Math.random() * anglePerPrize;
      const startTime = Date.now();
      const duration = 3000;

      const animate = () => {
        const elapsed = Date.now() - startTime;
        if (elapsed < duration) {
          const progress = elapsed / duration;
          this.pointerAngle = this.targetPointerAngle * this.easeOutQuart(progress);
          this.initCanvas();
          requestAnimationFrame(animate);
        } else {
          this.pointerAngle = this.targetPointerAngle;
          this.initCanvas();
          this.isSpinning = false;
          this.showResult();
        }
      };

      animate();
    },
    easeOutQuart(t) {
      return 1 - Math.pow(1 - t, 4);
    },
    showResult() {
      const anglePerPrize = (2 * Math.PI) / this.prizes.length;
      const normalizedAngle = this.pointerAngle % (2 * Math.PI);
      const index = Math.floor(normalizedAngle / anglePerPrize);
      const result = this.prizes[index];
      uni.showToast({
        title: `你抽到了：${result}`,
        icon: 'none'
      });

      // 地狱模式跳转逻辑
      if (result === '地狱方块') {
        uni.navigateTo({
          url: '/pages/tetris/tetris?mode=hell'
        });
      } else if(result === '地狱记忆'){
        uni.navigateTo({
          url:'/pages/concentration/concentration?mode=hell'
        });
      } else if(result === '地狱答题'){
        uni.navigateTo({
          url:'/pages/quiz/quiz?mode=hell'
        });
      } else if(result === '地狱2048'){
        uni.navigateTo({
          url:'/pages/game2048/game2048?mode=hell'
        });
      } else if(result === '地狱消消乐'){
        uni.navigateTo({
          url:'/pages/happy-elimination/happy-elimination?mode=hell'
        });
      }
    }
  }
};
</script>

<style>
button {
  background-color: #8B0000;
  color: white;
  padding: 10px 20px;
  border-radius: 5px;
}
</style>