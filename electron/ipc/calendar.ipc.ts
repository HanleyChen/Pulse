import { ipcMain } from 'electron'
import {
  getCalendarEvents,
  upsertCalendarEvent,
  deleteCalendarEvent,
  CalendarEvent
} from '../services/storage.service'
import { rescheduleReminders } from '../services/reminder.service'

export function registerCalendarIpc(): void {
  ipcMain.handle('calendar:getAll', async () => {
    return await getCalendarEvents()
  })

  ipcMain.handle('calendar:upsert', async (_event, calendarEvent: CalendarEvent) => {
    const result = await upsertCalendarEvent(calendarEvent)
    // 重新调度提醒
    rescheduleReminders()
    return result
  })

  ipcMain.handle('calendar:delete', async (_event, id: string) => {
    await deleteCalendarEvent(id)
    // 重新调度提醒
    rescheduleReminders()
  })
}
