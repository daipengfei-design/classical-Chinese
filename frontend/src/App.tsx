import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Reader from './pages/Reader';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import AdminLayout from './layouts/AdminLayout';
import Dashboard from './pages/admin/Dashboard';
import UserManagement from './pages/admin/UserManagement';
import PoetryManagement from './pages/admin/PoetryManagement';
import SystemManagement from './pages/admin/SystemManagement';
import AuditLogs from './pages/admin/AuditLogs';
import AdminRoute from './components/AdminRoute';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-[#F7F7F2] text-[#2C2C2C] font-serif">
        <Routes>
          {/* 前台路由 */}
          <Route path="/" element={<Home />} />
          <Route path="/poem/:id" element={<Reader />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/profile" element={<Profile />} />

          {/* 后台管理路由 */}
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="users" element={<UserManagement />} />
              <Route path="poems" element={<PoetryManagement />} />
              <Route path="system" element={<SystemManagement />} />
              <Route path="audit" element={<AuditLogs />} />
            </Route>
          </Route>
        </Routes>
      </div>
    </Router>
  );
}

export default App;
