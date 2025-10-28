# TaskFlow - Gamified Productivity App

## Overview

TaskFlow is a gamified productivity application designed to make task management engaging through game mechanics. It integrates traditional productivity tools (to-do lists, calendars, analytics) with gamified elements (points, rewards, wheel spinner) to motivate users and encourage habit formation. The project aims to be a comprehensive, customizable, and fun platform for personal and professional productivity, including advanced features for subtask management, character progression, note-taking, debt management, and health tracking.

**Deployment Mode**: This application is designed for both Replit cloud deployment and local development/deployment. See `LOCAL_DEPLOYMENT_GUIDE.md` for complete local setup instructions.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React 18 with TypeScript and Vite.
**UI/UX**: Radix UI primitives with shadcn/ui styling, Tailwind CSS, HSL-based color system, Linear-inspired design, monospace fonts, and a responsive design system.
**State Management**: TanStack Query for server state, local React state for UI.
**Routing**: Wouter.
**Data Visualization**: Recharts.

### Backend Architecture

**Framework**: Express.js with TypeScript.
**API Design**: RESTful endpoints for all core features.
**Database Layer**: Drizzle ORM, PostgreSQL (Replit/Neon) or MySQL 8.0+ (Local), schema-first approach, Drizzle-Zod validation, drizzle-kit migrations.
**Data Models**: Comprehensive models for categories, tasks, calendar events, rewards, wallet, settings, XP, evolution stages, notes, subcategories, debts, medications, sleep sessions.
**Validation**: Zod schemas.
**Static File Serving**: Three public directories - `attached_assets/`, `SouthTasks_DatasIMG/`, and `uploads/`.

### System Design Choices & Features

-   **UI/UX Decisions**: Unified card designs, dynamic calendar selection, chat-style interfaces, hierarchical subtask display, and uniform calendar views.
-   **Subtasks Architecture**: Dedicated database tables and full CRUD API for hierarchical subtasks across various sections, with automatic point aggregation and individual timers.
-   **Reward System**: Smart purchase flow, progressive unlocking, and a "Tutti Fruity" wheel with multiplier-based ticket consumption and rarity-based coloring.
-   **Time Management**: Individual timers for tasks and calendar events with persistent state and work time analytics.
-   **Data Management**: Hierarchical subcategories, "Save Tasks" for reusable templates, and automated calendar event cleanup.
-   **Tasks Over System**: Unified history viewer for completed tasks and calendar events with search, filters, sorting, and restoration.
-   **Win Prize System**: Comprehensive history viewer for rewards from wheel spins and purchases, with grouping, search, and sorting.
-   **Debts Management System**: Complete debt tracking solution with database tables, CRUD API, payment tracking interface, and active/completed debt separation.
-   **Health Tracking (Santé)**: Complete wellness management system with medication tracking (types, intake, pharmacy history), sleep session tracking (quality metrics, duration, notes), and comprehensive analytics dashboards (Sleep Analysis, Drug Interactions, Pill Organizer, Stay Awake Chart). Includes reward system integration for medication intake and sleep sessions.
-   **Menu Organization**: Database-driven sidebar menu sections with drag-and-drop reordering, visibility toggling, and visual separators.
-   **Advanced Section Customization**: Complete menu section personalization system allowing renaming, icon selection from a library, and custom icon uploads for sidebar sections.
-   **Character Tracking**: HumanCard for character avatar, level, XP, and life statistics.
-   **Media Uploads**: Integrated image and audio upload systems.
-   **Point & XP Systems**: Two distinct point types (Tickets and Coins) and an XP system for level and character evolution.
-   **Notes System**: Multi-chat interface with chat selector and clean message display.
-   **Dashboard Analytics**: Configurable analytics hub with sections for character stats, financial indicators, and integrated health analytics charts. Supports drag-and-drop reordering and visibility toggling.
-   **Data Export/Import System**: Comprehensive CSV export/import functionality for local data management. Exports include raw data and calculated statistics across numerous sections, with image embedding via base64. Import system features drag-and-drop, validation, and entity replacement.
-   **Backup Management System**: Local backup system with database storage (max 10 backups). Features include list view, creation with custom names, automatic quota management, download, direct restore, and deletion.
-   **Deployment & Synchronization**: Replit utilizes separate Preview (development) and Production (deployed) environments with independent databases. Synchronization of data from Preview to Production is primarily managed via an Export/Import backup system, ensuring all application data and customizations are transferred.

## External Dependencies

**AI Integration**:
-   **Mistral AI**: For natural language processing and task extraction.

**Database**:
-   **Neon Serverless PostgreSQL**: Primary application database.

**Authentication Context**:
-   **Replit Identity Tokens**: For user authentication and secure API connections.

**Font Delivery**:
-   **Google Fonts CDN**: For Inter and JetBrains Mono typefaces.

## Import Verification Report (October 20, 2025)

### Database Schema - 27 Tables ✓
All tables successfully imported and migrated:
- **Core Tables**: categories, subcategories, tasks, savedTasks, savedTaskSubtasks, calendarEvents
- **Gamification**: rewards, walletTransactions, wheelItems, wheelSpins, activeRewards, xpStats, evolutionStages
- **Content**: notes, noteChats, appSections
- **Health**: medicationTypes, doseOptions, medicationTypeDoses, medications, sleepSessions
- **Finance**: debts, debtPayments
- **Task Management**: subtasks, subtaskNotes
- **System**: settings, backups

### API Endpoints Coverage ✓
All necessary endpoints verified:
- **Complete CRUD**: categories, subcategories, tasks, saved-tasks, calendar-events, rewards, wheel-items, evolution-stages, note-chats, notes, app-sections, debts, medications, sleep-sessions, backups
- **Specialized endpoints**: XP stats, wallet transactions, subtasks management
- **Internal-only (no direct API needed)**: wheel-spins, active-rewards, subtask-notes, medication-type-doses

### Initialization Functions ✓
Two critical initialization functions verified:
1. `initializeDefaultSections()` - Creates 11 default app sections (To-Do, Calendar, Save Tasks, Tasks Over, Dashboard, Rewards, Win Prize, Notes, Dettes, Santé, Settings)
2. `initializeDefaultNoteChats()` - Handles note chat migrations

### Current Database State
- **app_sections**: 11 sections ✓ (fully initialized)
- **evolution_stages**: 1 custom stage (user data)
- **wheel_items**: 5 custom items (user data)
- **settings**: 12 settings (includes migrations markers, custom logos/fonts)
- **categories**: 1 custom category (user data)
- **note_chats**: 1 chat (user data)
- **dose_options**: 2 options (user data)
- **xp_stats**: 1 record ✓

### Static Resources ✓
- **Images**: 20+ files in attached_assets/ (avatars, screenshots, custom icons)
- **Audio**: 2 MP3 files in attached_assets/
- **Public assets**: avatar-default.png in client/public/

### Known 404 Warnings (Non-Critical)
Sound settings return 404 because they're optional and not yet configured:
- sound_task_validation, sound_level_up, sound_reward_purchase, sound_reward_consume
- sound_note_create, sound_reward_stored, sound_wheel_spin, sounds_enabled
These are user-configurable via Settings and don't affect core functionality.

### Issues Fixed During Import
1. ✅ Missing `/api/app-sections` endpoint (added with auto-initialization)
2. ✅ Empty sidebar menu (fixed by initializing default sections)
3. ✅ Endpoint now properly initializes sections on first call

### Conclusion
**All critical data successfully imported and verified.** The application is fully functional with:
- All 27 database tables present and accessible
- All necessary API endpoints operational
- Default sections initialized
- User data preserved (evolution stages, wheel items, categories, settings)
- Static resources available
- Sound system ready for user configuration

### Database SQL Export
**File**: `database_complete_dump.sql` (46K) - PostgreSQL Format
- **Complete PostgreSQL dump** of all 27 tables with structure and data
- **Includes**: CREATE TABLE statements, all data (COPY commands), primary keys, foreign keys (23 relations)
- **Ready for restoration** on any PostgreSQL database
- **Documented** with detailed summary of all tables and features
- **Restore command**: `psql -U username -d database_name -f database_complete_dump.sql`

**File**: `database_complete_dump2.sql` (517 lines) - MySQL 8.0+ Format
- **MySQL compatible version** with all 27 table structures
- **Includes**: CREATE TABLE statements, foreign keys, indexes
- **Character set**: utf8mb4 with utf8mb4_unicode_ci collation
- **Engine**: InnoDB for all tables
- **Ready for local MySQL deployment**
- **Restore command**: `mysql -u root -p taskflow < database_complete_dump2.sql`

### Database Keys Report
**File**: `database_keys_report.txt` (64K, 953 lines)
- **Complete documentation** of all database keys and constraints
- **Section 1**: 27 Primary Keys (one per table, VARCHAR UUID format)
- **Section 2**: 23 Foreign Keys (all inter-table relations documented)
- **Section 3**: Unique Constraints across all tables
- **Section 4**: Complete structure for each of the 27 tables
- **Section 5**: Statistics and relationship summary
- **Includes**: Full table structures, constraint details, ON DELETE actions, relationship maps

### Local Deployment Documentation
**File**: `LOCAL_DEPLOYMENT_GUIDE.md` (comprehensive setup guide)
- **Prerequisites**: Node.js 18+, MySQL 8.0+ or PostgreSQL
- **Installation Steps**: Dependencies, database setup, environment configuration
- **Image Configuration**: Three static directories setup and usage
- **Development & Production**: Commands and workflows
- **Troubleshooting**: Common issues and solutions

**File**: `IMAGE_USAGE_EXAMPLES.md` (code examples)
- **URL Patterns**: Direct access to images from three directories
- **React Examples**: Component code for images, avatars, wheel items
- **Vite Aliases**: @images, @assets, @uploads for clean imports
- **Best Practices**: Storage patterns, fallbacks, migration scripts