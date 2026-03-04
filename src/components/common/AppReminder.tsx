import { useEffect, useState, useRef, useLayoutEffect } from 'react'
import { Bell, X } from 'lucide-react'
import { Howl } from 'howler'

interface AppReminderProps {
  title: string
  description?: string
  onClose: () => void
}

export default function AppReminder({ title, description, onClose }: AppReminderProps) {
  const [isVisible, setIsVisible] = useState(false)
  const [isLeaving, setIsLeaving] = useState(false)
  const soundRef = useRef<Howl | null>(null)
  const mounted = useRef(true)
  
  console.log('[Reminder] Component rendered, isVisible:', isVisible, 'title:', title)
  
  // 使用 useLayoutEffect 确保在渲染前设置状态
  useLayoutEffect(() => {
    console.log('[Reminder] useLayoutEffect triggered')
    mounted.current = true
    
    // 立即触发入场动画
    const animationTimer = requestAnimationFrame(() => {
      if (mounted.current) {
        console.log('[Reminder] Setting isVisible to true')
        setIsVisible(true)
      }
    })
    
    return () => {
      mounted.current = false
      cancelAnimationFrame(animationTimer)
    }
  }, [])
  
  // 分离声音和窗口置顶逻辑到单独的 useEffect
  useEffect(() => {
    console.log('[Reminder] Sound/window effect triggered')
    
    // 请求窗口置顶
    try {
      window.electronAPI?.window?.setAlwaysOnTop?.(true)
      console.log('[Reminder] Window set to always on top')
    } catch (e) {
      console.error('[Reminder] setAlwaysOnTop error:', e)
    }
    
    // 延迟初始化声音，确保不阻塞渲染
    const soundTimer = setTimeout(() => {
      try {
        console.log('[Reminder] Initializing sound...')
        soundRef.current = new Howl({
          src: ['/sounds/reminder.mp3'],
          loop: true,
          volume: 0.7,
          html5: true, // 使用 HTML5 Audio 以提高兼容性
          onload: () => {
            console.log('[Reminder] Sound loaded successfully')
          },
          onloaderror: (_id, err) => {
            console.error('[Reminder] Failed to load sound:', err)
          },
          onplayerror: (_id, err) => {
            console.error('[Reminder] Failed to play sound:', err)
          }
        })
        soundRef.current.play()
        console.log('[Reminder] Sound play() called')
      } catch (e) {
        console.error('[Reminder] Sound init error:', e)
      }
    }, 100)
    
    return () => {
      clearTimeout(soundTimer)
      // 停止声音
      try {
        soundRef.current?.stop()
        soundRef.current?.unload()
        soundRef.current = null
      } catch (e) {
        console.error('[Reminder] Sound cleanup error:', e)
      }
      // 取消置顶
      try {
        window.electronAPI?.window?.setAlwaysOnTop?.(false)
      } catch (e) {
        console.error('[Reminder] setAlwaysOnTop cleanup error:', e)
      }
    }
  }, [])
  
  const handleClose = () => {
    // 停止声音
    try {
      soundRef.current?.stop()
    } catch (e) {}
    
    setIsLeaving(true)
    setTimeout(() => {
      onClose()
    }, 300)
  }
  
  return (
    <div className="fixed inset-0 z-50 pointer-events-none flex items-start justify-center pt-20">
      {/* 背景遮罩 */}
      <div 
        className={`absolute inset-0 bg-black/20 backdrop-blur-sm transition-opacity duration-300 pointer-events-auto ${
          isVisible && !isLeaving ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={handleClose}
      />
      
      {/* 提醒卡片 */}
      <div
        className={`relative pointer-events-auto transform transition-all duration-500 ease-out ${
          isVisible && !isLeaving 
            ? 'translate-y-0 opacity-100 scale-100' 
            : '-translate-y-8 opacity-0 scale-95'
        }`}
      >
        {/* 发光效果 */}
        <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-2xl opacity-75 blur-lg animate-pulse" />
        
        {/* 卡片主体 */}
        <div className="relative bg-[var(--color-surface)] rounded-2xl shadow-2xl overflow-hidden min-w-[360px] max-w-[480px]">
          {/* 顶部装饰条 */}
          <div className="h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500" />
          
          {/* 内容区域 */}
          <div className="p-6">
            {/* 图标和关闭按钮 */}
            <div className="flex items-start justify-between mb-4">
              <div className="relative">
                {/* 图标背景动画 */}
                <div className="absolute inset-0 bg-[var(--color-primary)] rounded-full animate-ping opacity-25" />
                <div className="relative w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center shadow-lg">
                  <Bell className="w-6 h-6 text-white animate-[swing_1s_ease-in-out_infinite]" />
                </div>
              </div>
              
              <button
                onClick={handleClose}
                className="p-2 rounded-full hover:bg-[var(--color-border)] text-[var(--color-text-secondary)] transition-colors"
              >
                <X size={18} />
              </button>
            </div>
            
            {/* 标题 */}
            <h3 className="text-xl font-semibold text-[var(--color-text)] mb-2 animate-[fadeInUp_0.5s_ease-out_0.2s_both]">
              {title}
            </h3>
            
            {/* 描述 */}
            {description && (
              <p className="text-[var(--color-text-secondary)] text-sm leading-relaxed animate-[fadeInUp_0.5s_ease-out_0.3s_both]">
                {description}
              </p>
            )}
            
            {/* 时间戳 */}
            <div className="mt-4 flex items-center gap-2 text-xs text-[var(--color-text-secondary)] animate-[fadeInUp_0.5s_ease-out_0.4s_both]">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span>刚刚</span>
            </div>
          </div>
          
          {/* 底部操作区 */}
          <div className="px-6 pb-5 flex gap-3 animate-[fadeInUp_0.5s_ease-out_0.5s_both]">
            <button
              onClick={handleClose}
              className="flex-1 py-2.5 bg-[var(--color-primary)] text-white rounded-xl font-medium hover:bg-[var(--color-primary-hover)] transition-colors shadow-lg shadow-[var(--color-primary)]/25"
            >
              知道了
            </button>
            <button
              onClick={handleClose}
              className="px-4 py-2.5 bg-[var(--color-border)] text-[var(--color-text)] rounded-xl font-medium hover:bg-[var(--color-text-secondary)]/20 transition-colors"
            >
              稍后提醒
            </button>
          </div>
        </div>
      </div>
      
      <style>{`
        @keyframes swing {
          0%, 100% { transform: rotate(-10deg); }
          50% { transform: rotate(10deg); }
        }
        
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  )
}
