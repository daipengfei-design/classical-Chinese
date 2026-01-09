import React, { useState, useEffect } from 'react';
import { Table, Tag, Typography, Card, Space, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import adminApi from '../../api/admin';

const { Title } = Typography;

interface AuditLogEntry {
  id: string;
  action: string;
  module: string;
  details: string;
  ip_address: string;
  user: {
    username: string;
  };
  created_at: string;
}

const AuditLogs: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<AuditLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  const fetchLogs = async (p: number) => {
    setLoading(true);
    try {
      const res = await adminApi.getAuditLogs(p, 20);
      setData(res.items);
      setTotal(res.total);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(page);
  }, [page]);

  const columns: ColumnsType<AuditLogEntry> = [
    {
      title: '时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 180,
      render: (text) => new Date(text).toLocaleString(),
    },
    {
      title: '操作人',
      dataIndex: ['user', 'username'],
      key: 'username',
      width: 120,
    },
    {
      title: '操作类型',
      dataIndex: 'action',
      key: 'action',
      width: 120,
      render: (action) => {
        const colors: Record<string, string> = {
          CREATE: 'green',
          UPDATE: 'blue',
          DELETE: 'red',
          SYNC: 'purple',
          CLEAR_CACHE: 'orange',
        };
        return <Tag color={colors[action] || 'default'}>{action}</Tag>;
      },
    },
    {
      title: '模块',
      dataIndex: 'module',
      key: 'module',
      width: 100,
    },
    {
      title: '详情',
      dataIndex: 'details',
      key: 'details',
      ellipsis: true,
      render: (details) => (
        <Tooltip title={details}>
          <code className="text-xs bg-gray-100 p-1 rounded">{details}</code>
        </Tooltip>
      ),
    },
    {
      title: 'IP 地址',
      dataIndex: 'ip_address',
      key: 'ip_address',
      width: 140,
    },
  ];

  return (
    <div>
      <Title level={2}>操作审计</Title>
      <Card>
        <Table
          columns={columns}
          dataSource={data}
          rowKey="id"
          loading={loading}
          pagination={{
            current: page,
            total: total,
            pageSize: 20,
            onChange: (p) => setPage(p),
            showTotal: (t) => `共 ${t} 条记录`,
          }}
        />
      </Card>
    </div>
  );
};

export default AuditLogs;
