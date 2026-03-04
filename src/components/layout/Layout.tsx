import { Outlet } from 'react-router-dom'
import Titlebar from './Titlebar'
import Sidebar from './Sidebar'

export default function Layout() {
  return (
    <div className="h-full flex flex-col bg-[var(--color-bg)]">
      <Titlebar />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-auto bg-[var(--color-bg)]">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
