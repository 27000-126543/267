import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Upload,
  FileText,
  Settings,
  Play,
  ArrowLeft,
  FileSpreadsheet,
  Layers,
  Info,
} from 'lucide-react'
import { Button, Steps, Form, Input, Select, InputNumber, Upload as AntUpload, message, Card } from 'antd'
import type { UploadFile } from 'antd/es/upload/interface'
import { useStore } from '@/store/useStore'

const { Step } = Steps
const { Option } = Select
const { TextArea } = Input

export default function NewSimulation() {
  const navigate = useNavigate()
  const { createSimulation, currentUser } = useStore()
  const [currentStep, setCurrentStep] = useState(0)
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [terrainFile, setTerrainFile] = useState<UploadFile[]>([])
  const [flowFile, setFlowFile] = useState<UploadFile[]>([])
  const [sedimentFile, setSedimentFile] = useState<UploadFile[]>([])

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields()
      setLoading(true)

      const formData = new FormData()
      formData.append('name', values.name)
      formData.append('riverSection', values.riverSection)
      formData.append('description', values.description || '')
      formData.append('userId', currentUser?.id || 'u1')
      formData.append('simulationDuration', String(values.simulationDuration || 720))
      formData.append('timeStep', String(values.timeStep || 300))
      formData.append('gridResolution', String(values.gridResolution || 50))
      formData.append('sedimentLayers', String(values.sedimentLayers || 5))
      formData.append('turbulenceModel', values.turbulenceModel || 'k-epsilon')
      formData.append('roughnessCoefficient', String(values.roughnessCoefficient || 0.025))

      if (terrainFile[0]?.originFileObj) {
        formData.append('terrain', terrainFile[0].originFileObj)
      }
      if (flowFile[0]?.originFileObj) {
        formData.append('flow', flowFile[0].originFileObj)
      }
      if (sedimentFile[0]?.originFileObj) {
        formData.append('sediment', sedimentFile[0].originFileObj)
      }

      const simulation = await createSimulation(formData)
      message.success('模拟任务创建成功！正在进行数据校验...')

      setTimeout(() => {
        navigate('/simulations')
      }, 1500)
    } catch (error: any) {
      message.error(error.message || '创建任务失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const steps = [
    {
      title: '基本信息',
      icon: FileText,
    },
    {
      title: '数据上传',
      icon: Upload,
    },
    {
      title: '参数配置',
      icon: Settings,
    },
  ]

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button
          type="text"
          icon={<ArrowLeft className="w-5 h-5" />}
          onClick={() => navigate(-1)}
          className="p-0"
        />
        <h2 className="text-2xl font-bold text-gray-800">新建模拟任务</h2>
      </div>

      <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
        <Steps current={currentStep} className="mb-8">
          {steps.map((step, index) => (
            <Step
              key={index}
              title={step.title}
              icon={<step.icon className="w-5 h-5" />}
            />
          ))}
        </Steps>

        <Form form={form} layout="vertical" className="max-w-2xl mx-auto">
          {currentStep === 0 && (
            <div className="space-y-6 animate-fadeIn">
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-4">填写基本信息</h3>
                <p className="text-sm text-gray-500 mb-6">
                  请输入模拟任务的基本信息，系统将根据这些信息创建任务记录
                </p>
              </div>

              <Form.Item
                name="name"
                label="任务名称"
                rules={[{ required: true, message: '请输入任务名称' }]}
              >
                <Input
                  size="large"
                  placeholder="例如：长江下游段2026年汛前冲淤预测"
                  prefix={<FileText className="w-4 h-4 text-gray-400" />}
                />
              </Form.Item>

              <Form.Item
                name="riverSection"
                label="河段名称"
                rules={[{ required: true, message: '请选择或输入河段名称' }]}
              >
                <Select
                  size="large"
                  placeholder="选择或输入河段名称"
                  showSearch
                  allowClear
                  options={[
                    { value: '长江下游-南京至江阴段', label: '长江下游-南京至江阴段' },
                    { value: '黄河-三门峡库区', label: '黄河-三门峡库区' },
                    { value: '珠江-三角洲网河区', label: '珠江-三角洲网河区' },
                    { value: '长江-荆江河段', label: '长江-荆江河段' },
                    { value: '淮河-蚌埠段', label: '淮河-蚌埠段' },
                    { value: '松花江-哈尔滨段', label: '松花江-哈尔滨段' },
                  ]}
                />
              </Form.Item>

              <Form.Item name="description" label="任务描述">
                <TextArea
                  rows={4}
                  placeholder="请输入任务的详细描述（选填）"
                  showCount
                  maxLength={500}
                />
              </Form.Item>

              <div className="flex justify-end gap-3 pt-4">
                <Button
                  size="large"
                  type="primary"
                  onClick={() => setCurrentStep(1)}
                  className="bg-primary-600 hover:bg-primary-700"
                >
                  下一步
                </Button>
              </div>
            </div>
          )}

          {currentStep === 1 && (
            <div className="space-y-6 animate-fadeIn">
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-4">上传数据文件</h3>
                <p className="text-sm text-gray-500 mb-6">
                  请上传河道地形、流量序列和泥沙级配文件，支持的格式见下方说明
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <Card className="border-dashed hover:border-primary-400 transition-colors">
                  <div className="mb-2">
                    <span className="flex items-center gap-2 text-sm font-medium text-gray-700">
                      <Layers className="w-4 h-4 text-primary-600" />
                      河道地形文件
                      <span className="text-red-500">*</span>
                    </span>
                  </div>
                  <AntUpload.Dragger
                    multiple={false}
                    accept=".tif,.tiff,.dem,.asc"
                    fileList={terrainFile}
                    onChange={({ fileList }) => setTerrainFile(fileList)}
                    beforeUpload={() => false}
                  >
                    <p className="ant-upload-drag-icon">
                      <Upload className="w-10 h-10 text-primary-500 mx-auto" />
                    </p>
                    <p className="ant-upload-text text-base font-medium">点击或拖拽文件到此处上传</p>
                    <p className="ant-upload-hint text-sm text-gray-400">
                      支持 .tif, .tiff, .dem, .asc 格式，建议分辨率不低于 30m
                    </p>
                  </AntUpload.Dragger>
                </Card>

                <Card className="border-dashed hover:border-primary-400 transition-colors">
                  <div className="mb-2">
                    <span className="flex items-center gap-2 text-sm font-medium text-gray-700">
                      <FileSpreadsheet className="w-4 h-4 text-accent-green" />
                      流量序列文件
                      <span className="text-red-500">*</span>
                    </span>
                  </div>
                  <AntUpload.Dragger
                    multiple={false}
                    accept=".xlsx,.xls,.csv"
                    fileList={flowFile}
                    onChange={({ fileList }) => setFlowFile(fileList)}
                    beforeUpload={() => false}
                  >
                    <p className="ant-upload-drag-icon">
                      <Upload className="w-10 h-10 text-accent-green mx-auto" />
                    </p>
                    <p className="ant-upload-text text-base font-medium">点击或拖拽文件到此处上传</p>
                    <p className="ant-upload-hint text-sm text-gray-400">
                      支持 .xlsx, .xls, .csv 格式，时间序列建议至少覆盖一个完整水文年
                    </p>
                  </AntUpload.Dragger>
                </Card>

                <Card className="border-dashed hover:border-primary-400 transition-colors">
                  <div className="mb-2">
                    <span className="flex items-center gap-2 text-sm font-medium text-gray-700">
                      <Info className="w-4 h-4 text-accent-orange" />
                      泥沙级配文件
                      <span className="text-red-500">*</span>
                    </span>
                  </div>
                  <AntUpload.Dragger
                    multiple={false}
                    accept=".csv,.xlsx,.xls,.txt"
                    fileList={sedimentFile}
                    onChange={({ fileList }) => setSedimentFile(fileList)}
                    beforeUpload={() => false}
                  >
                    <p className="ant-upload-drag-icon">
                      <Upload className="w-10 h-10 text-accent-orange mx-auto" />
                    </p>
                    <p className="ant-upload-text text-base font-medium">点击或拖拽文件到此处上传</p>
                    <p className="ant-upload-hint text-sm text-gray-400">
                      支持 .csv, .xlsx, .xls, .txt 格式，包含粒径分组和对应含量
                    </p>
                  </AntUpload.Dragger>
                </Card>
              </div>

              <div className="flex justify-between pt-4">
                <Button size="large" onClick={() => setCurrentStep(0)}>
                  上一步
                </Button>
                <Button
                  size="large"
                  type="primary"
                  onClick={() => setCurrentStep(2)}
                  className="bg-primary-600 hover:bg-primary-700"
                >
                  下一步
                </Button>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-6 animate-fadeIn">
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-4">配置模拟参数</h3>
                <p className="text-sm text-gray-500 mb-6">
                  根据实际需求调整模拟参数，系统已预设推荐值
                </p>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <Form.Item
                  name="simulationDuration"
                  label="模拟时长（小时）"
                  initialValue={720}
                  rules={[{ required: true, message: '请输入模拟时长' }]}
                >
                  <InputNumber min={1} max={8760} size="large" className="w-full" />
                </Form.Item>

                <Form.Item
                  name="timeStep"
                  label="时间步长（秒）"
                  initialValue={300}
                  rules={[{ required: true, message: '请输入时间步长' }]}
                >
                  <InputNumber min={10} max={3600} size="large" className="w-full" />
                </Form.Item>

                <Form.Item
                  name="gridResolution"
                  label="网格分辨率（米）"
                  initialValue={50}
                  rules={[{ required: true, message: '请输入网格分辨率' }]}
                >
                  <InputNumber min={5} max={500} size="large" className="w-full" />
                </Form.Item>

                <Form.Item
                  name="sedimentLayers"
                  label="泥沙分层数"
                  initialValue={5}
                  rules={[{ required: true, message: '请输入泥沙分层数' }]}
                >
                  <InputNumber min={1} max={20} size="large" className="w-full" />
                </Form.Item>

                <Form.Item
                  name="turbulenceModel"
                  label="湍流模型"
                  initialValue="k-epsilon"
                  rules={[{ required: true, message: '请选择湍流模型' }]}
                >
                  <Select size="large">
                    <Option value="k-epsilon">k-ε 模型</Option>
                    <Option value="k-omega">k-ω 模型</Option>
                    <Option value="RNG">RNG k-ε 模型</Option>
                    <Option value="LES">大涡模拟</Option>
                  </Select>
                </Form.Item>

                <Form.Item
                  name="roughnessCoefficient"
                  label="糙率系数"
                  initialValue={0.025}
                  rules={[{ required: true, message: '请输入糙率系数' }]}
                >
                  <InputNumber
                    min={0.01}
                    max={0.1}
                    step={0.001}
                    size="large"
                    className="w-full"
                  />
                </Form.Item>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-blue-800">参数说明</p>
                    <p className="text-xs text-blue-600 mt-1">
                      建议根据河段特性调整参数。高分辨率网格会提高精度但增加计算时间，
                      时间步长需满足CFL稳定性条件。
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex justify-between pt-4">
                <Button size="large" onClick={() => setCurrentStep(1)}>
                  上一步
                </Button>
                <Button
                  size="large"
                  type="primary"
                  icon={<Play className="w-4 h-4" />}
                  onClick={handleSubmit}
                  loading={loading}
                  className="bg-gradient-to-r from-accent-green to-primary-600 hover:from-accent-green/90 hover:to-primary-700"
                >
                  创建并启动模拟
                </Button>
              </div>
            </div>
          )}
        </Form>
      </div>
    </div>
  )
}
