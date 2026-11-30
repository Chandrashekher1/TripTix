import { useEffect, useMemo, useRef, useState } from 'react'
import { LuCheck, LuChevronDown } from 'react-icons/lu'
import { cn } from '../../lib/utils'

function Select({ id, value, onValueChange, options, placeholder = 'Select an option', disabled = false, className }) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const rootRef = useRef(null)
  const optionsList = useMemo(() => options || [], [options])
  const selectedIndex = optionsList.findIndex((option) => option.value === value)
  const selected = optionsList[selectedIndex]

  useEffect(() => {
    const dismiss = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [])

  const closeAndSelect = (option) => {
    onValueChange(option.value)
    setOpen(false)
  }

  const handleKeyDown = (event) => {
    if (disabled || !optionsList.length) return
    if (event.key === 'Escape') {
      setOpen(false)
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) {
        setActiveIndex(Math.max(0, selectedIndex))
        setOpen(true)
      } else {
        const delta = event.key === 'ArrowDown' ? 1 : -1
        setActiveIndex((index) => (index + delta + optionsList.length) % optionsList.length)
      }
    } else if (event.key === 'Enter' || event.key === ' ') {
      if (!open) {
        event.preventDefault()
        setActiveIndex(Math.max(0, selectedIndex))
        setOpen(true)
      } else if (optionsList[activeIndex]) {
        event.preventDefault()
        closeAndSelect(optionsList[activeIndex])
      }
    }
  }

  return (
    <div className={cn('select-root', className)} ref={rootRef}>
      <button
        id={id}
        type="button"
        className="select-trigger"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-options`}
        aria-activedescendant={open && optionsList[activeIndex] ? `${id}-option-${activeIndex}` : undefined}
        disabled={disabled}
        onClick={() => {
          setActiveIndex(Math.max(0, selectedIndex))
          setOpen((current) => !current)
        }}
        onKeyDown={handleKeyDown}
      >
        <span className={!selected ? 'select-placeholder' : ''}>{selected?.label || placeholder}</span>
        <LuChevronDown aria-hidden="true" />
      </button>
      {open && (
        <div id={`${id}-options`} className="select-options" role="listbox" aria-label={placeholder}>
          {optionsList.map((option, index) => (
            <div
              id={`${id}-option-${index}`}
              key={option.value}
              role="option"
              aria-selected={option.value === value}
              className={`select-option ${activeIndex === index ? 'is-active' : ''}`}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => closeAndSelect(option)}
            >
              <span>{option.label}</span>
              {option.value === value && <LuCheck aria-hidden="true" />}
            </div>
          ))}
          {!optionsList.length && <div className="select-no-options">No options available</div>}
        </div>
      )}
    </div>
  )
}

export { Select }
