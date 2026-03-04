import { useEffect, useState } from 'react'
import { Plus, MoreVertical, Edit2, Trash2, Palette } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'
import dayjs from 'dayjs'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy
} from '@dnd-kit/sortable'
import { useTodoStore } from '@/store/todo.store'
import type { TodoBoard, TodoTask } from '@/types/todo.types'
import TaskCard from '@/components/todo/TaskCard'
import TaskModal from '@/components/todo/TaskModal'

// 预设颜色
const PRESET_COLORS = [
  '#ef4444', '#f97316', '#f59e0b', '#eab308',
  '#84cc16', '#22c55e', '#10b981', '#14b8a6',
  '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1',
  '#8b5cf6', '#a855f7', '#d946ef', '#ec4899'
]

export default function TodoPage() {
  const {
    boards,
    selectedBoardId,
    fetchBoards,
    upsertBoard,
    deleteBoard,
    setSelectedBoardId,
    reorderTasks,
    getSelectedBoard
  } = useTodoStore()
  
  const [showBoardMenu, setShowBoardMenu] = useState<string | null>(null)
  const [editingBoardId, setEditingBoardId] = useState<string | null>(null)
  const [colorPickerBoardId, setColorPickerBoardId] = useState<string | null>(null)
  const [boardName, setBoardName] = useState('')
  const [showTaskModal, setShowTaskModal] = useState(false)
  const [selectedTask, setSelectedTask] = useState<TodoTask | null>(null)
  
  const selectedBoard = getSelectedBoard()
  
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates
    })
  )
  
  useEffect(() => {
    fetchBoards()
  }, [fetchBoards])
  
  // 点击外部关闭菜单和颜色选择器
  useEffect(() => {
    const handleClickOutside = () => {
      setShowBoardMenu(null)
      setColorPickerBoardId(null)
    }
    document.addEventListener('click', handleClickOutside)
    return () => document.removeEventListener('click', handleClickOutside)
  }, [])
  
  const handleCreateBoard = async () => {
    const newBoard: Omit<TodoBoard, 'tasks'> = {
      id: uuidv4(),
      name: '新建待办表',
      createdAt: new Date().toISOString(),
      color: `#${Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0')}`,
      isArchived: false
    }
    await upsertBoard(newBoard)
    setEditingBoardId(newBoard.id)
    setBoardName(newBoard.name)
  }
  
  const handleRenameBoard = async (id: string) => {
    if (boardName.trim()) {
      const board = boards.find(b => b.id === id)
      if (board) {
        await upsertBoard({ ...board, name: boardName.trim() })
      }
    }
    setEditingBoardId(null)
  }
  
  const handleChangeBoardColor = async (id: string, color: string) => {
    const board = boards.find(b => b.id === id)
    if (board) {
      await upsertBoard({ ...board, color })
    }
    setColorPickerBoardId(null)
  }
  
  const handleDeleteBoard = async (id: string) => {
    if (confirm('确定要删除这个待办表吗？所有任务都将被删除。')) {
      await deleteBoard(id)
    }
    setShowBoardMenu(null)
  }
  
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    
    if (over && active.id !== over.id && selectedBoard) {
      const oldIndex = selectedBoard.tasks.findIndex(t => t.id === active.id)
      const newIndex = selectedBoard.tasks.findIndex(t => t.id === over.id)
      
      if (oldIndex !== -1 && newIndex !== -1) {
        const newTaskIds = [...selectedBoard.tasks.map(t => t.id)]
        newTaskIds.splice(oldIndex, 1)
        newTaskIds.splice(newIndex, 0, active.id as string)
        
        reorderTasks(selectedBoard.id, newTaskIds)
      }
    }
  }
  
  const handleAddTask = () => {
    setSelectedTask(null)
    setShowTaskModal(true)
  }
  
  const handleEditTask = (task: TodoTask) => {
    setSelectedTask(task)
    setShowTaskModal(true)
  }
  
  // 按状态分组任务
  const todoTasks = selectedBoard?.tasks.filter(t => t.status === 'todo') || []
  const doingTasks = selectedBoard?.tasks.filter(t => t.status === 'doing') || []
  const doneTasks = selectedBoard?.tasks.filter(t => t.status === 'done') || []
  
  return (
    <div className="h-full flex">
      {/* 左侧待办表列表 */}
      <div className="w-56 bg-[var(--color-sidebar)] border-r border-[var(--color-border)] flex flex-col">
        <div className="p-3 border-b border-[var(--color-border)]">
          <h2 className="text-sm font-semibold text-[var(--color-text)]">待办表</h2>
        </div>
        
        <div className="flex-1 overflow-auto p-2 space-y-1">
          {boards.filter(b => !b.isArchived).map(board => (
            <div
              key={board.id}
              className={`group relative flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition-colors ${
                selectedBoardId === board.id
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'hover:bg-[var(--color-border)] text-[var(--color-text)]'
              }`}
              onClick={() => setSelectedBoardId(board.id)}
            >
              <div
                className="w-3 h-3 rounded-full flex-shrink-0"
                style={{ backgroundColor: board.color }}
              />
              
              {editingBoardId === board.id ? (
                <input
                  type="text"
                  value={boardName}
                  onChange={e => setBoardName(e.target.value)}
                  onBlur={() => handleRenameBoard(board.id)}
                  onKeyDown={e => e.key === 'Enter' && handleRenameBoard(board.id)}
                  className="flex-1 bg-transparent border-none outline-none text-sm"
                  autoFocus
                  onClick={e => e.stopPropagation()}
                />
              ) : (
                <span className="flex-1 text-sm truncate">{board.name}</span>
              )}
              
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  setShowBoardMenu(showBoardMenu === board.id ? null : board.id)
                }}
                className={`p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity ${
                  selectedBoardId === board.id ? 'hover:bg-white/20' : 'hover:bg-[var(--color-surface)]'
                }`}
              >
                <MoreVertical size={14} />
              </button>
              
              {/* 菜单 */}
              {showBoardMenu === board.id && (
                <div className="absolute right-0 top-full mt-1 z-10 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg shadow-lg py-1 min-w-[120px]">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setEditingBoardId(board.id)
                      setBoardName(board.name)
                      setShowBoardMenu(null)
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[var(--color-text)] hover:bg-[var(--color-border)]"
                  >
                    <Edit2 size={14} />
                    重命名
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setColorPickerBoardId(board.id)
                      setShowBoardMenu(null)
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[var(--color-text)] hover:bg-[var(--color-border)]"
                  >
                    <Palette size={14} />
                    修改颜色
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDeleteBoard(board.id)
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-500 hover:bg-[var(--color-border)]"
                  >
                    <Trash2 size={14} />
                    删除
                  </button>
                </div>
              )}
              
              {/* 颜色选择器 */}
              {colorPickerBoardId === board.id && (
                <div 
                  className="absolute right-0 top-full mt-1 z-10 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg shadow-lg p-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="grid grid-cols-4 gap-2">
                    {PRESET_COLORS.map(color => (
                      <button
                        key={color}
                        onClick={() => handleChangeBoardColor(board.id, color)}
                        className="w-6 h-6 rounded-full hover:scale-110 transition-transform ring-2 ring-transparent hover:ring-[var(--color-text-secondary)]"
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
        
        <div className="p-2 border-t border-[var(--color-border)]">
          <button
            onClick={handleCreateBoard}
            className="w-full flex items-center justify-center gap-1 px-3 py-2 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-border)] rounded-lg transition-colors"
          >
            <Plus size={16} />
            新建待办表
          </button>
        </div>
      </div>
      
      {/* 右侧任务内容 */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {selectedBoard ? (
          <>
            {/* 顶部标题栏 */}
            <div className="flex items-center justify-between p-4 border-b border-[var(--color-border)]">
              <div className="flex items-center gap-3">
                <div
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: selectedBoard.color }}
                />
                <h1 className="text-xl font-semibold text-[var(--color-text)]">
                  {selectedBoard.name}
                </h1>
                <span className="text-sm text-[var(--color-text-secondary)]">
                  {selectedBoard.tasks.length} 个任务
                </span>
              </div>
              
              <button
                onClick={handleAddTask}
                className="flex items-center gap-1 px-3 py-1.5 bg-[var(--color-primary)] text-white rounded-lg hover:bg-[var(--color-primary-hover)] transition-colors"
              >
                <Plus size={16} />
                <span className="text-sm">添加任务</span>
              </button>
            </div>
            
            {/* 任务看板 */}
            <div className="flex-1 overflow-auto p-4">
              <div className="grid grid-cols-3 gap-4 h-full">
                {/* 待办 */}
                <div className="bg-[var(--color-surface)] rounded-lg flex flex-col">
                  <div className="p-3 border-b border-[var(--color-border)]">
                    <h3 className="text-sm font-medium text-[var(--color-text-secondary)] flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-gray-400" />
                      待办
                      <span className="text-xs bg-[var(--color-border)] px-1.5 py-0.5 rounded-full">
                        {todoTasks.length}
                      </span>
                    </h3>
                  </div>
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                  >
                    <SortableContext
                      items={todoTasks.map(t => t.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      <div className="flex-1 overflow-auto p-2 space-y-2">
                        {todoTasks.map(task => (
                          <TaskCard
                            key={task.id}
                            task={task}
                            onEdit={() => handleEditTask(task)}
                          />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>
                </div>
                
                {/* 进行中 */}
                <div className="bg-[var(--color-surface)] rounded-lg flex flex-col">
                  <div className="p-3 border-b border-[var(--color-border)]">
                    <h3 className="text-sm font-medium text-[var(--color-text-secondary)] flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-blue-500" />
                      进行中
                      <span className="text-xs bg-[var(--color-border)] px-1.5 py-0.5 rounded-full">
                        {doingTasks.length}
                      </span>
                    </h3>
                  </div>
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                  >
                    <SortableContext
                      items={doingTasks.map(t => t.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      <div className="flex-1 overflow-auto p-2 space-y-2">
                        {doingTasks.map(task => (
                          <TaskCard
                            key={task.id}
                            task={task}
                            onEdit={() => handleEditTask(task)}
                          />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>
                </div>
                
                {/* 已完成 */}
                <div className="bg-[var(--color-surface)] rounded-lg flex flex-col">
                  <div className="p-3 border-b border-[var(--color-border)]">
                    <h3 className="text-sm font-medium text-[var(--color-text-secondary)] flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-green-500" />
                      已完成
                      <span className="text-xs bg-[var(--color-border)] px-1.5 py-0.5 rounded-full">
                        {doneTasks.length}
                      </span>
                    </h3>
                  </div>
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                  >
                    <SortableContext
                      items={doneTasks.map(t => t.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      <div className="flex-1 overflow-auto p-2 space-y-2">
                        {doneTasks.map(task => (
                          <TaskCard
                            key={task.id}
                            task={task}
                            onEdit={() => handleEditTask(task)}
                          />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-[var(--color-text-secondary)]">
            <div className="text-center">
              <p className="mb-2">暂无待办表</p>
              <button
                onClick={handleCreateBoard}
                className="text-[var(--color-primary)] hover:underline"
              >
                创建一个新的待办表
              </button>
            </div>
          </div>
        )}
      </div>
      
      {/* 任务编辑弹窗 */}
      {showTaskModal && selectedBoard && (
        <TaskModal
          task={selectedTask}
          boardId={selectedBoard.id}
          onClose={() => {
            setShowTaskModal(false)
            setSelectedTask(null)
          }}
        />
      )}
    </div>
  )
}
