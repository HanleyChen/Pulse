import { useState } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Calendar, Flag, GripVertical, Edit2, Trash2 } from 'lucide-react'
import dayjs from 'dayjs'
import type { TodoTask } from '@/types/todo.types'
import { useTodoStore } from '@/store/todo.store'

interface TaskCardProps {
  task: TodoTask
  onEdit: () => void
}

interface HoverInfo {
  x: number
  y: number
}

const priorityConfig = {
  low: { color: 'text-gray-400', label: '低' },
  medium: { color: 'text-yellow-500', label: '中' },
  high: { color: 'text-red-500', label: '高' }
}

export default function TaskCard({ task, onEdit }: TaskCardProps) {
  const { deleteTask } = useTodoStore()
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null)
  
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: task.id })
  
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1
  }
  
  const isOverdue = task.dueDate && dayjs(task.dueDate).isBefore(dayjs(), 'day') && task.status !== 'done'
  
  const handleMouseEnter = (e: React.MouseEvent) => {
    if (!task.description) return
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    setHoverInfo({
      x: rect.right + 10,
      y: rect.top
    })
  }
  
  const handleMouseLeave = () => {
    setHoverInfo(null)
  }
  
  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (confirm(`确定要删除任务"${task.title}"吗？`)) {
      await deleteTask(task.boardId, task.id)
    }
  }
  
  return (
    <>
      <div
        ref={setNodeRef}
        style={style}
        className={`group bg-[var(--color-bg)] rounded-lg border border-[var(--color-border)] p-3 transition-shadow hover:shadow-md ${
          task.status === 'done' ? 'opacity-60' : ''
        }`}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        <div className="flex items-start gap-2">
          {/* 拖拽手柄 */}
          <button
            className="mt-0.5 opacity-0 group-hover:opacity-100 text-[var(--color-text-secondary)] cursor-grab active:cursor-grabbing"
            {...attributes}
            {...listeners}
          >
            <GripVertical size={14} />
          </button>
          
          <div className="flex-1 min-w-0">
            {/* 标题 */}
            <h4 className={`text-sm font-medium text-[var(--color-text)] ${
              task.status === 'done' ? 'line-through' : ''
            }`}>
              {task.title}
            </h4>
            
            {/* 描述预览 */}
            {task.description && (
              <p className="text-xs text-[var(--color-text-secondary)] mt-1 line-clamp-1">
                {task.description}
              </p>
            )}
            
            {/* 标签 */}
            {task.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {task.tags.map(tag => (
                  <span
                    key={tag}
                    className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--color-surface)] text-[var(--color-text-secondary)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
            
            {/* 底部信息 */}
            <div className="flex items-center gap-3 mt-2">
              {/* 截止日期 */}
              {task.dueDate && (
                <div className={`flex items-center gap-1 text-xs ${
                  isOverdue ? 'text-red-500' : 'text-[var(--color-text-secondary)]'
                }`}>
                  <Calendar size={12} />
                  <span>{dayjs(task.dueDate).format('MM/DD')}</span>
                </div>
              )}
              
              {/* 优先级 */}
              <div className={`flex items-center gap-1 text-xs ${priorityConfig[task.priority].color}`}>
                <Flag size={12} />
                <span>{priorityConfig[task.priority].label}</span>
              </div>
            </div>
          </div>
          
          {/* 操作按钮 */}
          <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 transition-opacity">
            <button
              onClick={(e) => {
                e.stopPropagation()
                onEdit()
              }}
              className="p-1.5 rounded hover:bg-[var(--color-border)] text-[var(--color-text-secondary)]"
              title="编辑"
            >
              <Edit2 size={14} />
            </button>
            <button
              onClick={handleDelete}
              className="p-1.5 rounded hover:bg-red-500/10 text-red-500"
              title="删除"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      </div>
      
      {/* 悬停显示完整备注 */}
      {hoverInfo && task.description && (
        <div
          className="fixed z-50 bg-[var(--color-surface)] rounded-lg shadow-xl border border-[var(--color-border)] p-3 max-w-[300px]"
          style={{
            left: Math.min(hoverInfo.x, window.innerWidth - 320),
            top: Math.min(hoverInfo.y, window.innerHeight - 200),
          }}
        >
          <h4 className="font-medium text-[var(--color-text)] mb-2">{task.title}</h4>
          <p className="text-sm text-[var(--color-text-secondary)] whitespace-pre-wrap">
            {task.description}
          </p>
          {task.dueDate && (
            <div className="text-xs text-[var(--color-text-secondary)] mt-2 pt-2 border-t border-[var(--color-border)]">
              截止日期: {dayjs(task.dueDate).format('YYYY年M月D日')}
            </div>
          )}
        </div>
      )}
    </>
  )
}
