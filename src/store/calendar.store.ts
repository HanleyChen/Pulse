import { create } from 'zustand'
import type { CalendarEvent } from '@/types/calendar.types'

interface CalendarStore {
  events: CalendarEvent[]
  loading: boolean
  selectedDate: Date | null
  selectedEvent: CalendarEvent | null
  
  setEvents: (events: CalendarEvent[]) => void
  setLoading: (loading: boolean) => void
  setSelectedDate: (date: Date | null) => void
  setSelectedEvent: (event: CalendarEvent | null) => void
  
  fetchEvents: () => Promise<void>
  upsertEvent: (event: CalendarEvent) => Promise<void>
  deleteEvent: (id: string) => Promise<void>
}

export const useCalendarStore = create<CalendarStore>((set, get) => ({
  events: [],
  loading: false,
  selectedDate: null,
  selectedEvent: null,
  
  setEvents: (events) => set({ events }),
  setLoading: (loading) => set({ loading }),
  setSelectedDate: (date) => set({ selectedDate: date }),
  setSelectedEvent: (event) => set({ selectedEvent: event }),
  
  fetchEvents: async () => {
    set({ loading: true })
    try {
      const events = await window.electronAPI.calendar.getAll()
      set({ events })
    } catch (error) {
      console.error('Failed to fetch events:', error)
    } finally {
      set({ loading: false })
    }
  },
  
  upsertEvent: async (event) => {
    try {
      const result = await window.electronAPI.calendar.upsert(event)
      const events = get().events
      const index = events.findIndex(e => e.id === result.id)
      
      if (index >= 0) {
        events[index] = result
        set({ events: [...events] })
      } else {
        set({ events: [...events, result] })
      }
    } catch (error) {
      console.error('Failed to upsert event:', error)
    }
  },
  
  deleteEvent: async (id) => {
    try {
      await window.electronAPI.calendar.delete(id)
      set({ events: get().events.filter(e => e.id !== id) })
    } catch (error) {
      console.error('Failed to delete event:', error)
    }
  }
}))
