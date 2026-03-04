import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import Layout from './components/layout/Layout'
import CalendarPage from './pages/CalendarPage'
import TodoPage from './pages/TodoPage'
import GanttPage from './pages/GanttPage'
import SettingsPage from './pages/SettingsPage'
import AppReminder from './components/common/AppReminder'
import { useSettingsStore } from './store/settings.store'

function App() {
  const { settings, fetchSettings } = useSettingsStore()
  const [reminder, setReminder] = useState<{ id: string; title: string; description?: string } | null>(null)
  
  useEffect(() => {
    fetchSettings()
  }, [fetchSettings])
  
  useEffect(() => {
    // 监听提醒触发
    const unsubscribe = window.electronAPI.onReminderTriggered((event) => {
      console.log('[App] Reminder triggered:', event)
      
      // 显示应用内提醒
      setReminder({
        id: event.id,
        title: event.title,
        description: event.description
      })
      console.log('[App] Reminder state set')
    })
    
    return () => {
      unsubscribe()
    }
  }, [])
  
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/calendar" replace />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="todo" element={<TodoPage />} />
          <Route path="gantt" element={<GanttPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
      
      {/* 应用内提醒弹窗 */}
      {reminder && (
        <AppReminder
          title={reminder.title}
          description={reminder.description}
          onClose={() => setReminder(null)}
        />
      )}
    </HashRouter>
  )
}

export default App
