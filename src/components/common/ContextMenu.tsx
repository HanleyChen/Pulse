import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

interface ContextMenuProps {
  x: number
  y: number
  items: {
    label: string
    icon?: React.ReactNode
    onClick: () => void
    danger?: boolean
    divider?: boolean
  }[]
  onClose: () => void
}

export default function ContextMenu({ x, y, items, onClose }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState({ x, y })
  
  useEffect(() => {
    // 调整位置确保菜单在视口内
    if (menuRef.current) {
      const rect = menuRef.current.getBoundingClientRect()
      const viewportWidth = window.innerWidth
      const viewportHeight = window.innerHeight
      
      let adjustedX = x
      let adjustedY = y
      
      if (x + rect.width > viewportWidth) {
        adjustedX = viewportWidth - rect.width - 10
      }
      
      if (y + rect.height > viewportHeight) {
        adjustedY = viewportHeight - rect.height - 10
      }
      
      setPosition({ x: adjustedX, y: adjustedY })
    }
  }, [x, y])
  
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKeyDown)
    
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose])
  
  return createPortal(
    <div
      ref={menuRef}
      className="fixed z-[100] bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg shadow-xl py-1 min-w-[160px] animate-[fadeIn_0.15s_ease-out]"
      style={{ left: position.x, top: position.y }}
    >
      {items.map((item, index) => (
        item.divider ? (
          <div key={index} className="h-px bg-[var(--color-border)] my-1" />
        ) : (
          <button
            key={index}
            onClick={() => {
              item.onClick()
              onClose()
            }}
            className={`w-full flex items-center gap-2 px-3 py-2 text-sm transition-colors ${
              item.danger
                ? 'text-red-500 hover:bg-red-500/10'
                : 'text-[var(--color-text)] hover:bg-[var(--color-border)]'
            }`}
          >
            {item.icon && <span className="w-4 h-4 flex items-center justify-center">{item.icon}</span>}
            <span>{item.label}</span>
          </button>
        )
      ))}
      
      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
      `}</style>
    </div>,
    document.body
  )
}
