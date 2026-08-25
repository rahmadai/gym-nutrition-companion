---
name: Serene Strength
colors:
  surface: '#fbf9f8'
  surface-dim: '#dbd9d9'
  surface-bright: '#fbf9f8'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f5f3f3'
  surface-container: '#efeded'
  surface-container-high: '#eae8e7'
  surface-container-highest: '#e4e2e2'
  on-surface: '#1b1c1c'
  on-surface-variant: '#3f4848'
  inverse-surface: '#303030'
  inverse-on-surface: '#f2f0f0'
  outline: '#707978'
  outline-variant: '#bfc8c8'
  surface-tint: '#2a6767'
  primary: '#0c5252'
  on-primary: '#ffffff'
  primary-container: '#2d6a6a'
  on-primary-container: '#abe8e7'
  inverse-primary: '#95d1d1'
  secondary: '#58605f'
  on-secondary: '#ffffff'
  secondary-container: '#d9e1df'
  on-secondary-container: '#5c6463'
  tertiary: '#735c00'
  on-tertiary: '#ffffff'
  tertiary-container: '#cba72f'
  on-tertiary-container: '#4e3d00'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#b1eeed'
  primary-fixed-dim: '#95d1d1'
  on-primary-fixed: '#002020'
  on-primary-fixed-variant: '#074f4f'
  secondary-fixed: '#dce4e2'
  secondary-fixed-dim: '#c0c8c6'
  on-secondary-fixed: '#151d1c'
  on-secondary-fixed-variant: '#404847'
  tertiary-fixed: '#ffe088'
  tertiary-fixed-dim: '#e9c349'
  on-tertiary-fixed: '#241a00'
  on-tertiary-fixed-variant: '#574500'
  background: '#fbf9f8'
  on-background: '#1b1c1c'
  surface-variant: '#e4e2e2'
typography:
  display-lg:
    fontFamily: Manrope
    fontSize: 40px
    fontWeight: '700'
    lineHeight: 48px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Manrope
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Manrope
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  body-lg:
    fontFamily: Manrope
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Manrope
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-sm:
    fontFamily: Manrope
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 18px
    letterSpacing: 0.05em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base-unit: 8px
  margin-mobile: 20px
  margin-desktop: 40px
  gutter: 16px
  stack-sm: 12px
  stack-md: 24px
  stack-lg: 40px
---

## Brand & Style

The design system is built on a philosophy of "Action over Data," specifically tailored for beginners who find traditional fitness apps intimidating. The personality is supportive, calm, and premium, acting more like a quiet personal mentor than a loud drill sergeant. 

The aesthetic blends **Modern Minimalism** with **Tactile Softness**. It utilizes ample whitespace to reduce cognitive load and focuses on a single path of action. By avoiding "hardcore" tropes like high-contrast blacks or aggressive neons, the UI fosters a sense of psychological safety. The emotional response should be one of quiet confidence: "I know exactly what to do next, and I feel capable of doing it."

## Colors

The palette is anchored by a deep, calming **Teal** (#2D6A6A) as the primary brand color, representing growth and stability. This color is used for primary actions and key brand moments.

- **Primary:** Deep Teal. Used for primary buttons, active states, and AI insights.
- **Secondary:** Sage Mist (#E8F0EE). Used for large background surfaces and subtle groupings to keep the interface airy.
- **Accent:** Muted Gold (#D4AF37). Used sparingly for "Achievement" states or "Personal Best" highlights to provide a premium, non-aggressive reward signal.
- **Neutrals:** Soft greys and off-whites (e.g., #F9FAFB for backgrounds) replace pure white to reduce eye strain and feel more organic. Text uses a dark charcoal (#4A4A4A) rather than pure black to maintain a softer, approachable contrast.

## Typography

**Manrope** is the sole typeface for this design system. Its modern, geometric construction feels precise (professional) while its generous apertures and rounded terminals feel welcoming (friendly).

- **Headlines:** Use Semi-Bold or Bold weights with slight negative letter-spacing to create a "contained" and confident look.
- **Body:** Use Regular weight with generous line-heights (1.5x+) to ensure instructions are easy to read while moving or exercising.
- **Labels:** Small labels use Uppercase with increased letter-spacing to provide a clean, organized metadata feel without cluttering the screen.

## Layout & Spacing

The layout follows a **Fluid Grid** model with a heavy emphasis on vertical stacking (Mobile-First). Because the focus is "Action before data," the layout should prioritize a single "Primary Action Card" at the top of the scroll.

- **Margins:** 20px on mobile to provide a "breathing room" feel, increasing to 40px on tablet/desktop.
- **Vertical Rhythm:** Use a strict 8px scale. Components should be separated by `stack-md` (24px) to ensure no two elements feel cramped.
- **Touch Targets:** All interactive elements (buttons, toggles, inputs) must maintain a minimum height of 48px, preferably 56px, to accommodate "gym fingers" and movement.

## Elevation & Depth

This design system uses **Tonal Layers** combined with **Ambient Shadows** to create a sense of approachability. 

- **Surface Levels:** The base background is the lightest (Off-white). Cards sit on "Level 1" elevation.
- **Shadows:** Shadows are highly diffused, using a 10-15% opacity of the Primary Teal color rather than black. This "tinted shadow" makes the UI feel more cohesive and high-end.
- **AI Insights:** These cards use a subtle "Glassmorphic" treatment—a semi-transparent white background with a backdrop blur and a 1px border in the Primary Teal at 20% opacity. This differentiates "AI Thought" from "User Data."

## Shapes

The shape language is consistently **Rounded (Level 2)**. 

- **Cards & Primary Containers:** Use a 16px (`rounded-lg`) corner radius. This removes "sharpness" and aggression from the UI, reinforcing the supportive brand tone.
- **Buttons:** Use a 12px corner radius, or fully pill-shaped (rounded-full) for secondary "Chip" style buttons. 
- **Progress Bars:** Use fully rounded caps to maintain the soft, non-technical aesthetic.

## Components

### Buttons
Primary buttons are large, solid Deep Teal with white text. They should span the width of the content area on mobile for easy thumb access. Secondary buttons use a Sage Mist background with Teal text—no borders.

### Progress Indicators
Rings are preferred for daily goals; linear bars for specific workout sets. Use a thick stroke (6px-8px) with rounded ends. The "Unfilled" portion of the track should be a very light version of the primary color (Sage Mist), not grey.

### AI Insight Cards
These feature a small "sparkle" icon. They are distinguished by a subtle gradient background (White to Sage Mist) and a left-accent border in Deep Teal. These cards provide the "What to do next" guidance.

### Inputs
Text fields and selectors use a soft grey background with no border in their default state. On focus, they transition to a 2px Deep Teal bottom border or a subtle inner glow.

### Navigation
A clean, bottom-fixed bar. Icons are line-style (2pt stroke) when inactive, and solid/filled with a small dot indicator when active. Use labels below icons to ensure the beginner audience never has to guess a destination.