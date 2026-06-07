import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import Header from './Header'
import { cn } from '@/lib/utils'

const pageTitles: Record<string, string> = {
  '/dashboard': '仪表盘',
  '/simulations': '模拟任务列表',
  '/simulations/new': '新建模拟任务',
  '/warnings': '预警中心',
  '/reports': '报告中心',
  '/recommendations': '智能推荐',
  '/approvals': '审批中心',
  '/analytics': '性能看板',
  '/settings': '系统设置',
}

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false)
  const location = useLocation()

  const getPageTitle = () => {
    if (location.pathname.startsWith('/simulations/') && location.pathname !== '/simulations/new') {
      return '模拟任务详情'
    }
    return pageTitles[location.pathname] || '水沙模拟平台'
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
      <div
        className={cn(
          'transition-all duration-300 min-h-screen',
          collapsed ? 'ml-20' : 'ml-64'
        )}
      >
        <Header title={getPageTitle()} />
        <main className="p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
