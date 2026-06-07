import { Request, Response } from 'express'
import { recommendationEngine } from '../services/RecommendationEngine'

export class RecommendationController {
  public async getRecommendations(req: Request, res: Response) {
    try {
      const { riverSection } = req.query

      let recommendations
      if (riverSection) {
        recommendations = recommendationEngine.generateRecommendations(String(riverSection))
      } else {
        recommendations = recommendationEngine.getRecommendations()
      }

      res.json({
        success: true,
        data: recommendations,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '获取推荐方案失败',
        error,
      })
    }
  }

  public async getRecommendationById(req: Request, res: Response) {
    try {
      const { id } = req.params
      const recommendation = recommendationEngine['getRecommendations']().find((r: any) => r.id === id)

      if (!recommendation) {
        return res.status(404).json({
          success: false,
          message: '推荐方案不存在',
        })
      }

      res.json({
        success: true,
        data: recommendation,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '获取推荐方案详情失败',
        error,
      })
    }
  }

  public async applyRecommendation(req: Request, res: Response) {
    try {
      const { id } = req.params
      const { simulationId } = req.body

      const recommendation = recommendationEngine['getRecommendations']().find((r: any) => r.id === id)
      if (!recommendation) {
        return res.status(404).json({
          success: false,
          message: '推荐方案不存在',
        })
      }

      recommendationEngine.updateRecommendation(id, {
        ...recommendation,
        confidence: Math.min(99, recommendation.confidence + 2),
      })

      res.json({
        success: true,
        message: `已应用方案：${recommendation.name}`,
        data: recommendation,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '应用推荐方案失败',
        error,
      })
    }
  }
}

export const recommendationController = new RecommendationController()
