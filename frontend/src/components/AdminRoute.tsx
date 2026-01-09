import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Spin } from 'antd';

const AdminRoute: React.FC = () => {
  const { user, isAuthenticated, token } = useAuth();

  // 如果有 token 但还没获取到用户信息，显示加载状态
  if (token && !user) {
    return (
      <div className="h-screen flex items-center justify-center">
        <Spin size="large" tip="正在校验权限..." />
      </div>
    );
  }

  // 未登录或不是管理员，重定向到首页或登录页
  if (!isAuthenticated || user?.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export default AdminRoute;
