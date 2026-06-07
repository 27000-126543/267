import { Request, Response } from 'express'
import { db } from '../models/Database'

export class AuthController {
  public async login(req: Request, res: Response) {
    try {
      const { username, password } = req.body

      const user = db.users.find((u) => u.username === username)

      if (!user) {
        return res.status(401).json({
          success: false,
          message: '用户名或密码错误',
        })
      }

      if (password !== '123456') {
        return res.status(401).json({
          success: false,
          message: '用户名或密码错误',
        })
      }

      res.json({
        success: true,
        message: '登录成功',
        data: {
          user,
          token: `mock-token-${user.id}-${Date.now()}`,
        },
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '登录失败',
        error,
      })
    }
  }

  public async logout(req: Request, res: Response) {
    try {
      res.json({
        success: true,
        message: '退出登录成功',
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '退出登录失败',
        error,
      })
    }
  }

  public async getCurrentUser(req: Request, res: Response) {
    try {
      const userId = req.headers['x-user-id'] as string || 'u1'
      const user = db.users.find((u) => u.id === userId)

      if (!user) {
        return res.status(404).json({
          success: false,
          message: '用户不存在',
        })
      }

      res.json({
        success: true,
        data: user,
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        message: '获取用户信息失败',
        error,
      })
    }
  }
}

export const authController = new AuthController()
