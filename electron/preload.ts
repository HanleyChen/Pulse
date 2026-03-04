import { contextBridge, ipcRenderer } from 'electron'

// 日历事项类型
export interface CalendarEvent {
  id: string
  title: string
  date: string
  startTime?: string
  endTime?: string
  reminderAt?: string
  color: string
  description?: string
  isAllDay: boolean
  notified: boolean
}

// 待办任务类型
export interface TodoTask {
  id: string
  boardId: string
  title: string
  description?: string
  status: 'todo' | 'doing' | 'done'
  priority: 'low' | 'medium' | 'high'
  dueDate?: string
  tags: string[]
  order: number
  createdAt: string
  completedAt?: string
}

// 待办表类型
export interface TodoBoard {
  id: string
  name: string
  createdAt: string
  color: string
  isArchived: boolean
  tasks: TodoTask[]
}

// 甘特任务类型
export interface GanttTask {
  id: string
  parentId: string | null
  title: string
  startDate: string
  endDate: string
  progress: number
  color: string
  description?: string
  order: number
  collapsed: boolean
  assignee?: string
  rowIndex?: number // 子任务所在行索引
}

// 甘特项目类型
export interface GanttProject {
  id: string
  name: string
  viewStart: string
  viewEnd: string
  pixelsPerDay: number
  subtaskDisplayMode: 'inline' | 'newline' // 子任务显示模式
  tasks: GanttTask[]
}

// 设置类型
export interface AppSettings {
  dataPath: string
  defaultDataPath: string
  reminderMode: 'system' | 'app'
  soundEnabled: boolean
  soundVolume: number
}

// API 类型定义
export interface ElectronAPI {
  // 窗口控制
  window: {
    minimize: () => void
    maximize: () => void
    close: () => void
    isMaximized: () => Promise<boolean>
    setAlwaysOnTop: (flag: boolean) => void
  }
  
  // 日历
  calendar: {
    getAll: () => Promise<CalendarEvent[]>
    upsert: (event: CalendarEvent) => Promise<CalendarEvent>
    delete: (id: string) => Promise<void>
  }
  
  // 待办
  todo: {
    getBoards: () => Promise<TodoBoard[]>
    upsertBoard: (board: Omit<TodoBoard, 'tasks'> & { tasks?: TodoTask[] }) => Promise<TodoBoard>
    deleteBoard: (id: string) => Promise<void>
    upsertTask: (task: TodoTask) => Promise<TodoTask>
    deleteTask: (boardId: string, taskId: string) => Promise<void>
    reorderTasks: (boardId: string, taskIds: string[]) => Promise<void>
  }
  
  // 甘特图
  gantt: {
    getProjects: () => Promise<GanttProject[]>
    upsertProject: (project: GanttProject) => Promise<GanttProject>
    deleteProject: (id: string) => Promise<void>
    upsertTask: (projectId: string, task: GanttTask) => Promise<GanttTask>
    deleteTask: (projectId: string, taskId: string) => Promise<void>
  }
  
  // 设置
  settings: {
    get: () => Promise<AppSettings>
    save: (settings: AppSettings) => Promise<void>
    changeDataPath: (newPath: string) => Promise<{ success: boolean; error?: string }>
    validatePath: (path: string) => Promise<{ valid: boolean; error?: string }>
    exportData: (targetPath: string) => Promise<{ success: boolean; error?: string }>
    importData: (sourcePath: string) => Promise<{ success: boolean; error?: string }>
    selectFolder: () => Promise<string | null>
  }
  
  // 提醒
  onReminderTriggered: (callback: (event: { id: string; title: string; description?: string }) => void) => () => void
}

// 暴露 API 到渲染进程
const electronAPI: ElectronAPI = {
  window: {
    minimize: () => ipcRenderer.send('window:minimize'),
    maximize: () => ipcRenderer.send('window:maximize'),
    close: () => ipcRenderer.send('window:close'),
    isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
    setAlwaysOnTop: (flag) => ipcRenderer.send('window:setAlwaysOnTop', flag)
  },
  
  calendar: {
    getAll: () => ipcRenderer.invoke('calendar:getAll'),
    upsert: (event) => ipcRenderer.invoke('calendar:upsert', event),
    delete: (id) => ipcRenderer.invoke('calendar:delete', id)
  },
  
  todo: {
    getBoards: () => ipcRenderer.invoke('todo:getBoards'),
    upsertBoard: (board) => ipcRenderer.invoke('todo:upsertBoard', board),
    deleteBoard: (id) => ipcRenderer.invoke('todo:deleteBoard', id),
    upsertTask: (task) => ipcRenderer.invoke('todo:upsertTask', task),
    deleteTask: (boardId, taskId) => ipcRenderer.invoke('todo:deleteTask', boardId, taskId),
    reorderTasks: (boardId, taskIds) => ipcRenderer.invoke('todo:reorderTasks', boardId, taskIds)
  },
  
  gantt: {
    getProjects: () => ipcRenderer.invoke('gantt:getProjects'),
    upsertProject: (project) => ipcRenderer.invoke('gantt:upsertProject', project),
    deleteProject: (id) => ipcRenderer.invoke('gantt:deleteProject', id),
    upsertTask: (projectId, task) => ipcRenderer.invoke('gantt:upsertTask', projectId, task),
    deleteTask: (projectId, taskId) => ipcRenderer.invoke('gantt:deleteTask', projectId, taskId)
  },
  
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    save: (settings) => ipcRenderer.invoke('settings:save', settings),
    changeDataPath: (newPath) => ipcRenderer.invoke('settings:changeDataPath', newPath),
    validatePath: (path) => ipcRenderer.invoke('settings:validatePath', path),
    exportData: (targetPath) => ipcRenderer.invoke('settings:exportData', targetPath),
    importData: (sourcePath) => ipcRenderer.invoke('settings:importData', sourcePath),
    selectFolder: () => ipcRenderer.invoke('settings:selectFolder')
  },
  
  onReminderTriggered: (callback) => {
    const handler = (_event: Electron.IpcRendererEvent, data: { id: string; title: string; description?: string }) => callback(data)
    ipcRenderer.on('reminder:triggered', handler)
    return () => {
      ipcRenderer.removeListener('reminder:triggered', handler)
    }
  }
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)
