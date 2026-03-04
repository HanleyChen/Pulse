import { ipcMain } from 'electron'
import {
  getTodoBoards,
  upsertTodoBoard,
  deleteTodoBoard,
  upsertTodoTask,
  deleteTodoTask,
  reorderTodoTasks,
  TodoBoard,
  TodoTask
} from '../services/storage.service'

export function registerTodoIpc(): void {
  ipcMain.handle('todo:getBoards', async () => {
    return await getTodoBoards()
  })

  ipcMain.handle('todo:upsertBoard', async (_event, board: Omit<TodoBoard, 'tasks'> & { tasks?: TodoTask[] }) => {
    return await upsertTodoBoard(board)
  })

  ipcMain.handle('todo:deleteBoard', async (_event, id: string) => {
    await deleteTodoBoard(id)
  })

  ipcMain.handle('todo:upsertTask', async (_event, task: TodoTask) => {
    return await upsertTodoTask(task)
  })

  ipcMain.handle('todo:deleteTask', async (_event, boardId: string, taskId: string) => {
    await deleteTodoTask(boardId, taskId)
  })

  ipcMain.handle('todo:reorderTasks', async (_event, boardId: string, taskIds: string[]) => {
    await reorderTodoTasks(boardId, taskIds)
  })
}
