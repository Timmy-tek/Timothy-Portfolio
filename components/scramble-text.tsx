'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'

interface ScrambleTextProps {
  text: string
  characters?: string
  duration?: number // duration in ms for the whole animation
  scrambleSpeed?: number // number of frames between each character update (default 1)
  scrambleOnlyOnHover?: boolean
  trigger?: 'onMount' | 'onHover' | 'onScroll'
  className?: string
  as?: React.ElementType
  autoStartDelay?: number
}

const GLYPHS = '█▓▒░█▇▆▅▄▃▂ ▖▗▘▙▚▛▜▝▞▟§∆∑√∞≈≠≡≤≥⟨⟩⌈⌉⌊⌋⌜⌝⌞⌟⌌⌍⌎⌏'

export function ScrambleText({
  text,
  characters = GLYPHS,
  duration = 1000,
  scrambleSpeed = 1,
  scrambleOnlyOnHover = false, // Kept for backward compatibility
  trigger = 'onScroll',
  className = '',
  as: Component = 'span',
  autoStartDelay = 0,
}: ScrambleTextProps) {
  // Use the plain text for SSR to prevent hydration mismatch.
  const [displayText, setDisplayText] = useState(text)
  const [mounted, setMounted] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const containerRef = useRef<HTMLElement>(null)
  const animationRef = useRef<number | null>(null)
  const startTimeRef = useRef<number | null>(null)
  const frameCountRef = useRef(0)
  const [isAnimating, setIsAnimating] = useState(false)
  const [hasScrambledOnScroll, setHasScrambledOnScroll] = useState(false)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Determine final trigger logic
  const actualTrigger = scrambleOnlyOnHover ? 'onHover' : trigger

  const scramble = useCallback(
    (timestamp: number) => {
      if (!startTimeRef.current) startTimeRef.current = timestamp
      const elapsed = timestamp - startTimeRef.current
      const progress = Math.min(elapsed / duration, 1)

      frameCountRef.current++
      
      if (progress < 1) {
        // High frequency scramble - update every [scrambleSpeed] frames
        if (frameCountRef.current % scrambleSpeed === 0 || progress > 0.9) {
          const scrambled = text
            .split('')
            .map((char, i) => {
              if (char === ' ') return ' '
              
              // Stay scrambled longer: last 20% is for final resolution
              const charThreshold = (i / text.length) * 0.8
              
              // Steeper reveal curve (quintic)
              const revealProbability = Math.pow(progress, 5)
              
              if (progress > charThreshold && Math.random() < revealProbability) {
                return text[i]
              }
              
              // Glitch flicker: occasionally show real char then go back to glyph
              if (progress > charThreshold && Math.random() < 0.1 && progress < 0.9) {
                  return characters[Math.floor(Math.random() * characters.length)]
              }
  
              return characters[Math.floor(Math.random() * characters.length)]
            })
            .join('')
  
          setDisplayText(scrambled)
        }
        animationRef.current = requestAnimationFrame(scramble)
      } else {
        setDisplayText(text)
        startTimeRef.current = null
        setIsAnimating(false)
        frameCountRef.current = 0
      }
    },
    [text, characters, duration]
  )

  const startAnimation = useCallback(() => {
    if (animationRef.current) cancelAnimationFrame(animationRef.current)
    startTimeRef.current = null
    setIsAnimating(true)
    animationRef.current = requestAnimationFrame(scramble)
  }, [scramble])

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return

    if (actualTrigger === 'onMount') {
      // Set initial scramble state on mount for auto-start
      const initialScramble = text.split('').map(c => c === ' ' ? ' ' : characters[Math.floor(Math.random() * characters.length)]).join('')
      setDisplayText(initialScramble)
      
      if (autoStartDelay > 0) {
        timeoutRef.current = setTimeout(() => {
          startAnimation()
        }, autoStartDelay)
      } else {
        startAnimation()
      }
    } else if (actualTrigger === 'onScroll') {
      // Intersection Observer for scroll-triggered animation
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && !hasScrambledOnScroll) {
              setHasScrambledOnScroll(true)
              
              // Set initial scramble state
              const initialScramble = text.split('').map(c => c === ' ' ? ' ' : characters[Math.floor(Math.random() * characters.length)]).join('')
              setDisplayText(initialScramble)

              if (autoStartDelay > 0) {
                timeoutRef.current = setTimeout(() => {
                  startAnimation()
                }, autoStartDelay)
              } else {
                startAnimation()
              }
              observer.disconnect()
            }
          });
        },
        { threshold: 0.1 } // Reduced threshold to ensure it triggers even if partially visible
      );

      if (containerRef.current) {
        observer.observe(containerRef.current);
      }

      return () => observer.disconnect();
    }

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current)
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [text, characters, actualTrigger, startAnimation, mounted, autoStartDelay, hasScrambledOnScroll])

  const handleMouseEnter = () => {
    if (actualTrigger === 'onHover' && !isAnimating) {
      // When hovering, we start with a fresh scramble
      const freshScramble = text.split('').map(c => c === ' ' ? ' ' : characters[Math.floor(Math.random() * characters.length)]).join('')
      setDisplayText(freshScramble)
      setIsHovered(true)
      startAnimation()
    }
  }

  const handleMouseLeave = () => {
    if (actualTrigger === 'onHover') {
      setIsHovered(false)
    }
  }

  return (
    <Component
      ref={containerRef}
      className={className}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {displayText}
    </Component>
  )
}
