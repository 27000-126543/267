import { Router } from 'express'
import multer from 'multer'
import path from 'path'
import { v4 as uuidv4 } from 'uuid'
import { simulationController } from '../controllers/SimulationController'
import { warningController } from '../controllers/WarningController'
import { approvalController } from '../controllers/ApprovalController'
import { recommendationController } from '../controllers/RecommendationController'
import { analyticsController } from '../controllers/AnalyticsController'
import { authController } from '../controllers/AuthController'

const router = Router()

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads'))
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname)
    cb(null, `${uuidv4()}${ext}`)
  },
})

const upload = multer({ storage })

router.get('/health', (req, res) => {
  res.json({ success: true, message: '河流泥沙输移模拟平台后端服务运行正常', timestamp: new Date().toISOString() })
})

router.post('/auth/login', authController.login.bind(authController))
router.post('/auth/logout', authController.logout.bind(authController))
router.get('/auth/me', authController.getCurrentUser.bind(authController))

router.get('/simulations', simulationController.getAllSimulations.bind(simulationController))
router.get('/simulations/:id', simulationController.getSimulationById.bind(simulationController))
router.post(
  '/simulations',
  upload.fields([
    { name: 'terrain', maxCount: 1 },
    { name: 'flow', maxCount: 1 },
    { name: 'sediment', maxCount: 1 },
  ]),
  simulationController.createSimulation.bind(simulationController)
)
router.post('/simulations/:id/start', simulationController.startSimulation.bind(simulationController))
router.post('/simulations/:id/stop', simulationController.stopSimulation.bind(simulationController))
router.get('/simulations/:id/monitor', simulationController.getMonitorData.bind(simulationController))
router.get('/simulations/:id/logs', simulationController.getSimulationLogs.bind(simulationController))

router.get('/system/status', simulationController.getSystemStatus.bind(simulationController))
router.post('/system/resume', simulationController.resumeNewTasks.bind(simulationController))

router.get('/warnings', warningController.getAllWarnings.bind(warningController))
router.get('/warnings/:id', warningController.getWarningById.bind(warningController))
router.put('/warnings/:id', warningController.handleWarning.bind(warningController))

router.get('/thresholds', warningController.getThresholds.bind(warningController))
router.put('/thresholds/:id', warningController.updateThreshold.bind(warningController))

router.get('/approvals', approvalController.getAllApprovals.bind(approvalController))
router.get('/approvals/:id', approvalController.getApprovalById.bind(approvalController))
router.put('/approvals/:id', approvalController.handleApproval.bind(approvalController))
router.get('/simulations/:simulationId/approvals', approvalController.getApprovalsBySimulation.bind(approvalController))

router.get('/recommendations', recommendationController.getRecommendations.bind(recommendationController))
router.get('/recommendations/:id', recommendationController.getRecommendationById.bind(recommendationController))
router.post('/recommendations/:id/apply', recommendationController.applyRecommendation.bind(recommendationController))

router.get('/analytics', analyticsController.getAnalytics.bind(analyticsController))
router.get('/analytics/daily-report', analyticsController.getDailyReport.bind(analyticsController))

export default router
