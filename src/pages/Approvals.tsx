import { useState, useEffect } from 'react'
import { CheckSquare, Clock, CheckCircle, XCircle, User, MessageSquare, FileText } from 'lucide-react'
import { Table, Tag, Button, Tabs, Modal, Form, Input, message, Steps, Spin } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useStore } from '@/store/useStore'
import type { Approval } from '@/types'
import dayjs from 'dayjs'

const { TabPane } = Tabs
const { TextArea } = Input
const { Step } = Steps

export default function Approvals() {
  const { approvals, simulations, users, handleApproval, fetchApprovals, isLoading } = useStore()
  const [modalVisible, setModalVisible] = useState(false)
  const [selectedApproval, setSelectedApproval] = useState<Approval | null>(null)
  const [form] = Form.useForm()

  useEffect(() => {
    fetchApprovals()
  }, [fetchApprovals])

  const handleApprove = async (values: any, status: 'approved' | 'rejected') => {
    if (selectedApproval) {
      try {
        await handleApproval(selectedApproval.id, {
          status,
          comment: values.comment,
        })
        message.success(status === 'approved' ? '审批通过' : '已退回')
        setModalVisible(false)
        form.resetFields()
        fetchApprovals()
      } catch (e: any) {
        message.error(e.message || '操作失败')
      }
    }
  }

  const openModal = (approval: Approval) => {
    setSelectedApproval(approval)
    setModalVisible(true)
  }

  const columns: ColumnsType<Approval> = [
    {
      title: '模拟任务',
      dataIndex: 'simulationId',
      key: 'simulationId',
      width: 280,
      render: (simId) => {
        const sim = simulations.find((s) => s.id === simId)
        return (
          <div>
            <p className="font-medium text-gray-800">{sim?.name || '未知任务'}</p>
            <p className="text-xs text-gray-500">{sim?.riverSection}</p>
          </div>
        )
      },
    },
    {
      title: '审批级别',
      dataIndex: 'level',
      key: 'level',
      width: 140,
      render: (level) => (
        <Tag color={level === 1 ? 'blue' : 'purple'}>
          {level === 1 ? '一级审批（专家验证）' : '二级审批（总工确认）'}
        </Tag>
      ),
    },
    {
      title: '提交人',
      dataIndex: 'approverId',
      key: 'approverId',
      width: 120,
      render: (userId) => {
        const user = users.find((u) => u.id === userId)
        return (
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-primary-100 flex items-center justify-center">
              <span className="text-xs font-bold text-primary-600">{user?.name.charAt(0)}</span>
            </div>
            <span className="text-sm text-gray-700">{user?.name || '未知'}</span>
          </div>
        )
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status) => (
        <Tag
          icon={
            status === 'pending' ? (
              <Clock className="w-3 h-3" />
            ) : status === 'approved' ? (
              <CheckCircle className="w-3 h-3" />
            ) : (
              <XCircle className="w-3 h-3" />
            )
          }
          color={status === 'pending' ? 'processing' : status === 'approved' ? 'success' : 'error'}
        >
          {status === 'pending' ? '待审批' : status === 'approved' ? '已通过' : '已退回'}
        </Tag>
      ),
    },
    {
      title: '提交时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (date) => dayjs(date).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      render: (_, record) => (
        <div className="flex gap-2">
          {record.status === 'pending' && (
            <>
              <Button
                type="primary"
                size="small"
                className="bg-green-600"
                onClick={() => openModal(record)}
              >
                审批
              </Button>
              <Button size="small" icon={<MessageSquare className="w-3 h-3" />}>
                查看
              </Button>
            </>
          )}
          {record.status !== 'pending' && (
            <Button size="small" icon={<FileText className="w-3 h-3" />}>
              查看详情
            </Button>
          )}
        </div>
      ),
    },
  ]

  const pendingApprovals = approvals.filter((a) => a.status === 'pending')
  const approvedApprovals = approvals.filter((a) => a.status === 'approved')
  const rejectedApprovals = approvals.filter((a) => a.status === 'rejected')

  const stats = [
    { label: '待审批', value: pendingApprovals.length, color: 'text-blue-600', bg: 'bg-blue-100' },
    { label: '已通过', value: approvedApprovals.length, color: 'text-green-600', bg: 'bg-green-100' },
    { label: '已退回', value: rejectedApprovals.length, color: 'text-red-600', bg: 'bg-red-100' },
  ]

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        {stats.map((stat, index) => (
          <div key={index} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{stat.label}</p>
                <p className={`text-3xl font-bold mt-1 ${stat.color}`}>{stat.value}</p>
              </div>
              <div className={`w-12 h-12 rounded-xl ${stat.bg} flex items-center justify-center`}>
                <CheckSquare className={`w-6 h-6 ${stat.color}`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <Tabs defaultActiveKey="pending" className="px-6 pt-4">
          <TabPane tab={`待审批 (${pendingApprovals.length})`} key="pending">
            <Table
              columns={columns}
              dataSource={pendingApprovals}
              rowKey="id"
              pagination={false}
            />
          </TabPane>
          <TabPane tab={`已通过 (${approvedApprovals.length})`} key="approved">
            <Table
              columns={columns}
              dataSource={approvedApprovals}
              rowKey="id"
              pagination={false}
            />
          </TabPane>
          <TabPane tab={`已退回 (${rejectedApprovals.length})`} key="rejected">
            <Table
              columns={columns}
              dataSource={rejectedApprovals}
              rowKey="id"
              pagination={false}
            />
          </TabPane>
        </Tabs>
      </div>

      <Modal
        title="审批处理"
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={700}
      >
        {selectedApproval && (
          <Form form={form} layout="vertical">
            <div className="mb-6">
              <Steps current={selectedApproval.level - 1} size="small" className="mb-6">
                <Step title="专家验证" description="水文泥沙专家" />
                <Step title="总工确认" description="防汛总工" />
                <Step title="推送部门" description="河道管理部门" />
              </Steps>

              <div className="bg-gray-50 rounded-xl p-4 space-y-3">
                <div>
                  <span className="text-sm text-gray-500">模拟任务：</span>
                  <span className="text-sm font-medium text-gray-800 ml-2">
                    {simulations.find((s) => s.id === selectedApproval.simulationId)?.name}
                  </span>
                </div>
                <div>
                  <span className="text-sm text-gray-500">当前审批级别：</span>
                  <span className="text-sm font-medium text-gray-800 ml-2">
                    {selectedApproval.level === 1 ? '一级审批（专家验证）' : '二级审批（总工确认）'}
                  </span>
                </div>
                <div>
                  <span className="text-sm text-gray-500">提交时间：</span>
                  <span className="text-sm text-gray-700 ml-2">
                    {dayjs(selectedApproval.createdAt).format('YYYY-MM-DD HH:mm')}
                  </span>
                </div>
              </div>
            </div>

            <Form.Item
              name="comment"
              label="审批意见"
              rules={[{ required: true, message: '请输入审批意见' }]}
            >
              <TextArea rows={4} placeholder="请输入详细的审批意见..." />
            </Form.Item>

            <div className="flex justify-end gap-3 pt-4">
              <Button onClick={() => setModalVisible(false)}>取消</Button>
              <Button
                danger
                onClick={() => form.validateFields().then((values) => handleApprove(values, 'rejected'))}
              >
                退回修改
              </Button>
              <Button
                type="primary"
                className="bg-green-600"
                onClick={() => form.validateFields().then((values) => handleApprove(values, 'approved'))}
              >
                审批通过
              </Button>
            </div>
          </Form>
        )}
      </Modal>
    </div>
  )
}
