import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

interface TooltipProps {
  children: React.ReactNode
  content: React.ReactNode
  delay?: number
  position?: 'top' | 'bottom' | 'left' | 'right'
}

export default function Tooltip({ children, content, delay = 300, position = 'top' }: TooltipProps) {
  const [isVisible, setIsVisible] = useState(false)
  const [coords, setCoords] = useState({ x: 0, y: 0 })
  const triggerRef = useRef<HTMLDivElement>(null)
  const tooltipRef = useRef<HTMLDivElement>(null)
  const timeoutRef = useRef<NodeJS.Timeout>()
  
  const showTooltip = () => {
    timeoutRef.current = setTimeout(() => {
      if (triggerRef.current) {
        const rect = triggerRef.current.getBoundingClientRect()
        let x = rect.left + rect.width / 2
        let y = rect.top
        
        setCoords({ x, y })
        setIsVisible(true)
      }
    }, delay)
  }
  
  const hideTooltip = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
    setIsVisible(false)
  }
  
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [])
  
  useEffect(() => {
    if (isVisible && tooltipRef.current && triggerRef.current) {
      const triggerRect = triggerRef.current.getBoundingClientRect()
      const tooltipRect = tooltipRef.current.getBoundingClientRect()
      
      let x = triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2
      let y = triggerRect.top - tooltipRect.height - 8
      
      if (position === 'bottom') {
        y = triggerRect.bottom + 8
      } else if (position === 'left') {
        x = triggerRect.left - tooltipRect.width - 8
        y = triggerRect.top + triggerRect.height / 2 - tooltipRect.height / 2
      } else if (position === 'right') {
        x = triggerRect.right + 8
        y = triggerRect.top + triggerRect.height / 2 - tooltipRect.height / 2
      }
      
      // 确保在视口内
      x = Math.max(8, Math.min(x, window.innerWidth - tooltipRect.width - 8))
      y = Math.max(8, Math.min(y, window.innerHeight - tooltipRect.height - 8))
      
      setCoords({ x, y })
    }
  }, [isVisible, position])
  
  return (
    <>
      <div
        ref={triggerRef}
        onMouseEnter={showTooltip}
        onMouseLeave={hideTooltip}
        className="inline-block"
      >
        {children}
      </div>
      
      {isVisible && createPortal(
        <div
          ref={tooltipRef}
          className="fixed z-[200] pointer-events-none animate-[tooltipFadeIn_0.2s_ease-out]"
          style={{ left: coords.x, top: coords.y }}
        >
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg shadow-xl p-3 max-w-xs">
            {content}
          </div>
          
          <style>{`
            @keyframes tooltipFadeIn {
              from {
                opacity: 0;
                transform: translateY(4px);
              }
              to {
                opacity: 1;
                transform: translateY(0);
              }
            }
          `}</style>
        </div>,
        document.body
      )}
    </>
  )
}

// 简单的悬停气泡组件
interface HoverBubbleProps {
  x: number
  y: number
  children: React.ReactNode
  onClose: () => void
}

export function HoverBubble({ x, y, children, onClose }: HoverBubbleProps) {
  const bubbleRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState({ x, y })
  
  useEffect(() => {
    if (bubbleRef.current) {
      const rect = bubbleRef.current.getBoundingClientRect()
      let adjustedX = x
      let adjustedY = y - rect.height - 10
      
      if (adjustedX + rect.width > window.innerWidth) {
        adjustedX = window.innerWidth - rect.width - 10
      }
      
      if (adjustedY < 10) {
        adjustedY = y + 30
      }
      
      setPosition({ x: adjustedX, y: adjustedY })
    }
  }, [x, y])
  
  return createPortal(
    <div
      ref={bubbleRef}
      className="fixed z-[150] pointer-events-none animate-[tooltipFadeIn_0.2s_ease-out]"
      style={{ left: position.x, top: position.y }}
      onMouseLeave={onClose}
    >
      <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl shadow-xl overflow-hidden max-w-sm">
        {children}
      </div>
      
      <style>{`
        @keyframes tooltipFadeIn {
          from {
            opacity: 0;
            transform: translateY(4px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>,
    document.body
  )
}
