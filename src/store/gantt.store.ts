import { create } from 'zustand'
import type { GanttProject, GanttTask } from '@/types/gantt.types'

interface GanttStore {
  projects: GanttProject[]
  loading: boolean
  selectedProjectId: string | null
  selectedTask: GanttTask | null
  
  setProjects: (projects: GanttProject[]) => void
  setLoading: (loading: boolean) => void
  setSelectedProjectId: (id: string | null) => void
  setSelectedTask: (task: GanttTask | null) => void
  
  fetchProjects: () => Promise<void>
  upsertProject: (project: GanttProject) => Promise<void>
  deleteProject: (id: string) => Promise<void>
  upsertTask: (projectId: string, task: GanttTask) => Promise<void>
  deleteTask: (projectId: string, taskId: string) => Promise<void>
  updateProjectView: (projectId: string, viewStart: string, viewEnd: string, pixelsPerDay: number) => Promise<void>
  
  getSelectedProject: () => GanttProject | undefined
}

export const useGanttStore = create<GanttStore>((set, get) => ({
  projects: [],
  loading: false,
  selectedProjectId: null,
  selectedTask: null,
  
  setProjects: (projects) => set({ projects }),
  setLoading: (loading) => set({ loading }),
  setSelectedProjectId: (id) => set({ selectedProjectId: id }),
  setSelectedTask: (task) => set({ selectedTask: task }),
  
  fetchProjects: async () => {
    set({ loading: true })
    try {
      const projects = await window.electronAPI.gantt.getProjects()
      set({ projects })
      // 自动选择第一个项目
      if (projects.length > 0 && !get().selectedProjectId) {
        set({ selectedProjectId: projects[0].id })
      }
    } catch (error) {
      console.error('Failed to fetch projects:', error)
    } finally {
      set({ loading: false })
    }
  },
  
  upsertProject: async (project) => {
    try {
      const result = await window.electronAPI.gantt.upsertProject(project)
      const projects = get().projects
      const index = projects.findIndex(p => p.id === result.id)
      
      if (index >= 0) {
        projects[index] = result
        set({ projects: [...projects] })
      } else {
        set({ projects: [...projects, result] })
        set({ selectedProjectId: result.id })
      }
    } catch (error) {
      console.error('Failed to upsert project:', error)
    }
  },
  
  deleteProject: async (id) => {
    try {
      await window.electronAPI.gantt.deleteProject(id)
      const projects = get().projects.filter(p => p.id !== id)
      set({ projects })
      
      if (get().selectedProjectId === id) {
        set({ selectedProjectId: projects[0]?.id || null })
      }
    } catch (error) {
      console.error('Failed to delete project:', error)
    }
  },
  
  upsertTask: async (projectId, task) => {
    try {
      const result = await window.electronAPI.gantt.upsertTask(projectId, task)
      const projects = get().projects
      const project = projects.find(p => p.id === projectId)
      
      if (project) {
        const taskIndex = project.tasks.findIndex(t => t.id === result.id)
        if (taskIndex >= 0) {
          project.tasks[taskIndex] = result
        } else {
          project.tasks.push(result)
        }
        set({ projects: [...projects] })
      }
    } catch (error) {
      console.error('Failed to upsert task:', error)
    }
  },
  
  deleteTask: async (projectId, taskId) => {
    try {
      await window.electronAPI.gantt.deleteTask(projectId, taskId)
      const projects = get().projects
      const project = projects.find(p => p.id === projectId)
      
      if (project) {
        project.tasks = project.tasks.filter(t => t.id !== taskId)
        set({ projects: [...projects] })
      }
    } catch (error) {
      console.error('Failed to delete task:', error)
    }
  },
  
  updateProjectView: async (projectId, viewStart, viewEnd, pixelsPerDay) => {
    const projects = get().projects
    const project = projects.find(p => p.id === projectId)
    
    if (project) {
      project.viewStart = viewStart
      project.viewEnd = viewEnd
      project.pixelsPerDay = pixelsPerDay
      
      try {
        await window.electronAPI.gantt.upsertProject(project)
        set({ projects: [...projects] })
      } catch (error) {
        console.error('Failed to update project view:', error)
      }
    }
  },
  
  getSelectedProject: () => {
    const { projects, selectedProjectId } = get()
    return projects.find(p => p.id === selectedProjectId)
  }
}))
