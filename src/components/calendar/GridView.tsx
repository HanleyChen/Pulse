import { useMemo, useState, useCallback } from 'react'
import { ChevronLeft, ChevronRight, Plus, Calendar, Eye } from 'lucide-react'
import dayjs from 'dayjs'
import type { CalendarEvent } from '@/types/calendar.types'
import ContextMenu from '@/components/common/ContextMenu'
import { HoverBubble } from '@/components/common/Tooltip'

interface GridViewProps {
  events: CalendarEvent[]
  currentDate: Date
  onDateChange: (date: Date) => void
  onSelectDate: (date: Date) => void
  onSelectEvent: (event: CalendarEvent) => void
  onNavigateToDay: (date: Date) => void
}

interface ContextMenuState {
  x: number
  y: number
  type: 'date' | 'event'
  date: string
  events: CalendarEvent[]
}

interface HoverState {
  x: number
  y: number
  date: string
  events: CalendarEvent[]
}

export default function GridView({
  events,
  currentDate,
  onDateChange,
  onSelectDate,
  onSelectEvent,
  onNavigateToDay
}: GridViewProps) {
  const year = dayjs(currentDate).year()
  const currentMonth = dayjs(currentDate).month()
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null)
  const [hoverInfo, setHoverInfo] = useState<HoverState | null>(null)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  
  // 生成12个月的数据
  const monthsData = useMemo(() => {
    return Array.from({ length: 12 }, (_, monthIndex) => {
      const firstDay = dayjs().year(year).month(monthIndex).startOf('month')
      const daysInMonth = firstDay.daysInMonth()
      const startWeekday = firstDay.day() || 7 // 周一为1，周日为7
      
      const days = Array.from({ length: daysInMonth }, (_, dayIndex) => {
        const date = firstDay.add(dayIndex, 'day').format('YYYY-MM-DD')
        const dayEvents = events.filter(e => e.date === date)
        return {
          day: dayIndex + 1,
          date,
          events: dayEvents
        }
      })
      
      return {
        month: monthIndex,
        name: firstDay.format('M月'),
        startWeekday,
        days
      }
    })
  }, [year, events])
  
  const handlePrevYear = () => {
    onDateChange(dayjs(currentDate).subtract(1, 'year').toDate())
  }
  
  const handleNextYear = () => {
    onDateChange(dayjs(currentDate).add(1, 'year').toDate())
  }
  
  const handleToday = () => {
    onDateChange(new Date())
  }
  
  const handleContextMenu = useCallback((e: React.MouseEvent, date: string, dayEvents: CalendarEvent[]) => {
    e.preventDefault()
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      type: dayEvents.length > 0 ? 'event' : 'date',
      date,
      events: dayEvents
    })
  }, [])
  
  const handleMouseEnter = useCallback((e: React.MouseEvent, date: string, dayEvents: CalendarEvent[]) => {
    if (dayEvents.length === 0) return
    
    const rect = (e.target as HTMLElement).getBoundingClientRect()
    setHoverInfo({
      x: rect.left + rect.width / 2,
      y: rect.top,
      date,
      events: dayEvents
    })
  }, [])
  
  const handleMouseLeave = useCallback(() => {
    setHoverInfo(null)
  }, [])
  
  const handleDateClick = useCallback((date: string) => {
    setSelectedDate(date)
  }, [])
  
  const getEventColor = (dayEvents: CalendarEvent[]) => {
    if (dayEvents.length === 0) return null
    // 返回第一个事件的颜色
    return dayEvents[0].color
  }
  
  const isToday = (date: string) => {
    return date === dayjs().format('YYYY-MM-DD')
  }
  
  return (
    <div className="h-full flex flex-col p-4 overflow-auto">
      {/* 年份导航 */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrevYear}
            className="p-1.5 rounded hover:bg-[var(--color-border)] text-[var(--color-text-secondary)]"
          >
            <ChevronLeft size={20} />
          </button>
          <span className="text-lg font-semibold text-[var(--color-text)] min-w-[80px] text-center">
            {year}年
          </span>
          <button
            onClick={handleNextYear}
            className="p-1.5 rounded hover:bg-[var(--color-border)] text-[var(--color-text-secondary)]"
          >
            <ChevronRight size={20} />
          </button>
        </div>
        
        <div className="flex items-center gap-2">
          {selectedDate && (
            <button
              onClick={() => onSelectDate(new Date(selectedDate))}
              className="flex items-center gap-1 px-3 py-1.5 text-sm bg-[var(--color-primary)] text-white rounded-lg hover:bg-[var(--color-primary-hover)]"
            >
              <Plus size={14} />
              在 {dayjs(selectedDate).format('M/D')} 添加事项
            </button>
          )}
          <button
            onClick={handleToday}
            className="px-3 py-1.5 text-sm rounded-lg border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-border)]"
          >
            今天
          </button>
        </div>
      </div>
      
      {/* 12个月的网格 */}
      <div className="grid grid-cols-4 gap-4 flex-1">
        {monthsData.map(({ month, name, startWeekday, days }) => (
          <div
            key={month}
            className={`rounded-lg border p-3 ${
              month === currentMonth
                ? 'border-[var(--color-primary)] bg-[var(--color-bg)]'
                : 'border-[var(--color-border)]'
            }`}
          >
            <h3 className="text-sm font-medium text-[var(--color-text)] mb-2">{name}</h3>
            
            {/* 星期头 */}
            <div className="grid grid-cols-7 gap-px bg-[var(--color-border)] mb-px">
              {['一', '二', '三', '四', '五', '六', '日'].map(day => (
                <div
                  key={day}
                  className="text-[10px] text-center text-[var(--color-text-secondary)] bg-[var(--color-surface)] py-0.5"
                >
                  {day}
                </div>
              ))}
            </div>
            
            {/* 日期网格 */}
            <div className="grid grid-cols-7 gap-px bg-[var(--color-border)]">
              {/* 填充开始的空白 */}
              {Array.from({ length: startWeekday - 1 }, (_, i) => (
                <div key={`empty-${i}`} className="aspect-square bg-[var(--color-surface)]" />
              ))}
              
              {/* 日期格子 */}
              {days.map(({ day, date, events: dayEvents }) => {
                const eventColor = getEventColor(dayEvents)
                const today = isToday(date)
                const isSelected = selectedDate === date
                
                return (
                  <button
                    key={day}
                    onClick={() => handleDateClick(date)}
                    onContextMenu={(e) => handleContextMenu(e, date, dayEvents)}
                    onMouseEnter={(e) => handleMouseEnter(e, date, dayEvents)}
                    onMouseLeave={handleMouseLeave}
                    className={`aspect-square text-[10px] flex items-center justify-center relative transition-all bg-[var(--color-surface)] ${
                      today
                        ? 'ring-1 ring-[var(--color-primary)] ring-inset'
                        : ''
                    } ${
                      isSelected
                        ? 'ring-2 ring-[var(--color-primary)] ring-inset'
                        : ''
                    } ${
                      eventColor
                        ? 'text-white font-medium'
                        : 'text-[var(--color-text)] hover:bg-[var(--color-border)]'
                    }`}
                    style={eventColor ? { backgroundColor: eventColor } : undefined}
                    title={dayEvents.length > 0 ? dayEvents.map(e => e.title).join('\n') : undefined}
                  >
                    {day}
                    {dayEvents.length > 1 && (
                      <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-red-500 rounded-full text-[6px] flex items-center justify-center text-white font-bold">
                        {dayEvents.length}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
      
      {/* 右键菜单 */}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          onClose={() => setContextMenu(null)}
          items={[
            {
              label: '新建事项',
              icon: <Plus size={14} />,
              onClick: () => onSelectDate(new Date(contextMenu.date))
            },
            {
              label: '跳转到日视图',
              icon: <Calendar size={14} />,
              onClick: () => onNavigateToDay(new Date(contextMenu.date))
            },
            ...(contextMenu.events.length > 0 ? [
              { divider: true, label: '', onClick: () => {} },
              ...contextMenu.events.map(event => ({
                label: `查看: ${event.title}`,
                icon: <Eye size={14} />,
                onClick: () => onSelectEvent(event)
              }))
            ] : [])
          ]}
        />
      )}
      
      {/* 悬停气泡 */}
      {hoverInfo && (
        <HoverBubble
          x={hoverInfo.x}
          y={hoverInfo.y}
          onClose={() => setHoverInfo(null)}
        >
          <div className="p-3 min-w-[200px]">
            <div className="text-xs text-[var(--color-text-secondary)] mb-2">
              {dayjs(hoverInfo.date).format('YYYY年M月D日')}
            </div>
            <div className="space-y-2">
              {hoverInfo.events.map(event => (
                <div
                  key={event.id}
                  className="flex items-start gap-2 p-2 rounded-lg bg-[var(--color-bg)]"
                >
                  <div
                    className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0"
                    style={{ backgroundColor: event.color }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-[var(--color-text)] truncate">
                      {event.title}
                    </div>
                    {event.description && (
                      <div className="text-xs text-[var(--color-text-secondary)] line-clamp-2 mt-0.5">
                        {event.description}
                      </div>
                    )}
                    {event.startTime && (
                      <div className="text-xs text-[var(--color-text-secondary)] mt-1">
                        {event.startTime}{event.endTime && ` - ${event.endTime}`}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </HoverBubble>
      )}
    </div>
  )
}
