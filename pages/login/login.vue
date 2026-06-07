<template>
  <view class="login-container">
    <view class="login-header">
      <text class="title">登录</text>
    </view>
    
    <view class="form">
      <view class="form-item">
        <input 
          v-model="username" 
          placeholder="用户名" 
          class="input" />
      </view>
      <view class="form-item">
        <input 
          v-model="password" 
          type="password" 
          placeholder="密码" 
          class="input" />
      </view>
      
      <button class="btn btn-primary" @click="handleLogin">登录</button>
      <button class="btn btn-secondary" @click="goToRegister">注册</button>
      <button class="btn btn-outline" @click="continueAsGuest">继续以游客身份游玩</button>
    </view>
  </view>
</template>

<script>
import userManager from '@/utils/userManager.js';

export default {
  data() {
    return {
      username: '',
      password: ''
    };
  },
  methods: {
    async handleLogin() {
      if (!this.username || !this.password) {
        uni.showToast({ title: '请输入用户名和密码', icon: 'none' });
        return;
      }
      
      const result = await userManager.login({
        username: this.username,
        password: this.password
      });
      
      if (result.success) {
        uni.showToast({ title: '登录成功', icon: 'success' });
        setTimeout(() => {
          uni.navigateBack();
        }, 1500);
      } else {
        uni.showToast({ title: result.message, icon: 'none' });
      }
    },
    goToRegister() {
      uni.navigateTo({ url: '/pages/register/register' });
    },
    continueAsGuest() {
      uni.navigateBack();
    }
  }
};
</script>

<style scoped>
.login-container {
  padding: 40rpx;
  min-height: 100vh;
  background: #f5f5f5;
}
.login-header {
  text-align: center;
  margin-bottom: 60rpx;
}
.title {
  font-size: 48rpx;
  font-weight: bold;
  color: #333;
}
.form {
  background: white;
  padding: 40rpx;
  border-radius: 20rpx;
}
.form-item {
  margin-bottom: 30rpx;
}
.input {
  width: 100%;
  height: 80rpx;
  padding: 0 20rpx;
  border: 2rpx solid #ddd;
  border-radius: 10rpx;
  font-size: 28rpx;
}
.btn {
  width: 100%;
  height: 80rpx;
  border-radius: 10rpx;
  font-size: 32rpx;
  margin-bottom: 20rpx;
}
.btn-primary {
  background: #007AFF;
  color: white;
}
.btn-secondary {
  background: #666;
  color: white;
}
.btn-outline {
  background: transparent;
  color: #007AFF;
  border: 2rpx solid #007AFF;
}
</style>