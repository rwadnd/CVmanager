export interface PopoverAnchor {
  x: number
  y: number
}

export interface ClampedPopoverPosition {
  left: number
  top: number
  transform: string
}

const VIEWPORT_PADDING = 12

export function clampPopoverPosition(
  anchor: PopoverAnchor,
  width: number,
  height: number,
): ClampedPopoverPosition {
  const viewportWidth = window.innerWidth
  const viewportHeight = window.innerHeight

  let transform = 'translate(-50%, -100%)'
  let top = anchor.y - 8
  let left = anchor.x

  let boxTop = top - height
  let boxLeft = left - width / 2

  if (boxTop < VIEWPORT_PADDING) {
    transform = 'translate(-50%, 0)'
    top = anchor.y + 8
    boxTop = top
  }

  if (boxTop + height > viewportHeight - VIEWPORT_PADDING) {
    top = Math.max(
      VIEWPORT_PADDING,
      Math.min(viewportHeight - VIEWPORT_PADDING - height, boxTop),
    )
    transform = 'translate(-50%, 0)'
  }

  boxLeft = left - width / 2
  if (boxLeft < VIEWPORT_PADDING) {
    left = VIEWPORT_PADDING + width / 2
  } else if (boxLeft + width > viewportWidth - VIEWPORT_PADDING) {
    left = viewportWidth - VIEWPORT_PADDING - width / 2
  }

  return { left, top, transform }
}
