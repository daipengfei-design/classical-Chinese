import React, { useEffect, useState } from 'react';
import { Table, Space, Button, Input, message, Modal, Form, Popconfirm, Select } from 'antd';
import type { TableProps } from 'antd';
import { SearchOutlined, EditOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import adminApi from '../../api/admin';

interface PoetryData {
  id: string;
  title: string;
  author: string;
  dynasty: string;
  paragraphs: string | string[];
  type?: string;
  appreciation?: string;
  translation?: any;
  created_at: string;
}

const PoetryManagement: React.FC = () => {
  const [poems, setPoems] = useState<PoetryData[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keyword, setKeyword] = useState('');

  // 表单相关状态
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [form] = Form.useForm();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchPoems = () => {
    setLoading(true);
    adminApi.getPoems({ page, limit: pageSize, keyword })
      .then(data => {
        setPoems(data.items);
        setTotal(data.total);
      })
      .catch(err => {
        message.error('获取诗词列表失败');
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchPoems();
  }, [page, pageSize]);

  const handleSearch = (value: string) => {
    setKeyword(value);
    setPage(1);
    fetchPoems();
  };

  const handleDelete = (id: string) => {
    adminApi.deletePoem(id)
      .then(() => {
        message.success('删除成功');
        fetchPoems();
      })
      .catch(() => {
        message.error('删除失败');
      });
  };

  const showModal = (record?: PoetryData) => {
    setIsModalVisible(true);
    // 使用 setTimeout 确保在 Modal 渲染后再设置表单值，避免 "not connected to any Form element" 警告
    setTimeout(() => {
      if (record) {
        setEditingId(record.id);
        // 处理内容，如果是数组转成换行字符串
        const paragraphs = Array.isArray(record.paragraphs) 
          ? record.paragraphs.join('\n') 
          : record.paragraphs;
        form.setFieldsValue({
          ...record,
          paragraphs
        });
      } else {
        setEditingId(null);
        form.resetFields();
      }
    }, 0);
  };

  const handleModalOk = () => {
    form.validateFields().then(values => {
      setSubmitting(true);
      // 处理内容，换行符转数组
      const paragraphs = values.paragraphs.split('\n').filter((line: string) => line.trim() !== '');
      const data = { ...values, paragraphs };

      if (editingId) {
        adminApi.updatePoem(editingId, data)
          .then(() => {
            message.success('更新成功');
            setIsModalVisible(false);
            fetchPoems();
          })
          .catch(() => message.error('更新失败'))
          .finally(() => setSubmitting(false));
      } else {
        // 生成随机 ID (如果是后端生成则不需要)
        const newId = `custom_${Date.now()}`;
        adminApi.createPoem({ ...data, id: newId })
          .then(() => {
            message.success('创建成功');
            setIsModalVisible(false);
            fetchPoems();
          })
          .catch(() => message.error('创建失败'))
          .finally(() => setSubmitting(false));
      }
    });
  };

  const columns: TableProps<PoetryData>['columns'] = [
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true,
    },
    {
      title: '作者',
      dataIndex: 'author',
      key: 'author',
      width: 120,
    },
    {
      title: '朝代',
      dataIndex: 'dynasty',
      key: 'dynasty',
      width: 100,
    },
    {
      title: '内容预览',
      dataIndex: 'paragraphs',
      key: 'paragraphs',
      ellipsis: true,
      render: (content) => {
        const text = Array.isArray(content) ? content.join('') : content;
        return text.substring(0, 30) + (text.length > 30 ? '...' : '');
      }
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_, record) => (
        <Space size="middle">
          <Button type="link" icon={<EditOutlined />} onClick={() => showModal(record)}>编辑</Button>
          <Popconfirm
            title="确定要删除这首诗词吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="link" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">诗词管理</h2>
        <Space>
          <Input.Search 
            placeholder="搜索标题或作者..." 
            onSearch={handleSearch} 
            style={{ width: 250 }} 
            allowClear
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => showModal()}>
            新增诗词
          </Button>
        </Space>
      </div>

      <Table 
        columns={columns} 
        dataSource={poems} 
        rowKey="id"
        loading={loading}
        pagination={{
          current: page,
          pageSize: pageSize,
          total: total,
          onChange: (p, ps) => {
            setPage(p);
            setPageSize(ps);
          },
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条`
        }}
      />

      <Modal
        title={editingId ? '编辑诗词' : '新增诗词'}
        open={isModalVisible}
        onOk={handleModalOk}
        onCancel={() => setIsModalVisible(false)}
        confirmLoading={submitting}
        width={800}
        destroyOnClose
      >
        <Form form={form} layout="vertical" initialValues={{ dynasty: '唐', type: '诗' }}>
          <div className="grid grid-cols-2 gap-4">
            <Form.Item name="title" label="标题" rules={[{ required: true, message: '请输入标题' }]}>
              <Input placeholder="请输入标题" />
            </Form.Item>
            <Form.Item name="author" label="作者" rules={[{ required: true, message: '请输入作者' }]}>
              <Input placeholder="请输入作者" />
            </Form.Item>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Form.Item name="dynasty" label="朝代">
              <Select options={[
                { value: '唐', label: '唐' },
                { value: '宋', label: '宋' },
                { value: '元', label: '元' },
                { value: '明', label: '明' },
                { value: '清', label: '清' },
              ]} />
            </Form.Item>
            <Form.Item name="type" label="类型">
              <Select options={[
                { value: '诗', label: '诗' },
                { value: '词', label: '词' },
                { value: '曲', label: '曲' },
                { value: '文', label: '文' },
              ]} />
            </Form.Item>
          </div>
          <Form.Item name="paragraphs" label="正文内容" rules={[{ required: true, message: '请输入正文内容' }]}>
            <Input.TextArea rows={6} placeholder="请输入正文，每行一个段落" />
          </Form.Item>
          <Form.Item name="appreciation" label="赏析">
            <Input.TextArea rows={4} placeholder="请输入赏析内容" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default PoetryManagement;
