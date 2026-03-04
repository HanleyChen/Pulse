import { useState, useEffect } from 'react'
import { X, Trash2 } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'
import dayjs from 'dayjs'
import { useCalendarStore } from '@/store/calendar.store'
import type { CalendarEvent } from '@/types/calendar.types'

interface EventModalProps {
  event: CalendarEvent | null
  onClose: () => void
}

const COLORS = [
  '#3b82f6', // blue
  '#22c55e', // green
  '#f59e0b', // amber
  '#ef4444', // red
  '#8b5cf6', // violet
  '#ec4899', // pink
  '#06b6d4', // cyan
  '#f97316'  // orange
]

export default function EventModal({ event, onClose }: EventModalProps) {
  const { selectedDate, upsertEvent, deleteEvent } = useCalendarStore()
  
  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [reminderTime, setReminderTime] = useState('')
  const [color, setColor] = useState(COLORS[0])
  const [description, setDescription] = useState('')
  const [isAllDay, setIsAllDay] = useState(true)
  
  useEffect(() => {
    if (event) {
      setTitle(event.title)
      setDate(event.date)
      setStartTime(event.startTime || '')
      setEndTime(event.endTime || '')
      setReminderTime(event.reminderAt ? dayjs(event.reminderAt).format('YYYY-MM-DDTHH:mm') : '')
      setColor(event.color)
      setDescription(event.description || '')
      setIsAllDay(event.isAllDay)
    } else if (selectedDate) {
      setDate(dayjs(selectedDate).format('YYYY-MM-DD'))
      // 默认提醒时间为当天9点
      setReminderTime(dayjs(selectedDate).hour(9).minute(0).format('YYYY-MM-DDTHH:mm'))
    }
  }, [event, selectedDate])
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!title.trim() || !date) return
    
    const eventData: CalendarEvent = {
      id: event?.id || uuidv4(),
      title: title.trim(),
      date,
      startTime: isAllDay ? undefined : startTime || undefined,
      endTime: isAllDay ? undefined : endTime || undefined,
      reminderAt: reminderTime ? new Date(reminderTime).toISOString() : undefined,
      color,
      description: description.trim() || undefined,
      isAllDay,
      notified: event?.notified || false
    }
    
    await upsertEvent(eventData)
    onClose()
  }
  
  const handleDelete = async () => {
    if (event && confirm('确定要删除这个事项吗？')) {
      await deleteEvent(event.id)
      onClose()
    }
  }
  
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-[var(--color-surface)] rounded-xl shadow-xl w-full max-w-md mx-4">
        {/* 标题栏 */}
        <div className="flex items-center justify-between p-4 border-b border-[var(--color-border)]">
          <h2 className="text-lg font-semibold text-[var(--color-text)]">
            {event ? '编辑事项' : '新建事项'}
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[var(--color-border)] text-[var(--color-text-secondary)]"
          >
            <X size={18} />
          </button>
        </div>
        
        {/* 表单 */}
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* 标题 */}
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">
              标题
            </label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="输入事项标题"
              className="w-full"
              required
              autoFocus
            />
          </div>
          
          {/* 日期 */}
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">
              日期
            </label>
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className="w-full"
              required
            />
          </div>
          
          {/* 全天开关 */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isAllDay"
              checked={isAllDay}
              onChange={e => setIsAllDay(e.target.checked)}
              className="w-4 h-4"
            />
            <label htmlFor="isAllDay" className="text-sm text-[var(--color-text)]">
              全天事项
            </label>
          </div>
          
          {/* 时间 */}
          {!isAllDay && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">
                  开始时间
                </label>
                <input
                  type="time"
                  value={startTime}
                  onChange={e => setStartTime(e.target.value)}
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">
                  结束时间
                </label>
                <input
                  type="time"
                  value={endTime}
                  onChange={e => setEndTime(e.target.value)}
                  className="w-full"
                />
              </div>
            </div>
          )}
          
          {/* 提醒时间 */}
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">
              提醒时间
            </label>
            <input
              type="datetime-local"
              value={reminderTime}
              onChange={e => setReminderTime(e.target.value)}
              className="w-full"
            />
          </div>
          
          {/* 颜色选择 */}
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
              颜色
            </label>
            <div className="flex gap-2">
              {COLORS.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-full transition-transform ${
                    color === c ? 'scale-110 ring-2 ring-offset-2 ring-[var(--color-border)]' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
          
          {/* 描述 */}
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">
              备注
            </label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="输入备注信息"
              rows={3}
              className="w-full resize-none"
            />
          </div>
          
          {/* 按钮 */}
          <div className="flex items-center justify-between pt-2">
            {event ? (
              <button
                type="button"
                onClick={handleDelete}
                className="flex items-center gap-1 px-3 py-2 text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
              >
                <Trash2 size={16} />
                <span>删除</span>
              </button>
            ) : (
              <div />
            )}
            
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-[var(--color-text-secondary)] hover:bg-[var(--color-border)] rounded-lg transition-colors"
              >
                取消
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-[var(--color-primary)] text-white rounded-lg hover:bg-[var(--color-primary-hover)] transition-colors"
              >
                保存
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
