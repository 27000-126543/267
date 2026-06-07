import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Layers,
  PlusCircle,
  AlertTriangle,
  FileText,
  Lightbulb,
  CheckSquare,
  BarChart3,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Waves,
} from 'lucide-react'
import { useStore } from '@/store/useStore'
import { cn } from '@/lib/utils'

const menuItems = [
  { path: '/dashboard', icon: LayoutDashboard, label: '仪表盘' },
  { path: '/simulations', icon: Layers, label: '模拟任务' },
  { path: '/simulations/new', icon: PlusCircle, label: '新建任务' },
  { path: '/warnings', icon: AlertTriangle, label: '预警中心' },
  { path: '/reports', icon: FileText, label: '报告中心' },
  { path: '/recommendations', icon: Lightbulb, label: '智能推荐' },
  { path: '/approvals', icon: CheckSquare, label: '审批中心' },
  { path: '/analytics', icon: BarChart3, label: '性能看板' },
  { path: '/settings', icon: Settings, label: '系统设置' },
]

interface SidebarProps {
  collapsed: boolean
  onToggle: () => void
}

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const navigate = useNavigate()
  const { currentUser, logout } = useStore()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 h-screen bg-gradient-to-b from-primary-900 to-primary-950 text-white flex flex-col transition-all duration-300 z-50',
        collapsed ? 'w-20' : 'w-64'
      )}
    >
      <div className="flex items-center justify-between h-16 px-4 border-b border-primary-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent-green/20 flex items-center justify-center">
            <Waves className="w-6 h-6 text-accent-green" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="font-bold text-lg">水沙模拟</span>
              <span className="text-xs text-primary-300">智能调控平台</span>
            </div>
          )}
        </div>
      </div>

      <nav className="flex-1 py-4 overflow-y-auto">
        <ul className="space-y-1 px-3">
          {menuItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3 py-3 rounded-lg transition-all duration-200 group',
                    isActive
                      ? 'bg-primary-500/20 text-white border-l-4 border-accent-green'
                      : 'text-primary-200 hover:bg-primary-800/50 hover:text-white'
                  )
                }
              >
                <item.icon className="w-5 h-5 flex-shrink-0" />
                {!collapsed && <span className="text-sm font-medium">{item.label}</span>}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="border-t border-primary-800 p-3">
        {currentUser && (
          <div className={cn('flex items-center gap-3 mb-3', collapsed && 'justify-center')}>
            <div className="w-10 h-10 rounded-full bg-primary-700 flex items-center justify-center flex-shrink-0">
              <span className="text-sm font-bold">{currentUser.name.charAt(0)}</span>
            </div>
            {!collapsed && (
              <div className="flex flex-col overflow-hidden">
                <span className="text-sm font-medium truncate">{currentUser.name}</span>
                <span className="text-xs text-primary-300 truncate">{currentUser.department}</span>
              </div>
            )}
          </div>
        )}
        <div className="flex items-center justify-between">
          <button
            onClick={handleLogout}
            className={cn(
              'flex items-center gap-2 px-3 py-2 rounded-lg text-primary-300 hover:text-white hover:bg-primary-800/50 transition-colors text-sm',
              collapsed && 'justify-center w-full'
            )}
          >
            <LogOut className="w-5 h-5" />
            {!collapsed && <span>退出登录</span>}
          </button>
          <button
            onClick={onToggle}
            className="p-2 rounded-lg text-primary-300 hover:text-white hover:bg-primary-800/50 transition-colors"
          >
            {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </aside>
  )
}
