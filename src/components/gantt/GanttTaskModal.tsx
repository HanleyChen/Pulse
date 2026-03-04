import { useState, useEffect } from 'react'
import { X, Trash2 } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'
import dayjs from 'dayjs'
import { useGanttStore } from '@/store/gantt.store'
import type { GanttTask } from '@/types/gantt.types'

interface GanttTaskModalProps {
  task: GanttTask | null
  projectId: string
  parentId: string | null
  onClose: () => void
}

const COLORS = [
  '#3b82f6', // blue
  '#22c55e', // green
  '#f59e0b', // amber
  '#ef4444', // red
  '#8b5cf6', // violet
  '#ec4899', // pink
  '#06b6d4', // cyan
  '#f97316'  // orange
]

export default function GanttTaskModal({ task, projectId, parentId, onClose }: GanttTaskModalProps) {
  const { upsertTask, deleteTask } = useGanttStore()
  
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [progress, setProgress] = useState(0)
  const [color, setColor] = useState(COLORS[0])
  const [assignee, setAssignee] = useState('')
  
  useEffect(() => {
    if (task) {
      setTitle(task.title)
      setDescription(task.description || '')
      setStartDate(task.startDate)
      setEndDate(task.endDate)
      setProgress(task.progress)
      setColor(task.color)
      setAssignee(task.assignee || '')
    } else {
      // 新建任务默认值
      const today = dayjs()
      setStartDate(today.format('YYYY-MM-DD'))
      setEndDate(today.add(7, 'day').format('YYYY-MM-DD'))
    }
  }, [task])
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!title.trim() || !startDate || !endDate) return
    
    const taskData: GanttTask = {
      id: task?.id || uuidv4(),
      parentId: task?.parentId ?? parentId,
      title: title.trim(),
      description: description.trim() || undefined,
      startDate,
      endDate,
      progress,
      color,
      order: task?.order || Date.now(),
      collapsed: task?.collapsed || false,
      assignee: assignee.trim() || undefined
    }
    
    await upsertTask(projectId, taskData)
    onClose()
  }
  
  const handleDelete = async () => {
    if (task && confirm('确定要删除这个任务吗？子任务也将被删除。')) {
      await deleteTask(projectId, task.id)
      onClose()
    }
  }
  
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-[var(--color-surface)] rounded-xl shadow-xl w-full max-w-md mx-4">
        {/* 标题栏 */}
        <div className="flex items-center justify-between p-4 border-b border-[var(--color-border)]">
          <h2 className="text-lg font-semibold text-[var(--color-text)]">
            {task ? '编辑任务' : parentId ? '添加子任务' : '新建任务'}
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[var(--color-border)] text-[var(--color-text-secondary)]"
          >
            <X size={18} />
          </button>
        </div>
        
        {/* 表单 */}
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* 标题 */}
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">
              任务名称
            </label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="输入任务名称"
              className="w-full"
              required
              autoFocus
            />
          </div>
          
          {/* 日期范围 */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">
                开始日期
              </label>
              <input
                type="date"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                className="w-full"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">
                结束日期
              </label>
              <input
                type="date"
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
                className="w-full"
                required
              />
            </div>
          </div>
          
          {/* 进度 */}
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">
              进度: {progress}%
            </label>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={progress}
              onChange={e => setProgress(Number(e.target.value))}
              className="w-full"
            />
          </div>
          
          {/* 负责人 */}
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">
              负责人
            </label>
            <input
              type="text"
              value={assignee}
              onChange={e => setAssignee(e.target.value)}
              placeholder="输入负责人姓名"
              className="w-full"
            />
          </div>
          
          {/* 颜色选择 */}
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
              颜色
            </label>
            <div className="flex gap-2">
              {COLORS.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-full transition-transform ${
                    color === c ? 'scale-110 ring-2 ring-offset-2 ring-[var(--color-border)]' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
          
          {/* 描述 */}
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">
              描述
            </label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="输入任务描述"
              rows={3}
              className="w-full resize-none"
            />
          </div>
          
          {/* 按钮 */}
          <div className="flex items-center justify-between pt-2">
            {task ? (
              <button
                type="button"
                onClick={handleDelete}
                className="flex items-center gap-1 px-3 py-2 text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
              >
                <Trash2 size={16} />
                <span>删除</span>
              </button>
            ) : (
              <div />
            )}
            
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-[var(--color-text-secondary)] hover:bg-[var(--color-border)] rounded-lg transition-colors"
              >
                取消
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-[var(--color-primary)] text-white rounded-lg hover:bg-[var(--color-primary-hover)] transition-colors"
              >
                保存
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
