# Duezy — Academic Deadline & Focus Studio

<div align="center">
  <img src="public/favicon.png" alt="Duezy Logo" width="130" />

  <h1>DUEZY</h1>

  **Academic Deadline & Focus Studio**

  *Stay organised. Meet deadlines. Study with focus.*

  <p>
    A unified academic workspace designed to help students organise assignments,
    manage deadlines, plan study sessions, and stay focused.
  </p>
</div>

---

## Project Identity

| Attribute | Details |
|---|---|
| Product | Duezy |
| Tagline | Academic Deadline & Focus Studio |
| Repository | [Assignment-Reminder-Duezy](https://github.com/abhishekhiware372-commits/Assignment-Reminder-Duezy) |
| Primary Framework | React 18 + TypeScript |
| Build Tool | Vite |
| Backend Services | Supabase |
| Authentication | Supabase Auth |
| Database | Supabase |
| Production Hosting | Cloudflare Pages |
| Deployment Configuration | Cloudflare Pages |
| License | Not yet specified |

## Table of Contents

1. [Problem Statement & Vision](#1-problem-statement--vision)
2. [Major Features](#2-major-features)
3. [Product Screenshots](#3-product-screenshots)
4. [Technology Stack](#4-technology-stack)
5. [Architecture & Data Flow](#5-architecture--data-flow)
6. [Design System](#6-design-system)
7. [Application Routes & Data Management](#7-application-routes--data-management)
8. [Local Setup & Cloudflare Pages Deployment](#8-local-setup--cloudflare-pages-deployment)
9. [Testing & Known Limitations](#9-testing--known-limitations)
10. [Contributing, Security & Roadmap](#10-contributing-security--roadmap)

---

## 1. Problem Statement & Vision

Students frequently manage their academic responsibilities across multiple disconnected applications.

Assignments are tracked in separate to-do lists, examination dates are maintained in calendars, study notes are scattered across documents, and focus sessions are handled through standalone productivity applications.

This fragmented workflow makes it difficult to maintain consistency, monitor academic progress, and manage deadlines effectively.

**Duezy brings these essential academic workflows together into one organised workspace.**

The vision behind Duezy is to create a student-centric productivity platform that makes academic planning simpler, more structured, and more manageable.

The application combines:

- Centralised assignment and deadline management.
- Subject-wise academic organisation.
- Examination and calendar management.
- Focus sessions and study tracking.
- Personal study notes.
- Productivity analytics.
- Notifications and personalised preferences.

---

## 2. Major Features

Duezy is organised into dedicated modules that work together to provide a unified academic experience.

| Module | Key Capabilities |
|---|---|
| Authentication | Supabase email/password sign-up, sign-in, sign-out, password recovery and session restoration. |
| Dashboard | Central workspace for accessing academic activities and productivity information. |
| Assignment Management | Create, edit, complete, archive and delete assignments. |
| Subtask Management | Break assignments into smaller tasks, update subtasks and monitor completion. |
| Subject Management | Create, edit, organise and remove academic subjects. |
| Calendar | Access academic schedules and deadline-related activities. |
| Examination Management | Create, update and manage examination records and dates. |
| Focus Studio | Record focused study sessions and maintain focus activity history. |
| Study Breaks | Dedicated break timer, configurable break duration and break session tracking. |
| Study Notes | Create, edit, pin and delete personal study notes. |
| Analytics | Review academic activity and productivity information. |
| Notifications | View notifications and mark individual or all notifications as read. |
| Profile Management | Maintain student profile information and academic preferences. |
| Settings | Customise themes, accent colours, sidebar preferences and notification settings. |

### Authentication & User Management

Duezy uses Supabase Authentication to manage user accounts and sessions.

Implemented authentication functionality includes:

- Email and password registration.
- Email and password sign-in.
- Session restoration.
- Sign-out.
- Password recovery.
- Protected application routes.
- User-specific application data.

### Assignment & Academic Management

Students can organise their academic workload using:

- Assignment creation and editing.
- Assignment completion and reopening.
- Assignment archiving.
- Subtask creation and management.
- Subject association.
- Assignment status tracking.

### Focus & Productivity

Duezy includes a dedicated focus workflow that records study sessions.

Focus-related functionality includes:

- Focus session recording.
- Study duration tracking.
- Subject-associated focus activity.
- Focus completion notifications.
- Activity history for productivity insights.

### Study Breaks

Duezy includes dedicated break sessions to help students balance focused study periods with regular rest intervals.

Study break functionality includes:

- Dedicated break timer.
- Configurable break duration.
- Smooth transition between focus sessions and break sessions.
- Break duration tracking.

### Personalisation

The application supports personalised preferences, including:

- Light and dark themes.
- Custom accent colours.
- Sidebar preferences.
- Notification preferences.
- Personal profile information.

---

## 3. Product Screenshots

This section showcases the Duezy application interface and its key modules.

### Dashboard

The central overview of academic activity, including tasks, upcoming deadlines and study progress.

![Duezy Dashboard](docs/Dashboard.png)

### Assignments

Manage assignments, track completion and stay organised with upcoming deadlines.

![Duezy Assignments](docs/Assignment.png)

### Subjects

Organise academic work by subject and keep track of subject-related activities.

![Duezy Subjects](docs/Subject.png)

### Calendar

View and manage your academic schedule, assignments and important dates.

![Duezy Calendar](docs/Calendar.png)

### Focus Studio

A dedicated workspace for focused study sessions, timers and breaks.

![Duezy Focus Studio](docs/Focus%20Studio.png)

### Study Breaks

Take structured breaks between focused study sessions using the dedicated break timer.

![Duezy Study Breaks](docs/Studybreak.png)

### Study Notes

Create, organise and manage study notes in one workspace.

![Duezy Study Notes](docs/Studynotes.png)

### Settings

Personalise your workspace, appearance, themes and preferences.

![Duezy Settings](docs/Settings.png)

---

## 4. Technology Stack

The following technologies are based on the project's package configuration and source implementation.

### Frontend

| Technology | Purpose |
|---|---|
| React 18 | Component-based user interface |
| TypeScript | Static typing and application development |
| Vite | Development server and production bundling |
| Tailwind CSS | Utility-first styling |
| PostCSS | CSS processing |
| React Router DOM | Client-side navigation |
| Framer Motion | Interface animations |
| Lucide React | Icon library |

### Backend & Data Services

| Technology | Purpose |
|---|---|
| Supabase | Backend-as-a-Service |
| Supabase Auth | User authentication and session management |
| Supabase Database | Persistent application data |
| Supabase JavaScript SDK | Frontend communication with Supabase |

### Hosting & Development Tools

| Technology | Purpose |
|---|---|
| Cloudflare Pages | Production hosting and deployment |
| Git | Version control |
| GitHub | Source code management |
| npm | Package management |
| Node.js | JavaScript runtime |

---

## 5. Architecture & Data Flow

Duezy follows a frontend application architecture in which React manages the interface and application state, while Supabase provides authentication and persistent data services.

### High-Level Architecture

```mermaid
flowchart TD
    A[Student / User] --> B[Cloudflare Pages]
    B --> C[React + TypeScript Application]

    C --> D[React Router]
    C --> E[Auth Context]
    C --> F[Duezy Context]

    E --> G[Supabase Authentication]
    F --> H[Application Services]

    H --> I[Assignments]
    H --> J[Subjects]
    H --> K[Exams]
    H --> L[Study Notes]
    H --> M[Focus Sessions]
    H --> N[Notifications]
    H --> O[Profile & Preferences]

    I --> P[Supabase]
    J --> P
    K --> P
    L --> P
    M --> P
    N --> P
    O --> P
```

### Application Architecture

**1. Presentation Layer**

React components provide the user interface, while React Router manages application navigation.

**2. Authentication Layer**

`AuthContext` manages authentication state, user sessions, sign-in, registration, sign-out, and password recovery.

**3. Application State Layer**

`DuezyContext` coordinates application data and exposes operations for assignments, subjects, exams, notes, focus sessions, notifications, profiles, and preferences.

**4. Service Layer**

Dedicated services manage communication with Supabase and application data operations.

**5. Backend Layer**

Supabase provides authentication and persistent storage for authenticated user data.

### Authentication Flow

```mermaid
flowchart TD
    A[Open Duezy] --> B[Restore Supabase Session]
    B --> C{Authenticated?}
    C -->|Yes| D[Load User Data]
    C -->|No| E[Sign In / Sign Up]
    E --> F[Supabase Authentication]
    F --> G{Successful?}
    G -->|Yes| D
    G -->|No| E
    D --> H[Open Protected Workspace]
```

---

## 6. Design System

Duezy follows a clean, student-friendly visual direction focused on clarity, simplicity, and usability.

### Brand Identity

- Official brand: Duezy.
- Official logo: `public/favicon.png`.
- Product identity: Academic Deadline & Focus Studio.
- Visual direction: Clean, modern and student-centric.

### Interface Design

The application includes:

- Light and dark themes.
- Customisable accent colours.
- Consistent reusable components.
- Responsive layouts.
- Animated interactions using Framer Motion.
- Lucide iconography.
- Consistent spacing and visual hierarchy.

### Typography

The application loads the following fonts:

- Plus Jakarta Sans.
- Fraunces.
- JetBrains Mono.

### Responsive Experience

Duezy is designed to support different screen sizes and provide an accessible academic workspace across desktop and mobile devices.

---

## 7. Application Routes & Data Management

### Application Routes

The application uses React Router DOM.

| Route | Purpose | Access |
|---|---|---|
| `/signin` | User sign-in | Public |
| `/signup` | Account registration | Public |
| `/reset-password` | Password recovery | Public |
| `/` | Main dashboard | Protected |
| `/tasks` | Assignment management | Protected |
| `/calendar` | Calendar | Protected |
| `/subjects` | Subject management | Protected |
| `/focus` | Focus Studio | Protected |
| `/notes` | Study notes | Protected |
| `/analytics` | Productivity analytics | Protected |
| `/notifications` | Notifications | Protected |
| `/settings` | User settings | Protected |

Unauthenticated users attempting to access protected routes are redirected to the sign-in page.

### Data Management

Duezy maintains separate services for different application data domains.

| Service | Responsibility |
|---|---|
| `assignmentService` | Assignment and subtask operations |
| `subjectService` | Subject management |
| `examService` | Examination records |
| `studyNoteService` | Study note management |
| `focusSessionService` | Focus session records |
| `notificationService` | Notification management |
| `activityService` | User activity history |
| `profileService` | Profile management |
| `preferencesService` | Personalised preferences |

The application loads authenticated user data through its application context and dedicated services.

---

## 8. Local Setup & Cloudflare Pages Deployment

### Prerequisites

Before running Duezy locally, ensure that you have:

- Node.js installed.
- npm installed.
- Git installed.
- A Supabase project.
- Access to the Duezy GitHub repository.

### Local Development

**Step 1 — Clone the repository**

```bash
git clone https://github.com/abhishekhiware372-commits/Assignment-Reminder-Duezy.git
```

**Step 2 — Navigate into the project**

```bash
cd Assignment-Reminder-Duezy
```

**Step 3 — Install dependencies**

```bash
npm install
```

**Step 4 — Configure environment variables**

Create a `.env.local` file in the project root.

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

You can retrieve these credentials from:

Supabase Dashboard → Project Settings → API.

The application also supports `VITE_SUPABASE_ANON_KEY` as a fallback.

**Security Note:** Never expose your Supabase service role key or secret key in frontend environment variables. Never commit private credentials to GitHub.

**Step 5 — Start the development server**

```bash
npm run dev
```

Vite will provide a local development URL, usually:

```text
http://localhost:5173
```

### Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the local development server |
| `npm run build` | TypeScript project build and Vite production build |
| `npm run lint` | Run TypeScript no-emit checks |
| `npm run preview` | Preview the production build locally |

### Production Deployment — Cloudflare Pages

Duezy uses Cloudflare Pages for production hosting.

**Cloudflare Pages Configuration**

| Setting | Value |
|---|---|
| Framework Preset | Vite |
| Production Branch | `main` |
| Build Command | `npm run build` |
| Build Output Directory | `dist` |
| Root Directory | `/` |

**Deployment Steps**

1. Open the Cloudflare Dashboard.
2. Navigate to Workers & Pages.
3. Select your Duezy Pages project.
4. Connect the GitHub repository if it is not already connected.
5. Configure the build settings.
6. Add the required Supabase environment variables.
7. Trigger a production deployment.

**Required Environment Variables**

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

**Automatic Deployment**

When GitHub integration is enabled, Cloudflare Pages can automatically build and deploy new changes pushed to the configured production branch.

**SPA Routing**

Duezy uses React Router for client-side navigation. Cloudflare Pages supports SPA fallback routing for projects without a top-level `404.html` file. This allows application routes to serve the main HTML entry point.

**Supabase Authentication Configuration**

Make sure your production domain is configured in Supabase Authentication URL settings and that the required redirect URLs are allowed.

---

## 9. Testing & Known Limitations

### Build & Type Checks

Run the following commands before submitting changes:

```bash
npm run lint
```

```bash
npm run build
```

These commands perform TypeScript checks and generate the production build.

### Known Limitations & Verification

- Production deployment URL and live production checks should be documented after verification.
- Supabase database schema and access policies must match the requirements of the application services.
- Actual browser notification delivery and scheduling behaviour should be verified separately from in-app notification records.
- Responsive layouts should be tested across different browsers and screen sizes.
- Automated test coverage has not yet been documented here.

---

## 10. Contributing, Security & Roadmap

### Contributing

Contributions, suggestions, and improvements are welcome.

1. Fork the repository.
2. Create a new feature branch.
3. Implement your changes.
4. Run the available type checks and production build.
5. Submit a pull request with a clear description.

### Security

Security is important for an application that handles personal academic information.

- Never commit `.env.local` or other private environment files.
- Never expose Supabase service role credentials.
- Use appropriate Supabase Row Level Security policies.
- Keep authentication and database access properly configured.
- Report security vulnerabilities privately rather than posting sensitive details in public issues.

### Roadmap

Potential future improvements include:

- Enhanced academic planning.
- Improved deadline reminder workflows.
- More detailed productivity analytics.
- Additional customisation options.
- Improved mobile experience.
- Expanded study management functionality.

This roadmap represents potential development directions, not completed features.

### License

No open-source license has been added yet. Licensing and reuse permissions remain subject to the repository owner's decision.

---

<div align="center">

  **DUEZY**

  *Your academic life, organised.*

  Built with React, TypeScript and Supabase.

  Hosted on Cloudflare Pages.

</div>
