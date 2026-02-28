/**
 * Color Schemes Tests
 * 
 * Tests for dynamic color system including:
 * - Color scheme definitions
 * - Theme application
 * - User preference lock
 * - Smooth transitions
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  colorSchemes,
  applyColorScheme,
  getCurrentColorScheme,
  isThemeLocked,
  applyColorSchemeWithLock,
  initializeThemeSystem,
  type ColorScheme
} from './colorSchemes'

describe('Color Schemes', () => {
  beforeEach(() => {
    // Reset document root
    document.documentElement.removeAttribute('data-color-scheme')
    document.documentElement.className = ''
    
    // Clear inline styles
    const root = document.documentElement
    const variables = [
      '--color-primary',
      '--color-primary-foreground',
      '--color-secondary',
      '--color-secondary-foreground',
      '--color-background',
      '--color-foreground',
      '--color-card',
      '--color-card-foreground',
      '--color-accent',
      '--color-accent-foreground',
      '--color-muted',
      '--color-muted-foreground',
      '--color-border',
      '--color-input',
      '--color-ring',
      '--color-destructive',
      '--color-destructive-foreground'
    ]
    
    variables.forEach(variable => {
      root.style.removeProperty(variable)
    })
  })

  describe('Color Scheme Definitions', () => {
    it('should have all required color schemes', () => {
      const requiredSchemes: ColorScheme[] = [
        'coolBlue',
        'softYellow',
        'tealPurple',
        'amberAlert',
        'nightTheme',
        'morningTheme'
      ]

      requiredSchemes.forEach(scheme => {
        expect(colorSchemes[scheme]).toBeDefined()
        expect(colorSchemes[scheme].name).toBe(scheme)
      })
    })

    it('should have all required CSS variables for each scheme', () => {
      const requiredVariables = [
        '--color-primary',
        '--color-primary-foreground',
        '--color-secondary',
        '--color-secondary-foreground',
        '--color-background',
        '--color-foreground',
        '--color-card',
        '--color-card-foreground',
        '--color-accent',
        '--color-accent-foreground',
        '--color-muted',
        '--color-muted-foreground',
        '--color-border',
        '--color-input',
        '--color-ring',
        '--color-destructive',
        '--color-destructive-foreground'
      ]

      Object.values(colorSchemes).forEach(scheme => {
        requiredVariables.forEach(variable => {
          expect(scheme.cssVariables[variable]).toBeDefined()
          expect(typeof scheme.cssVariables[variable]).toBe('string')
        })
      })
    })

    it('should have display name and description for each scheme', () => {
      Object.values(colorSchemes).forEach(scheme => {
        expect(scheme.displayName).toBeDefined()
        expect(scheme.displayName.length).toBeGreaterThan(0)
        expect(scheme.description).toBeDefined()
        expect(scheme.description.length).toBeGreaterThan(0)
      })
    })
  })

  describe('applyColorScheme', () => {
    it('should apply color scheme to document root', () => {
      applyColorScheme('coolBlue', false)

      const root = document.documentElement
      const primaryColor = root.style.getPropertyValue('--color-primary')

      expect(primaryColor).toBe('210 100% 50%')
    })

    it('should set data-color-scheme attribute', () => {
      applyColorScheme('softYellow', false)

      const scheme = document.documentElement.getAttribute('data-color-scheme')
      expect(scheme).toBe('softYellow')
    })

    it('should apply all CSS variables', () => {
      applyColorScheme('tealPurple', false)

      const root = document.documentElement
      const scheme = colorSchemes.tealPurple

      Object.entries(scheme.cssVariables).forEach(([variable, value]) => {
        const appliedValue = root.style.getPropertyValue(variable)
        expect(appliedValue).toBe(value)
      })
    })

    it('should add transition class when smooth is true', () => {
      applyColorScheme('amberAlert', true)

      const root = document.documentElement
      expect(root.classList.contains('theme-transitioning')).toBe(true)
    })

    it('should not add transition class when smooth is false', () => {
      applyColorScheme('nightTheme', false)

      const root = document.documentElement
      expect(root.classList.contains('theme-transitioning')).toBe(false)
    })

    it('should handle invalid color scheme gracefully', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      applyColorScheme('invalid' as ColorScheme, false)

      expect(consoleSpy).toHaveBeenCalledWith('Color scheme "invalid" not found')
      consoleSpy.mockRestore()
    })
  })

  describe('getCurrentColorScheme', () => {
    it('should return null when no scheme is applied', () => {
      const scheme = getCurrentColorScheme()
      expect(scheme).toBeNull()
    })

    it('should return current color scheme', () => {
      applyColorScheme('coolBlue', false)

      const scheme = getCurrentColorScheme()
      expect(scheme).toBe('coolBlue')
    })

    it('should update when scheme changes', () => {
      applyColorScheme('softYellow', false)
      expect(getCurrentColorScheme()).toBe('softYellow')

      applyColorScheme('tealPurple', false)
      expect(getCurrentColorScheme()).toBe('tealPurple')
    })
  })

  describe('isThemeLocked', () => {
    it('should return false when allowAPEColorChange is true', () => {
      const preferences = { allowAPEColorChange: true }
      expect(isThemeLocked(preferences)).toBe(false)
    })

    it('should return true when allowAPEColorChange is false', () => {
      const preferences = { allowAPEColorChange: false }
      expect(isThemeLocked(preferences)).toBe(true)
    })

    it('should return false when allowAPEColorChange is undefined', () => {
      const preferences = {}
      expect(isThemeLocked(preferences)).toBe(false)
    })
  })

  describe('applyColorSchemeWithLock', () => {
    it('should apply scheme when not locked', () => {
      const preferences = { allowAPEColorChange: true }

      const result = applyColorSchemeWithLock('coolBlue', preferences, false)

      expect(result).toBe(true)
      expect(getCurrentColorScheme()).toBe('coolBlue')
    })

    it('should not apply scheme when locked', () => {
      const preferences = { allowAPEColorChange: false }

      const result = applyColorSchemeWithLock('softYellow', preferences, false)

      expect(result).toBe(false)
      expect(getCurrentColorScheme()).toBeNull()
    })

    it('should log message when locked', () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
      const preferences = { allowAPEColorChange: false }

      applyColorSchemeWithLock('tealPurple', preferences, false)

      expect(consoleSpy).toHaveBeenCalledWith(
        'Theme is locked by user preference, skipping color scheme change'
      )
      consoleSpy.mockRestore()
    })

    it('should apply scheme with smooth transition when specified', () => {
      const preferences = { allowAPEColorChange: true }

      applyColorSchemeWithLock('amberAlert', preferences, true)

      const root = document.documentElement
      expect(root.classList.contains('theme-transitioning')).toBe(true)
    })
  })

  describe('initializeThemeSystem', () => {
    it('should add transition styles to document', () => {
      initializeThemeSystem()

      const styles = document.head.querySelectorAll('style')
      const hasTransitionStyle = Array.from(styles).some(style =>
        style.textContent?.includes('theme-transitioning')
      )

      expect(hasTransitionStyle).toBe(true)
    })
  })

  describe('Integration Scenarios', () => {
    it('should switch between multiple themes', () => {
      applyColorScheme('coolBlue', false)
      expect(getCurrentColorScheme()).toBe('coolBlue')

      applyColorScheme('softYellow', false)
      expect(getCurrentColorScheme()).toBe('softYellow')

      applyColorScheme('nightTheme', false)
      expect(getCurrentColorScheme()).toBe('nightTheme')
    })

    it('should respect user lock across multiple attempts', () => {
      const preferences = { allowAPEColorChange: false }

      applyColorSchemeWithLock('coolBlue', preferences, false)
      expect(getCurrentColorScheme()).toBeNull()

      applyColorSchemeWithLock('softYellow', preferences, false)
      expect(getCurrentColorScheme()).toBeNull()

      applyColorSchemeWithLock('tealPurple', preferences, false)
      expect(getCurrentColorScheme()).toBeNull()
    })

    it('should allow theme change after unlocking', () => {
      let preferences = { allowAPEColorChange: false }

      applyColorSchemeWithLock('coolBlue', preferences, false)
      expect(getCurrentColorScheme()).toBeNull()

      // Unlock
      preferences = { allowAPEColorChange: true }

      applyColorSchemeWithLock('softYellow', preferences, false)
      expect(getCurrentColorScheme()).toBe('softYellow')
    })

    it('should apply different color schemes correctly', () => {
      const schemes: ColorScheme[] = [
        'coolBlue',
        'softYellow',
        'tealPurple',
        'amberAlert',
        'nightTheme',
        'morningTheme'
      ]

      schemes.forEach(scheme => {
        applyColorScheme(scheme, false)
        expect(getCurrentColorScheme()).toBe(scheme)

        const root = document.documentElement
        const primaryColor = root.style.getPropertyValue('--color-primary')
        expect(primaryColor).toBe(colorSchemes[scheme].cssVariables['--color-primary'])
      })
    })
  })
})
