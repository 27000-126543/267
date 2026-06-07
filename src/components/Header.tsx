import { Bell, Search, Maximize2, HelpCircle } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { Badge } from 'antd'
import dayjs from 'dayjs'

interface HeaderProps {
  title: string
}

export default function Header({ title }: HeaderProps) {
  const { warnings } = useStore()
  const pendingWarnings = warnings.filter((w) => w.status === 'pending').length

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6">
      <div className="flex items-center gap-4">
        <h1 className="text-xl font-bold text-gray-800">{title}</h1>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative">
          <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="搜索任务、预警..."
            className="w-64 pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
          />
        </div>

        <div className="flex items-center gap-1">
          <button className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-500">
            <Maximize2 className="w-5 h-5" />
          </button>
          <button className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-500">
            <HelpCircle className="w-5 h-5" />
          </button>
          <button className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-500">
            <Bell className="w-5 h-5" />
            {pendingWarnings > 0 && (
              <Badge
                count={pendingWarnings}
                size="small"
                className="absolute -top-1 -right-1"
                color="#E71D36"
              />
            )}
          </button>
        </div>

        <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
          <div className="text-right">
            <div className="text-sm font-medium text-gray-800">
              {dayjs().format('YYYY年MM月DD日')}
            </div>
            <div className="text-xs text-gray-500">
              {dayjs().format('dddd')}
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
