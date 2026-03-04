import { create } from 'zustand'
import type { TodoBoard, TodoTask } from '@/types/todo.types'

interface TodoStore {
  boards: TodoBoard[]
  loading: boolean
  selectedBoardId: string | null
  selectedTask: TodoTask | null
  
  setBoards: (boards: TodoBoard[]) => void
  setLoading: (loading: boolean) => void
  setSelectedBoardId: (id: string | null) => void
  setSelectedTask: (task: TodoTask | null) => void
  
  fetchBoards: () => Promise<void>
  upsertBoard: (board: Omit<TodoBoard, 'tasks'>) => Promise<void>
  deleteBoard: (id: string) => Promise<void>
  upsertTask: (task: TodoTask) => Promise<void>
  deleteTask: (boardId: string, taskId: string) => Promise<void>
  reorderTasks: (boardId: string, taskIds: string[]) => Promise<void>
  
  getSelectedBoard: () => TodoBoard | undefined
}

export const useTodoStore = create<TodoStore>((set, get) => ({
  boards: [],
  loading: false,
  selectedBoardId: null,
  selectedTask: null,
  
  setBoards: (boards) => set({ boards }),
  setLoading: (loading) => set({ loading }),
  setSelectedBoardId: (id) => set({ selectedBoardId: id }),
  setSelectedTask: (task) => set({ selectedTask: task }),
  
  fetchBoards: async () => {
    set({ loading: true })
    try {
      const boards = await window.electronAPI.todo.getBoards()
      set({ boards })
      // 自动选择第一个表
      if (boards.length > 0 && !get().selectedBoardId) {
        set({ selectedBoardId: boards[0].id })
      }
    } catch (error) {
      console.error('Failed to fetch boards:', error)
    } finally {
      set({ loading: false })
    }
  },
  
  upsertBoard: async (board) => {
    try {
      const result = await window.electronAPI.todo.upsertBoard(board)
      const boards = get().boards
      const index = boards.findIndex(b => b.id === result.id)
      
      if (index >= 0) {
        boards[index] = result
        set({ boards: [...boards] })
      } else {
        set({ boards: [...boards, result] })
        set({ selectedBoardId: result.id })
      }
    } catch (error) {
      console.error('Failed to upsert board:', error)
    }
  },
  
  deleteBoard: async (id) => {
    try {
      await window.electronAPI.todo.deleteBoard(id)
      const boards = get().boards.filter(b => b.id !== id)
      set({ boards })
      
      // 如果删除的是当前选中的表，选择第一个
      if (get().selectedBoardId === id) {
        set({ selectedBoardId: boards[0]?.id || null })
      }
    } catch (error) {
      console.error('Failed to delete board:', error)
    }
  },
  
  upsertTask: async (task) => {
    try {
      const result = await window.electronAPI.todo.upsertTask(task)
      const boards = get().boards
      const board = boards.find(b => b.id === task.boardId)
      
      if (board) {
        const taskIndex = board.tasks.findIndex(t => t.id === result.id)
        if (taskIndex >= 0) {
          board.tasks[taskIndex] = result
        } else {
          board.tasks.push(result)
        }
        set({ boards: [...boards] })
      }
    } catch (error) {
      console.error('Failed to upsert task:', error)
    }
  },
  
  deleteTask: async (boardId, taskId) => {
    try {
      await window.electronAPI.todo.deleteTask(boardId, taskId)
      const boards = get().boards
      const board = boards.find(b => b.id === boardId)
      
      if (board) {
        board.tasks = board.tasks.filter(t => t.id !== taskId)
        set({ boards: [...boards] })
      }
    } catch (error) {
      console.error('Failed to delete task:', error)
    }
  },
  
  reorderTasks: async (boardId, taskIds) => {
    try {
      await window.electronAPI.todo.reorderTasks(boardId, taskIds)
      const boards = get().boards
      const board = boards.find(b => b.id === boardId)
      
      if (board) {
        const taskMap = new Map(board.tasks.map(t => [t.id, t]))
        board.tasks = taskIds
          .map((id, index) => {
            const task = taskMap.get(id)
            if (task) {
              task.order = index
              return task
            }
            return null
          })
          .filter((t): t is TodoTask => t !== null)
        
        set({ boards: [...boards] })
      }
    } catch (error) {
      console.error('Failed to reorder tasks:', error)
    }
  },
  
  getSelectedBoard: () => {
    const { boards, selectedBoardId } = get()
    return boards.find(b => b.id === selectedBoardId)
  }
}))
