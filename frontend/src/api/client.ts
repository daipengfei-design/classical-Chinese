import axios from 'axios';

const apiClient = axios.create({
  baseURL: '/api',
});

// 请求拦截器：动态添加 Token
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    // 确保 headers 对象存在
    config.headers = config.headers || {};
    // 设置 Authorization 报头
    config.headers['Authorization'] = `Bearer ${token}`;
    
    // 兼容性处理：部分版本的 axios 可能需要这种方式
    if (typeof config.headers.set === 'function') {
      config.headers.set('Authorization', `Bearer ${token}`);
    }
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// 响应拦截器：统一处理 401 错误
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // 如果收到 401，说明 token 无效或过期
      // 检查是否已经处理过（避免多个并发请求导致多次弹窗）
      const lastAuthError = sessionStorage.getItem('last_auth_error');
      const now = Date.now();
      
      if (!lastAuthError || now - parseInt(lastAuthError) > 5000) {
        sessionStorage.setItem('last_auth_error', now.toString());
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        
        // 提醒用户并跳转
        if (typeof window !== 'undefined') {
          alert('登录已过期，请重新登录');
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
