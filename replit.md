# Overview

LinguaAI is a revolutionary AI-powered English learning application that personalizes the learning journey through intelligent feedback and community interaction. The app combines speaking practice, writing analysis, conversational AI, and peer review features to create a comprehensive language learning experience. Built as a full-stack web application, it leverages modern technologies to provide real-time analysis and adaptive learning paths for English language learners.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
The client is built with React using TypeScript and follows a modern component-based architecture:
- **UI Framework**: React with TypeScript for type safety and developer experience
- **Styling**: Tailwind CSS with shadcn/ui components providing a consistent design system
- **State Management**: TanStack Query for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Authentication**: JWT-based authentication with local storage persistence

## Backend Architecture
The server follows a REST API pattern built on Node.js:
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules for modern JavaScript features
- **API Design**: RESTful endpoints with consistent error handling and logging middleware
- **Authentication**: JWT tokens with bcrypt for password hashing
- **File Handling**: Multer for audio file processing in speaking practice features

## Data Storage Solutions
The application uses a PostgreSQL database with Drizzle ORM:
- **Database**: PostgreSQL for relational data storage
- **ORM**: Drizzle ORM with Zod schemas for type-safe database operations
- **Connection**: Neon serverless PostgreSQL for cloud hosting
- **Schema Design**: Normalized tables for users, lessons, progress tracking, voice analysis, writing samples, chat sessions, peer reviews, and achievements

## Authentication and Authorization
JWT-based authentication system with role-based access:
- **Token Management**: JWT tokens stored in localStorage with refresh capabilities
- **Password Security**: Bcrypt hashing for secure password storage
- **Session Management**: Stateless authentication with token validation middleware
- **User Roles**: Basic user authentication with plans for role-based permissions

## Key Features Implementation
- **Speaking Practice**: Web Audio API integration with AI-powered pronunciation analysis
- **Writing Editor**: IELTS-style level-based writing tasks with analysis only on submission (no real-time checking)
- **AI Chat Buddy**: Conversational AI using OpenAI's GPT models for interactive learning
- **Community Reviews**: Peer-to-peer feedback system for collaborative learning
- **Progress Tracking**: Comprehensive analytics including streaks, points, and achievement systems (5000 XP per level)

# External Dependencies

## AI Services
- **Google Gemini AI**: Gemini 2.5 Flash model for text analysis, grammar correction, and conversational AI
- **Speech Processing**: Simulated pronunciation analysis with AI feedback (ready for real speech-to-text integration)
- **Natural Language Processing**: Gemini's models for grammar scoring and learning recommendations

## Database and Infrastructure
- **Neon Database**: Serverless PostgreSQL hosting with connection pooling
- **Drizzle Kit**: Database migration and schema management tools
- **Environment Configuration**: Environment-based configuration for database URLs and API keys

## Frontend Libraries
- **Radix UI**: Headless UI components for accessibility and customization
- **Lucide React**: Icon library for consistent iconography
- **React Hook Form**: Form management with validation
- **Date-fns**: Date manipulation and formatting utilities

## Development Tools
- **Vite**: Build tool and development server with HMR support
- **TypeScript**: Static typing across the entire codebase
- **ESBuild**: Fast bundling for production builds
- **PostCSS**: CSS processing with Tailwind CSS integration

## Deployment and Development
- **Replit Integration**: Native support for Replit development environment
- **Development Workflow**: Hot module replacement and error handling in development
- **Production Build**: Optimized bundling with separate client and server builds