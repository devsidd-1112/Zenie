/**
 * Dynamic Color System for Zenie App
 * 
 * Provides color scheme definitions and dynamic theme application
 * based on APE state. Supports smooth transitions between themes.
 * 
 * Color Schemes:
 * - coolBlue: Calming blue tones for low mood/stress
 * - softYellow: Warm, motivational yellow tones
 * - tealPurple: Playful teal and purple for high mood
 * - amberAlert: Urgent amber/orange for exam mode
 * - nightTheme: Dark theme for evening/night
 * - morningTheme: Bright theme for morning
 */

export type ColorScheme = 
  | 'coolBlue' 
  | 'softYellow' 
  | 'tealPurple' 
  | 'amberAlert' 
  | 'nightTheme' 
  | 'morningTheme'

/**
 * Color Scheme Definition
 */
export interface ColorSchemeDefinition {
  name: ColorScheme
  displayName: string
  description: string
  cssVariables: {
    // Primary colors
    '--color-primary': string
    '--color-primary-foreground': string
    '--color-secondary': string
    '--color-secondary-foreground': string
    
    // Background colors
    '--color-background': string
    '--color-foreground': string
    '--color-card': string
    '--color-card-foreground': string
    
    // Accent colors
    '--color-accent': string
    '--color-accent-foreground': string
    '--color-muted': string
    '--color-muted-foreground': string
    
    // Border and input
    '--color-border': string
    '--color-input': string
    '--color-ring': string
    
    // Destructive (errors)
    '--color-destructive': string
    '--color-destructive-foreground': string
  }
}

/**
 * Color Scheme Definitions
 */
export const colorSchemes: Record<ColorScheme, ColorSchemeDefinition> = {
  coolBlue: {
    name: 'coolBlue',
    displayName: 'Cool Blue',
    description: 'Calming blue tones for focus and relaxation',
    cssVariables: {
      '--color-primary': '210 100% 50%',
      '--color-primary-foreground': '0 0% 100%',
      '--color-secondary': '210 40% 96%',
      '--color-secondary-foreground': '210 100% 20%',
      
      '--color-background': '0 0% 100%',
      '--color-foreground': '210 40% 10%',
      '--color-card': '0 0% 100%',
      '--color-card-foreground': '210 40% 10%',
      
      '--color-accent': '210 80% 60%',
      '--color-accent-foreground': '0 0% 100%',
      '--color-muted': '210 40% 96%',
      '--color-muted-foreground': '210 40% 40%',
      
      '--color-border': '210 40% 90%',
      '--color-input': '210 40% 90%',
      '--color-ring': '210 100% 50%',
      
      '--color-destructive': '0 84% 60%',
      '--color-destructive-foreground': '0 0% 100%'
    }
  },
  
  softYellow: {
    name: 'softYellow',
    displayName: 'Soft Yellow',
    description: 'Warm, motivational tones for productivity',
    cssVariables: {
      '--color-primary': '45 100% 51%',
      '--color-primary-foreground': '45 100% 10%',
      '--color-secondary': '45 40% 96%',
      '--color-secondary-foreground': '45 100% 20%',
      
      '--color-background': '0 0% 100%',
      '--color-foreground': '45 40% 10%',
      '--color-card': '0 0% 100%',
      '--color-card-foreground': '45 40% 10%',
      
      '--color-accent': '45 90% 60%',
      '--color-accent-foreground': '45 100% 10%',
      '--color-muted': '45 40% 96%',
      '--color-muted-foreground': '45 40% 40%',
      
      '--color-border': '45 40% 90%',
      '--color-input': '45 40% 90%',
      '--color-ring': '45 100% 51%',
      
      '--color-destructive': '0 84% 60%',
      '--color-destructive-foreground': '0 0% 100%'
    }
  },
  
  tealPurple: {
    name: 'tealPurple',
    displayName: 'Teal Purple',
    description: 'Playful, energetic tones for high mood',
    cssVariables: {
      '--color-primary': '280 60% 50%',
      '--color-primary-foreground': '0 0% 100%',
      '--color-secondary': '180 40% 96%',
      '--color-secondary-foreground': '180 60% 20%',
      
      '--color-background': '0 0% 100%',
      '--color-foreground': '280 40% 10%',
      '--color-card': '0 0% 100%',
      '--color-card-foreground': '280 40% 10%',
      
      '--color-accent': '180 60% 50%',
      '--color-accent-foreground': '0 0% 100%',
      '--color-muted': '280 40% 96%',
      '--color-muted-foreground': '280 40% 40%',
      
      '--color-border': '280 40% 90%',
      '--color-input': '280 40% 90%',
      '--color-ring': '280 60% 50%',
      
      '--color-destructive': '0 84% 60%',
      '--color-destructive-foreground': '0 0% 100%'
    }
  },
  
  amberAlert: {
    name: 'amberAlert',
    displayName: 'Amber Alert',
    description: 'Urgent amber tones for exam mode',
    cssVariables: {
      '--color-primary': '25 95% 53%',
      '--color-primary-foreground': '0 0% 100%',
      '--color-secondary': '25 40% 96%',
      '--color-secondary-foreground': '25 95% 20%',
      
      '--color-background': '0 0% 100%',
      '--color-foreground': '25 40% 10%',
      '--color-card': '0 0% 100%',
      '--color-card-foreground': '25 40% 10%',
      
      '--color-accent': '25 90% 60%',
      '--color-accent-foreground': '0 0% 100%',
      '--color-muted': '25 40% 96%',
      '--color-muted-foreground': '25 40% 40%',
      
      '--color-border': '25 40% 90%',
      '--color-input': '25 40% 90%',
      '--color-ring': '25 95% 53%',
      
      '--color-destructive': '0 84% 60%',
      '--color-destructive-foreground': '0 0% 100%'
    }
  },
  
  nightTheme: {
    name: 'nightTheme',
    displayName: 'Night Theme',
    description: 'Dark theme for evening and night',
    cssVariables: {
      '--color-primary': '220 70% 50%',
      '--color-primary-foreground': '0 0% 100%',
      '--color-secondary': '220 20% 20%',
      '--color-secondary-foreground': '220 70% 90%',
      
      '--color-background': '220 20% 10%',
      '--color-foreground': '220 20% 90%',
      '--color-card': '220 20% 15%',
      '--color-card-foreground': '220 20% 90%',
      
      '--color-accent': '220 60% 40%',
      '--color-accent-foreground': '0 0% 100%',
      '--color-muted': '220 20% 20%',
      '--color-muted-foreground': '220 20% 60%',
      
      '--color-border': '220 20% 25%',
      '--color-input': '220 20% 25%',
      '--color-ring': '220 70% 50%',
      
      '--color-destructive': '0 84% 60%',
      '--color-destructive-foreground': '0 0% 100%'
    }
  },
  
  morningTheme: {
    name: 'morningTheme',
    displayName: 'Morning Theme',
    description: 'Bright, energizing theme for morning',
    cssVariables: {
      '--color-primary': '200 100% 45%',
      '--color-primary-foreground': '0 0% 100%',
      '--color-secondary': '200 40% 96%',
      '--color-secondary-foreground': '200 100% 20%',
      
      '--color-background': '0 0% 100%',
      '--color-foreground': '200 40% 10%',
      '--color-card': '0 0% 100%',
      '--color-card-foreground': '200 40% 10%',
      
      '--color-accent': '200 90% 55%',
      '--color-accent-foreground': '0 0% 100%',
      '--color-muted': '200 40% 96%',
      '--color-muted-foreground': '200 40% 40%',
      
      '--color-border': '200 40% 90%',
      '--color-input': '200 40% 90%',
      '--color-ring': '200 100% 45%',
      
      '--color-destructive': '0 84% 60%',
      '--color-destructive-foreground': '0 0% 100%'
    }
  }
}

/**
 * Apply a color scheme to the document
 * 
 * @param scheme - Color scheme to apply
 * @param smooth - Whether to use smooth transitions (default: true)
 */
export function applyColorScheme(scheme: ColorScheme, smooth: boolean = true): void {
  const colorScheme = colorSchemes[scheme]
  
  if (!colorScheme) {
    console.error(`Color scheme "${scheme}" not found`)
    return
  }
  
  const root = document.documentElement
  
  // Add transition class for smooth color changes
  if (smooth) {
    root.classList.add('theme-transitioning')
  }
  
  // Apply CSS variables
  Object.entries(colorScheme.cssVariables).forEach(([variable, value]) => {
    root.style.setProperty(variable, value)
  })
  
  // Store current scheme in data attribute
  root.setAttribute('data-color-scheme', scheme)
  
  // Remove transition class after animation completes
  if (smooth) {
    setTimeout(() => {
      root.classList.remove('theme-transitioning')
    }, 300)
  }
  
  console.log(`Applied color scheme: ${colorScheme.displayName}`)
}

/**
 * Get the currently applied color scheme
 * 
 * @returns Current color scheme name or null if not set
 */
export function getCurrentColorScheme(): ColorScheme | null {
  const root = document.documentElement
  const scheme = root.getAttribute('data-color-scheme')
  return scheme as ColorScheme | null
}

/**
 * Check if a color scheme is locked by user preference
 * 
 * @param userPreferences - User preferences object
 * @returns true if theme is locked
 */
export function isThemeLocked(userPreferences: { allowAPEColorChange?: boolean }): boolean {
  return userPreferences.allowAPEColorChange === false
}

/**
 * Apply color scheme with user preference check
 * 
 * @param scheme - Color scheme to apply
 * @param userPreferences - User preferences
 * @param smooth - Whether to use smooth transitions
 * @returns true if scheme was applied, false if locked
 */
export function applyColorSchemeWithLock(
  scheme: ColorScheme,
  userPreferences: { allowAPEColorChange?: boolean },
  smooth: boolean = true
): boolean {
  if (isThemeLocked(userPreferences)) {
    console.log('Theme is locked by user preference, skipping color scheme change')
    return false
  }
  
  applyColorScheme(scheme, smooth)
  return true
}

/**
 * Initialize theme system with CSS for transitions
 */
export function initializeThemeSystem(): void {
  // Add CSS for smooth transitions
  const style = document.createElement('style')
  style.textContent = `
    .theme-transitioning,
    .theme-transitioning * {
      transition: background-color 0.3s ease, color 0.3s ease, border-color 0.3s ease !important;
    }
  `
  document.head.appendChild(style)
  
  console.log('Theme system initialized')
}
