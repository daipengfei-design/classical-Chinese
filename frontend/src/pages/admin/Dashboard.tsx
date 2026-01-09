import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Statistic, Spin, message } from 'antd';
import { UserOutlined, BookOutlined, RiseOutlined } from '@ant-design/icons';
import adminApi, { AdminStats } from '../../api/admin';

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.getStats()
      .then(data => {
        setStats(data);
      })
      .catch(err => {
        message.error('获取统计数据失败');
        console.error(err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  if (loading) {
    return <div className="flex justify-center items-center h-64"><Spin size="large" /></div>;
  }

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">控制台概览</h2>
      <Row gutter={16}>
        <Col span={8}>
          <Card variant="borderless">
            <Statistic
              title="总用户数"
              value={stats?.users || 0}
              prefix={<UserOutlined />}
              styles={{ content: { color: '#3f51b5' } }}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card variant="borderless">
            <Statistic
              title="诗词总数"
              value={stats?.poems || 0}
              prefix={<BookOutlined />}
              styles={{ content: { color: '#cf1322' } }}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card variant="borderless">
            <Statistic
              title="最后更新"
              value={stats ? new Date(stats.lastUpdated).toLocaleDateString() : '-'}
              prefix={<RiseOutlined />}
              styles={{ content: { color: '#3f8600' } }}
            />
          </Card>
        </Col>
      </Row>
      <div className="mt-8 p-6 bg-white rounded-lg shadow-sm border border-gray-100">
        <h3 className="text-lg font-medium mb-4">欢迎使用流觞管理后台</h3>
        <p className="text-gray-500">这里是流觞项目的后台管理系统，您可以在这里管理用户、诗词内容以及查看系统运行情况。</p>
      </div>
    </div>
  );
};

export default Dashboard;
