import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  PlusCircle,
  Filter,
  Search,
  MoreHorizontal,
  Eye,
  Play,
  Pause,
  Trash2,
  Download,
  AlertTriangle,
  CheckCircle,
  Clock,
  XCircle,
} from 'lucide-react'
import { Table, Tag, Progress, Dropdown, MenuProps, Button, Input, Space, Select } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useStore } from '@/store/useStore'
import type { Simulation } from '@/types'
import { statusLabels } from '@/data/mockData'
import dayjs from 'dayjs'

const { Search: SearchInput } = Input

const statusConfig: Record<string, { color: string; icon: any }> = {
  pending: { color: 'default', icon: Clock },
  meshing: { color: 'processing', icon: Play },
  initializing: { color: 'processing', icon: Play },
  flow_calc: { color: 'processing', icon: Play },
  sediment_calc: { color: 'processing', icon: Play },
  bed_evolution: { color: 'processing', icon: Play },
  completed: { color: 'success', icon: CheckCircle },
  error: { color: 'error', icon: XCircle },
}

export default function Simulations() {
  const navigate = useNavigate()
  const { simulations } = useStore()
  const [searchText, setSearchText] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')

  const filteredSimulations = simulations.filter((sim) => {
    const matchesSearch = sim.name.toLowerCase().includes(searchText.toLowerCase()) ||
      sim.riverSection.toLowerCase().includes(searchText.toLowerCase())
    const matchesStatus = statusFilter === 'all' || sim.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const columns: ColumnsType<Simulation> = [
    {
      title: '任务名称',
      dataIndex: 'name',
      key: 'name',
      width: 280,
      render: (text, record) => (
        <div
          className="cursor-pointer hover:text-primary-600"
          onClick={() => navigate(`/simulations/${record.id}`)}
        >
          <p className="font-medium text-gray-800">{text}</p>
          <p className="text-xs text-gray-500 mt-1">{record.riverSection}</p>
        </div>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 140,
      render: (status) => {
        const config = statusConfig[status]
        const Icon = config.icon
        return (
          <Tag
            color={config.color as any}
            icon={<Icon className="w-3 h-3" />}
            className="flex items-center gap-1 px-3 py-1"
          >
            {statusLabels[status]}
          </Tag>
        )
      },
    },
    {
      title: '进度',
      dataIndex: 'progress',
      key: 'progress',
      width: 180,
      render: (progress, record) => (
        <div className="flex items-center gap-3">
          <Progress
            percent={progress}
            size="small"
            strokeColor={
              record.status === 'error'
                ? '#E71D36'
                : record.status === 'completed'
                ? '#2EC4B6'
                : '#3E92CC'
            }
            showInfo={false}
            className="w-24"
          />
          <span className="text-sm text-gray-600 font-medium">{progress}%</span>
        </div>
      ),
    },
    {
      title: '预警',
      dataIndex: 'warningCount',
      key: 'warningCount',
      width: 100,
      render: (count) => (
        count > 0 ? (
          <span className="flex items-center gap-1 text-accent-red text-sm font-medium">
            <AlertTriangle className="w-4 h-4" />
            {count} 条
          </span>
        ) : (
          <span className="text-gray-400 text-sm">无</span>
        )
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (date) => (
        <span className="text-sm text-gray-600">
          {dayjs(date).format('YYYY-MM-DD HH:mm')}
        </span>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_, record) => {
        const items: MenuProps['items'] = [
          {
            key: 'view',
            label: '查看详情',
            icon: <Eye className="w-4 h-4" />,
            onClick: () => navigate(`/simulations/${record.id}`),
          },
          {
            key: 'download',
            label: '下载数据',
            icon: <Download className="w-4 h-4" />,
          },
          {
            type: 'divider' as const,
          },
          {
            key: 'delete',
            label: '删除任务',
            icon: <Trash2 className="w-4 h-4" />,
            danger: true,
          },
        ]

        return (
          <Dropdown menu={{ items }} placement="bottomRight">
            <Button type="text" className="p-0 h-auto">
              <MoreHorizontal className="w-5 h-5 text-gray-400 hover:text-gray-600" />
            </Button>
          </Dropdown>
        )
      },
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="搜索任务名称或河段..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-80 pl-10"
              prefix={null}
            />
          </div>
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            style={{ width: 160 }}
            options={[
              { value: 'all', label: '全部状态' },
              { value: 'pending', label: '待校验' },
              { value: 'meshing', label: '网格生成中' },
              { value: 'flow_calc', label: '水流计算中' },
              { value: 'sediment_calc', label: '泥沙计算中' },
              { value: 'bed_evolution', label: '河床演变中' },
              { value: 'completed', label: '已完成' },
              { value: 'error', label: '异常' },
            ]}
          />
          <Button icon={<Filter className="w-4 h-4" />}>更多筛选</Button>
        </div>
        <Button
          type="primary"
          size="large"
          icon={<PlusCircle className="w-5 h-5" />}
          onClick={() => navigate('/simulations/new')}
          className="bg-primary-600 hover:bg-primary-700"
        >
          新建任务
        </Button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <Table
          columns={columns}
          dataSource={filteredSimulations}
          rowKey="id"
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条记录`,
          }}
        />
      </div>
    </div>
  )
}
