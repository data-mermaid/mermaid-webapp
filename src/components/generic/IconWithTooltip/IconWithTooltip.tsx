import React, { useEffect, useRef, useState } from 'react'
import Tooltip from '@mui/material/Tooltip'
import { IconInfo } from '../../icons'
import { IconButton } from '../buttons'
import tooltipStyles from '../../../style/MuiComponents.module.scss'

interface IconWithTooltipProps {
  ariaLabel: string
  tooltipContent: React.ReactNode
  maxWidth?: string
}

// An info icon that opens its tooltip on click and closes it on a click anywhere outside, so the
// tooltip can hold links. Works the same way as LabelWithTooltip, without the label.
const IconWithTooltip = ({ ariaLabel, tooltipContent, maxWidth }: IconWithTooltipProps) => {
  const [isOpen, setIsOpen] = useState(false)
  const iconRef = useRef<HTMLButtonElement>(null)
  const popperRef = useRef<HTMLDivElement>(null)

  const handleIconClick = (event: React.MouseEvent) => {
    event.stopPropagation()
    setIsOpen((wasOpen) => !wasOpen)
  }

  useEffect(() => {
    if (!isOpen) {
      return undefined
    }

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      const isOnIcon = iconRef.current?.contains(target)
      const isOnPopper = popperRef.current?.contains(target)
      if (!isOnIcon && !isOnPopper) {
        setIsOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        setIsOpen(false)
      }
    }

    window.addEventListener('pointerdown', handlePointerDown, { capture: true })
    window.addEventListener('keydown', handleKeyDown, { capture: true })

    return () => {
      window.removeEventListener('pointerdown', handlePointerDown, { capture: true })
      window.removeEventListener('keydown', handleKeyDown, { capture: true })
    }
  }, [isOpen])

  return (
    <Tooltip
      title={tooltipContent}
      placement="bottom"
      arrow
      describeChild
      open={isOpen}
      disableFocusListener
      disableHoverListener
      disableTouchListener
      classes={{
        tooltip: tooltipStyles['MuiTooltip-tooltip'],
        arrow: tooltipStyles['MuiTooltip-arrow'],
      }}
      slotProps={{
        popper: {
          ref: popperRef,
          modifiers: [{ name: 'offset', options: { offset: [0, -10] } }],
        },
        tooltip: maxWidth ? { style: { maxWidth } } : undefined,
      }}
    >
      <IconButton ref={iconRef} type="button" onClick={handleIconClick} aria-label={ariaLabel}>
        <IconInfo />
      </IconButton>
    </Tooltip>
  )
}

export default IconWithTooltip
