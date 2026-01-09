import React, { useState } from 'react';
import { Card, Button, Space, Typography, message, Modal, List, Badge } from 'antd';
import { SyncOutlined, DeleteOutlined, InfoCircleOutlined } from '@ant-design/icons';
import adminApi from '../../api/admin';

const { Title, Paragraph, Text } = Typography;

const SystemManagement: React.FC = () => {
  const [syncing, setSyncing] = useState(false);
  const [clearing, setClearing] = useState(false);

  const handleSyncES = () => {
    Modal.confirm({
      title: '确认同步索引？',
      content: '这将从 MySQL 重新全量同步数据到 Elasticsearch，耗时取决于数据量。同步期间搜索功能可能受影响。',
      onOk: async () => {
        setSyncing(true);
        try {
          const result = await adminApi.syncES();
          message.success(`同步完成！总计: ${result.total}, 成功: ${result.success}, 耗时: ${result.duration}`);
        } catch (err: any) {
          message.error(err.response?.data?.message || '同步失败');
        } finally {
          setSyncing(false);
        }
      },
    });
  };

  const handleClearCache = () => {
    Modal.confirm({
      title: '确认清理所有缓存？',
      content: '这将清除 Redis 中的所有缓存数据，会导致短时间内系统响应速度下降。',
      okType: 'danger',
      onOk: async () => {
        setClearing(true);
        try {
          await adminApi.clearCache();
          message.success('缓存已清理');
        } catch (err: any) {
          message.error(err.response?.data?.message || '清理失败');
        } finally {
          setClearing(false);
        }
      },
    });
  };

  return (
    <div className="max-w-4xl">
      <Title level={2}>系统管理</Title>
      <Paragraph>
        管理系统的核心基础设施，包括搜索索引同步、缓存清理以及审计日志。
      </Paragraph>

      <Space orientation="vertical" size="large" className="w-full">
        <Card 
          title={<Space><SyncOutlined /><span>Elasticsearch 索引管理</span></Space>}
          extra={<Badge status="processing" text="运行中" />}
        >
          <Paragraph>
            手动触发全量数据同步。当数据库中有大量数据通过外部工具导入，或者 ES 索引出现不一致时使用。
          </Paragraph>
          <Button 
            type="primary" 
            icon={<SyncOutlined spin={syncing} />} 
            onClick={handleSyncES}
            loading={syncing}
          >
            全量同步 ES 索引
          </Button>
        </Card>

        <Card 
          title={<Space><DeleteOutlined /><span>Redis 缓存管理</span></Space>}
          extra={<Badge status="success" text="已连接" />}
        >
          <Paragraph>
            清除系统全局缓存。在更新了诗词内容或系统配置后，如果前端显示不及时，可以手动清理。
          </Paragraph>
          <Button 
            danger 
            icon={<DeleteOutlined />} 
            onClick={handleClearCache}
            loading={clearing}
          >
            一键清理全局缓存
          </Button>
        </Card>

        <Card title={<Space><InfoCircleOutlined /><span>系统说明</span></Space>}>
          <div className="space-y-2">
            {[
              '同步 ES 索引采用分批处理（1000条/批），避免内存溢出。',
              '清理缓存操作是原子性的，清理完成后立即生效。',
              '所有写操作都会记录在“操作审计”中，请谨慎操作。',
            ].map((item, index) => (
              <div key={index} className="flex items-start">
                <Text type="secondary">• {item}</Text>
              </div>
            ))}
          </div>
        </Card>
      </Space>
    </div>
  );
};

export default SystemManagement;
