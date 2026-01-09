import React, { useEffect, useState } from 'react';
import { Table, Tag, Space, Button, message, Select, Modal, Popconfirm, Form, Input } from 'antd';
import type { TableProps } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import adminApi, { UserInfo } from '../../api/admin';

const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<UserInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();

  const fetchUsers = () => {
    setLoading(true);
    adminApi.getUsers()
      .then(data => {
        setUsers(data);
      })
      .catch(err => {
        message.error('获取用户列表失败');
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleRoleChange = (id: string, newRole: string) => {
    adminApi.updateUser(id, { role: newRole as any })
      .then(() => {
        message.success('角色更新成功');
        fetchUsers();
      })
      .catch(() => {
        message.error('角色更新失败');
      });
  };

  const handleStatusChange = (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'active' ? 'disabled' : 'active';
    adminApi.updateUser(id, { status: newStatus as any })
      .then(() => {
        message.success(`${newStatus === 'active' ? '启用' : '禁用'}成功`);
        fetchUsers();
      })
      .catch(() => {
        message.error('操作失败');
      });
  };

  const showModal = () => {
    form.resetFields();
    setIsModalVisible(true);
  };

  const handleModalOk = () => {
    form.validateFields().then(values => {
      setSubmitting(true);
      adminApi.createUser(values)
        .then(() => {
          message.success('用户创建成功');
          setIsModalVisible(false);
          fetchUsers();
        })
        .catch((err) => {
          const errorMsg = err.response?.data?.message;
          if (Array.isArray(errorMsg)) {
            message.error(errorMsg[0]);
          } else {
            message.error(errorMsg || '用户创建失败');
          }
        })
        .finally(() => {
          setSubmitting(false);
        });
    });
  };

  const columns: TableProps<UserInfo>['columns'] = [
    {
      title: '用户名',
      dataIndex: 'username',
      key: 'username',
    },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      render: (role, record) => (
        <Select
          defaultValue={role}
          style={{ width: 120 }}
          onChange={(value) => handleRoleChange(record.id, value)}
          options={[
            { value: 'user', label: '用户' },
            { value: 'admin', label: '管理员' },
            { value: 'editor', label: '编辑' },
            { value: 'operator', label: '运营' },
          ]}
        />
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status, record) => (
        <Tag color={status === 'active' ? 'green' : 'red'}>
          {status === 'active' ? '活跃' : '禁用'}
        </Tag>
      )
    },
    {
      title: '注册时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (date) => new Date(date).toLocaleString(),
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space size="middle">
          <Popconfirm
            title={`确定要${record.status === 'active' ? '禁用' : '启用'}该用户吗？`}
            onConfirm={() => handleStatusChange(record.id, record.status || 'active')}
          >
            <Button type="link" danger={record.status === 'active'}>
              {record.status === 'active' ? '禁用' : '启用'}
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">用户管理</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={showModal}>新增用户</Button>
      </div>
      <Table 
        columns={columns} 
        dataSource={users} 
        rowKey="id" 
        loading={loading}
      />

      <Modal
        title="新增用户"
        open={isModalVisible}
        onOk={handleModalOk}
        onCancel={() => setIsModalVisible(false)}
        confirmLoading={submitting}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" initialValues={{ role: 'user', status: 'active' }}>
          <Form.Item
            name="username"
            label="用户名"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input placeholder="请输入用户名" />
          </Form.Item>
          <Form.Item
            name="password"
            label="密码"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password placeholder="请输入密码" />
          </Form.Item>
          <Form.Item
            name="email"
            label="邮箱"
            rules={[{ type: 'email', message: '请输入有效的邮箱地址' }]}
          >
            <Input placeholder="请输入邮箱 (可选)" />
          </Form.Item>
          <Form.Item name="role" label="角色">
            <Select options={[
              { value: 'user', label: '普通用户' },
              { value: 'admin', label: '管理员' },
              { value: 'editor', label: '编辑' },
              { value: 'operator', label: '运营' },
            ]} />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select options={[
              { value: 'active', label: '活跃' },
              { value: 'disabled', label: '禁用' },
            ]} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default UserManagement;
