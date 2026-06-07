<template>
  <view class="register-container">
    <view class="register-header">
      <text class="title">注册</text>
      <text class="subtitle" v-if="isUpgrade">升级为正式用户</text>
    </view>
    
    <view class="form">
      <view class="form-item">
        <input 
          v-model="username" 
          placeholder="用户名" 
          class="input" 
          maxlength="20" />
      </view>
      
      <view class="form-item">
        <input 
          v-model="nickname" 
          placeholder="昵称（选填）" 
          class="input" 
          maxlength="20" />
      </view>
      
      <view class="form-item">
        <input 
          v-model="password" 
          type="password" 
          placeholder="密码" 
          class="input" 
          maxlength="20" />
      </view>
      
      <view class="form-item">
        <input 
          v-model="confirmPassword" 
          type="password" 
          placeholder="确认密码" 
          class="input" 
          maxlength="20" />
      </view>
      
      <button class="btn btn-primary" @click="handleRegister">{{ isUpgrade ? '升级账号' : '注册' }}</button>
      <button class="btn btn-outline" @click="goToLogin">已有账号？去登录</button>
    </view>
  </view>
</template>

<script>
import userManager from '@/utils/userManager.js';

export default {
  data() {
    return {
      username: '',
      nickname: '',
      password: '',
      confirmPassword: '',
      isUpgrade: false
    };
  },
  onLoad(options) {
    // 判断是否为游客升级
    if (options?.upgrade === '1') {
      this.isUpgrade = true;
    }
  },
  methods: {
    async handleRegister() {
      // 验证表单
      const errors = this.validateForm();
      if (errors.length > 0) {
        uni.showToast({ title: errors.join('\n'), icon: 'none' });
        return;
      }
      
      // 显示加载
      uni.showLoading({ title: '处理中...' });
      
      try {
        let result;
        if (this.isUpgrade) {
          // 游客升级
          result = await userManager.upgradeFromGuest({
            username: this.username,
            nickname: this.nickname || this.username
          });
        } else {
          // 新用户注册
          result = await userManager.register({
            username: this.username,
            password: this.password,
            nickname: this.nickname || this.username
          });
        }
        
        uni.hideLoading();
        
        if (result.success) {
          uni.showToast({ 
            title: this.isUpgrade ? '升级成功' : '注册成功', 
            icon: 'success' 
          });
          setTimeout(() => {
            uni.navigateBack();
          }, 1500);
        } else {
          uni.showToast({ title: result.message, icon: 'none' });
        }
      } catch (e) {
        uni.hideLoading();
        uni.showToast({ title: '操作失败', icon: 'none' });
      }
    },
    validateForm() {
      const errors = [];
      
      if (!this.username.trim()) {
        errors.push('请输入用户名');
      } else if (this.username.length < 3) {
        errors.push('用户名至少3个字符');
      }
      
      if (!this.password) {
        errors.push('请输入密码');
      } else if (this.password.length < 6) {
        errors.push('密码至少6个字符');
      }
      
      if (this.password !== this.confirmPassword) {
        errors.push('两次输入的密码不一致');
      }
      
      return errors;
    },
    goToLogin() {
      uni.navigateTo({ url: '/pages/login/login' });
    }
  }
};
</script>

<style scoped>
.register-container {
  padding: 40rpx;
  min-height: 100vh;
  background: #f5f5f5;
}
.register-header {
  text-align: center;
  margin-bottom: 60rpx;
}
.title {
  font-size: 48rpx;
  font-weight: bold;
  color: #333;
  display: block;
}
.subtitle {
  font-size: 28rpx;
  color: #666;
  margin-top: 10rpx;
  display: block;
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
.btn-outline {
  background: transparent;
  color: #007AFF;
  border: 2rpx solid #007AFF;
}
</style>