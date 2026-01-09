import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';

const Register: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/auth/register', { username, password, email });
      navigate('/login');
    } catch (err: any) {
        console.error(err);
        if (err.response && err.response.data && err.response.data.message) {
             setError(err.response.data.message);
        } else {
             setError('注册失败，请稍后重试');
        }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F7F7F2]">
      <div className="bg-white p-8 rounded shadow-md w-full max-w-md">
        <h2 className="text-2xl font-bold mb-6 text-center font-serif">注册</h2>
        {error && <div className="text-red-500 mb-4 text-center">{error}</div>}
        <form onSubmit={handleRegister}>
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
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2">邮箱 (可选)</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-stone-400"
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
            注册
          </button>
        </form>
         <div className="mt-4 text-center">
            <a href="/login" className="text-stone-600 hover:text-stone-900 text-sm">已有账号？去登录</a>
        </div>
      </div>
    </div>
  );
};

export default Register;
