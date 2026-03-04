import { useEffect, useState, useRef, useMemo, useCallback } from 'react'
import { Plus, ZoomIn, ZoomOut, ChevronRight, ChevronDown, Edit2, Trash2, Calendar, Settings, ChevronLeft } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'
import dayjs from 'dayjs'
import { useGanttStore } from '@/store/gantt.store'
import type { GanttTask, GanttProject } from '@/types/gantt.types'
import GanttTaskModal from '@/components/gantt/GanttTaskModal'

// 缩放级别配置
const ZOOM_CONFIGS = [
  { label: '1周', days: 7, cellWidth: 80 },
  { label: '2周', days: 14, cellWidth: 60 },
  { label: '1月', days: 30, cellWidth: 40 },
  { label: '2月', days: 60, cellWidth: 30 },
  { label: '3月', days: 90, cellWidth: 20 },
  { label: '6月', days: 180, cellWidth: 12 },
]

interface DragState {
  taskId: string
  mode: 'move' | 'resize-left' | 'resize-right'
  startX: number
  currentX: number
  originalStart: string
  originalEnd: string
}

export default function GanttPage() {
  const {
    projects,
    selectedProjectId,
    fetchProjects,
    upsertProject,
    deleteProject,
    upsertTask,
    deleteTask,
    setSelectedProjectId,
    getSelectedProject
  } = useGanttStore()
  
  const [showTaskModal, setShowTaskModal] = useState(false)
  const [editingTask, setEditingTask] = useState<GanttTask | null>(null)
  const [parentTaskId, setParentTaskId] = useState<string | null>(null)
  const [collapsedTasks, setCollapsedTasks] = useState<Set<string>>(new Set())
  const [zoomLevel, setZoomLevel] = useState(2)
  const [showProjectSettings, setShowProjectSettings] = useState(false)
  const [projectForm, setProjectForm] = useState({
    name: '',
    viewStart: '',
    viewEnd: ''
  })
  const [dragState, setDragState] = useState<DragState | null>(null)
  
  const timelineRef = useRef<HTMLDivElement>(null)
  const headerRef = useRef<HTMLDivElement>(null)
  
  const selectedProject = getSelectedProject()
  const zoomConfig = ZOOM_CONFIGS[zoomLevel]
  
  useEffect(() => {
    fetchProjects()
  }, [fetchProjects])
  
  useEffect(() => {
    if (selectedProject) {
      setProjectForm({
        name: selectedProject.name,
        viewStart: selectedProject.viewStart,
        viewEnd: selectedProject.viewEnd
      })
    }
  }, [selectedProject])
  
  const handleScroll = useCallback(() => {
    if (timelineRef.current && headerRef.current) {
      headerRef.current.scrollLeft = timelineRef.current.scrollLeft
    }
  }, [])
  
  const dates = useMemo(() => {
    if (!selectedProject) return []
    
    const result: dayjs.Dayjs[] = []
    const start = dayjs(selectedProject.viewStart)
    const end = dayjs(selectedProject.viewEnd)
    
    let current = start
    while (current.isBefore(end) || current.isSame(end, 'day')) {
      result.push(current)
      current = current.add(1, 'day')
    }
    return result
  }, [selectedProject])
  
  const monthGroups = useMemo(() => {
    const groups: { month: string; days: number }[] = []
    let currentMonth = ''
    let dayCount = 0
    
    for (const date of dates) {
      const month = date.format('YYYY-MM')
      if (month !== currentMonth) {
        if (currentMonth) {
          groups.push({ month: currentMonth, days: dayCount })
        }
        currentMonth = month
        dayCount = 1
      } else {
        dayCount++
      }
    }
    if (currentMonth) {
      groups.push({ month: currentMonth, days: dayCount })
    }
    return groups
  }, [dates])
  
  const taskTree = useMemo(() => {
    if (!selectedProject) return []
    
    interface TreeNode extends GanttTask {
      level: number
      hasChildren: boolean
    }
    
    const result: TreeNode[] = []
    const tasks = selectedProject.tasks
    
    const buildTree = (parentId: string | null, level: number) => {
      const children = tasks
        .filter(t => t.parentId === parentId)
        .sort((a, b) => a.order - b.order)
      
      for (const task of children) {
        const hasChildren = tasks.some(t => t.parentId === task.id)
        result.push({ ...task, level, hasChildren })
        
        if (hasChildren && !collapsedTasks.has(task.id)) {
          buildTree(task.id, level + 1)
        }
      }
    }
    
    buildTree(null, 0)
    return result
  }, [selectedProject, collapsedTasks])
  
  // 计算任务条位置 - 支持拖拽时实时显示
  const getTaskBarStyle = useCallback((task: GanttTask) => {
    if (!selectedProject) return { left: 0, width: 0 }
    
    const viewStart = dayjs(selectedProject.viewStart)
    let taskStart = dayjs(task.startDate)
    let taskEnd = dayjs(task.endDate)
    
    // 如果是正在拖拽的任务，计算实时位置
    if (dragState && dragState.taskId === task.id) {
      const deltaX = dragState.currentX - dragState.startX
      const deltaDays = Math.round(deltaX / zoomConfig.cellWidth)
      
      if (dragState.mode === 'move') {
        taskStart = dayjs(dragState.originalStart).add(deltaDays, 'day')
        taskEnd = dayjs(dragState.originalEnd).add(deltaDays, 'day')
      } else if (dragState.mode === 'resize-left') {
        taskStart = dayjs(dragState.originalStart).add(deltaDays, 'day')
        if (taskStart.isAfter(dayjs(dragState.originalEnd))) {
          taskStart = dayjs(dragState.originalEnd)
        }
      } else if (dragState.mode === 'resize-right') {
        taskEnd = dayjs(dragState.originalEnd).add(deltaDays, 'day')
        if (taskEnd.isBefore(dayjs(dragState.originalStart))) {
          taskEnd = dayjs(dragState.originalStart)
        }
      }
    }
    
    const startOffset = taskStart.diff(viewStart, 'day')
    const duration = taskEnd.diff(taskStart, 'day') + 1
    
    return {
      left: startOffset * zoomConfig.cellWidth,
      width: Math.max(duration * zoomConfig.cellWidth - 4, 20)
    }
  }, [selectedProject, zoomConfig.cellWidth, dragState])
  
  const handleCreateProject = async () => {
    const today = dayjs()
    const newProject: GanttProject = {
      id: uuidv4(),
      name: '新项目',
      viewStart: today.startOf('month').format('YYYY-MM-DD'),
      viewEnd: today.add(2, 'month').endOf('month').format('YYYY-MM-DD'),
      pixelsPerDay: 40,
      subtaskDisplayMode: 'newline',
      tasks: []
    }
    await upsertProject(newProject)
    await fetchProjects()
  }
  
  const handleSaveProjectSettings = async () => {
    if (!selectedProject) return
    
    if (!projectForm.name.trim()) {
      alert('项目名称不能为空')
      return
    }
    
    if (dayjs(projectForm.viewEnd).isBefore(dayjs(projectForm.viewStart))) {
      alert('结束日期不能早于开始日期')
      return
    }
    
    await upsertProject({
      ...selectedProject,
      name: projectForm.name.trim(),
      viewStart: projectForm.viewStart,
      viewEnd: projectForm.viewEnd
    })
    await fetchProjects()
    setShowProjectSettings(false)
  }
  
  const handleDeleteProject = async () => {
    if (!selectedProject) return
    
    if (confirm(`确定要删除项目"${selectedProject.name}"吗？所有任务都将被删除。`)) {
      await deleteProject(selectedProject.id)
      await fetchProjects()
      setShowProjectSettings(false)
    }
  }
  
  const handleZoom = (direction: 'in' | 'out') => {
    if (direction === 'in' && zoomLevel > 0) {
      setZoomLevel(zoomLevel - 1)
    } else if (direction === 'out' && zoomLevel < ZOOM_CONFIGS.length - 1) {
      setZoomLevel(zoomLevel + 1)
    }
  }
  
  const handleShiftViewRange = async (direction: 'left' | 'right') => {
    if (!selectedProject) return
    
    const days = Math.ceil(dates.length / 2)
    const newStart = direction === 'left'
      ? dayjs(selectedProject.viewStart).subtract(days, 'day').format('YYYY-MM-DD')
      : dayjs(selectedProject.viewStart).add(days, 'day').format('YYYY-MM-DD')
    const newEnd = direction === 'left'
      ? dayjs(selectedProject.viewEnd).subtract(days, 'day').format('YYYY-MM-DD')
      : dayjs(selectedProject.viewEnd).add(days, 'day').format('YYYY-MM-DD')
    
    await upsertProject({ ...selectedProject, viewStart: newStart, viewEnd: newEnd })
    await fetchProjects()
  }
  
  const handleToggleCollapse = (taskId: string) => {
    const next = new Set(collapsedTasks)
    if (next.has(taskId)) {
      next.delete(taskId)
    } else {
      next.add(taskId)
    }
    setCollapsedTasks(next)
  }
  
  const handleAddTask = (parentId: string | null = null) => {
    setEditingTask(null)
    setParentTaskId(parentId)
    setShowTaskModal(true)
  }
  
  const handleEditTask = (task: GanttTask) => {
    setEditingTask(task)
    setParentTaskId(task.parentId)
    setShowTaskModal(true)
  }
  
  const handleDeleteTask = async (task: GanttTask) => {
    if (!selectedProject) return
    if (confirm(`确定要删除任务"${task.title}"吗？`)) {
      await deleteTask(selectedProject.id, task.id)
      await fetchProjects()
    }
  }
  
  const handleTaskModalClose = async () => {
    setShowTaskModal(false)
    setEditingTask(null)
    setParentTaskId(null)
    await fetchProjects()
  }
  
  // 拖拽开始
  const handleDragStart = (e: React.MouseEvent, task: GanttTask, mode: 'move' | 'resize-left' | 'resize-right') => {
    e.preventDefault()
    e.stopPropagation()
    setDragState({
      taskId: task.id,
      mode,
      startX: e.clientX,
      currentX: e.clientX,
      originalStart: task.startDate,
      originalEnd: task.endDate
    })
  }
  
  // 拖拽处理 - 实时更新位置
  useEffect(() => {
    if (!dragState || !selectedProject) return
    
    const handleMouseMove = (e: MouseEvent) => {
      setDragState(prev => prev ? { ...prev, currentX: e.clientX } : null)
    }
    
    const handleMouseUp = async () => {
      // 计算最终位置并保存
      const deltaX = dragState.currentX - dragState.startX
      const deltaDays = Math.round(deltaX / zoomConfig.cellWidth)
      
      if (deltaDays !== 0) {
        const task = selectedProject.tasks.find(t => t.id === dragState.taskId)
        if (task) {
          let newStart = dayjs(dragState.originalStart)
          let newEnd = dayjs(dragState.originalEnd)
          
          if (dragState.mode === 'move') {
            newStart = newStart.add(deltaDays, 'day')
            newEnd = newEnd.add(deltaDays, 'day')
          } else if (dragState.mode === 'resize-left') {
            newStart = newStart.add(deltaDays, 'day')
            if (newStart.isAfter(newEnd)) newStart = newEnd
          } else if (dragState.mode === 'resize-right') {
            newEnd = newEnd.add(deltaDays, 'day')
            if (newEnd.isBefore(newStart)) newEnd = newStart
          }
          
          await upsertTask(selectedProject.id, {
            ...task,
            startDate: newStart.format('YYYY-MM-DD'),
            endDate: newEnd.format('YYYY-MM-DD')
          })
          await fetchProjects()
        }
      }
      
      setDragState(null)
    }
    
    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [dragState, selectedProject, zoomConfig.cellWidth, upsertTask, fetchProjects])
  
  const totalWidth = dates.length * zoomConfig.cellWidth
  
  return (
    <div className="h-full flex flex-col">
      {/* 顶部工具栏 */}
      <div className="flex items-center justify-between p-4 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <select
              value={selectedProjectId || ''}
              onChange={e => setSelectedProjectId(e.target.value || null)}
              className="px-3 py-1.5 bg-[var(--color-bg)] border border-[var(--color-border)] rounded-lg text-sm min-w-[150px]"
            >
              {projects.length === 0 && <option value="">无项目</option>}
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            
            {selectedProject && (
              <button
                onClick={() => setShowProjectSettings(true)}
                className="p-1.5 rounded hover:bg-[var(--color-border)] text-[var(--color-text-secondary)]"
                title="项目设置"
              >
                <Settings size={16} />
              </button>
            )}
          </div>
          
          <button
            onClick={handleCreateProject}
            className="text-sm text-[var(--color-primary)] hover:underline"
          >
            + 新建项目
          </button>
        </div>
        
        <div className="flex items-center gap-3">
          {selectedProject && (
            <div className="flex items-center gap-1">
              <button
                onClick={() => handleShiftViewRange('left')}
                className="p-1.5 rounded hover:bg-[var(--color-border)] text-[var(--color-text-secondary)]"
                title="向前移动时间"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={() => handleShiftViewRange('right')}
                className="p-1.5 rounded hover:bg-[var(--color-border)] text-[var(--color-text-secondary)]"
                title="向后移动时间"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
          
          <div className="flex items-center gap-2 bg-[var(--color-bg)] rounded-lg px-2 py-1">
            <button
              onClick={() => handleZoom('in')}
              disabled={zoomLevel === 0}
              className="p-1 rounded hover:bg-[var(--color-border)] disabled:opacity-30"
            >
              <ZoomIn size={16} />
            </button>
            <span className="text-xs text-[var(--color-text-secondary)] w-12 text-center">
              {zoomConfig.label}
            </span>
            <button
              onClick={() => handleZoom('out')}
              disabled={zoomLevel === ZOOM_CONFIGS.length - 1}
              className="p-1 rounded hover:bg-[var(--color-border)] disabled:opacity-30"
            >
              <ZoomOut size={16} />
            </button>
          </div>
          
          <button
            onClick={() => handleAddTask()}
            disabled={!selectedProject}
            className="flex items-center gap-1 px-3 py-1.5 bg-[var(--color-primary)] text-white rounded-lg hover:bg-[var(--color-primary-hover)] disabled:opacity-50"
          >
            <Plus size={16} />
            <span className="text-sm">添加任务</span>
          </button>
        </div>
      </div>
      
      {/* 甘特图主体 */}
      {selectedProject ? (
        <div className="flex-1 flex overflow-hidden">
          {/* 左侧任务列表 */}
          <div className="w-72 flex-shrink-0 border-r border-[var(--color-border)] flex flex-col bg-[var(--color-surface)]">
            <div className="h-14 px-4 flex items-center border-b border-[var(--color-border)] font-medium text-sm text-[var(--color-text)]">
              任务名称
            </div>
            
            <div className="flex-1 overflow-auto">
              {taskTree.map(task => (
                <div
                  key={task.id}
                  className="h-10 px-2 flex items-center hover:bg-[var(--color-bg)] group border-b border-[var(--color-border)]"
                  style={{ paddingLeft: `${task.level * 20 + 8}px` }}
                >
                  {task.hasChildren ? (
                    <button
                      onClick={() => handleToggleCollapse(task.id)}
                      className="p-0.5 mr-1"
                    >
                      {collapsedTasks.has(task.id) ? (
                        <ChevronRight size={14} className="text-[var(--color-text-secondary)]" />
                      ) : (
                        <ChevronDown size={14} className="text-[var(--color-text-secondary)]" />
                      )}
                    </button>
                  ) : (
                    <span className="w-5" />
                  )}
                  
                  <div
                    className="w-2 h-2 rounded-full mr-2 flex-shrink-0"
                    style={{ backgroundColor: task.color }}
                  />
                  
                  <span className="text-sm text-[var(--color-text)] truncate flex-1">
                    {task.title}
                  </span>
                  
                  <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1">
                    <button
                      onClick={() => handleAddTask(task.id)}
                      className="p-1 rounded hover:bg-[var(--color-border)]"
                      title="添加子任务"
                    >
                      <Plus size={12} className="text-[var(--color-text-secondary)]" />
                    </button>
                    <button
                      onClick={() => handleEditTask(task)}
                      className="p-1 rounded hover:bg-[var(--color-border)]"
                      title="编辑"
                    >
                      <Edit2 size={12} className="text-[var(--color-text-secondary)]" />
                    </button>
                    <button
                      onClick={() => handleDeleteTask(task)}
                      className="p-1 rounded hover:bg-[var(--color-border)]"
                      title="删除"
                    >
                      <Trash2 size={12} className="text-red-500" />
                    </button>
                  </div>
                </div>
              ))}
              
              {taskTree.length === 0 && (
                <div className="p-4 text-center text-sm text-[var(--color-text-secondary)]">
                  暂无任务，点击右上角添加
                </div>
              )}
            </div>
          </div>
          
          {/* 右侧时间轴 */}
          <div className="flex-1 flex flex-col overflow-hidden">
            <div
              ref={headerRef}
              className="flex-shrink-0 border-b border-[var(--color-border)] overflow-hidden"
            >
              <div className="h-7 flex bg-[var(--color-surface)]" style={{ width: totalWidth }}>
                {monthGroups.map(({ month, days }) => (
                  <div
                    key={month}
                    className="border-r border-[var(--color-border)] flex items-center justify-center text-xs font-medium text-[var(--color-text)]"
                    style={{ width: days * zoomConfig.cellWidth }}
                  >
                    {dayjs(month).format('YYYY年M月')}
                  </div>
                ))}
              </div>
              
              <div className="h-7 flex bg-[var(--color-bg)]" style={{ width: totalWidth }}>
                {dates.map((date, i) => {
                  const isWeekend = date.day() === 0 || date.day() === 6
                  const isToday = date.isSame(dayjs(), 'day')
                  
                  return (
                    <div
                      key={i}
                      className={`flex items-center justify-center text-xs border-r border-[var(--color-border)] ${
                        isWeekend ? 'text-[var(--color-text-secondary)] bg-[var(--color-surface)]' : 'text-[var(--color-text-secondary)]'
                      } ${isToday ? 'bg-[var(--color-primary)] text-white' : ''}`}
                      style={{ width: zoomConfig.cellWidth }}
                    >
                      {zoomConfig.cellWidth >= 20 ? date.format('D') : (date.date() % 5 === 1 ? date.format('D') : '')}
                    </div>
                  )
                })}
              </div>
            </div>
            
            <div
              ref={timelineRef}
              className="flex-1 overflow-auto"
              onScroll={handleScroll}
            >
              <div style={{ width: totalWidth, minWidth: '100%' }}>
                {taskTree.map(task => {
                  const barStyle = getTaskBarStyle(task)
                  const isDragging = dragState?.taskId === task.id
                  
                  return (
                    <div
                      key={task.id}
                      className="h-10 relative border-b border-[var(--color-border)]"
                    >
                      <div className="absolute inset-0 flex pointer-events-none">
                        {dates.map((date, i) => {
                          const isWeekend = date.day() === 0 || date.day() === 6
                          return (
                            <div
                              key={i}
                              className={`border-r border-[var(--color-border)] ${isWeekend ? 'bg-[var(--color-surface)]' : ''}`}
                              style={{ width: zoomConfig.cellWidth, opacity: 0.3 }}
                            />
                          )
                        })}
                      </div>
                      
                      <div
                        className={`absolute top-1.5 h-7 rounded flex items-center group transition-shadow ${
                          isDragging ? 'shadow-lg z-10 cursor-grabbing' : 'hover:shadow-md cursor-grab'
                        }`}
                        style={{
                          left: barStyle.left,
                          width: barStyle.width,
                          backgroundColor: task.color
                        }}
                        onDoubleClick={() => handleEditTask(task)}
                      >
                        <div
                          className="absolute inset-y-0 left-0 rounded-l bg-black/20"
                          style={{ width: `${task.progress}%` }}
                        />
                        
                        <span className="relative px-2 text-xs text-white truncate font-medium">
                          {barStyle.width > 50 ? task.title : ''}
                        </span>
                        
                        <div
                          className="absolute left-0 top-0 w-3 h-full cursor-ew-resize opacity-0 group-hover:opacity-100 bg-white/30 rounded-l"
                          onMouseDown={e => handleDragStart(e, task, 'resize-left')}
                        />
                        
                        <div
                          className="absolute right-0 top-0 w-3 h-full cursor-ew-resize opacity-0 group-hover:opacity-100 bg-white/30 rounded-r"
                          onMouseDown={e => handleDragStart(e, task, 'resize-right')}
                        />
                        
                        <div
                          className="absolute top-0 h-full"
                          style={{ left: 12, right: 12 }}
                          onMouseDown={e => handleDragStart(e, task, 'move')}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center bg-[var(--color-bg)]">
          <div className="text-center">
            <Calendar size={48} className="mx-auto mb-4 text-[var(--color-text-secondary)]" />
            <p className="text-[var(--color-text-secondary)] mb-4">暂无项目</p>
            <button
              onClick={handleCreateProject}
              className="px-4 py-2 bg-[var(--color-primary)] text-white rounded-lg hover:bg-[var(--color-primary-hover)]"
            >
              创建第一个项目
            </button>
          </div>
        </div>
      )}
      
      {/* 项目设置弹窗 */}
      {showProjectSettings && selectedProject && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-[var(--color-surface)] rounded-xl shadow-xl w-full max-w-md mx-4">
            <div className="flex items-center justify-between p-4 border-b border-[var(--color-border)]">
              <h2 className="text-lg font-semibold text-[var(--color-text)]">项目设置</h2>
              <button
                onClick={() => setShowProjectSettings(false)}
                className="p-1.5 rounded-lg hover:bg-[var(--color-border)] text-[var(--color-text-secondary)]"
              >
                ×
              </button>
            </div>
            
            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">
                  项目名称
                </label>
                <input
                  type="text"
                  value={projectForm.name}
                  onChange={e => setProjectForm({ ...projectForm, name: e.target.value })}
                  className="w-full"
                  placeholder="输入项目名称"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">
                    开始日期
                  </label>
                  <input
                    type="date"
                    value={projectForm.viewStart}
                    onChange={e => setProjectForm({ ...projectForm, viewStart: e.target.value })}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">
                    结束日期
                  </label>
                  <input
                    type="date"
                    value={projectForm.viewEnd}
                    onChange={e => setProjectForm({ ...projectForm, viewEnd: e.target.value })}
                    className="w-full"
                  />
                </div>
              </div>
              
              <div className="flex items-center justify-between pt-4">
                <button
                  onClick={handleDeleteProject}
                  className="flex items-center gap-1 px-3 py-2 text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                >
                  <Trash2 size={16} />
                  <span>删除项目</span>
                </button>
                
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowProjectSettings(false)}
                    className="px-4 py-2 text-[var(--color-text-secondary)] hover:bg-[var(--color-border)] rounded-lg"
                  >
                    取消
                  </button>
                  <button
                    onClick={handleSaveProjectSettings}
                    className="px-4 py-2 bg-[var(--color-primary)] text-white rounded-lg hover:bg-[var(--color-primary-hover)]"
                  >
                    保存
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* 任务编辑弹窗 */}
      {showTaskModal && selectedProject && (
        <GanttTaskModal
          task={editingTask}
          projectId={selectedProject.id}
          parentId={parentTaskId}
          onClose={handleTaskModalClose}
        />
      )}
    </div>
  )
}
