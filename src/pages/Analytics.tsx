import { BarChart3, TrendingUp, Target, Clock, CheckCircle, AlertTriangle, Calendar, Download } from 'lucide-react'
import { Card, Button, DatePicker, Select, message } from 'antd'
import ReactECharts from 'echarts-for-react'
import { useStore } from '@/store/useStore'
import dayjs from 'dayjs'

const { RangePicker } = DatePicker
const { Option } = Select

export default function Analytics() {
  const { analytics, simulations, warnings } = useStore()

  const completionTrendOption = {
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: {
      type: 'category',
      data: analytics.dailyTrend.map((d) => d.date),
      axisLine: { lineStyle: { color: '#E5E7EB' } },
    },
    yAxis: { type: 'value', name: '任务数' },
    series: [
      {
        name: '完成任务数',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 8,
        data: analytics.dailyTrend.map((d) => d.value),
        lineStyle: { color: '#3E92CC', width: 3 },
        itemStyle: { color: '#3E92CC' },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(62, 146, 204, 0.3)' },
              { offset: 1, color: 'rgba(62, 146, 204, 0.05)' },
            ],
          },
        },
      },
    ],
  }

  const accuracyTrendOption = {
    tooltip: { trigger: 'axis', formatter: '{b}<br/>预测准确度: {c}%' },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: {
      type: 'category',
      data: analytics.accuracyTrend.map((d) => d.date),
      axisLine: { lineStyle: { color: '#E5E7EB' } },
    },
    yAxis: { type: 'value', min: 80, max: 100, name: '准确度 (%)' },
    series: [
      {
        name: '预测准确度',
        type: 'bar',
        barWidth: 30,
        data: analytics.accuracyTrend.map((d) => d.value),
        itemStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: '#2EC4B6' },
              { offset: 1, color: '#2EC4B6' },
            ],
          },
          borderRadius: [4, 4, 0, 0],
        },
      },
    ],
  }

  const warningTypeOption = {
    tooltip: { trigger: 'item' },
    legend: { bottom: 0 },
    series: [
      {
        name: '预警类型分布',
        type: 'pie',
        radius: ['40%', '70%'],
        avoidLabelOverlap: false,
        itemStyle: { borderRadius: 10, borderColor: '#fff', borderWidth: 2 },
        label: { show: false },
        emphasis: {
          label: { show: true, fontSize: 14, fontWeight: 'bold' },
        },
        labelLine: { show: false },
        data: [
          { value: 35, name: '含沙量异常', itemStyle: { color: '#3E92CC' } },
          { value: 28, name: '冲淤速率异常', itemStyle: { color: '#FF6B35' } },
          { value: 15, name: '主槽摆动', itemStyle: { color: '#2EC4B6' } },
          { value: 12, name: '堤防安全威胁', itemStyle: { color: '#E71D36' } },
          { value: 10, name: '非物理冲刷坑', itemStyle: { color: '#8B5CF6' } },
        ],
      },
    ],
  }

  const responseTimeOption = {
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: {
      type: 'category',
      data: ['0-5min', '5-10min', '10-20min', '20-30min', '30min+'],
    },
    yAxis: { type: 'value', name: '预警数量' },
    series: [
      {
        name: '响应时间分布',
        type: 'bar',
        barWidth: 40,
        data: [15, 32, 25, 18, 10],
        itemStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: '#FF6B35' },
              { offset: 1, color: '#FF9F1C' },
            ],
          },
          borderRadius: [4, 4, 0, 0],
        },
      },
    ],
  }

  const stats = [
    { label: '模拟完成率', value: `${analytics.completionRate}%`, icon: CheckCircle, color: 'from-green-500 to-emerald-600', trend: '+3.2%' },
    { label: '预测准确度', value: `${analytics.predictionAccuracy}%`, icon: Target, color: 'from-primary-500 to-primary-700', trend: '+1.8%' },
    { label: '平均响应时间', value: `${analytics.averageResponseTime}min`, icon: Clock, color: 'from-orange-500 to-amber-600', trend: '-0.8min' },
    { label: '今日预警数', value: analytics.warningsToday, icon: AlertTriangle, color: 'from-red-500 to-red-700', trend: '+2' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <RangePicker
            defaultValue={[dayjs().subtract(7, 'day'), dayjs()]}
            size="large"
          />
          <Select defaultValue="all" size="large" style={{ width: 160 }}>
            <Option value="all">全部河段</Option>
            <Option value="yangtze">长江流域</Option>
            <Option value="yellow">黄河流域</Option>
            <Option value="pearl">珠江流域</Option>
          </Select>
        </div>
        <Button
          icon={<Download className="w-4 h-4" />}
          onClick={() => message.success('性能报告导出中...')}
        >
          导出日报
        </Button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <Card key={index} className="shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">{stat.label}</p>
                <p className="text-3xl font-bold text-gray-800">{stat.value}</p>
                <p className="text-xs text-accent-green mt-2">{stat.trend} 较昨日</p>
              </div>
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center shadow-lg`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-6">
        <Card title="模拟任务完成趋势" className="shadow-sm">
          <ReactECharts option={completionTrendOption} style={{ height: 300 }} />
        </Card>
        <Card title="预测准确度趋势" className="shadow-sm">
          <ReactECharts option={accuracyTrendOption} style={{ height: 300 }} />
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <Card title="预警类型分布" className="shadow-sm">
          <ReactECharts option={warningTypeOption} style={{ height: 300 }} />
        </Card>
        <Card title="预警响应时间分布" className="shadow-sm">
          <ReactECharts option={responseTimeOption} style={{ height: 300 }} />
        </Card>
      </div>

      <Card
        title="每日性能看板"
        className="shadow-sm"
        extra={
          <Button icon={<Calendar className="w-4 h-4" />} onClick={() => message.success('已生成今日性能看板')}>
            生成今日看板
          </Button>
        }
      >
        <div className="grid grid-cols-5 gap-4 text-center">
          <div className="p-4 bg-gray-50 rounded-xl">
            <p className="text-sm text-gray-500">总模拟任务</p>
            <p className="text-2xl font-bold text-gray-800 mt-1">{analytics.totalSimulations}</p>
          </div>
          <div className="p-4 bg-green-50 rounded-xl">
            <p className="text-sm text-gray-500">完成率</p>
            <p className="text-2xl font-bold text-green-600 mt-1">{analytics.completionRate}%</p>
          </div>
          <div className="p-4 bg-blue-50 rounded-xl">
            <p className="text-sm text-gray-500">预测准确度</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">{analytics.predictionAccuracy}%</p>
          </div>
          <div className="p-4 bg-orange-50 rounded-xl">
            <p className="text-sm text-gray-500">平均响应</p>
            <p className="text-2xl font-bold text-orange-600 mt-1">{analytics.averageResponseTime}min</p>
          </div>
          <div className="p-4 bg-red-50 rounded-xl">
            <p className="text-sm text-gray-500">待处理预警</p>
            <p className="text-2xl font-bold text-red-600 mt-1">{analytics.approvalsPending}</p>
          </div>
        </div>
      </Card>
    </div>
  )
}
