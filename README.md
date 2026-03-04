# Pulse

A modern desktop task management app with calendar, todo boards, and gantt charts.

## Features

- **Calendar** - Create events with reminders, multiple view options
- **Todo Boards** - Organize tasks with drag-and-drop, color coding
- **Gantt Chart** - Visual timeline for project planning
- **Dark/Light Theme** - Toggle between themes in settings
- **System Tray** - Minimize to tray, run in background
- **Native Reminders** - Application notifications with sound alerts

## Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Build installer
npm run build:win   # Windows
npm run build:mac   # macOS
npm run build:linux # Linux
```

## Tech Stack

- Electron + React + TypeScript
- Tailwind CSS
- Zustand (State Management)
- electron-vite (Build Tool)
