import { useNavigate } from 'react-router-dom'
import {
  Layers,
  AlertTriangle,
  FileText,
  CheckSquare,
  TrendingUp,
  Target,
  Clock,
  PlusCircle,
  ChevronRight,
  Activity,
  BarChart3,
} from 'lucide-react'
import ReactECharts from 'echarts-for-react'
import { useStore } from '@/store/useStore'
import { statusLabels } from '@/data/mockData'
import dayjs from 'dayjs'
import { Progress, Tag } from 'antd'

const statusColors: Record<string, string> = {
  pending: 'default',
  meshing: 'processing',
  initializing: 'processing',
  flow_calc: 'processing',
  sediment_calc: 'processing',
  bed_evolution: 'processing',
  completed: 'success',
  error: 'error',
}

export default function Dashboard() {
  const navigate = useNavigate()
  const { simulations, warnings, analytics, approvals } = useStore()

  const runningSimulations = simulations.filter((s) => !['completed', 'error', 'pending'].includes(s.status))
  const pendingWarnings = warnings.filter((w) => w.status === 'pending')
  const pendingApprovals = approvals.filter((a) => a.status === 'pending')

  const statCards = [
    {
      title: '总模拟任务',
      value: analytics.totalSimulations,
      icon: Layers,
      color: 'from-primary-500 to-primary-700',
      trend: '+12%',
      trendUp: true,
    },
    {
      title: '今日预警',
      value: analytics.warningsToday,
      icon: AlertTriangle,
      color: 'from-accent-orange to-orange-600',
      trend: '+3',
      trendUp: false,
    },
    {
      title: '预测准确度',
      value: `${analytics.predictionAccuracy}%`,
      icon: Target,
      color: 'from-accent-green to-emerald-600',
      trend: '+2.1%',
      trendUp: true,
    },
    {
      title: '平均响应时间',
      value: `${analytics.averageResponseTime}min`,
      icon: Clock,
      color: 'from-purple-500 to-purple-700',
      trend: '-1.5min',
      trendUp: true,
    },
  ]

  const completionRateOption = {
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: {
      type: 'category',
      data: analytics.dailyTrend.map((d) => d.date),
      axisLine: { lineStyle: { color: '#E5E7EB' } },
      axisLabel: { color: '#6B7280' },
    },
    yAxis: {
      type: 'value',
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { lineStyle: { color: '#F3F4F6' } },
      axisLabel: { color: '#6B7280' },
    },
    series: [
      {
        data: analytics.dailyTrend.map((d) => d.value),
        type: 'bar',
        barWidth: 20,
        itemStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: '#3E92CC' },
              { offset: 1, color: '#0A2463' },
            ],
          },
          borderRadius: [4, 4, 0, 0],
        },
      },
    ],
  }

  const accuracyTrendOption = {
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: {
      type: 'category',
      data: analytics.accuracyTrend.map((d) => d.date),
      boundaryGap: false,
      axisLine: { lineStyle: { color: '#E5E7EB' } },
      axisLabel: { color: '#6B7280' },
    },
    yAxis: {
      type: 'value',
      min: 80,
      max: 100,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { lineStyle: { color: '#F3F4F6' } },
      axisLabel: { color: '#6B7280', formatter: '{value}%' },
    },
    series: [
      {
        data: analytics.accuracyTrend.map((d) => d.value),
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 8,
        lineStyle: { color: '#2EC4B6', width: 3 },
        itemStyle: { color: '#2EC4B6' },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(46, 196, 182, 0.3)' },
              { offset: 1, color: 'rgba(46, 196, 182, 0.05)' },
            ],
          },
        },
      },
    ],
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-6">
        {statCards.map((card, index) => (
          <div
            key={index}
            className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">{card.title}</p>
                <p className="text-3xl font-bold text-gray-800">{card.value}</p>
                <div className={`mt-2 text-sm ${card.trendUp ? 'text-accent-green' : 'text-accent-orange'}`}>
                  {card.trend} 较上周
                </div>
              </div>
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${card.color} flex items-center justify-center shadow-lg`}>
                <card.icon className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-primary-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-800">模拟任务完成趋势</h3>
                <p className="text-sm text-gray-500">近7日任务完成数量统计</p>
              </div>
            </div>
            <button
              onClick={() => navigate('/simulations')}
              className="flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700 font-medium"
            >
              查看全部 <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <ReactECharts option={completionRateOption} style={{ height: 280 }} />
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-accent-green/10 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-accent-green" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-800">预测准确度趋势</h3>
              <p className="text-sm text-gray-500">近7日模型准确率</p>
            </div>
          </div>
          <ReactECharts option={accuracyTrendOption} style={{ height: 280 }} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
                <Activity className="w-5 h-5 text-blue-600" />
              </div>
              <h3 className="font-semibold text-gray-800">进行中的任务</h3>
            </div>
            <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
              {runningSimulations.length} 个
            </span>
          </div>
          <div className="space-y-4 max-h-72 overflow-y-auto">
            {runningSimulations.slice(0, 4).map((sim) => (
              <div
                key={sim.id}
                onClick={() => navigate(`/simulations/${sim.id}`)}
                className="p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between mb-2">
                  <p className="font-medium text-gray-800 text-sm truncate flex-1 mr-2">{sim.name}</p>
                  <Tag color={statusColors[sim.status] as any}>{statusLabels[sim.status]}</Tag>
                </div>
                <Progress percent={sim.progress} size="small" strokeColor="#3E92CC" />
                <p className="text-xs text-gray-500 mt-2">
                  河段：{sim.riverSection}
                </p>
              </div>
            ))}
          </div>
          <button
            onClick={() => navigate('/simulations')}
            className="w-full mt-4 py-2 text-center text-sm text-primary-600 hover:bg-primary-50 rounded-lg font-medium transition-colors"
          >
            查看所有任务
          </button>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <h3 className="font-semibold text-gray-800">待处理预警</h3>
            </div>
            <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-medium">
              {pendingWarnings.length} 条
            </span>
          </div>
          <div className="space-y-3 max-h-72 overflow-y-auto">
            {pendingWarnings.slice(0, 4).map((warning) => (
              <div
                key={warning.id}
                onClick={() => navigate('/warnings')}
                className="p-4 bg-red-50 rounded-xl hover:bg-red-100 transition-colors cursor-pointer border-l-4 border-accent-red"
              >
                <div className="flex items-start justify-between">
                  <p className="font-medium text-gray-800 text-sm">{warning.location}</p>
                  <Tag color="error" className="text-xs">
                    {warning.level === 'critical' ? '严重' : warning.level === 'danger' ? '危险' : '警告'}
                  </Tag>
                </div>
                <p className="text-xs text-gray-600 mt-1">{warning.description}</p>
                <p className="text-xs text-gray-400 mt-2">{dayjs(warning.createdAt).format('HH:mm')}</p>
              </div>
            ))}
          </div>
          <button
            onClick={() => navigate('/warnings')}
            className="w-full mt-4 py-2 text-center text-sm text-primary-600 hover:bg-primary-50 rounded-lg font-medium transition-colors"
          >
            进入预警中心
          </button>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
                <CheckSquare className="w-5 h-5 text-amber-600" />
              </div>
              <h3 className="font-semibold text-gray-800">待审批</h3>
            </div>
            <span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-sm font-medium">
              {pendingApprovals.length} 项
            </span>
          </div>
          <div className="space-y-3 max-h-72 overflow-y-auto">
            {pendingApprovals.slice(0, 4).map((approval) => {
              const sim = simulations.find((s) => s.id === approval.simulationId)
              return (
                <div
                  key={approval.id}
                  onClick={() => navigate('/approvals')}
                  className="p-4 bg-amber-50 rounded-xl hover:bg-amber-100 transition-colors cursor-pointer"
                >
                  <p className="font-medium text-gray-800 text-sm truncate">{sim?.name || '未知任务'}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {approval.level === 1 ? '一级审批（专家验证）' : '二级审批（总工确认）'}
                  </p>
                  <p className="text-xs text-gray-400 mt-2">{dayjs(approval.createdAt).format('YYYY-MM-DD HH:mm')}</p>
                </div>
              )
            })}
          </div>
          <button
            onClick={() => navigate('/approvals')}
            className="w-full mt-4 py-2 text-center text-sm text-primary-600 hover:bg-primary-50 rounded-lg font-medium transition-colors"
          >
            进入审批中心
          </button>
        </div>
      </div>

      <div className="flex gap-4">
        <button
          onClick={() => navigate('/simulations/new')}
          className="flex-1 py-4 bg-gradient-to-r from-primary-600 to-primary-800 text-white font-semibold rounded-2xl hover:from-primary-700 hover:to-primary-900 transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-3"
        >
          <PlusCircle className="w-6 h-6" />
          新建模拟任务
        </button>
        <button
          onClick={() => navigate('/reports')}
          className="px-8 py-4 bg-white border border-gray-200 text-gray-700 font-semibold rounded-2xl hover:bg-gray-50 transition-all shadow-sm flex items-center justify-center gap-3"
        >
          <FileText className="w-6 h-6 text-primary-600" />
          查看报告
        </button>
      </div>
    </div>
  )
}
