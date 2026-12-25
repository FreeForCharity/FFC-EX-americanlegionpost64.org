'use client'

import { useEffect } from 'react'

// The public snapshots remain readable, scrollable lists without JavaScript.
// Enhance only their local tracks. No Divi runtime, automatic rotation or focus changes.

function trackPosition(track: HTMLElement, items: HTMLElement[]) {
  const current = () =>
    Math.max(0, Math.min(items.length - 1, Math.round(track.scrollLeft / track.clientWidth)))
  const move = (index: number) => {
    const target = (index + items.length) % items.length
    track.scrollLeft = target * track.clientWidth
  }
  return { current, move }
}

function keyboard(track: HTMLElement, items: HTMLElement[], go: (index: number) => void) {
  const { current } = trackPosition(track, items)
  return (event: KeyboardEvent) => {
    if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || event.target !== track)
      return
    if (event.key === 'ArrowLeft') go(current() - 1)
    else if (event.key === 'ArrowRight') go(current() + 1)
    else if (event.key === 'Home') go(0)
    else if (event.key === 'End') go(items.length - 1)
    else return
    event.preventDefault()
  }
}

// WordPress post sliders: the same arrow and dot markup Divi renders, so the
// captured Divi styles draw them. Each control is a named button for assistive tech.
function enhanceSlider(track: HTMLElement, slider: HTMLElement) {
  const items = Array.from(track.children) as HTMLElement[]
  const { current, move } = trackPosition(track, items)
  const name = slider.classList.contains('et_pb_post_slider') ? 'story' : 'photo'
  const Name = name[0].toUpperCase() + name.slice(1)
  const control = (className: string, label: string, text: string) => {
    const link = document.createElement('a')
    link.href = '#'
    if (className) link.className = className
    link.setAttribute('role', 'button')
    link.setAttribute('aria-label', label)
    link.textContent = text
    return link
  }
  const arrows = document.createElement('div')
  arrows.className = 'et-pb-slider-arrows'
  const previous = control('et-pb-arrow-prev', 'Previous ' + name, '')
  const next = control('et-pb-arrow-next', 'Next ' + name, '')
  previous.append(Object.assign(document.createElement('span'), { textContent: 'Previous' }))
  next.append(Object.assign(document.createElement('span'), { textContent: 'Next' }))
  arrows.append(previous, next)
  const dots = document.createElement('div')
  dots.className = 'et-pb-controllers'
  const dotLinks = items.map((_, i) =>
    control('', Name + ' ' + (i + 1) + ' of ' + items.length, String(i + 1))
  )
  dots.append(...dotLinks)
  const status = document.createElement('span')
  status.className = 'post-carousel-status'
  status.setAttribute('aria-live', 'polite')
  status.setAttribute('aria-atomic', 'true')

  function update() {
    const index = current()
    const label = index + 1 + ' of ' + items.length
    if (status.textContent !== label) status.textContent = label
    dotLinks.forEach((dot, i) => {
      dot.classList.toggle('et-pb-active-control', i === index)
      if (i === index) dot.setAttribute('aria-current', 'true')
      else dot.removeAttribute('aria-current')
    })
  }
  const go = (index: number) => {
    move(index)
    update()
  }
  const press = (action: () => void) => (event: Event) => {
    if (event instanceof KeyboardEvent && event.key !== ' ') return
    event.preventDefault()
    action()
  }
  const wire = (link: HTMLAnchorElement, action: () => void) => {
    link.addEventListener('click', press(action))
    link.addEventListener('keydown', press(action))
  }
  wire(previous, () => go(current() - 1))
  wire(next, () => go(current() + 1))
  dotLinks.forEach((dot, i) => wire(dot, () => go(i)))
  const keydown = keyboard(track, items, go)
  track.after(arrows, dots)
  slider.append(status)
  track.addEventListener('scroll', update, { passive: true })
  track.addEventListener('keydown', keydown)
  update()

  return () => {
    arrows.remove()
    dots.remove()
    status.remove()
    track.removeEventListener('scroll', update)
    track.removeEventListener('keydown', keydown)
  }
}

// Photo galleries keep the compact control bar.
function enhance(track: HTMLElement) {
  const slider = track.classList.contains('et_pb_slides')
    ? track.closest<HTMLElement>('.et_pb_slider')
    : null
  if (slider) return enhanceSlider(track, slider)
  const items = Array.from(track.children) as HTMLElement[]
  const { current, move } = trackPosition(track, items)
  const controls = document.createElement('div')
  controls.className = 'post-controls'
  const previous = document.createElement('button')
  const next = document.createElement('button')
  previous.type = next.type = 'button'
  previous.textContent = 'Previous'
  next.textContent = 'Next'
  previous.setAttribute('aria-label', 'Previous photo')
  next.setAttribute('aria-label', 'Next photo')
  const position = document.createElement('span')
  position.setAttribute('aria-live', 'polite')
  position.setAttribute('aria-atomic', 'true')
  controls.append(previous, position, next)

  function update() {
    const label = current() + 1 + ' of ' + items.length
    if (position.textContent !== label) position.textContent = label
  }
  const go = (index: number) => {
    move(index)
    update()
  }
  const keydown = keyboard(track, items, go)
  previous.onclick = () => go(current() - 1)
  next.onclick = () => go(current() + 1)
  track.before(controls)
  track.addEventListener('scroll', update, { passive: true })
  track.addEventListener('keydown', keydown)
  update()

  return () => {
    controls.remove()
    track.removeEventListener('scroll', update)
    track.removeEventListener('keydown', keydown)
  }
}

export function CarouselControls() {
  useEffect(() => {
    const tracks = document.querySelectorAll<HTMLElement>(
      '#et-main-area .et_pb_slides, #et-main-area .post-gallery-items'
    )
    const cleanup = Array.from(tracks)
      .filter((track) => track.children.length > 1)
      .map(enhance)
    return () => cleanup.forEach((dispose) => dispose())
  }, [])
  return null
}
