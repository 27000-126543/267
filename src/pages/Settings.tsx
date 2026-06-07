import { useState } from 'react'
import { User, Bell, Shield, Database, Sliders, AlertTriangle, Save, Settings as SettingsIcon } from 'lucide-react'
import { Card, Tabs, Form, Input, Switch, Slider, InputNumber, Button, message, Select, Table, Tag, Space } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useStore } from '@/store/useStore'
import type { User as UserType, WarningThreshold } from '@/types'

const { TabPane } = Tabs
const { Option } = Select

export default function Settings() {
  const { currentUser, users, warningThresholds, updateThreshold, fetchThresholds } = useStore()
  const [thresholdForm] = Form.useForm()
  const [profileForm] = Form.useForm()

  const handleSaveProfile = (values: any) => {
    message.success('个人信息已保存')
  }

  const handleSaveThresholds = (values: any) => {
    message.success('预警阈值已更新')
  }

  const handleThresholdChange = async (id: string, value: number) => {
    try {
      await updateThreshold(id, { value })
    } catch (e: any) {
      message.error(e.message || '更新失败')
    }
  }

  const handleToggleEnabled = async (id: string, enabled: boolean) => {
    try {
      await updateThreshold(id, { enabled })
      message.success(enabled ? '已启用' : '已禁用')
    } catch (e: any) {
      message.error(e.message || '更新失败')
    }
  }

  const thresholdColumns: ColumnsType<WarningThreshold & { key: string }> = [
    {
      title: '预警类型',
      dataIndex: 'name',
      key: 'name',
      width: 200,
    },
    {
      title: '阈值',
      dataIndex: 'value',
      key: 'value',
      width: 300,
      render: (value, record) => (
        <div className="flex items-center gap-4">
          <Slider
            min={0}
            max={record.unit === '%' ? 100 : record.unit === 'm' ? 10 : 50}
            value={value}
            onChange={(v) => handleThresholdChange(record.id, v)}
            className="flex-1"
          />
          <span className="w-16 text-right font-medium text-primary-600">
            {value}{record.unit}
          </span>
        </div>
      ),
    },
    {
      title: '等级',
      dataIndex: 'level',
      key: 'level',
      width: 120,
      render: (level) => (
        <Tag color={level === 'critical' ? 'red' : level === 'warning' ? 'orange' : 'blue'}>
          {level === 'critical' ? '严重' : level === 'warning' ? '警告' : '提示'}
        </Tag>
      ),
    },
    {
      title: '启用',
      dataIndex: 'enabled',
      key: 'enabled',
      width: 100,
      render: (_, record) => (
        <Switch
          defaultChecked={record.enabled}
          onChange={(checked) => handleToggleEnabled(record.id, checked)}
        />
      ),
    },
  ]

  const userColumns: ColumnsType<UserType> = [
    {
      title: '用户',
      key: 'user',
      width: 220,
      render: (_, record) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
            <span className="text-sm font-bold text-primary-600">{record.name.charAt(0)}</span>
          </div>
          <div>
            <p className="font-medium text-gray-800">{record.name}</p>
            <p className="text-xs text-gray-500">{record.email}</p>
          </div>
        </div>
      ),
    },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      width: 160,
      render: (role) => {
        const roleMap: Record<string, { label: string; color: string }> = {
          'river_engineer': { label: '河床工程师', color: 'blue' },
          'hydrology_expert': { label: '水文泥沙专家', color: 'purple' },
          'flood_control_chief': { label: '防汛总工', color: 'orange' },
          'chief_scientist': { label: '首席科学家', color: 'red' },
          'admin': { label: '系统管理员', color: 'green' },
        }
        const r = roleMap[role] || { label: role, color: 'default' }
        return <Tag color={r.color}>{r.label}</Tag>
      },
    },
    {
      title: '部门',
      dataIndex: 'department',
      key: 'department',
      width: 200,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status) => (
        <Tag color={status === 'active' ? 'green' : 'default'}>
          {status === 'active' ? '在线' : '离线'}
        </Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: () => (
        <Space>
          <Button type="link" size="small">编辑</Button>
          <Button type="link" size="small" danger>禁用</Button>
        </Space>
      ),
    },
  ]

  const thresholdData = warningThresholds.map((t) => ({ ...t, key: t.id }))

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <Tabs defaultActiveKey="profile" size="large" className="px-6 pt-4">
          <TabPane
            tab={
              <span className="flex items-center gap-2">
                <User className="w-4 h-4" />
                个人设置
              </span>
            }
            key="profile"
          >
            <div className="px-6 pb-8 pt-4">
              <div className="grid grid-cols-3 gap-8">
                <div className="col-span-1">
                  <Card className="text-center">
                    <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center mb-4">
                      <span className="text-3xl font-bold text-white">{currentUser?.name.charAt(0)}</span>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-800">{currentUser?.name}</h3>
                    <p className="text-sm text-gray-500 mt-1">{currentUser?.email}</p>
                    <Tag className="mt-3">河床工程师</Tag>
                  </Card>
                </div>
                <div className="col-span-2">
                  <Form
                    form={profileForm}
                    layout="vertical"
                    initialValues={{
                      name: currentUser?.name,
                      email: currentUser?.email,
                      phone: '138****8888',
                      department: currentUser?.department,
                    }}
                    onFinish={handleSaveProfile}
                  >
                    <div className="grid grid-cols-2 gap-4">
                      <Form.Item name="name" label="姓名">
                        <Input size="large" />
                      </Form.Item>
                      <Form.Item name="email" label="邮箱">
                        <Input size="large" />
                      </Form.Item>
                      <Form.Item name="phone" label="联系电话">
                        <Input size="large" />
                      </Form.Item>
                      <Form.Item name="department" label="所属部门">
                        <Input size="large" disabled />
                      </Form.Item>
                    </div>
                    <Form.Item className="mt-4">
                      <Button type="primary" size="large" htmlType="submit" icon={<Save className="w-4 h-4" />}>
                        保存修改
                      </Button>
                    </Form.Item>
                  </Form>
                </div>
              </div>
            </div>
          </TabPane>

          <TabPane
            tab={
              <span className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                预警阈值设置
              </span>
            }
            key="thresholds"
          >
            <div className="px-6 pb-8 pt-4">
              <Card className="mb-6">
                <p className="text-sm text-gray-500 mb-4">
                  设置各预警类型的触发阈值，当监测指标超过阈值时将自动触发预警通知。
                </p>
                <Table
                  columns={thresholdColumns}
                  dataSource={thresholdData}
                  pagination={false}
                  showHeader={false}
                />
                <div className="mt-6 flex justify-end">
                  <Button
                    type="primary"
                    icon={<Save className="w-4 h-4" />}
                    onClick={handleSaveThresholds}
                  >
                    保存阈值设置
                  </Button>
                </div>
              </Card>
            </div>
          </TabPane>

          <TabPane
            tab={
              <span className="flex items-center gap-2">
                <Bell className="w-4 h-4" />
                通知设置
              </span>
            }
            key="notifications"
          >
            <div className="px-6 pb-8 pt-4">
              <Card>
                <div className="space-y-6">
                  {[
                    { title: '预警通知', desc: '当有新的预警产生时，通过系统通知推送', defaultChecked: true },
                    { title: '审批通知', desc: '当有待我审批的任务时，通过邮件推送', defaultChecked: true },
                    { title: '任务完成通知', desc: '当我提交的模拟任务完成时，通过系统通知推送', defaultChecked: true },
                    { title: '异常告警', desc: '当系统出现异常或连续三次出现非物理冲刷坑时', defaultChecked: true },
                    { title: '日报推送', desc: '每日性能看板自动推送到邮箱', defaultChecked: false },
                  ].map((item, index) => (
                    <div key={index} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                      <div>
                        <p className="font-medium text-gray-800">{item.title}</p>
                        <p className="text-sm text-gray-500">{item.desc}</p>
                      </div>
                      <Switch defaultChecked={item.defaultChecked} />
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </TabPane>

          <TabPane
            tab={
              <span className="flex items-center gap-2">
                <Shield className="w-4 h-4" />
                用户管理
              </span>
            }
            key="users"
          >
            <div className="px-6 pb-8 pt-4">
              <Card>
                <Table
                  columns={userColumns}
                  dataSource={users}
                  rowKey="id"
                  pagination={false}
                />
              </Card>
            </div>
          </TabPane>

          <TabPane
            tab={
              <span className="flex items-center gap-2">
                <Sliders className="w-4 h-4" />
                系统参数
              </span>
            }
            key="system"
          >
            <div className="px-6 pb-8 pt-4">
              <div className="grid grid-cols-2 gap-6">
                <Card title="模拟计算参数">
                  <Form layout="vertical" size="large">
                    <Form.Item label="时间步长 (秒)" initialValue={300}>
                      <InputNumber min={60} max={3600} step={60} className="w-full" />
                    </Form.Item>
                    <Form.Item label="网格最大尺寸 (m)" initialValue={50}>
                      <InputNumber min={10} max={200} step={10} className="w-full" />
                    </Form.Item>
                    <Form.Item label="泥沙沉降速度 (m/s)" initialValue={0.001}>
                      <InputNumber step={0.0001} className="w-full" />
                    </Form.Item>
                    <Form.Item label="床沙交换系数" initialValue={0.5}>
                      <Slider min={0} max={1} step={0.1} />
                    </Form.Item>
                    <Button type="primary" block>保存参数</Button>
                  </Form>
                </Card>
                <Card title="数据库配置">
                  <Form layout="vertical" size="large">
                    <Form.Item label="数据库类型" initialValue="postgresql">
                      <Select>
                        <Option value="postgresql">PostgreSQL</Option>
                        <Option value="mysql">MySQL</Option>
                        <Option value="mongodb">MongoDB</Option>
                      </Select>
                    </Form.Item>
                    <Form.Item label="主机地址" initialValue="localhost">
                      <Input />
                    </Form.Item>
                    <Form.Item label="端口" initialValue={5432}>
                      <InputNumber className="w-full" />
                    </Form.Item>
                    <Form.Item label="数据库名" initialValue="river_sediment">
                      <Input />
                    </Form.Item>
                    <Button type="primary" block>测试连接</Button>
                  </Form>
                </Card>
              </div>
            </div>
          </TabPane>
        </Tabs>
      </div>
    </div>
  )
}
