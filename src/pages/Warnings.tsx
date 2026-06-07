import { useState, useEffect } from 'react'
import { AlertTriangle, CheckCircle, Clock, Filter, Search, MessageSquare, User } from 'lucide-react'
import { Table, Tag, Button, Input, Select, Modal, Form, message, Spin } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useStore } from '@/store/useStore'
import type { Warning } from '@/types'
import { warningTypeLabels } from '@/data/mockData'
import dayjs from 'dayjs'

const { TextArea } = Input
const { Option } = Select

const levelColors: Record<string, string> = {
  critical: 'red',
  danger: 'orange',
  warning: 'gold',
  info: 'blue',
}

const levelLabels: Record<string, string> = {
  critical: '严重',
  danger: '危险',
  warning: '警告',
  info: '提示',
}

export default function Warnings() {
  const { warnings, simulations, handleWarning, fetchWarnings, currentUser, isLoading } = useStore()
  const [searchText, setSearchText] = useState('')
  const [levelFilter, setLevelFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [modalVisible, setModalVisible] = useState(false)
  const [selectedWarning, setSelectedWarning] = useState<Warning | null>(null)
  const [form] = Form.useForm()

  useEffect(() => {
    fetchWarnings()
  }, [fetchWarnings])

  const filteredWarnings = warnings.filter((w) => {
    const sim = simulations.find((s) => s.id === w.simulationId)
    const matchesSearch = w.description.toLowerCase().includes(searchText.toLowerCase()) ||
      w.location.toLowerCase().includes(searchText.toLowerCase()) ||
      sim?.name.toLowerCase().includes(searchText.toLowerCase())
    const matchesLevel = levelFilter === 'all' || w.level === levelFilter
    const matchesStatus = statusFilter === 'all' || w.status === statusFilter
    return matchesSearch && matchesLevel && matchesStatus
  })

  const handleReview = async (values: any) => {
    if (selectedWarning) {
      try {
        await handleWarning(selectedWarning.id, {
          status: values.action === 'resolve' ? 'resolved' : 'reviewed',
          reviewComment: values.comment,
        })
        message.success('预警处理完成')
        setModalVisible(false)
        form.resetFields()
        fetchWarnings()
      } catch (e: any) {
        message.error(e.message || '处理失败')
      }
    }
  }

  const openModal = (warning: Warning) => {
    setSelectedWarning(warning)
    setModalVisible(true)
  }

  const columns: ColumnsType<Warning> = [
    {
      title: '预警级别',
      dataIndex: 'level',
      key: 'level',
      width: 100,
      render: (level) => (
        <Tag color={levelColors[level]} icon={<AlertTriangle className="w-3 h-3" />}>
          {levelLabels[level]}
        </Tag>
      ),
    },
    {
      title: '预警类型',
      dataIndex: 'type',
      key: 'type',
      width: 140,
      render: (type) => warningTypeLabels[type],
    },
    {
      title: '所属任务',
      dataIndex: 'simulationId',
      key: 'simulationId',
      width: 220,
      render: (simId) => {
        const sim = simulations.find((s) => s.id === simId)
        return <span className="text-gray-800">{sim?.name || '未知任务'}</span>
      },
    },
    {
      title: '位置',
      dataIndex: 'location',
      key: 'location',
      width: 200,
      render: (location) => <span className="text-gray-600">{location}</span>,
    },
    {
      title: '数值/阈值',
      key: 'value',
      width: 140,
      render: (_, record) => (
        <span className={`font-medium ${record.value > record.threshold ? 'text-accent-red' : 'text-gray-600'}`}>
          {record.value} / {record.threshold}
        </span>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status) => (
        <Tag
          icon={
            status === 'pending' ? <Clock className="w-3 h-3" /> : <CheckCircle className="w-3 h-3" />
          }
          color={status === 'pending' ? 'processing' : 'success'}
        >
          {status === 'pending' ? '待处理' : status === 'reviewed' ? '已复核' : '已解决'}
        </Tag>
      ),
    },
    {
      title: '触发时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (date) => dayjs(date).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_, record) => (
        <div className="flex gap-2">
          {record.status === 'pending' && (
            <Button type="primary" size="small" onClick={() => openModal(record)} className="bg-primary-600">
              处理
            </Button>
          )}
          <Button size="small" icon={<MessageSquare className="w-3 h-3" />}>
            详情
          </Button>
        </div>
      ),
    },
  ]

  const stats = [
    { label: '总预警数', value: warnings.length, color: 'text-gray-800', bg: 'bg-gray-100' },
    { label: '待处理', value: warnings.filter(w => w.status === 'pending').length, color: 'text-accent-red', bg: 'bg-red-100' },
    { label: '已复核', value: warnings.filter(w => w.status === 'reviewed').length, color: 'text-primary-600', bg: 'bg-blue-100' },
    { label: '已解决', value: warnings.filter(w => w.status === 'resolved').length, color: 'text-accent-green', bg: 'bg-green-100' },
  ]

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <div key={index} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{stat.label}</p>
                <p className={`text-3xl font-bold mt-1 ${stat.color}`}>{stat.value}</p>
              </div>
              <div className={`w-12 h-12 rounded-xl ${stat.bg} flex items-center justify-center`}>
                <AlertTriangle className={`w-6 h-6 ${stat.color}`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="搜索预警描述或位置..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-72 pl-10"
            />
          </div>
          <Select
            value={levelFilter}
            onChange={setLevelFilter}
            style={{ width: 140 }}
            options={[
              { value: 'all', label: '全部级别' },
              { value: 'critical', label: '严重' },
              { value: 'danger', label: '危险' },
              { value: 'warning', label: '警告' },
              { value: 'info', label: '提示' },
            ]}
          />
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            style={{ width: 140 }}
            options={[
              { value: 'all', label: '全部状态' },
              { value: 'pending', label: '待处理' },
              { value: 'reviewed', label: '已复核' },
              { value: 'resolved', label: '已解决' },
            ]}
          />
          <Button icon={<Filter className="w-4 h-4" />}>高级筛选</Button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <Table
          columns={columns}
          dataSource={filteredWarnings}
          rowKey="id"
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条记录`,
          }}
        />
      </div>

      <Modal
        title="预警处理"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={600}
      >
        {selectedWarning && (
          <Form form={form} layout="vertical" onFinish={handleReview}>
            <div className="mb-6 p-4 bg-gray-50 rounded-xl space-y-3">
              <div className="flex items-center gap-2">
                <Tag color={levelColors[selectedWarning.level]}>
                  {levelLabels[selectedWarning.level]}
                </Tag>
                <span className="font-medium">{warningTypeLabels[selectedWarning.type]}</span>
              </div>
              <p className="text-sm text-gray-600">{selectedWarning.description}</p>
              <div className="flex gap-6 text-xs text-gray-500">
                <span>位置：{selectedWarning.location}</span>
                <span>数值：{selectedWarning.value} / 阈值：{selectedWarning.threshold}</span>
              </div>
            </div>

            <Form.Item
              name="action"
              label="处理动作"
              rules={[{ required: true, message: '请选择处理动作' }]}
            >
              <Select placeholder="请选择处理动作">
                <Option value="review">标记为已复核</Option>
                <Option value="resolve">标记为已解决</Option>
                <Option value="adjust">调整方案后重新计算</Option>
              </Select>
            </Form.Item>

            <Form.Item
              name="comment"
              label="处理意见"
              rules={[{ required: true, message: '请输入处理意见' }]}
            >
              <TextArea rows={4} placeholder="请输入详细的处理意见..." />
            </Form.Item>

            <div className="flex justify-end gap-3 pt-4">
              <Button onClick={() => setModalVisible(false)}>取消</Button>
              <Button type="primary" htmlType="submit" className="bg-primary-600">
                确认处理
              </Button>
            </div>
          </Form>
        )}
      </Modal>
    </div>
  )
}
