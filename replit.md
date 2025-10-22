# Video Cutter Application

## Overview

A professional web-based video cutting tool that allows users to upload long videos and extract multiple segments by specifying timestamp ranges. Users can process videos to create individual clips and download them for use. The application emphasizes efficiency, clarity, and a modern aesthetic inspired by productivity tools like Linear, Descript, and CapCut.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology Stack:**
- **Framework**: React with TypeScript
- **Routing**: Wouter (lightweight client-side routing)
- **UI Components**: Shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens
- **State Management**: TanStack React Query for server state
- **Build Tool**: Vite

**Design System:**
- Custom minimal design with dark mode as primary theme
- Color palette optimized for dark slate backgrounds (220 15% 12%)
- Typography using Inter for UI and JetBrains Mono for technical data (timestamps)
- Consistent spacing system using Tailwind units (2, 4, 6, 8, 12, 16, 24)
- Component variants for different states (default, destructive, outline, secondary, ghost)

**Key Design Decisions:**
- Utility-focused approach prioritizing efficiency and professional aesthetics
- Responsive layout with mobile breakpoint at 768px
- Generous use of elevation layers via hover and active states
- Accessibility-first component architecture via Radix UI

### Backend Architecture

**Technology Stack:**
- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Video Processing**: FFmpeg (via fluent-ffmpeg)
- **File Upload**: Multer middleware
- **Database ORM**: Drizzle ORM
- **Database**: PostgreSQL (via Neon serverless)

**API Design:**
- RESTful endpoints under `/api` prefix
- File upload endpoint (`/api/upload`) accepting video files up to 2GB
- Supported video formats: MP4, AVI, MOV, MKV
- Request/response validation using Zod schemas

**Video Processing Pipeline:**
1. User uploads video file via multipart/form-data
2. Server validates file type and size
3. File stored in local `uploads/` directory with UUID-based naming
4. FFprobe extracts video metadata (duration)
5. User specifies timestamp ranges (format: "2:00-4:30, 7:30-8:30")
6. FFmpeg processes clips using stream copying (no re-encoding) for speed
7. Output clips stored in `outputs/` directory
8. Clips made available for download via generated URLs

**Key Architectural Decisions:**
- Stream copying over re-encoding: Preserves quality and drastically reduces processing time, though limited to keyframe-aligned cuts
- Local file storage: Simple deployment model without external storage dependencies
- Stateless processing: Each video processing request is independent
- In-memory user storage: Temporary implementation using Map-based storage (ready to be replaced with database persistence)

### Data Models

**Timestamp Range:**
- `start`: String (format: "M:SS" or "H:MM:SS")
- `end`: String (format: "M:SS" or "H:MM:SS")
- Validation via regex pattern matching

**Video Process Request:**
- `filename`: String (server-assigned unique filename)
- `ranges`: String (comma-separated ranges)

**Processed Clip:**
- `id`: UUID string
- `filename`: Generated filename for output
- `startTime`: Original start timestamp
- `endTime`: Original end timestamp
- `duration`: Numeric duration in seconds
- `size`: File size in bytes
- `downloadUrl`: Relative path for download

**Upload Response:**
- `filename`: Server-assigned filename
- `size`: File size in bytes
- `duration`: Video duration in seconds
- `path`: Server path reference

### Development & Build Configuration

**Development Mode:**
- Vite dev server with HMR
- Express server proxy for API requests
- Runtime error overlay via Replit plugins
- Development banner and cartographer for Replit environment

**Production Build:**
- Vite builds client to `dist/public`
- esbuild bundles server code to `dist/index.js`
- Static file serving from build output
- ESM module format throughout

**TypeScript Configuration:**
- Strict mode enabled
- Path aliases: `@/` for client, `@shared/` for shared code
- Bundle resolution for modern imports
- Incremental builds for performance

## External Dependencies

### Third-Party Services

**Neon Database:**
- Serverless PostgreSQL hosting
- Connection via `@neondatabase/serverless` driver
- Database URL required via `DATABASE_URL` environment variable
- Drizzle ORM for schema management and migrations

### Key Libraries

**Video Processing:**
- FFmpeg system binary (required installation)
- `fluent-ffmpeg`: Node.js wrapper for FFmpeg commands
- Used for video metadata extraction and clip generation

**UI Component Library:**
- Radix UI primitives (accordion, dialog, dropdown, toast, etc.)
- Provides accessible, unstyled components
- Customized via Tailwind CSS and class-variance-authority

**Form & Validation:**
- `react-hook-form`: Form state management
- `@hookform/resolvers`: Integration with Zod
- `zod`: Runtime schema validation

**File Handling:**
- `multer`: Multipart form data parsing
- Disk storage strategy with size limits
- MIME type validation for security

**Session Management:**
- `connect-pg-simple`: PostgreSQL session store
- Prepared for session-based authentication (currently using in-memory storage)

### Infrastructure Requirements

**System Dependencies:**
- FFmpeg binary must be installed and available in PATH
- PostgreSQL database (via Neon or local instance)
- Node.js environment with ESM support
- Sufficient disk space for uploads and outputs directories

**Environment Variables:**
- `DATABASE_URL`: PostgreSQL connection string
- `NODE_ENV`: Environment mode (development/production)