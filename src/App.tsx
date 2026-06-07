import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { ConfigProvider } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import Login from '@/pages/Login'
import Layout from '@/components/Layout'
import Dashboard from '@/pages/Dashboard'
import Simulations from '@/pages/Simulations'
import NewSimulation from '@/pages/NewSimulation'
import SimulationDetail from '@/pages/SimulationDetail'
import Warnings from '@/pages/Warnings'
import Reports from '@/pages/Reports'
import Recommendations from '@/pages/Recommendations'
import Approvals from '@/pages/Approvals'
import Analytics from '@/pages/Analytics'
import Settings from '@/pages/Settings'
import { useStore } from '@/store/useStore'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { currentUser } = useStore()
  if (!currentUser) {
    return <Navigate to="/login" replace />
  }
  return children
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="simulations" element={<Simulations />} />
        <Route path="simulations/new" element={<NewSimulation />} />
        <Route path="simulations/:id" element={<SimulationDetail />} />
        <Route path="warnings" element={<Warnings />} />
        <Route path="reports" element={<Reports />} />
        <Route path="recommendations" element={<Recommendations />} />
        <Route path="approvals" element={<Approvals />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: '#0A2463',
          colorInfo: '#3E92CC',
          colorSuccess: '#2EC4B6',
          colorWarning: '#FF6B35',
          colorError: '#E71D36',
          borderRadius: 8,
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif',
        },
        components: {
          Button: {
            controlHeight: 36,
            controlHeightLG: 44,
            controlHeightSM: 28,
          },
          Input: {
            controlHeight: 36,
            controlHeightLG: 44,
          },
          Card: {
            borderRadiusLG: 16,
          },
          Table: {
            borderRadiusLG: 12,
          },
        },
      }}
    >
      <Router>
        <AppRoutes />
      </Router>
    </ConfigProvider>
  )
}
