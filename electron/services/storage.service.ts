import { app } from 'electron'
import { join } from 'path'
import { promises as fs } from 'fs'

const DATA_DIR = join(app.getPath('userData'), 'data')

// 确保数据目录存在
export async function initStorage(): Promise<void> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true })
    
    // 初始化数据文件（如果不存在）
    const files = ['calendar.json', 'todo.json', 'gantt.json']
    const defaults = [
      { events: [] },
      { boards: [] },
      { projects: [] }
    ]
    
    for (let i = 0; i < files.length; i++) {
      const filePath = join(DATA_DIR, files[i])
      try {
        await fs.access(filePath)
      } catch {
        await fs.writeFile(filePath, JSON.stringify(defaults[i], null, 2), 'utf-8')
      }
    }
  } catch (error) {
    console.error('Failed to initialize storage:', error)
  }
}

// 原子写入：先写临时文件，再重命名
async function atomicWrite(filePath: string, data: unknown): Promise<void> {
  const tempPath = `${filePath}.tmp`
  await fs.writeFile(tempPath, JSON.stringify(data, null, 2), 'utf-8')
  await fs.rename(tempPath, filePath)
}

// 读取 JSON 文件
async function readJson<T>(filename: string): Promise<T> {
  const filePath = join(DATA_DIR, filename)
  try {
    const content = await fs.readFile(filePath, 'utf-8')
    return JSON.parse(content)
  } catch {
    throw new Error(`Failed to read ${filename}`)
  }
}

// 写入 JSON 文件
async function writeJson(filename: string, data: unknown): Promise<void> {
  const filePath = join(DATA_DIR, filename)
  await atomicWrite(filePath, data)
}

// ========== 日历数据操作 ==========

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

interface CalendarData {
  events: CalendarEvent[]
}

export async function getCalendarEvents(): Promise<CalendarEvent[]> {
  const data = await readJson<CalendarData>('calendar.json')
  return data.events
}

export async function upsertCalendarEvent(event: CalendarEvent): Promise<CalendarEvent> {
  const data = await readJson<CalendarData>('calendar.json')
  const index = data.events.findIndex(e => e.id === event.id)
  
  if (index >= 0) {
    data.events[index] = event
  } else {
    data.events.push(event)
  }
  
  await writeJson('calendar.json', data)
  return event
}

export async function deleteCalendarEvent(id: string): Promise<void> {
  const data = await readJson<CalendarData>('calendar.json')
  data.events = data.events.filter(e => e.id !== id)
  await writeJson('calendar.json', data)
}

export async function markEventNotified(id: string): Promise<void> {
  const data = await readJson<CalendarData>('calendar.json')
  const event = data.events.find(e => e.id === id)
  if (event) {
    event.notified = true
    await writeJson('calendar.json', data)
  }
}

// ========== 待办数据操作 ==========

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

export interface TodoBoard {
  id: string
  name: string
  createdAt: string
  color: string
  isArchived: boolean
  tasks: TodoTask[]
}

interface TodoData {
  boards: TodoBoard[]
}

export async function getTodoBoards(): Promise<TodoBoard[]> {
  const data = await readJson<TodoData>('todo.json')
  return data.boards
}

export async function upsertTodoBoard(board: Omit<TodoBoard, 'tasks'> & { tasks?: TodoTask[] }): Promise<TodoBoard> {
  const data = await readJson<TodoData>('todo.json')
  const index = data.boards.findIndex(b => b.id === board.id)
  
  const fullBoard: TodoBoard = {
    ...board,
    tasks: board.tasks || (index >= 0 ? data.boards[index].tasks : [])
  }
  
  if (index >= 0) {
    data.boards[index] = fullBoard
  } else {
    data.boards.push(fullBoard)
  }
  
  await writeJson('todo.json', data)
  return fullBoard
}

export async function deleteTodoBoard(id: string): Promise<void> {
  const data = await readJson<TodoData>('todo.json')
  data.boards = data.boards.filter(b => b.id !== id)
  await writeJson('todo.json', data)
}

export async function upsertTodoTask(task: TodoTask): Promise<TodoTask> {
  const data = await readJson<TodoData>('todo.json')
  const board = data.boards.find(b => b.id === task.boardId)
  
  if (!board) {
    throw new Error(`Board ${task.boardId} not found`)
  }
  
  const index = board.tasks.findIndex(t => t.id === task.id)
  
  if (index >= 0) {
    board.tasks[index] = task
  } else {
    board.tasks.push(task)
  }
  
  await writeJson('todo.json', data)
  return task
}

export async function deleteTodoTask(boardId: string, taskId: string): Promise<void> {
  const data = await readJson<TodoData>('todo.json')
  const board = data.boards.find(b => b.id === boardId)
  
  if (board) {
    board.tasks = board.tasks.filter(t => t.id !== taskId)
    await writeJson('todo.json', data)
  }
}

export async function reorderTodoTasks(boardId: string, taskIds: string[]): Promise<void> {
  const data = await readJson<TodoData>('todo.json')
  const board = data.boards.find(b => b.id === boardId)
  
  if (board) {
    // 根据新顺序重新排列任务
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
    
    await writeJson('todo.json', data)
  }
}

// ========== 甘特图数据操作 ==========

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
}

export interface GanttProject {
  id: string
  name: string
  viewStart: string
  viewEnd: string
  pixelsPerDay: number
  subtaskDisplayMode: 'inline' | 'newline'
  tasks: GanttTask[]
}

interface GanttData {
  projects: GanttProject[]
}

export async function getGanttProjects(): Promise<GanttProject[]> {
  const data = await readJson<GanttData>('gantt.json')
  return data.projects
}

export async function upsertGanttProject(project: GanttProject): Promise<GanttProject> {
  const data = await readJson<GanttData>('gantt.json')
  const index = data.projects.findIndex(p => p.id === project.id)
  
  if (index >= 0) {
    data.projects[index] = project
  } else {
    data.projects.push(project)
  }
  
  await writeJson('gantt.json', data)
  return project
}

export async function deleteGanttProject(id: string): Promise<void> {
  const data = await readJson<GanttData>('gantt.json')
  data.projects = data.projects.filter(p => p.id !== id)
  await writeJson('gantt.json', data)
}

export async function upsertGanttTask(projectId: string, task: GanttTask): Promise<GanttTask> {
  const data = await readJson<GanttData>('gantt.json')
  const project = data.projects.find(p => p.id === projectId)
  
  if (!project) {
    throw new Error(`Project ${projectId} not found`)
  }
  
  const index = project.tasks.findIndex(t => t.id === task.id)
  
  if (index >= 0) {
    project.tasks[index] = task
  } else {
    project.tasks.push(task)
  }
  
  await writeJson('gantt.json', data)
  return task
}

export async function deleteGanttTask(projectId: string, taskId: string): Promise<void> {
  const data = await readJson<GanttData>('gantt.json')
  const project = data.projects.find(p => p.id === projectId)
  
  if (project) {
    project.tasks = project.tasks.filter(t => t.id !== taskId)
    await writeJson('gantt.json', data)
  }
}
