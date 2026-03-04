import { Notification } from 'electron'
import { getCalendarEvents, markEventNotified, CalendarEvent } from './storage.service'

let nextReminderTimeout: NodeJS.Timeout | null = null
let currentReminderMode: 'system' | 'app' = 'system'
let mainWindowRef: Electron.BrowserWindow | null = null

export function setMainWindow(window: Electron.BrowserWindow): void {
  mainWindowRef = window
}

export function setReminderMode(mode: 'system' | 'app'): void {
  currentReminderMode = mode
}

export function startReminderService(): void {
  console.log('[Reminder] Service started')
  // 启动时立即调度下一个提醒
  scheduleNextReminder()
}

export function stopReminderService(): void {
  if (nextReminderTimeout) {
    clearTimeout(nextReminderTimeout)
    nextReminderTimeout = null
  }
}

// 重新调度提醒（当添加/修改事件时调用）
export function rescheduleReminders(): void {
  console.log('[Reminder] Rescheduling reminders...')
  scheduleNextReminder()
}

async function scheduleNextReminder(): Promise<void> {
  // 清除之前的定时器
  if (nextReminderTimeout) {
    clearTimeout(nextReminderTimeout)
    nextReminderTimeout = null
  }
  
  try {
    const events = await getCalendarEvents()
    const now = new Date()
    
    // 找出所有未通知且有提醒时间的事件
    const pendingEvents = events.filter(e => e.reminderAt && !e.notified)
    
    if (pendingEvents.length === 0) {
      console.log('[Reminder] No pending reminders')
      // 每5分钟检查一次是否有新事件
      nextReminderTimeout = setTimeout(scheduleNextReminder, 5 * 60 * 1000)
      return
    }
    
    // 找出最近的提醒时间
    let nextEvent: CalendarEvent | null = null
    let nextTime: Date | null = null
    
    for (const event of pendingEvents) {
      const reminderTime = new Date(event.reminderAt!)
      
      // 如果提醒时间已过（在2秒内），立即触发
      const timeDiff = reminderTime.getTime() - now.getTime()
      if (timeDiff <= 0 && timeDiff > -2000) {
        // 立即触发
        await triggerReminder(event)
        // 重新调度下一个提醒
        scheduleNextReminder()
        return
      }
      
      // 如果提醒时间已过超过2秒，标记为已过期并跳过
      if (timeDiff <= -2000) {
        console.log(`[Reminder] Expired: "${event.title}" was scheduled for ${reminderTime.toLocaleString()}`)
        await markEventNotified(event.id)
        continue
      }
      
      // 找最近的未来提醒
      if (!nextTime || reminderTime < nextTime) {
        nextTime = reminderTime
        nextEvent = event
      }
    }
    
    if (nextEvent && nextTime) {
      const delay = nextTime.getTime() - now.getTime()
      console.log(`[Reminder] Next: "${nextEvent.title}" at ${nextTime.toLocaleString()} (in ${Math.round(delay/1000)}s)`)
      
      // 设置精确定时器
      nextReminderTimeout = setTimeout(async () => {
        await triggerReminder(nextEvent!)
        // 触发后重新调度
        scheduleNextReminder()
      }, delay)
    } else {
      // 没有待触发的提醒，5分钟后再检查
      console.log('[Reminder] No upcoming reminders, will check again in 5 minutes')
      nextReminderTimeout = setTimeout(scheduleNextReminder, 5 * 60 * 1000)
    }
  } catch (error) {
    console.error('[Reminder] Error scheduling:', error)
    // 出错时1分钟后重试
    nextReminderTimeout = setTimeout(scheduleNextReminder, 60 * 1000)
  }
}

async function triggerReminder(event: CalendarEvent): Promise<void> {
  console.log(`[Reminder] Triggered: "${event.title}" at ${new Date().toLocaleString()}`)
  
  // 标记为已通知
  await markEventNotified(event.id)
  
  // 发送提醒
  sendReminder({
    id: event.id,
    title: event.title,
    description: event.description
  })
}

function sendReminder(event: { id: string; title: string; description?: string }): void {
  console.log(`[Reminder] Sending: "${event.title}" (mode: ${currentReminderMode})`)
  
  // 根据设置决定使用哪种提醒方式
  if (currentReminderMode === 'system') {
    // 系统通知
    if (Notification.isSupported()) {
      const notification = new Notification({
        title: 'Pulse 提醒',
        body: event.title
      })
      notification.show()
    }
  }
  
  // 无论哪种模式，都发送到渲染进程（用于播放声音和显示应用内提醒）
  if (mainWindowRef && !mainWindowRef.isDestroyed()) {
    mainWindowRef.webContents.send('reminder:triggered', {
      ...event,
      mode: currentReminderMode
    })
  }
}
