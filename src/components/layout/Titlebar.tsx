import { useState, useEffect } from 'react'
import { Minus, Square, X, Copy } from 'lucide-react'

export default function Titlebar() {
  const [isMaximized, setIsMaximized] = useState(false)
  
  useEffect(() => {
    window.electronAPI.window.isMaximized().then(setIsMaximized)
  }, [])
  
  const handleMinimize = () => {
    window.electronAPI.window.minimize()
  }
  
  const handleMaximize = async () => {
    window.electronAPI.window.maximize()
    const maximized = await window.electronAPI.window.isMaximized()
    setIsMaximized(maximized)
  }
  
  const handleClose = () => {
    window.electronAPI.window.close()
  }
  
  return (
    <div className="h-9 bg-[var(--color-sidebar)] flex items-center justify-between border-b border-[var(--color-border)] titlebar-drag">
      <div className="flex items-center px-4">
        <span 
          className="text-base tracking-[0.2em] font-light text-[var(--color-text)]"
          style={{ 
            fontFamily: "'Segoe UI', 'SF Pro Display', -apple-system, sans-serif",
            letterSpacing: '0.15em'
          }}
        >
          PULSE
        </span>
      </div>
      
      <div className="flex h-full titlebar-no-drag">
        <button
          onClick={handleMinimize}
          className="h-full px-4 hover:bg-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text)]"
        >
          <Minus size={14} />
        </button>
        <button
          onClick={handleMaximize}
          className="h-full px-4 hover:bg-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text)]"
        >
          {isMaximized ? <Copy size={12} /> : <Square size={12} />}
        </button>
        <button
          onClick={handleClose}
          className="h-full px-4 hover:bg-red-500 hover:text-white text-[var(--color-text-secondary)]"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  )
}
