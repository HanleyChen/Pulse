import { useEffect, useState, useCallback, useMemo } from 'react'
import { Calendar, dateFnsLocalizer, View } from 'react-big-calendar'
import { format, parse, startOfWeek, getDay } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { Plus } from 'lucide-react'
import dayjs from 'dayjs'
import { useCalendarStore } from '@/store/calendar.store'
import type { CalendarEvent, CalendarViewEvent } from '@/types/calendar.types'
import EventModal from '@/components/calendar/EventModal'
import GridView from '@/components/calendar/GridView'
import 'react-big-calendar/lib/css/react-big-calendar.css'

const locales = { 'zh-CN': zhCN }

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { weekStartsOn: 1 }),
  getDay,
  locales
})

const messages = {
  today: '今天',
  previous: '上一页',
  next: '下一页',
  month: '月',
  week: '周',
  day: '日',
  agenda: '日程',
  date: '日期',
  time: '时间',
  event: '事件',
  noEventsInRange: '此范围内没有事件',
  showMore: (total: number) => `+${total} 更多`
}

type ViewMode = 'calendar' | 'grid'

interface HoverInfo {
  x: number
  y: number
  event?: CalendarEvent
  events?: CalendarEvent[] // 用于显示多个事件
  title?: string
}

export default function CalendarPage() {
  const { events, fetchEvents, selectedEvent, setSelectedEvent, setSelectedDate } = useCalendarStore()
  const [viewMode, setViewMode] = useState<ViewMode>('calendar')
  const [calendarView, setCalendarView] = useState<View>('month')
  const [currentDate, setCurrentDate] = useState(new Date())
  const [showModal, setShowModal] = useState(false)
  const [selectedDateStr, setSelectedDateStr] = useState<string | null>(null)
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null)
  
  useEffect(() => {
    fetchEvents()
  }, [fetchEvents])
  
  // 按日期分组事件
  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>()
    for (const event of events) {
      const dateStr = event.date
      if (!map.has(dateStr)) {
        map.set(dateStr, [])
      }
      map.get(dateStr)!.push(event)
    }
    return map
  }, [events])
  
  // 转换事件格式
  const calendarEvents: CalendarViewEvent[] = events.map(event => {
    const startDate = new Date(event.date)
    if (event.startTime) {
      const [hours, minutes] = event.startTime.split(':').map(Number)
      startDate.setHours(hours, minutes)
    }
    
    const endDate = new Date(event.date)
    if (event.endTime) {
      const [hours, minutes] = event.endTime.split(':').map(Number)
      endDate.setHours(hours, minutes)
    } else if (event.startTime) {
      endDate.setHours(startDate.getHours() + 1)
    } else {
      endDate.setHours(23, 59, 59)
    }
    
    return {
      id: event.id,
      title: event.title,
      start: startDate,
      end: endDate,
      color: event.color,
      allDay: event.isAllDay,
      resource: event
    }
  })
  
  // 点击日期单元格选择日期
  const handleSlotSelect = useCallback((slotInfo: { start: Date }) => {
    const dateStr = dayjs(slotInfo.start).format('YYYY-MM-DD')
    setSelectedDateStr(dateStr)
  }, [])
  
  const handleAddEvent = (date?: Date) => {
    setSelectedDate(date || new Date())
    setSelectedEvent(null)
    setShowModal(true)
    setSelectedDateStr(null)
  }
  
  const handleEditEvent = (event: CalendarEvent) => {
    setSelectedEvent(event)
    setShowModal(true)
  }
  
  const handleNavigateToDay = (date: Date) => {
    setCurrentDate(date)
    setCalendarView('day')
  }
  
  const eventStyleGetter = (event: CalendarViewEvent) => {
    return {
      style: {
        backgroundColor: event.color,
        borderRadius: '4px',
        opacity: 0.9,
        color: 'white',
        border: 'none',
        fontSize: '12px',
        cursor: 'pointer'
      }
    }
  }
  
  // 自定义日期单元格样式（高亮选中日期）
  const dayPropGetter = useCallback((date: Date) => {
    const dateStr = dayjs(date).format('YYYY-MM-DD')
    if (dateStr === selectedDateStr) {
      return {
        style: {
          backgroundColor: 'color-mix(in srgb, var(--color-primary) 20%, transparent)',
        }
      }
    }
    return {}
  }, [selectedDateStr])
  
  // 自定义事件组件 - 支持悬停显示信息
  const EventComponent = ({ event }: { event: CalendarViewEvent }) => {
    const originalEvent = event.resource as CalendarEvent
    
    const handleMouseEnter = (e: React.MouseEvent) => {
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
      setHoverInfo({
        x: rect.left + rect.width / 2,
        y: rect.bottom + 5,
        event: originalEvent
      })
    }
    
    const handleMouseLeave = () => {
      setHoverInfo(null)
    }
    
    return (
      <div
        className="h-full px-1 overflow-hidden"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onClick={() => handleEditEvent(originalEvent)}
      >
        <span className="text-xs font-medium">{event.title}</span>
      </div>
    )
  }
  
  // 自定义 "show more" 组件
  const ShowMoreComponent = ({ count, localizer, onDrillDown, label }: any) => {
    const handleMouseEnter = (e: React.MouseEvent) => {
      // 获取当前日期的所有事件
      const target = e.currentTarget as HTMLElement
      const cell = target.closest('.rbc-row-bg')?.querySelector('.rbc-day-bg') as HTMLElement
      
      // 从 onDrillDown 获取日期
      const dateStr = dayjs(onDrillDown).format('YYYY-MM-DD')
      const dayEvents = eventsByDate.get(dateStr) || []
      
      const rect = target.getBoundingClientRect()
      setHoverInfo({
        x: rect.left + rect.width / 2,
        y: rect.bottom + 5,
        events: dayEvents,
        title: `${dayjs(dateStr).format('M月D日')} 全部事项`
      })
    }
    
    const handleMouseLeave = () => {
      setHoverInfo(null)
    }
    
    return (
      <button
        className="rbc-show-more-custom"
        onClick={onDrillDown}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        +{count} 更多
      </button>
    )
  }
  
  return (
    <div className="h-full flex flex-col p-4">
      {/* 顶部工具栏 */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-semibold text-[var(--color-text)]">日历提醒</h1>
        </div>
        
        <div className="flex items-center gap-2">
          {/* 选中日期后显示快速添加按钮 */}
          {selectedDateStr && (
            <button
              onClick={() => handleAddEvent(new Date(selectedDateStr))}
              className="flex items-center gap-1 px-3 py-1.5 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
            >
              <Plus size={14} />
              <span className="text-sm">在 {dayjs(selectedDateStr).format('M/D')} 添加事项</span>
            </button>
          )}
          
          {/* 视图切换 */}
          <div className="flex bg-[var(--color-surface)] rounded-lg p-1">
            <button
              onClick={() => setViewMode('calendar')}
              className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                viewMode === 'calendar'
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text)]'
              }`}
            >
              日历视图
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                viewMode === 'grid'
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text)]'
              }`}
            >
              方格视图
            </button>
          </div>
          
          <button
            onClick={() => handleAddEvent()}
            className="flex items-center gap-1 px-3 py-1.5 bg-[var(--color-primary)] text-white rounded-lg hover:bg-[var(--color-primary-hover)] transition-colors"
          >
            <Plus size={16} />
            <span className="text-sm">添加事项</span>
          </button>
        </div>
      </div>
      
      {/* 内容区域 */}
      <div className="flex-1 bg-[var(--color-surface)] rounded-lg overflow-hidden">
        {viewMode === 'calendar' ? (
          <div className="h-full p-4 calendar-container">
            <Calendar
              localizer={localizer}
              events={calendarEvents}
              startAccessor="start"
              endAccessor="end"
              style={{ height: '100%' }}
              view={calendarView}
              onView={setCalendarView}
              date={currentDate}
              onNavigate={setCurrentDate}
              selectable={true}
              onSelectSlot={handleSlotSelect}
              eventPropGetter={eventStyleGetter}
              dayPropGetter={dayPropGetter}
              messages={messages}
              culture="zh-CN"
              components={{
                event: EventComponent,
                // @ts-ignore
                showMore: ShowMoreComponent
              }}
              onShowMore={(events, date) => {
                // 点击 "+n more" 时跳转到日视图
                setCurrentDate(date)
                setCalendarView('day')
              }}
            />
          </div>
        ) : (
          <GridView
            events={events}
            currentDate={currentDate}
            onDateChange={setCurrentDate}
            onSelectDate={(date) => handleAddEvent(date)}
            onSelectEvent={handleEditEvent}
            onNavigateToDay={handleNavigateToDay}
          />
        )}
      </div>
      
      {/* 悬停信息窗口 */}
      {hoverInfo && (
        <div
          className="fixed z-50 bg-[var(--color-surface)] rounded-lg shadow-xl border border-[var(--color-border)] p-3 min-w-[200px] max-w-[300px]"
          style={{
            left: Math.min(hoverInfo.x - 100, window.innerWidth - 220),
            top: Math.min(hoverInfo.y, window.innerHeight - 200),
          }}
          onMouseEnter={() => {}}
          onMouseLeave={() => setHoverInfo(null)}
        >
          {/* 单个事件 */}
          {hoverInfo.event && (
            <>
              <div
                className="w-full h-1 rounded-full mb-2"
                style={{ backgroundColor: hoverInfo.event.color }}
              />
              <h4 className="font-medium text-[var(--color-text)] mb-1">
                {hoverInfo.event.title}
              </h4>
              <div className="text-xs text-[var(--color-text-secondary)] mb-2">
                {dayjs(hoverInfo.event.date).format('YYYY年M月D日')}
                {hoverInfo.event.startTime && (
                  <span className="ml-2">
                    {hoverInfo.event.startTime}
                    {hoverInfo.event.endTime && ` - ${hoverInfo.event.endTime}`}
                  </span>
                )}
              </div>
              {hoverInfo.event.description && (
                <p className="text-sm text-[var(--color-text-secondary)] whitespace-pre-wrap">
                  {hoverInfo.event.description}
                </p>
              )}
            </>
          )}
          
          {/* 多个事件列表 */}
          {hoverInfo.events && hoverInfo.events.length > 0 && (
            <>
              <h4 className="font-medium text-[var(--color-text)] mb-2 pb-2 border-b border-[var(--color-border)]">
                {hoverInfo.title}
              </h4>
              <div className="space-y-2 max-h-[300px] overflow-auto">
                {hoverInfo.events.map(event => (
                  <div
                    key={event.id}
                    className="flex items-start gap-2 p-2 rounded hover:bg-[var(--color-bg)] cursor-pointer"
                    onClick={() => handleEditEvent(event)}
                  >
                    <div
                      className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0"
                      style={{ backgroundColor: event.color }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-[var(--color-text)] truncate">
                        {event.title}
                      </div>
                      {event.startTime && (
                        <div className="text-xs text-[var(--color-text-secondary)]">
                          {event.startTime}
                          {event.endTime && ` - ${event.endTime}`}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
      
      {/* 事项编辑弹窗 */}
      {showModal && (
        <EventModal
          event={selectedEvent}
          onClose={() => {
            setShowModal(false)
            setSelectedEvent(null)
          }}
        />
      )}
      
      <style>{`
        .calendar-container .rbc-calendar {
          background: transparent;
        }
        .calendar-container .rbc-toolbar {
          margin-bottom: 16px;
        }
        .calendar-container .rbc-toolbar button {
          color: var(--color-text);
          border-color: var(--color-border);
        }
        .calendar-container .rbc-toolbar button:hover {
          background-color: var(--color-border);
        }
        .calendar-container .rbc-toolbar button.rbc-active {
          background-color: var(--color-primary);
          color: white;
          border-color: var(--color-primary);
        }
        .calendar-container .rbc-header {
          padding: 8px;
          color: var(--color-text-secondary);
          font-weight: 500;
          border-color: var(--color-border);
          background: var(--color-surface);
        }
        .calendar-container .rbc-month-view,
        .calendar-container .rbc-time-view {
          border: 1px solid var(--color-border);
        }
        .calendar-container .rbc-month-row {
          border-color: var(--color-border);
        }
        .calendar-container .rbc-day-bg {
          background: var(--color-bg);
          border-color: var(--color-border);
          cursor: pointer;
          transition: background-color 0.15s;
        }
        .calendar-container .rbc-day-bg:hover {
          background: color-mix(in srgb, var(--color-primary) 10%, transparent);
        }
        .calendar-container .rbc-day-bg + .rbc-day-bg {
          border-left: 1px solid var(--color-border);
        }
        .calendar-container .rbc-off-range-bg {
          background: var(--color-surface);
          opacity: 0.5;
        }
        .calendar-container .rbc-today {
          background-color: color-mix(in srgb, var(--color-primary) 15%, transparent) !important;
        }
        .calendar-container .rbc-date-cell {
          padding: 4px 8px;
          color: var(--color-text);
        }
        .calendar-container .rbc-off-range {
          color: var(--color-text-secondary);
          opacity: 0.5;
        }
        .calendar-container .rbc-row-content {
          pointer-events: none;
        }
        .calendar-container .rbc-event {
          pointer-events: auto;
          cursor: pointer;
        }
        .calendar-container .rbc-show-more,
        .calendar-container .rbc-show-more-custom {
          pointer-events: auto;
          background: var(--color-primary);
          color: white !important;
          font-size: 11px;
          font-weight: 500;
          padding: 2px 6px;
          border-radius: 4px;
          cursor: pointer;
          border: none;
          transition: background-color 0.15s;
        }
        .calendar-container .rbc-show-more:hover,
        .calendar-container .rbc-show-more-custom:hover {
          background: var(--color-primary-hover);
        }
        .calendar-container .rbc-time-slot {
          border-color: var(--color-border);
        }
        .calendar-container .rbc-time-header-content {
          border-color: var(--color-border);
        }
        .calendar-container .rbc-timeslot-group {
          border-color: var(--color-border);
        }
        .calendar-container .rbc-time-content {
          border-color: var(--color-border);
        }
        .calendar-container .rbc-time-gutter {
          color: var(--color-text-secondary);
        }
        .calendar-container .rbc-current-time-indicator {
          background-color: var(--color-primary);
        }
        .calendar-container .rbc-row-segment {
          padding: 0 2px;
        }
        .calendar-container .rbc-selected-cell {
          background-color: color-mix(in srgb, var(--color-primary) 25%, transparent);
        }
      `}</style>
    </div>
  )
}
