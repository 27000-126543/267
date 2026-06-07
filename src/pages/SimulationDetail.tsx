import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  AlertTriangle,
  FileText,
  Settings,
  RefreshCw,
  Download,
  Play,
  Pause,
  Square,
  Layers,
  Activity,
  TrendingUp,
  Waves,
  MapPin,
  Clock,
  CheckCircle,
  XCircle,
} from 'lucide-react'
import ReactECharts from 'echarts-for-react'
import { Button, Tag, Progress, Timeline, Card, Tabs, message, Modal, Form, Input, Select, Steps } from 'antd'

const { Step } = Steps
import { useStore } from '@/store/useStore'
import { statusLabels, warningTypeLabels } from '@/data/mockData'
import dayjs from 'dayjs'
import type { MonitorData, Simulation as SimulationType } from '@/types'
import { api } from '@/services/api'

const { TabPane } = Tabs
const { TextArea } = Input
const { Option } = Select

const statusSteps = [
  { key: 'pending', label: '待校验', icon: Clock },
  { key: 'meshing', label: '网格生成', icon: Layers },
  { key: 'initializing', label: '初始化', icon: RefreshCw },
  { key: 'flow_calc', label: '水流计算', icon: Waves },
  { key: 'sediment_calc', label: '泥沙输移', icon: Activity },
  { key: 'bed_evolution', label: '河床演变', icon: TrendingUp },
  { key: 'completed', label: '完成', icon: CheckCircle },
]

export default function SimulationDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { simulations, socket, monitorData: storeMonitorData, startSimulation, stopSimulation, handleWarning, currentUser, fetchSimulationDetail } = useStore()
  const [simulation, setSimulation] = useState<SimulationType | undefined>(simulations.find((s) => s.id === id))
  const [monitorData, setMonitorData] = useState<MonitorData[]>(storeMonitorData)
  const [simWarnings, setSimWarnings] = useState<any[]>([])
  const [simLogs, setSimLogs] = useState<any[]>([])
  const [warningModalVisible, setWarningModalVisible] = useState(false)
  const [selectedWarning, setSelectedWarning] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [form] = Form.useForm()

  useEffect(() => {
    if (id) {
      loadData()
    }
  }, [id])

  useEffect(() => {
    const sim = simulations.find((s) => s.id === id)
    if (sim) {
      setSimulation(sim)
    }
  }, [simulations, id])

  useEffect(() => {
    setMonitorData(storeMonitorData)
  }, [storeMonitorData])

  useEffect(() => {
    if (socket && id) {
      socket.emit('simulation:subscribe', id)

      const handleStatusUpdate = (data: any) => {
        if (data.id === id) {
          setSimulation((prev) => prev ? { ...prev, status: data.status, progress: data.progress } : undefined)
        }
      }

      const handleMonitorData = (data: any) => {
        if (data.simulationId === id) {
          setMonitorData((prev) => {
            const newData = [...prev, data.data]
            if (newData.length > 100) newData.shift()
            return newData
          })
        }
      }

      const handleNewWarning = (warning: any) => {
        if (warning.simulationId === id) {
          setSimWarnings((prev) => [warning, ...prev])
        }
      }

      socket.on('simulation:update', handleStatusUpdate)
      socket.on('monitor:data', handleMonitorData)
      socket.on('warning:new', handleNewWarning)

      return () => {
        socket.off('simulation:update', handleStatusUpdate)
        socket.off('monitor:data', handleMonitorData)
        socket.off('warning:new', handleNewWarning)
        socket.emit('simulation:unsubscribe', id)
      }
    }
  }, [socket, id])

  const loadData = async () => {
    if (!id) return
    try {
      setLoading(true)
      const data = await fetchSimulationDetail(id)
      setSimulation(data.simulation)
      setSimWarnings(data.warnings)
      setSimLogs(data.logs)
      setMonitorData(data.monitorData)
    } catch (e) {
      message.error('加载数据失败')
    } finally {
      setLoading(false)
    }
  }

  const handleStart = async () => {
    if (!id) return
    try {
      await startSimulation(id)
      message.success('模拟已启动')
    } catch (e: any) {
      message.error(e.message || '启动失败')
    }
  }

  const handleStop = async () => {
    if (!id) return
    try {
      await stopSimulation(id)
      message.success('模拟已停止')
    } catch (e: any) {
      message.error(e.message || '停止失败')
    }
  }

  if (!simulation) {
    return (
      <div className="text-center py-20">
        <p className="text-gray-500">未找到该模拟任务</p>
        <Button type="primary" onClick={() => navigate('/simulations')} className="mt-4">
          返回任务列表
        </Button>
      </div>
    )
  }

  const getCurrentStepIndex = () => {
    const index = statusSteps.findIndex((s) => s.key === simulation.status)
    return index === -1 ? statusSteps.length - 1 : index
  }

  const sedimentChartOption = {
    tooltip: { trigger: 'axis' },
    legend: { data: ['断面1', '断面2', '断面3', '断面4', '断面5'], top: 0 },
    grid: { left: '3%', right: '4%', bottom: '3%', top: 40, containLabel: true },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: monitorData.map((d) => d.timestamp),
    },
    yAxis: { type: 'value', name: '含沙量 (kg/m³)' },
    series: [0, 1, 2, 3, 4].map((i) => ({
      name: `断面${i + 1}`,
      type: 'line',
      smooth: true,
      symbol: 'none',
      data: monitorData.map((d) => d.sedimentConcentration[i]?.toFixed(2) || 0),
    })),
  }

  const erosionChartOption = {
    tooltip: { trigger: 'axis' },
    legend: { data: ['断面1', '断面2', '断面3'], top: 0 },
    grid: { left: '3%', right: '4%', bottom: '3%', top: 40, containLabel: true },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: monitorData.map((d) => d.timestamp),
    },
    yAxis: { type: 'value', name: '冲淤速率 (m/day)' },
    series: [0, 1, 2].map((i) => ({
      name: `断面${i + 1}`,
      type: 'line',
      smooth: true,
      symbol: 'none',
      areaStyle: { opacity: 0.1 },
      data: monitorData.map((d) => d.erosionRate[i]?.toFixed(3) || 0),
    })),
  }

  const bedHeatmapOption = {
    tooltip: { position: 'top' },
    grid: { height: '50%', top: '10%' },
    xAxis: {
      type: 'category',
      data: Array.from({ length: 20 }, (_, i) => `${i * 50}m`),
      splitArea: { show: true },
    },
    yAxis: {
      type: 'category',
      data: ['左岸', '左滩', '主槽', '右滩', '右岸'],
      splitArea: { show: true },
    },
    visualMap: {
      min: -2,
      max: 2,
      calculable: true,
      orient: 'horizontal',
      left: 'center',
      bottom: '5%',
      inRange: {
        color: ['#E71D36', '#FF6B35', '#FFFFE0', '#2EC4B6', '#3E92CC'],
      },
    },
    series: [
      {
        name: '冲淤厚度',
        type: 'heatmap',
        data: Array.from({ length: 20 }, (_, x) =>
          Array.from({ length: 5 }, (_, y) => [x, y, (Math.random() - 0.5) * 4])
        ).flat(),
        label: { show: false },
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowColor: 'rgba(0, 0, 0, 0.5)',
          },
        },
      },
    ],
  }

  const handleWarningReview = async (values: any) => {
    if (selectedWarning) {
      try {
        await handleWarning(selectedWarning.id, {
          status: 'reviewed',
          reviewComment: values.comment,
          applyAdjustment: values.action !== 'continue',
        })
        message.success('预警复核完成')
        setWarningModalVisible(false)
        form.resetFields()
        loadData()
      } catch (e: any) {
        message.error(e.message || '处理失败')
      }
    }
  }

  const openWarningModal = (warning: any) => {
    setSelectedWarning(warning)
    setWarningModalVisible(true)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            type="text"
            icon={<ArrowLeft className="w-5 h-5" />}
            onClick={() => navigate(-1)}
            className="p-0"
          />
          <div>
            <h2 className="text-2xl font-bold text-gray-800">{simulation.name}</h2>
            <div className="flex items-center gap-3 mt-1">
              <span className="flex items-center gap-1 text-sm text-gray-500">
                <MapPin className="w-4 h-4" />
                {simulation.riverSection}
              </span>
              <Tag
                color={simulation.status === 'completed' ? 'success' : simulation.status === 'error' ? 'error' : 'processing'}
                icon={simulation.status === 'error' ? <XCircle className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              >
                {statusLabels[simulation.status]}
              </Tag>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {simulation.status === 'pending' && (
            <Button
              type="primary"
              icon={<Play className="w-4 h-4" />}
              onClick={handleStart}
              className="bg-accent-green hover:bg-accent-green/90"
            >
              开始模拟
            </Button>
          )}
          {!['pending', 'completed', 'error'].includes(simulation.status) && (
            <>
              <Button icon={<Pause className="w-4 h-4" />} disabled>暂停</Button>
              <Button
                icon={<Square className="w-4 h-4" />}
                danger
                onClick={handleStop}
              >
                终止
              </Button>
            </>
          )}
          <Button icon={<RefreshCw className="w-4 h-4" />} onClick={loadData}>刷新</Button>
          <Button icon={<Download className="w-4 h-4" />}>导出数据</Button>
          <Button icon={<FileText className="w-4 h-4" />} type="primary" className="bg-primary-600">
            生成报告
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h3 className="font-semibold text-gray-800 mb-4">计算状态流转</h3>
        <div className="flex items-center justify-between">
          <Steps current={getCurrentStepIndex()} size="small" className="flex-1">
            {statusSteps.map((step) => (
              <Step
                key={step.key}
                title={step.label}
                icon={<step.icon className="w-4 h-4" />}
              />
            ))}
          </Steps>
          <div className="ml-6 flex items-center gap-3">
            <Progress
              type="circle"
              percent={simulation.progress}
              width={60}
              strokeColor={{
                '0%': '#3E92CC',
                '100%': '#2EC4B6',
              }}
            />
            <span className="text-sm text-gray-600">
              总进度 <span className="font-bold text-gray-800">{simulation.progress}%</span>
            </span>
          </div>
        </div>
      </div>

      <Tabs defaultActiveKey="monitor" className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <TabPane tab="实时监控" key="monitor">
          <div className="space-y-6">
            <div className="grid grid-cols-4 gap-4">
              <Card className="text-center">
                <p className="text-sm text-gray-500 mb-1">平均含沙量</p>
                <p className="text-2xl font-bold text-primary-600">
                  {monitorData[monitorData.length - 1]?.sedimentConcentration[0]?.toFixed(2) || 0} <span className="text-sm font-normal text-gray-500">kg/m³</span>
                </p>
              </Card>
              <Card className="text-center">
                <p className="text-sm text-gray-500 mb-1">最大冲淤速率</p>
                <p className="text-2xl font-bold text-accent-orange">
                  {Math.max(...monitorData[monitorData.length - 1]?.erosionRate.map(Math.abs) || [0]).toFixed(3)} <span className="text-sm font-normal text-gray-500">m/day</span>
                </p>
              </Card>
              <Card className="text-center">
                <p className="text-sm text-gray-500 mb-1">主槽摆动量</p>
                <p className="text-2xl font-bold text-accent-green">
                  {monitorData[monitorData.length - 1]?.channelShift.toFixed(1) || 0} <span className="text-sm font-normal text-gray-500">m</span>
                </p>
              </Card>
              <Card className="text-center">
                <p className="text-sm text-gray-500 mb-1">预警数量</p>
                <p className="text-2xl font-bold text-accent-red">
                  {simWarnings.filter(w => w.status === 'pending').length} <span className="text-sm font-normal text-gray-500">条</span>
                </p>
              </Card>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <Card title="含沙量实时变化曲线" className="shadow-sm">
                <ReactECharts option={sedimentChartOption} style={{ height: 300 }} />
              </Card>
              <Card title="冲淤速率变化曲线" className="shadow-sm">
                <ReactECharts option={erosionChartOption} style={{ height: 300 }} />
              </Card>
            </div>

            <Card title="河床冲淤分布热力图" className="shadow-sm">
              <ReactECharts option={bedHeatmapOption} style={{ height: 350 }} />
            </Card>
          </div>
        </TabPane>

        <TabPane tab={`预警信息 (${simWarnings.length})`} key="warnings">
          <div className="space-y-4">
            {simWarnings.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <AlertTriangle className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>暂无预警信息</p>
              </div>
            ) : (
              simWarnings.map((warning) => (
                <div
                  key={warning.id}
                  className={`p-4 rounded-xl border-l-4 ${
                    warning.level === 'critical'
                      ? 'bg-red-50 border-red-500'
                      : warning.level === 'danger'
                      ? 'bg-orange-50 border-orange-500'
                      : warning.level === 'warning'
                      ? 'bg-yellow-50 border-yellow-500'
                      : 'bg-blue-50 border-blue-500'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Tag color={warning.level === 'critical' ? 'red' : warning.level === 'danger' ? 'orange' : warning.level === 'warning' ? 'gold' : 'blue'}>
                          {warning.level === 'critical' ? '严重' : warning.level === 'danger' ? '危险' : warning.level === 'warning' ? '警告' : '提示'}
                        </Tag>
                        <span className="font-medium text-gray-800">{warningTypeLabels[warning.type]}</span>
                        <span className="text-sm text-gray-500">· {warning.location}</span>
                      </div>
                      <p className="text-sm text-gray-600">{warning.description}</p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                        <span>当前值：{warning.value} / 阈值：{warning.threshold}</span>
                        <span>{dayjs(warning.createdAt).format('YYYY-MM-DD HH:mm:ss')}</span>
                      </div>
                      {warning.reviewComment && (
                        <div className="mt-3 p-3 bg-white rounded-lg text-sm">
                          <span className="text-gray-500">复核意见：</span>
                          <span className="text-gray-700">{warning.reviewComment}</span>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {warning.status === 'pending' && (
                        <Button
                          type="primary"
                          size="small"
                          onClick={() => openWarningModal(warning)}
                          className="bg-primary-600"
                        >
                          复核处理
                        </Button>
                      )}
                      <Tag color={warning.status === 'pending' ? 'processing' : 'success'}>
                        {warning.status === 'pending' ? '待处理' : warning.status === 'reviewed' ? '已复核' : '已解决'}
                      </Tag>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </TabPane>

        <TabPane tab="计算日志" key="logs">
          <Timeline
            items={simLogs.map((log) => ({
              color: log.level === 'error' ? 'red' : log.level === 'warning' ? 'orange' : log.level === 'success' ? 'green' : 'blue',
              children: (
                <div className="pb-4">
                  <p className="font-medium text-gray-800">{log.message}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {statusLabels[log.step]} · {dayjs(log.timestamp).format('YYYY-MM-DD HH:mm:ss')}
                  </p>
                </div>
              ),
            }))}
          />
        </TabPane>

        <TabPane tab="参数配置" key="params">
          <div className="grid grid-cols-3 gap-6">
            <Card title="基本参数" className="shadow-sm">
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-500">模拟时长</span>
                  <span className="font-medium">{simulation.parameters.simulationDuration} 小时</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">时间步长</span>
                  <span className="font-medium">{simulation.parameters.timeStep} 秒</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">网格分辨率</span>
                  <span className="font-medium">{simulation.parameters.gridResolution} 米</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">泥沙分层数</span>
                  <span className="font-medium">{simulation.parameters.sedimentLayers} 层</span>
                </div>
              </div>
            </Card>
            <Card title="物理模型" className="shadow-sm">
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-500">湍流模型</span>
                  <span className="font-medium">{simulation.parameters.turbulenceModel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">糙率系数</span>
                  <span className="font-medium">{simulation.parameters.roughnessCoefficient}</span>
                </div>
              </div>
            </Card>
            <Card title="文件信息" className="shadow-sm">
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-500">地形文件</span>
                  <span className="font-medium text-sm truncate max-w-32">{simulation.terrainFile}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">流量文件</span>
                  <span className="font-medium text-sm truncate max-w-32">{simulation.flowFile}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">泥沙文件</span>
                  <span className="font-medium text-sm truncate max-w-32">{simulation.sedimentFile}</span>
                </div>
              </div>
            </Card>
          </div>
        </TabPane>
      </Tabs>

      <Modal
        title="预警复核处理"
        open={warningModalVisible}
        onCancel={() => setWarningModalVisible(false)}
        footer={null}
        width={600}
      >
        {selectedWarning && (
          <Form form={form} layout="vertical" onFinish={handleWarningReview}>
            <div className="mb-6 p-4 bg-gray-50 rounded-xl">
              <div className="flex items-center gap-2 mb-2">
                <Tag color={selectedWarning.level === 'critical' ? 'red' : 'orange'}>
                  {selectedWarning.level === 'critical' ? '严重' : '危险'}
                </Tag>
                <span className="font-medium">{warningTypeLabels[selectedWarning.type]}</span>
              </div>
              <p className="text-sm text-gray-600">{selectedWarning.description}</p>
              <p className="text-xs text-gray-500 mt-2">
                位置：{selectedWarning.location} | 当前值：{selectedWarning.value} / 阈值：{selectedWarning.threshold}
              </p>
            </div>

            <Form.Item
              name="action"
              label="处理方式"
              rules={[{ required: true, message: '请选择处理方式' }]}
            >
              <Select placeholder="请选择处理方式">
                <Option value="continue">继续计算，无需调整</Option>
                <Option value="adjust_gate">调整闸门调度方案</Option>
                <Option value="adjust_riprap">调整抛石防护方案</Option>
                <Option value="adjust_both">同时调整闸门和抛石方案</Option>
              </Select>
            </Form.Item>

            <Form.Item
              name="comment"
              label="复核意见"
              rules={[{ required: true, message: '请输入复核意见' }]}
            >
              <TextArea rows={4} placeholder="请输入详细的复核意见..." />
            </Form.Item>

            <div className="flex justify-end gap-3 pt-4">
              <Button onClick={() => setWarningModalVisible(false)}>取消</Button>
              <Button type="primary" htmlType="submit" className="bg-primary-600">
                提交复核
              </Button>
            </div>
          </Form>
        )}
      </Modal>
    </div>
  )
}
