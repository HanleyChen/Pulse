import { useState, useRef, useEffect } from 'react'
import dayjs from 'dayjs'
import type { GanttTaskWithLevel } from '@/types/gantt.types'

interface GanttBarProps {
  task: GanttTaskWithLevel
  viewStart: string
  pixelsPerDay: number
  onDrag: (taskId: string, newStartDate: string, newEndDate: string) => void
  onClick: () => void
}

export default function GanttBar({ task, viewStart, pixelsPerDay, onDrag, onClick }: GanttBarProps) {
  const [isDragging, setIsDragging] = useState<'move' | 'left' | 'right' | null>(null)
  const [dragOffset, setDragOffset] = useState(0)
  const [tempWidth, setTempWidth] = useState<number | null>(null)
  const barRef = useRef<HTMLDivElement>(null)
  
  const viewStartDate = dayjs(viewStart)
  const taskStartDate = dayjs(task.startDate)
  const taskEndDate = dayjs(task.endDate)
  
  const startOffset = taskStartDate.diff(viewStartDate, 'day')
  const duration = taskEndDate.diff(taskStartDate, 'day') + 1
  
  const left = startOffset * pixelsPerDay + dragOffset
  const width = tempWidth !== null ? tempWidth : duration * pixelsPerDay
  
  const handleMouseDown = (e: React.MouseEvent, type: 'move' | 'left' | 'right') => {
    e.stopPropagation()
    setIsDragging(type)
    
    const startX = e.clientX
    const startLeft = left
    const startWidth = width
    
    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX
      const deltaDays = Math.round(deltaX / pixelsPerDay)
      
      if (type === 'move') {
        setDragOffset(deltaDays * pixelsPerDay)
      } else if (type === 'left') {
        const newDeltaDays = Math.min(deltaDays, duration - 1)
        setDragOffset(newDeltaDays * pixelsPerDay)
        setTempWidth(startWidth - newDeltaDays * pixelsPerDay)
      } else if (type === 'right') {
        const newWidth = Math.max(startWidth + deltaDays * pixelsPerDay, pixelsPerDay)
        setTempWidth(newWidth)
      }
    }
    
    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
      setIsDragging(null)
      
      const deltaDays = Math.round(dragOffset / pixelsPerDay)
      const newDuration = tempWidth !== null ? Math.round(tempWidth / pixelsPerDay) : duration
      
      let newStartDate: string
      let newEndDate: string
      
      if (type === 'move') {
        newStartDate = taskStartDate.add(deltaDays, 'day').format('YYYY-MM-DD')
        newEndDate = taskEndDate.add(deltaDays, 'day').format('YYYY-MM-DD')
      } else if (type === 'left') {
        newStartDate = taskStartDate.add(deltaDays, 'day').format('YYYY-MM-DD')
        newEndDate = task.endDate
      } else {
        newStartDate = task.startDate
        newEndDate = taskStartDate.add(newDuration - 1, 'day').format('YYYY-MM-DD')
      }
      
      if (newStartDate !== task.startDate || newEndDate !== task.endDate) {
        onDrag(task.id, newStartDate, newEndDate)
      }
      
      setDragOffset(0)
      setTempWidth(null)
    }
    
    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }
  
  // 计算进度条宽度
  const progressWidth = (task.progress / 100) * width
  
  return (
    <div className="h-10 relative border-b border-[var(--color-border)]">
      {/* 网格背景线 */}
      <div className="absolute inset-0 flex">
        {Array.from({ length: Math.ceil(1000 / pixelsPerDay) }, (_, i) => (
          <div
            key={i}
            className="border-r border-[var(--color-border)] opacity-30"
            style={{ width: pixelsPerDay }}
          />
        ))}
      </div>
      
      {/* 任务条 */}
      <div
        ref={barRef}
        className={`absolute top-1 h-8 rounded cursor-pointer group transition-shadow ${
          isDragging ? 'shadow-lg z-10' : 'hover:shadow-md'
        }`}
        style={{
          left,
          width,
          backgroundColor: task.color
        }}
        onClick={onClick}
      >
        {/* 进度条 */}
        <div
          className="absolute inset-y-0 left-0 rounded-l bg-black/20"
          style={{ width: progressWidth }}
        />
        
        {/* 任务标题 */}
        <div className="relative h-full flex items-center px-2 overflow-hidden">
          <span className="text-xs text-white truncate font-medium">
            {task.title}
          </span>
          {task.progress > 0 && task.progress < 100 && (
            <span className="ml-1 text-[10px] text-white/80">
              {task.progress}%
            </span>
          )}
        </div>
        
        {/* 左侧拖拽手柄 */}
        <div
          className="absolute left-0 top-0 w-2 h-full cursor-ew-resize opacity-0 group-hover:opacity-100 bg-white/30 rounded-l"
          onMouseDown={e => handleMouseDown(e, 'left')}
        />
        
        {/* 右侧拖拽手柄 */}
        <div
          className="absolute right-0 top-0 w-2 h-full cursor-ew-resize opacity-0 group-hover:opacity-100 bg-white/30 rounded-r"
          onMouseDown={e => handleMouseDown(e, 'right')}
        />
        
        {/* 中间移动区域 */}
        <div
          className="absolute inset-0 cursor-move"
          onMouseDown={e => handleMouseDown(e, 'move')}
          style={{ left: 8, right: 8, width: 'auto' }}
        />
      </div>
    </div>
  )
}
