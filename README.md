# Vistula Task Manager Extended

Extended web-based Task Manager with task categories, relational filtering, and Supabase REST API integration, deployed on GitHub Pages.

## Student Information

- **Student ID:** `79841`
- **GitHub repository:** https://github.com/vistula-team-project-79841/vistula-task-manager-extended
- **Deployed application:** https://vistula-team-project-79841.github.io/vistula-task-manager-extended/
- **Application info JSON:** https://vistula-team-project-79841.github.io/vistula-task-manager-extended/info.json
- **Statistics page:** https://vistula-team-project-79841.github.io/vistula-task-manager-extended/statistics.html
- **Supabase project:** https://supabase.com/dashboard/project/ymfkeqgejugoyseqtrwr

## Database Structure

The SQL script to create all tables, foreign keys, indexes, Row Level Security policies, and sample data is in [`database.sql`](database.sql). A separate demonstration Supabase project is used so the database from Assignment 1 remains untouched.

### `categories`

| Column | Type | Requirements |
| --- | --- | --- |
| `id` | `BIGINT` | Primary key, generated automatically |
| `name` | `TEXT` | Required (`NOT NULL`, `UNIQUE`) |

### `tasks`

| Column | Type | Requirements |
| --- | --- | --- |
| `id` | `BIGINT` | Primary key, generated automatically |
| `title` | `TEXT` | Required (`NOT NULL`) |
| `description` | `TEXT` | Optional |
| `completed` | `BOOLEAN` | Default `false` |
| `category_id` | `BIGINT` | Foreign key referencing `categories(id)` |

## Relationship Between Tasks and Categories

`categories` and `tasks` have a **one-to-many** relationship:

- One category (such as `University`, `Work`, or `Personal`) can contain multiple tasks.
- Each task references one category via the foreign key `tasks.category_id -> categories.id`.
- `ON DELETE SET NULL` ensures tasks are preserved if a category is deleted, while preventing invalid `category_id` values.
- Because the foreign key exists in PostgreSQL, Supabase PostgREST automatically supports relational embedding (`GET /tasks?select=*,categories(name)`).

Row Level Security (RLS) is enabled on both tables with `anon` demonstration policies. Only the public publishable key is stored in `config.json`; no secret keys, service role keys, or database passwords are committed.

## Example REST API Requests

Base URL: `https://ymfkeqgejugoyseqtrwr.supabase.co/rest/v1` (with `apikey: <PUBLISHABLE_KEY>` header from `config.json`).

```bash
# Retrieve all categories
GET /categories?select=*

# Create a new category
POST /categories
{"name": "Hobby"}

# Retrieve tasks with category names, open tasks first and IDs ascending within each group
GET /tasks?select=*,categories(name)&order=completed.asc,id.asc

# Retrieve tasks belonging to category 1 (e.g., University)
GET /tasks?category_id=eq.1

# Retrieve incomplete tasks
GET /tasks?completed=eq.false

# Combined filter: incomplete tasks in category 1
GET /tasks?select=*,categories(name)&category_id=eq.1&completed=eq.false

# Update a task, including changing its category
PATCH /tasks?id=eq.1
{"title": "Complete Team Project assignment", "category_id": 2, "completed": true}
```

## Collaboration Pull Requests

- Contribution by partner (`79822`) in this repository (`statistics.html`): [Merged Pull Request #1](https://github.com/vistula-team-project-79841/vistula-task-manager-extended/pull/1)
- Contribution by student `79841` in partner repository (`vistula-team-project-79822/vistula-task-manager-extended`): [Merged Pull Request #1](https://github.com/vistula-team-project-79822/vistula-task-manager-extended/pull/1)

## Files

- `index.html` – responsive UI for managing categories, tasks, and combined filters
- `app.js` – Supabase REST API integration (`GET`, `POST`, `PATCH`, `DELETE`) and DOM rendering
- `config.json` – public Supabase URL and publishable key
- `info.json` – student ID, application name, and version
- `database.sql` – DDL, foreign key, RLS policies, and seed data
- `statistics.html` – dynamic task and category statistics page (contributed via partner PR)
