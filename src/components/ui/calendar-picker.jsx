import { useEffect, useMemo, useRef, useState } from 'react'
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'

const parseDay = (value) => {
  if (!value) return null
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

const toIsoDay = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const CalendarPicker = ({ id, value, min, onValueChange, placeholder = 'Choose a travel date' }) => {
  const [open, setOpen] = useState(false)
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const selected = parseDay(value)
    return new Date(selected?.getFullYear() ?? new Date().getFullYear(), selected?.getMonth() ?? new Date().getMonth(), 1)
  })
  const rootRef = useRef(null)
  const selectedDate = parseDay(value)
  const minDate = parseDay(min)

  useEffect(() => {
    if (!open) return undefined
    const handlePointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const days = useMemo(() => {
    const firstDay = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1)
    const mondayOffset = (firstDay.getDay() + 6) % 7
    const gridStart = new Date(firstDay.getFullYear(), firstDay.getMonth(), 1 - mondayOffset)
    return Array.from({ length: 42 }, (_, index) => new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + index))
  }, [visibleMonth])

  const displayedValue = selectedDate
    ? selectedDate.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
    : placeholder

  const chooseDay = (day) => {
    onValueChange(toIsoDay(day))
    setVisibleMonth(new Date(day.getFullYear(), day.getMonth(), 1))
    setOpen(false)
  }

  return (
    <div className="calendar-picker" ref={rootRef}>
      <button
        id={id}
        type="button"
        className={`calendar-picker-trigger${value ? ' has-value' : ''}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={value ? `Travel date: ${displayedValue}` : placeholder}
        onClick={() => {
          if (!open && selectedDate) setVisibleMonth(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1))
          setOpen(!open)
        }}
      >
        <CalendarDays size={17} aria-hidden="true" />
        <span>{displayedValue}</span>
        <ChevronDown className="calendar-picker-chevron" size={16} aria-hidden="true" />
      </button>
      {open && (
        <div className="calendar-picker-popover" role="dialog" aria-label="Choose travel date">
          <div className="calendar-picker-heading">
            <button type="button" className="calendar-picker-nav" aria-label="Previous month" onClick={() => setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1))}>
              <ChevronLeft size={17} aria-hidden="true" />
            </button>
            <strong>{visibleMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</strong>
            <button type="button" className="calendar-picker-nav" aria-label="Next month" onClick={() => setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1))}>
              <ChevronRight size={17} aria-hidden="true" />
            </button>
          </div>
          <div className="calendar-picker-grid" role="grid" aria-label="Calendar">
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((weekday, index) => (
              <span className="calendar-picker-weekday" role="columnheader" key={`${weekday}-${index}`} aria-label={['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][index]}>{weekday}</span>
            ))}
            {days.map((day) => {
              const isoDay = toIsoDay(day)
              const isCurrentMonth = day.getMonth() === visibleMonth.getMonth()
              const isSelected = isoDay === value
              const isToday = isoDay === toIsoDay(new Date())
              const isDisabled = minDate && day < minDate
              return (
                <button
                  type="button"
                  role="gridcell"
                  key={isoDay}
                  className={`calendar-picker-day${isCurrentMonth ? '' : ' is-outside'}${isToday ? ' is-today' : ''}${isSelected ? ' is-selected' : ''}`}
                  aria-label={day.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                  aria-selected={isSelected}
                  disabled={isDisabled}
                  onClick={() => chooseDay(day)}
                >
                  {day.getDate()}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

export { CalendarPicker }
