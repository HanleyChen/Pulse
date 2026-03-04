import dayjs from 'dayjs'

interface TimeAxisProps {
  viewStart: string
  viewEnd: string
  pixelsPerDay: number
  days: dayjs.Dayjs[]
}

export default function TimeAxis({ viewStart, viewEnd, pixelsPerDay, days }: TimeAxisProps) {
  // 按月分组
  const months: { month: string; days: dayjs.Dayjs[]; width: number }[] = []
  let currentMonth = ''
  let currentDays: dayjs.Dayjs[] = []
  
  for (const day of days) {
    const monthKey = day.format('YYYY-MM')
    if (monthKey !== currentMonth) {
      if (currentDays.length > 0) {
        months.push({
          month: currentMonth,
          days: currentDays,
          width: currentDays.length * pixelsPerDay
        })
      }
      currentMonth = monthKey
      currentDays = [day]
    } else {
      currentDays.push(day)
    }
  }
  
  if (currentDays.length > 0) {
    months.push({
      month: currentMonth,
      days: currentDays,
      width: currentDays.length * pixelsPerDay
    })
  }
  
  const totalWidth = days.length * pixelsPerDay
  
  return (
    <div className="flex-shrink-0 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
      {/* 月份行 */}
      <div className="h-6 flex border-b border-[var(--color-border)]" style={{ width: totalWidth }}>
        {months.map(({ month, width }) => (
          <div
            key={month}
            className="border-r border-[var(--color-border)] flex items-center justify-center text-xs font-medium text-[var(--color-text)]"
            style={{ width }}
          >
            {dayjs(month).format('YYYY年M月')}
          </div>
        ))}
      </div>
      
      {/* 日期行 */}
      <div className="h-6 flex" style={{ width: totalWidth }}>
        {days.map((day, index) => {
          const isWeekend = day.day() === 0 || day.day() === 6
          const isToday = day.isSame(dayjs(), 'day')
          const isFirstOfMonth = day.date() === 1
          
          return (
            <div
              key={index}
              className={`flex items-center justify-center text-[10px] border-r border-[var(--color-border)] ${
                isWeekend ? 'bg-[var(--color-bg)] text-[var(--color-text-secondary)]' : 'text-[var(--color-text-secondary)]'
              } ${isToday ? 'bg-[var(--color-primary)] text-white font-medium' : ''} ${
                isFirstOfMonth ? 'border-l-2 border-l-[var(--color-border)]' : ''
              }`}
              style={{ width: pixelsPerDay }}
            >
              {day.date()}
            </div>
          )
        })}
      </div>
    </div>
  )
}
