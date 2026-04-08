# System Architecture: StandupTracker

StandupTracker is a full-stack MERN (MongoDB, Express, React, Node) application designed with a high-performance, real-time architecture to handle async team synchronization.

## High-Level Overview

```mermaid
graph TD
    User((User)) -- React Frontend --> Client[Vite SPA]
    Client -- Socket.io --> Server[Node.js / Express]
    Client -- REST API --> Server
    Server -- Mongoose --> DB[(MongoDB Atlas)]
    Server -- Cron Jobs --> Notifications[Email / Slack]
```

## Frontend Architecture

The frontend is built as a Single Page Application (SPA) using **Vite**. Key architectural decisions:

- **Context-API State Management**: We use `AuthContext` and `TeamContext` to manage global application state (user sessions, active team data) without the overhead of Redux.
- **Atomic-ish UI**: Components are categorized into `ui/` (reusable primitives) and `pages/` (logical screens).
- **Glassmorphism Design System**: Custom CSS variables (design tokens) are used instead of utility frameworks to maintain a unique, premium aesthetic.

## Backend Architecture

The backend is a decoupled **Node.js** server using **Express**.

- **Modular Routing**: APIs are split by domain (Auth, Teams, Standups, Tasks).
- **WebSocket Gateway**: A dedicated Socket.io instance handles real-time events for instant UI updates across the team.
- **Middleware Layer**: Standardized error handling, JWT verification, and rate-limiting.

## Data Model

- **User**: Authentication, profile settings, and notification preferences.
- **Team**: Organizational unit containing members, projects, and high-level settings.
- **Standup**: Daily reports containing did/doing/mood/blocker data, linked to specific tasks.
- **Task**: Kanban-style tasks with priority, status, and assignee.

## Security & Performance

- **JWT Auth**: Stateless authentication using secure HTTP headers.
- **Optimistic UI**: Frontend updates immediately while backend syncs in the background.
- **Aggregation Pipelines**: High-efficiency MongoDB queries for calculating team analytics and streaks.
