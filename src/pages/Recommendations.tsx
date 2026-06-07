import { Lightbulb, TrendingDown, Target, BarChart3, Play, Info } from 'lucide-react'
import { Card, Button, Progress, Tag, Table, message, Tooltip } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useStore } from '@/store/useStore'
import type { Recommendation } from '@/types'
import ReactECharts from 'echarts-for-react'

export default function Recommendations() {
  const { recommendations } = useStore()

  const comparisonOption = {
    tooltip: { trigger: 'axis' },
    legend: { data: ['现状淤积', '方案A', '方案B', '方案C'], top: 0 },
    grid: { left: '3%', right: '4%', bottom: '3%', top: 40, containLabel: true },
    xAxis: { type: 'category', data: ['1月', '2月', '3月', '4月', '5月', '6月', '7月'] },
    yAxis: { type: 'value', name: '淤积量 (万m³)' },
    series: [
      {
        name: '现状淤积',
        type: 'bar',
        data: [120, 200, 150, 80, 70, 110, 130],
        itemStyle: { color: '#E71D36' },
      },
      {
        name: '方案A',
        type: 'bar',
        data: [95, 160, 120, 65, 55, 90, 105],
        itemStyle: { color: '#2EC4B6' },
      },
      {
        name: '方案B',
        type: 'bar',
        data: [85, 145, 110, 60, 50, 80, 95],
        itemStyle: { color: '#3E92CC' },
      },
      {
        name: '方案C',
        type: 'bar',
        data: [75, 130, 100, 55, 45, 70, 85],
        itemStyle: { color: '#FF6B35' },
      },
    ],
  }

  const columns: ColumnsType<Recommendation> = [
    {
      title: '方案名称',
      dataIndex: 'name',
      key: 'name',
      width: 240,
      render: (text, record) => (
        <div>
          <p className="font-medium text-gray-800">{text}</p>
          <p className="text-xs text-gray-500">{record.riverSection}</p>
        </div>
      ),
    },
    {
      title: '预期减淤率',
      key: 'reduction',
      width: 150,
      render: (_, record) => (
        <div className="flex items-center gap-2">
          <TrendingDown className="w-4 h-4 text-accent-green" />
          <span className="font-bold text-accent-green">{record.expectedSedimentReduction}%</span>
        </div>
      ),
    },
    {
      title: '置信度',
      key: 'confidence',
      width: 200,
      render: (_, record) => (
        <div className="flex items-center gap-3">
          <Progress
            percent={record.confidence}
            size="small"
            strokeColor={record.confidence >= 90 ? '#2EC4B6' : record.confidence >= 80 ? '#3E92CC' : '#FF6B35'}
            showInfo={false}
            className="w-24"
          />
          <span className="text-sm font-medium">{record.confidence}%</span>
        </div>
      ),
    },
    {
      title: '参考历史模拟',
      key: 'history',
      width: 150,
      render: (_, record) => (
        <Tag color="blue">{record.historicalSimulations.length} 个</Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_, record) => (
        <div className="flex gap-2">
          <Button
            size="small"
            icon={<Play className="w-3 h-3" />}
            type="primary"
            className="bg-primary-600"
            onClick={() => message.success(`已应用方案：${record.name}`)}
          >
            应用方案
          </Button>
          <Button size="small" icon={<Info className="w-3 h-3" />}>
            详情
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        {recommendations.map((rec) => (
          <Card key={rec.id} className="shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-accent-orange to-amber-500 flex items-center justify-center">
                <Lightbulb className="w-6 h-6 text-white" />
              </div>
              <Tag color={rec.confidence >= 90 ? 'green' : rec.confidence >= 80 ? 'blue' : 'orange'}>
                置信度 {rec.confidence}%
              </Tag>
            </div>
            <h3 className="font-semibold text-gray-800 mb-1">{rec.name}</h3>
            <p className="text-xs text-gray-500 mb-4">{rec.riverSection}</p>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500">预期减淤</p>
                <p className="text-xl font-bold text-accent-green">{rec.expectedSedimentReduction}%</p>
              </div>
              <Button
                type="primary"
                size="small"
                className="bg-gradient-to-r from-primary-600 to-primary-800"
                onClick={() => message.success(`已应用方案：${rec.name}`)}
              >
                应用
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2">
          <Card title="不同调度方案减淤效果对比" className="shadow-sm">
            <ReactECharts option={comparisonOption} style={{ height: 350 }} />
          </Card>
        </div>
        <div className="space-y-4">
          <Card title="智能推荐说明" className="shadow-sm">
            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Target className="w-5 h-5 text-primary-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-gray-800">多目标优化</p>
                  <p className="text-gray-500 text-xs mt-1">
                    综合考虑减淤效果、发电效率、生态影响等多目标进行优化
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <BarChart3 className="w-5 h-5 text-accent-green flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-gray-800">历史数据驱动</p>
                  <p className="text-gray-500 text-xs mt-1">
                    基于历史模拟数据和实测资料进行机器学习训练
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Lightbulb className="w-5 h-5 text-accent-orange flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-gray-800">动态更新</p>
                  <p className="text-gray-500 text-xs mt-1">
                    每次新模拟完成后自动更新推荐模型，持续优化
                  </p>
                </div>
              </div>
            </div>
          </Card>

          <Card title="推荐引擎性能" className="shadow-sm">
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-500">模型准确率</span>
                  <span className="font-medium">92.5%</span>
                </div>
                <Progress percent={92.5} size="small" strokeColor="#2EC4B6" showInfo={false} />
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-500">训练样本数</span>
                  <span className="font-medium">1,256 个</span>
                </div>
                <Progress percent={85} size="small" strokeColor="#3E92CC" showInfo={false} />
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-500">方案采纳率</span>
                  <span className="font-medium">78.3%</span>
                </div>
                <Progress percent={78.3} size="small" strokeColor="#FF6B35" showInfo={false} />
              </div>
            </div>
          </Card>
        </div>
      </div>

      <Card title="历史推荐方案" className="shadow-sm">
        <Table
          columns={columns}
          dataSource={recommendations}
          rowKey="id"
          pagination={false}
        />
      </Card>
    </div>
  )
}
