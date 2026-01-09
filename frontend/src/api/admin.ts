import client from './client';

export interface AdminStats {
  users: number;
  poems: number;
  lastUpdated: string;
}

export interface UserInfo {
  id: string;
  username: string;
  role: 'user' | 'admin' | 'editor' | 'operator';
  status: 'active' | 'disabled';
  avatar?: string;
  created_at: string;
}

export interface AdminPoetryQuery {
  page?: number;
  limit?: number;
  keyword?: string;
}

const adminApi = {
  // 仪表盘统计
  getStats: () => client.get<AdminStats>('/admin/stats').then(res => res.data),

  // 用户管理
  getUsers: () => client.get<UserInfo[]>('/admin/users').then(res => res.data),
  createUser: (data: any) => client.post<UserInfo>('/admin/users', data).then(res => res.data),
  updateUser: (id: string, data: Partial<UserInfo>) => 
    client.put<UserInfo>(`/admin/users/${id}`, data).then(res => res.data),

  // 诗词管理
  getPoems: (params: AdminPoetryQuery) => 
    client.get('/admin/poems', { params }).then(res => res.data),
  createPoem: (data: any) => 
    client.post('/admin/poems', data).then(res => res.data),
  updatePoem: (id: string, data: any) => 
    client.put(`/admin/poems/${id}`, data).then(res => res.data),
  deletePoem: (id: string) => 
    client.delete(`/admin/poems/${id}`).then(res => res.data),
  // 系统管理
  syncES: () => client.post('/admin/system/sync-es').then(res => res.data),
  clearCache: () => client.post('/admin/system/clear-cache').then(res => res.data),
  getAuditLogs: (page: number = 1, limit: number = 20) => 
    client.get('/admin/system/audit-logs', { params: { page, limit } }).then(res => res.data),
};

export default adminApi;
