'use client'

import { useEffect, useState, useRef, useCallback } from 'react'

function CursorFollower() {
  const [isVisible, setIsVisible] = useState(false)
  const [isHovering, setIsHovering] = useState(false)
  const cursorRef = useRef<HTMLDivElement>(null)
  const positionRef = useRef({ x: 0, y: 0 })
  const targetRef = useRef({ x: 0, y: 0 })
  const rafRef = useRef<number | null>(null)
  const lastFrameTimeRef = useRef(0)

  // Check if device supports fine pointer (mouse) and doesn't prefer reduced motion
  const shouldShow = useCallback(() => {
    if (typeof window === 'undefined') return false
    
    // Check for touch device
    const isTouchDevice = window.matchMedia('(pointer: coarse)').matches
    if (isTouchDevice) return false
    
    // Check for small screens
    if (window.innerWidth < 1024) return false
    
    // Check for reduced motion preference
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) return false
    
    return true
  }, [])

  useEffect(() => {
    if (!shouldShow()) {
      setIsVisible(false)
      return
    }

    // Ensure DOM is ready before proceeding
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return
    }

    setIsVisible(true)

    const handleMouseMove = (e: MouseEvent) => {
      if (!e || typeof e.clientX !== 'number' || typeof e.clientY !== 'number') {
        return
      }
      targetRef.current = { x: e.clientX, y: e.clientY }
      // Restart animation if it stopped
      if (!rafRef.current) {
        lastFrameTimeRef.current = performance.now()
        rafRef.current = requestAnimationFrame(animate)
      }
    }

    const handleMouseEnter = (e: MouseEvent) => {
      if (!e || !e.target) return
      try {
        const target = e.target as HTMLElement
        // Check if hovering over interactive elements
        if (
          target.tagName === 'A' ||
          target.tagName === 'BUTTON' ||
          target.closest('a') ||
          target.closest('button') ||
          target.closest('[role="button"]')
        ) {
          setIsHovering(true)
        }
      } catch (error) {
        // Silently handle any DOM access errors
      }
    }

    const handleMouseLeave = () => {
      setIsHovering(false)
    }

    // Smooth animation loop - optimized for performance with throttling
    const targetFPS = 60
    const frameInterval = 1000 / targetFPS
    
    const animate = (currentTime: number) => {
      const cursor = cursorRef.current
      if (!cursor) {
        rafRef.current = requestAnimationFrame(animate)
        return
      }

      // Check if cursor element is still in DOM
      if (!cursor.parentNode) {
        rafRef.current = null
        return
      }

      try {
        // Throttle to target FPS to reduce CPU usage
        const elapsed = currentTime - lastFrameTimeRef.current
        if (elapsed < frameInterval) {
          rafRef.current = requestAnimationFrame(animate)
          return
        }
        lastFrameTimeRef.current = currentTime - (elapsed % frameInterval)

        // Lerp towards target position
        const ease = 0.15
        const dx = targetRef.current.x - positionRef.current.x
        const dy = targetRef.current.y - positionRef.current.y
        
        // Only update if movement is significant (performance optimization)
        if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
          positionRef.current.x += dx * ease
          positionRef.current.y += dy * ease
          // Use transform3d for GPU acceleration
          cursor.style.transform = `translate3d(${positionRef.current.x}px, ${positionRef.current.y}px, 0)`
          rafRef.current = requestAnimationFrame(animate)
        } else {
          // Stop animation when close enough to save resources
          positionRef.current.x = targetRef.current.x
          positionRef.current.y = targetRef.current.y
          cursor.style.transform = `translate3d(${positionRef.current.x}px, ${positionRef.current.y}px, 0)`
          rafRef.current = null // Stop animation loop
        }
      } catch (error) {
        // Silently handle any errors during animation
        rafRef.current = null
      }
    }

    // Start animation loop only if DOM is ready
    try {
      rafRef.current = requestAnimationFrame(animate)

      // Add event listeners with error handling
      if (document) {
        document.addEventListener('mousemove', handleMouseMove, { passive: true })
        document.addEventListener('mouseover', handleMouseEnter, { passive: true })
        document.addEventListener('mouseout', handleMouseLeave, { passive: true })
      }

      // Handle resize and media query changes
      const handleResize = () => {
        if (!shouldShow()) {
          setIsVisible(false)
        } else {
          setIsVisible(true)
        }
      }

      let motionQuery: MediaQueryList | null = null
      let handleMotionChange: (() => void) | null = null

      if (window) {
        window.addEventListener('resize', handleResize, { passive: true })

        // Listen for reduced motion preference changes
        motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
        if (motionQuery) {
          handleMotionChange = () => handleResize()
          motionQuery.addEventListener('change', handleMotionChange)
        }
      }

      return () => {
        try {
          if (document) {
            document.removeEventListener('mousemove', handleMouseMove)
            document.removeEventListener('mouseover', handleMouseEnter)
            document.removeEventListener('mouseout', handleMouseLeave)
          }
          if (window) {
            window.removeEventListener('resize', handleResize)
            if (motionQuery && handleMotionChange) {
              motionQuery.removeEventListener('change', handleMotionChange)
            }
          }
          
          if (rafRef.current) {
            cancelAnimationFrame(rafRef.current)
            rafRef.current = null
          }
        } catch (error) {
          // Silently handle cleanup errors
        }
      }
    } catch (error) {
      // If initialization fails, return no-op cleanup
      return () => {}
    }
  }, [shouldShow])

  if (!isVisible) return null

  return (
    <div
      ref={cursorRef}
      className={`cursor-follower ${isHovering ? 'hover' : ''}`}
      aria-hidden="true"
      style={{
        left: 0,
        top: 0,
        transform: 'translate3d(-50%, -50%, 0)',
      }}
    />
  )
}

export default CursorFollower

