import { NavLink } from 'react-router-dom'
import { Calendar, ListTodo, GanttChart, Sun, Moon, Settings } from 'lucide-react'
import { useThemeStore } from '@/store/theme.store'

const navItems = [
  { path: '/calendar', icon: Calendar, label: '日历' },
  { path: '/todo', icon: ListTodo, label: '待办' },
  { path: '/gantt', icon: GanttChart, label: '规划' }
]

export default function Sidebar() {
  const { theme, toggleTheme } = useThemeStore()
  
  return (
    <div className="w-16 bg-[var(--color-sidebar)] border-r border-[var(--color-border)] flex flex-col items-center py-4">
      <nav className="flex-1 flex flex-col gap-2">
        {navItems.map(({ path, icon: Icon, label }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              `w-12 h-12 flex flex-col items-center justify-center rounded-lg transition-colors ${
                isActive
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-border)] hover:text-[var(--color-text)]'
              }`
            }
          >
            <Icon size={20} />
            <span className="text-[10px] mt-1">{label}</span>
          </NavLink>
        ))}
      </nav>
      
      <div className="flex flex-col gap-2">
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `w-10 h-10 flex items-center justify-center rounded-lg transition-colors ${
              isActive
                ? 'bg-[var(--color-primary)] text-white'
                : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-border)] hover:text-[var(--color-text)]'
            }`
          }
          title="设置"
        >
          <Settings size={18} />
        </NavLink>
        
        <button
          onClick={toggleTheme}
          className="w-10 h-10 flex items-center justify-center rounded-lg text-[var(--color-text-secondary)] hover:bg-[var(--color-border)] hover:text-[var(--color-text)] transition-colors"
          title={theme === 'light' ? '切换到深色模式' : '切换到浅色模式'}
        >
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>
      </div>
    </div>
  )
}
