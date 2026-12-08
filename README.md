# DreamBook — Mini Social Media App (HTML/CSS/JS + Express.js + SQLite)

## Quick Start
1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the Express + SQLite server:
   ```bash
   npm start
   ```
3. Open `http://localhost:3000` in your browser.

## Database Tables (`schema.sql`)
- `users` — Profiles, handles, bios, roles, locations
- `posts` — User posts with optional hashtags and image attachments
- `comments` — Threaded comments linked to `posts` and `users`
- `likes` — Composite-key `(post_id, user_id)` like records
- `followers` — Composite-key `(follower_id, following_id)` follow graph

## REST API Endpoints
- `GET /api/users` & `PATCH /api/users/:id`
- `GET /api/posts`, `POST /api/posts`, `DELETE /api/posts/:id`
- `GET /api/posts/:id/comments` & `POST /api/posts/:id/comments`
- `POST /api/posts/:id/like`
- `POST /api/users/:id/follow`
