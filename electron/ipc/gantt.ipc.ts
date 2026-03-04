import { ipcMain } from 'electron'
import {
  getGanttProjects,
  upsertGanttProject,
  deleteGanttProject,
  upsertGanttTask,
  deleteGanttTask,
  GanttProject,
  GanttTask
} from '../services/storage.service'

export function registerGanttIpc(): void {
  ipcMain.handle('gantt:getProjects', async () => {
    return await getGanttProjects()
  })

  ipcMain.handle('gantt:upsertProject', async (_event, project: GanttProject) => {
    return await upsertGanttProject(project)
  })

  ipcMain.handle('gantt:deleteProject', async (_event, id: string) => {
    await deleteGanttProject(id)
  })

  ipcMain.handle('gantt:upsertTask', async (_event, projectId: string, task: GanttTask) => {
    return await upsertGanttTask(projectId, task)
  })

  ipcMain.handle('gantt:deleteTask', async (_event, projectId: string, taskId: string) => {
    await deleteGanttTask(projectId, taskId)
  })
}
