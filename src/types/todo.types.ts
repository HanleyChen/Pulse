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
