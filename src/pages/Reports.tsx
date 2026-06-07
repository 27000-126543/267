import { useState } from 'react'
import { FileText, Download, Eye, Search, Filter, Calendar, FileSpreadsheet } from 'lucide-react'
import { Table, Tag, Button, Input, Select, Card, Modal, message } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useStore } from '@/store/useStore'
import type { Report } from '@/types'
import dayjs from 'dayjs'

const { Option } = Select

export default function Reports() {
  const { reports, simulations } = useStore()
  const [searchText, setSearchText] = useState('')
  const [previewVisible, setPreviewVisible] = useState(false)
  const [selectedReport, setSelectedReport] = useState<Report | null>(null)

  const columns: ColumnsType<Report> = [
    {
      title: '报告名称',
      dataIndex: 'name',
      key: 'name',
      width: 300,
      render: (text, record) => (
        <div
          className="cursor-pointer hover:text-primary-600"
          onClick={() => {
            setSelectedReport(record)
            setPreviewVisible(true)
          }}
        >
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary-600" />
            <span className="font-medium">{text}</span>
          </div>
        </div>
      ),
    },
    {
      title: '所属任务',
      dataIndex: 'simulationId',
      key: 'simulationId',
      width: 280,
      render: (simId) => {
        const sim = simulations.find((s) => s.id === simId)
        return <span className="text-gray-600">{sim?.name || '未知任务'}</span>
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status) => (
        <Tag
          color={status === 'ready' ? 'success' : status === 'generating' ? 'processing' : 'error'}
        >
          {status === 'ready' ? '已生成' : status === 'generating' ? '生成中' : '生成失败'}
        </Tag>
      ),
    },
    {
      title: '生成时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (date) => dayjs(date).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_, record) => (
        <div className="flex gap-2">
          <Button
            size="small"
            icon={<Eye className="w-3 h-3" />}
            onClick={() => {
              setSelectedReport(record)
              setPreviewVisible(true)
            }}
          >
            预览
          </Button>
          <Button
            size="small"
            icon={<Download className="w-3 h-3" />}
            type="primary"
            disabled={record.status !== 'ready'}
            className="bg-primary-600"
            onClick={() => message.success('报告下载已开始')}
          >
            下载
          </Button>
        </div>
      ),
    },
  ]

  const exportOptions = [
    { label: '按断面导出地形数据', icon: FileSpreadsheet },
    { label: '按时段导出粒径数据', icon: FileSpreadsheet },
    { label: '导出冲淤数据（Excel）', icon: FileSpreadsheet },
    { label: '导出输沙率曲线数据', icon: FileSpreadsheet },
  ]

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <Card className="shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center">
              <FileText className="w-6 h-6 text-primary-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">总报告数</p>
              <p className="text-2xl font-bold text-gray-800">{reports.length}</p>
            </div>
          </div>
        </Card>
        <Card className="shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
              <FileText className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">已生成</p>
              <p className="text-2xl font-bold text-gray-800">
                {reports.filter((r) => r.status === 'ready').length}
              </p>
            </div>
          </div>
        </Card>
        <Card className="shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
              <FileText className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">生成中</p>
              <p className="text-2xl font-bold text-gray-800">
                {reports.filter((r) => r.status === 'generating').length}
              </p>
            </div>
          </div>
        </Card>
      </div>

      <Card title="数据导出" className="shadow-sm">
        <div className="grid grid-cols-4 gap-4">
          {exportOptions.map((option, index) => (
            <div
              key={index}
              className="p-4 border border-gray-200 rounded-xl hover:border-primary-400 hover:bg-primary-50 cursor-pointer transition-all group"
              onClick={() => message.success(`${option.label} 导出已开始`)}
            >
              <option.icon className="w-8 h-8 text-primary-600 mb-2 group-hover:scale-110 transition-transform" />
              <p className="text-sm font-medium text-gray-800">{option.label}</p>
            </div>
          ))}
        </div>
      </Card>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="搜索报告名称..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-72 pl-10"
            />
          </div>
          <Select defaultValue="all" style={{ width: 140 }}>
            <Option value="all">全部状态</Option>
            <Option value="ready">已生成</Option>
            <Option value="generating">生成中</Option>
          </Select>
          <Button icon={<Calendar className="w-4 h-4" />}>时间筛选</Button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <Table
          columns={columns}
          dataSource={reports}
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
        title="报告预览"
        open={previewVisible}
        onCancel={() => setPreviewVisible(false)}
        footer={[
          <Button key="close" onClick={() => setPreviewVisible(false)}>
            关闭
          </Button>,
          <Button
            key="download"
            type="primary"
            icon={<Download className="w-4 h-4" />}
            className="bg-primary-600"
            onClick={() => {
              message.success('报告下载已开始')
              setPreviewVisible(false)
            }}
          >
            下载PDF
          </Button>,
        ]}
        width={900}
      >
        {selectedReport && (
          <div className="bg-gray-50 rounded-lg p-8 min-h-96">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-gray-800 mb-2">河流泥沙输移模拟报告</h2>
              <p className="text-gray-500">{selectedReport.name}</p>
              <p className="text-sm text-gray-400 mt-1">
                生成时间：{dayjs(selectedReport.createdAt).format('YYYY年MM月DD日 HH:mm')}
              </p>
            </div>

            <div className="space-y-6">
              <div className="bg-white p-6 rounded-lg shadow-sm">
                <h3 className="font-semibold text-gray-800 mb-4">一、冲淤分布图</h3>
                <div className="h-48 bg-gradient-to-r from-blue-100 via-green-100 to-orange-100 rounded-lg flex items-center justify-center">
                  <p className="text-gray-500">冲淤分布热力图</p>
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-sm">
                <h3 className="font-semibold text-gray-800 mb-4">二、主流轨迹</h3>
                <div className="h-32 bg-gradient-to-r from-cyan-100 to-blue-100 rounded-lg flex items-center justify-center">
                  <p className="text-gray-500">主流轨迹线图</p>
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-sm">
                <h3 className="font-semibold text-gray-800 mb-4">三、输沙率曲线</h3>
                <div className="h-32 bg-gradient-to-r from-green-100 to-emerald-100 rounded-lg flex items-center justify-center">
                  <p className="text-gray-500">输沙率变化曲线图</p>
                </div>
              </div>

              <div className="bg-white p-6 rounded-lg shadow-sm">
                <h3 className="font-semibold text-gray-800 mb-4">四、水深预测</h3>
                <div className="h-32 bg-gradient-to-r from-blue-100 to-indigo-100 rounded-lg flex items-center justify-center">
                  <p className="text-gray-500">水深预测等值线图</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
