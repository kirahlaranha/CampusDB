# :mortar_board: CampusDB

CampusDB is a centralized platform for discovering student organizations, technical clubs, cultural societies and major student projects at MIT Manipal.

Students can explore organizations, discover recruitment opportunities and stay updated with campus activities. Club heads can manage their postings, while administrators manage organization visibility and access permissions.

CampusDB is an independent student initiative at MIT Manipal.

## :sparkles: Features

### Organization Directory

- Search organizations by name, acronym or interests.
- Filter organizations by group, category and activity domain.
- Explore detailed organization profiles.
- Access contact information and official website links.
- View organization descriptions, focus areas and reference sources.

### Posts

- Open Current Listings at `/portal`, the default landing page. The original introduction is at `/home`.
- Search by title, organization or acronym. Combine organization, type, category, branch and interest filters.
- Sort by newest first or upcoming deadlines. Posts without deadlines appear last in deadline order.
- Choose light or dark mode. Light is the initial theme and your browser remembers your selection.

- Discover recruitment opportunities.
- Browse upcoming events and workshops.
- Explore campus announcements and student project recruitment.
- Access registration and application links.
- Automatically filter expired postings based on Indian Standard Time (IST).

### Club Head Dashboard

- Secure authentication.
- Organization-specific dashboard.
- Create and save draft postings.
- Publish, close and republish postings.
- Delete existing postings.
- Manage application deadlines.
- View expired postings and their status.

## :hammer_and_wrench: Tech Stack

| Technology | Purpose |
| --- | --- |
| Next.js 16 | Application framework and App Router |
| React 19 | User interface components |
| TypeScript | Type safety |
| CSS Modules | Component styling |
| Supabase | Backend infrastructure |
| PostgreSQL | Relational database |
| Supabase Auth | Authentication and session management |
| Row Level Security (RLS) | Database access control |
| Zod | Server-side input validation |
| Playwright | End-to-end testing |
| Node.js | Runtime and unit testing |
| ESLint | Code quality |

## :busts_in_silhouette: User Roles

| Permission | Student | Club Head | Super Admin |
| --- | :---: | :---: | :---: |
| Browse organizations | ✅ | ✅ | ✅ |
| View published postings | ✅ | ✅ | ✅ |
| Create postings | ❌ | Assigned club | Through club assignment |
| Manage postings | ❌ | Assigned club | ✅ |
| View unpublished postings | ❌ | Assigned club | ✅ |
| Assign club heads | ❌ | ❌ | ✅ |
| Revoke club-head access | ❌ | ❌ | ✅ |
| Manage organization visibility | ❌ | ❌ | ✅ |
| Access admin dashboard | ❌ | ❌ | ✅ |

Students can access the public directory and Posts page without creating an account.

## :file_folder: Project Structure

```text
CampusDB/
├── public/
│   └── assets/
├── src/
│   ├── app/
│   │   ├── actions/
│   │   ├── admin/
│   │   ├── dashboard/
│   │   ├── login/
│   │   ├── organizations/
│   │   ├── portal/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   ├── data/
│   ├── lib/
│   │   ├── supabase/
│   │   ├── deadlines.ts
│   │   ├── filters.ts
│   │   └── organizations.ts
│   ├── types/
│   └── proxy.ts
├── supabase/
│   ├── migrations/
│   ├── seed/
│   └── tests/
├── maintenance/
│   ├── data/
│   └── scripts/
├── tests/
├── .env.example
├── package.json
├── playwright.config.ts
├── playwright.auth.config.ts
└── README.md
```

## :rocket: Getting Started

### Prerequisites

- Node.js 24
- npm
- Git
- Supabase project

For Windows and an existing database, start with [START-HERE.md](START-HERE.md).

### 1. Install dependencies

Run this command in the folder containing `package.json`.

```bash
npm ci
```

### 2. Configure environment variables

Create a `.env.local` file in the project root using `.env.example` as a template.

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_publishable_key
```

Both environment variables are required.

Use a Supabase publishable key or legacy anonymous key. Never expose service role keys, database passwords or other privileged credentials through public environment variables.

### 3. Configure the database

If banner storage from main is already configured, apply only `20261226000002_posting_tags.sql` in the Supabase SQL Editor. See [the Windows setup guide](START-HERE.md) for details.

For a new Supabase project, execute the SQL migrations from `supabase/migrations/` in ascending filename order.

| Migration | Purpose |
| --- | --- |
| `20261023000001_initial_schema.sql` | Initial organization database |
| `20261023000003_add_publication_status.sql` | Organization publication status |
| `20261023000004_schema_enhancements.sql` | Research metadata and security policies |
| `20261023000005_classification_dimensions.sql` | Additional organization classifications |
| `20261224000001_auth_roles_and_postings.sql` | Authentication, roles, memberships and postings |
| `20261224000002_portal_post_visibility.sql` | Public posting visibility rules |
| `20261225000001_posting_pagination_indexes.sql` | Posting pagination indexes |
| `20261225000002_posting_write_guards.sql` | Posting revisions and duplicate submission checks |
| `20261226000001_posting_banners.sql` | Post image storage and permissions |
| `20261226000002_posting_tags.sql` | Optional branch and interest lists |


### 4. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## :loudspeaker: Posting Management

### Supported Posting Types

- Recruitment
- Event
- Workshop
- Announcement

Choose a type when creating a post. Older project openings display as Recruitment. Branch and interest tags are optional and support multiple selections.

### Posting Lifecycle

| Status | Behaviour |
| --- | --- |
| Draft | Visible to authorized management users |
| Published | Visible on the Posts page when eligible |
| Closed | Hidden from the Posts page |
| Expired | Hidden from the Posts page and marked as expired on the dashboard |

The dashboard calculates expired status from the deadline.

### Validation Rules

| Field | Validation |
| --- | --- |
| Title | 3–140 characters |
| Summary | 10–400 characters |
| Location | Maximum 120 characters |
| Registration URL | Valid URL or empty |
| Deadline | Today, a future date or empty |

Deadlines remain valid until the end of the selected day in Indian Standard Time (IST).

A post appears on the Posts page when all three conditions hold.

- The posting is published.
- Its organization is published.
- Its deadline has not passed, or no deadline is specified.


## :raised_hands: Attribution

Campus photograph sourced from [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:MIT_Manipal_Campus.jpg), licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## :construction: Project Status
Under Active Development

---

**Find your people, pursue your passion — discover clubs, student projects, events and recruitment opportunities at MIT Manipal, all in one place with CampusDB.**
