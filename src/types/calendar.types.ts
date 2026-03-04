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

export interface CalendarViewEvent {
  id: string
  title: string
  start: Date
  end: Date
  color: string
  allDay: boolean
  resource?: CalendarEvent
}
