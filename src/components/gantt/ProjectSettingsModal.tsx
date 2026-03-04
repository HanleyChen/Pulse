import { useState } from 'react'
import { X, Trash2 } from 'lucide-react'
import { useGanttStore } from '@/store/gantt.store'
import type { GanttProject } from '@/types/gantt.types'

interface ProjectSettingsModalProps {
  project: GanttProject
  onClose: () => void
}

export default function ProjectSettingsModal({ project, onClose }: ProjectSettingsModalProps) {
  const { upsertProject, deleteProject } = useGanttStore()
  
  const [name, setName] = useState(project.name)
  const [viewStart, setViewStart] = useState(project.viewStart)
  const [viewEnd, setViewEnd] = useState(project.viewEnd)
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!name.trim() || !viewStart || !viewEnd) return
    
    await upsertProject({
      ...project,
      name: name.trim(),
      viewStart,
      viewEnd
    })
    
    onClose()
  }
  
  const handleDelete = async () => {
    if (confirm('确定要删除这个项目吗？所有任务都将被删除。')) {
      await deleteProject(project.id)
      onClose()
    }
  }
  
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-[var(--color-surface)] rounded-xl shadow-xl w-full max-w-md mx-4">
        {/* 标题栏 */}
        <div className="flex items-center justify-between p-4 border-b border-[var(--color-border)]">
          <h2 className="text-lg font-semibold text-[var(--color-text)]">
            项目设置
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
          {/* 项目名称 */}
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">
              项目名称
            </label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="输入项目名称"
              className="w-full"
              required
            />
          </div>
          
          {/* 时间轴范围 */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">
                视图起始日期
              </label>
              <input
                type="date"
                value={viewStart}
                onChange={e => setViewStart(e.target.value)}
                className="w-full"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">
                视图结束日期
              </label>
              <input
                type="date"
                value={viewEnd}
                onChange={e => setViewEnd(e.target.value)}
                className="w-full"
                required
              />
            </div>
          </div>
          
          {/* 按钮 */}
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={handleDelete}
              className="flex items-center gap-1 px-3 py-2 text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
            >
              <Trash2 size={16} />
              <span>删除项目</span>
            </button>
            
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
