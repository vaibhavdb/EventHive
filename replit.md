# Event Management System

## Overview

This is a full-stack event management application built with React and Express. The system allows users to create events, manage attendee registrations, and view event statistics. It features a modern UI built with shadcn/ui components and includes real-time capacity tracking, filtering capabilities, and comprehensive event management functionality.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Library**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **State Management**: TanStack React Query for server state management
- **Routing**: Wouter for client-side routing
- **Forms**: React Hook Form with Zod validation
- **Date Handling**: date-fns library for date formatting and manipulation

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful API endpoints following standard HTTP conventions
- **Error Handling**: Centralized error handling middleware with proper HTTP status codes
- **Logging**: Custom request/response logging with execution time tracking

### Data Storage Solutions
- **Database**: PostgreSQL using Neon serverless database
- **ORM**: Drizzle ORM for type-safe database operations
- **Schema Management**: Drizzle Kit for migrations and schema management
- **Connection Pooling**: Neon serverless connection pooling for optimal performance

### Database Schema Design
- **Events Table**: Stores event details including name, description, location, timing, and capacity
- **Attendees Table**: Manages event registrations with foreign key relationships
- **Relationships**: One-to-many relationship between events and attendees with cascade delete

### Authentication and Authorization
- **Session Management**: PostgreSQL-backed sessions using connect-pg-simple
- **No Authentication System**: Currently operates without user authentication (events are publicly accessible)

### API Structure
- **Events Endpoints**: 
  - GET /api/events - List all events with attendee counts
  - GET /api/events/:id - Get single event with attendees
  - POST /api/events - Create new event
  - DELETE /api/events/:id - Delete event
- **Registration Endpoints**: 
  - POST /api/events/:id/register - Register attendee for event
  - DELETE /api/attendees/:id - Remove attendee registration

### Form Validation and Data Integrity
- **Zod Schemas**: Shared validation schemas between frontend and backend
- **Business Rules**: Start time validation, capacity limits, duplicate registration prevention
- **Type Safety**: Full TypeScript integration with shared types across the stack

### Development and Build System
- **Development**: Hot module replacement with Vite dev server
- **Build Process**: Separate client and server builds with esbuild for server bundling
- **Code Organization**: Monorepo structure with shared schema and types

## External Dependencies

### Database Services
- **Neon Database**: Serverless PostgreSQL database hosting
- **Database URL**: Environment variable-based connection configuration

### UI and Design System
- **Radix UI**: Headless UI components for accessibility and functionality
- **Lucide React**: Icon library for consistent iconography
- **Tailwind CSS**: Utility-first CSS framework with custom design tokens

### Development Tools
- **Replit Integration**: Vite plugins for Replit development environment
- **TypeScript**: Full type checking and IntelliSense support
- **ESBuild**: Fast JavaScript bundler for production builds

### Runtime Dependencies
- **WebSocket Support**: For Neon database connections using ws library
- **Date Handling**: date-fns for consistent date formatting and manipulation
- **Form Management**: React Hook Form ecosystem with Zod resolvers

### Build and Development
- **Vite**: Modern build tool with HMR and optimized production builds
- **PostCSS**: CSS processing with Tailwind and Autoprefixer
- **TypeScript Compiler**: Type checking and compilation