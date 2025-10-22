# Video Cutter Design Guidelines

## Design Approach
**System**: Custom minimal design inspired by modern productivity tools (Linear, Descript, CapCut)
**Rationale**: Utility-focused application where efficiency, clarity, and professional aesthetics drive user trust and engagement

## Core Design Elements

### A. Color Palette

**Dark Mode (Primary)**
- Background: 220 15% 12% (Deep slate)
- Surface: 220 15% 16% (Elevated slate)
- Surface Elevated: 220 15% 20% (Card backgrounds)
- Border: 220 10% 30% (Subtle borders)
- Text Primary: 220 10% 95%
- Text Secondary: 220 8% 70%
- Primary Action: 220 100% 60% (Bright blue for CTAs)
- Success: 142 70% 50% (Green for completed clips)
- Warning: 38 95% 60% (Amber for processing)

**Light Mode**
- Background: 220 15% 98%
- Surface: 0 0% 100%
- Border: 220 10% 88%
- Text Primary: 220 15% 15%
- Text Secondary: 220 10% 45%

### B. Typography
**Font Stack**: 
- Primary: "Inter", system-ui, sans-serif (Google Fonts)
- Monospace: "JetBrains Mono" for timestamps/technical data

**Hierarchy**:
- Hero Headline: text-4xl md:text-5xl font-bold tracking-tight
- Section Headers: text-2xl font-semibold
- Body: text-base leading-relaxed
- Labels: text-sm font-medium
- Timestamps: text-sm font-mono tracking-wider

### C. Layout System
**Spacing Units**: Tailwind units of 2, 4, 6, 8, 12, 16, 24
- Micro spacing: 2, 4 (component padding, gaps)
- Standard: 6, 8 (section padding, margins)
- Generous: 12, 16, 24 (section spacing, hero padding)

**Container Strategy**:
- Main container: max-w-6xl mx-auto px-6
- Upload area: max-w-2xl centered
- Clips grid: w-full with responsive columns

### D. Component Library

**Hero Section**
- Full-width gradient background (subtle): from-slate-900 to-slate-800
- Centered content with concise value proposition
- Upload zone immediately below headline (no scrolling required)
- No hero image needed - focus on functionality

**Video Upload Zone**
- Large drop area: min-h-64 rounded-xl border-2 border-dashed
- Hover state: border-primary bg-primary/5
- Icon: Upload cloud icon (Heroicons) at xl size
- Clear file format and size limit indicators
- Selected file preview: thumbnail + filename + size + duration

**Timestamp Input**
- Clean text area with monospace font
- Placeholder example: "2:00-4:30, 7:30-8:30, 20:00-25:00"
- Live format validation with subtle green checkmark/red warning
- Parse button: Primary blue, prominent but not overwhelming

**Processing Indicator**
- Linear progress bar (not circular) with percentage
- Current clip being processed (e.g., "Processing clip 2 of 4")
- Estimated time remaining

**Clips Grid**
- 2-column on md:, 3-column on lg: (grid-cols-1 md:grid-cols-2 lg:grid-cols-3)
- Each clip card contains:
  - Video thumbnail with play icon overlay
  - Timestamp range badge (top-right corner)
  - Duration display
  - File size
  - Download button (primary blue, full-width)
  - Preview button (outline variant)
- Card styling: rounded-lg bg-surface-elevated border p-4

**Navigation/Header**
- Minimal top bar: logo/title left, "New Cut" button right
- Fixed position for quick access during long operations
- Height: h-16

**Footer**
- Simple centered text with supported formats
- Height: py-8

### E. Interactions

**Upload Experience**
- Drag-and-drop with clear visual feedback
- File browser fallback button
- Immediate thumbnail generation on upload
- Smooth fade-in transitions (transition-all duration-200)

**Processing Feedback**
- Disable inputs during processing with opacity-50
- Progress animation for each clip as it's completed
- Success checkmarks appear on completed clips
- Sticky notification on completion: "4 clips ready to download"

**Download Flow**
- Individual download buttons per clip
- Optional "Download All" as ZIP button when multiple clips exist
- Download starts immediately on click
- Temporary "Downloading..." state on button

## Icons
**Library**: Heroicons (via CDN)
- Upload: CloudArrowUpIcon
- Success: CheckCircleIcon  
- Download: ArrowDownTrayIcon
- Play: PlayIcon
- Cut/Scissors: ScissorsIcon (for branding)

## Images
**No hero image required** - This is a utility-first interface where functionality takes precedence. Video thumbnails will provide all necessary visual content.

## Key UX Principles
- **Zero learning curve**: Interface explains itself through labels and placeholders
- **Immediate feedback**: Every action has visible response
- **Error prevention**: Format validation before processing
- **Clear hierarchy**: Most important action (upload) is visually dominant
- **Progress transparency**: User always knows what's happening
- **Accessibility**: High contrast ratios, keyboard navigation, ARIA labels for all interactive elements