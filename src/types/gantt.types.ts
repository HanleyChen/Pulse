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
