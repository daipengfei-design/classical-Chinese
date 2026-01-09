import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';

const Login: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { login, isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      const savedState = sessionStorage.getItem('reader_redirect_state');
      if (savedState) {
        const state = JSON.parse(savedState);
        navigate(state.path || '/');
      } else {
        navigate('/');
      }
    }
  }, [isAuthenticated, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await apiClient.post('/auth/login', { username, password });
      login(response.data.access_token, response.data.user);
      
      // 检查是否有重定向状态
      const savedState = sessionStorage.getItem('reader_redirect_state');
      if (savedState) {
        const state = JSON.parse(savedState);
        navigate(state.path || '/');
      } else {
        navigate('/');
      }
    } catch (err) {
        console.error(err);
      setError('登录失败，请检查用户名或密码');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F7F7F2]">
      <div className="bg-white p-8 rounded shadow-md w-full max-w-md">
        <h2 className="text-2xl font-bold mb-6 text-center font-serif">登录</h2>
        {error && <div className="text-red-500 mb-4 text-center">{error}</div>}
        <form onSubmit={handleLogin}>
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2">用户名</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-stone-400"
              required
            />
          </div>
          <div className="mb-6">
            <label className="block text-gray-700 text-sm font-bold mb-2">密码</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-stone-400"
              required
            />
          </div>
          <button
            type="submit"
            className="w-full bg-stone-800 text-white font-bold py-2 px-4 rounded hover:bg-stone-700 transition duration-200"
          >
            登录
          </button>
        </form>
        <div className="mt-4 text-center">
            <a href="/register" className="text-stone-600 hover:text-stone-900 text-sm">还没有账号？去注册</a>
        </div>
      </div>
    </div>
  );
};

export default Login;
