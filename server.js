const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Initialize SQLite database
const db = new Database(path.join(__dirname, 'dreambook.db'));
db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));

// Seed starter users if empty
const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
if (userCount === 0) {
  const insertUser = db.prepare('INSERT INTO users (id, name, handle, role, location, bio) VALUES (?, ?, ?, ?, ?, ?)');
  insertUser.run('u-1', 'Ananya Sen', 'ananya_dev', 'Full-Stack Developer', 'Kolkata, India', 'Building clean web apps with JavaScript and Express.');
  insertUser.run('u-2', 'Rohan Das', 'rohan_creates', 'Product Designer', 'Bengaluru, India', 'Design systems, paper wireframes, and calm UI.');
  insertUser.run('u-3', 'Meera Nair', 'meera_travels', 'Visual Storyteller', 'Kochi, India', 'Golden hour rooftops and quiet architecture.');
  insertUser.run('u-4', 'Kabir Verma', 'kabir_codes', 'Backend Engineer', 'Pune, India', 'Databases, REST APIs, and SQL schemas.');
}

// Users & Profiles
app.get('/api/users', (req, res) => {
  const users = db.prepare(`
    SELECT u.*,
      (SELECT COUNT(*) FROM posts p WHERE p.user_id = u.id) AS postCount,
      (SELECT COUNT(*) FROM followers f WHERE f.following_id = u.id) AS followerCount,
      (SELECT COUNT(*) FROM followers f WHERE f.follower_id = u.id) AS followingCount
    FROM users u
  `).all();
  res.json(users);
});

app.patch('/api/users/:id', (req, res) => {
  const { name, bio, location, role } = req.body || {};
  db.prepare('UPDATE users SET name = COALESCE(?, name), bio = COALESCE(?, bio), location = COALESCE(?, location), role = COALESCE(?, role) WHERE id = ?')
    .run(name, bio, location, role, req.params.id);
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!updated) return res.status(404).json({ error: 'User not found' });
  res.json(updated);
});

// Posts & Comments
app.get('/api/posts', (req, res) => {
  const posts = db.prepare(`
    SELECT p.*, u.name AS authorName, u.handle AS authorHandle,
      (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS likeCount,
      (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS commentCount
    FROM posts p
    JOIN users u ON u.id = p.user_id
    ORDER BY p.created_at DESC
  `).all();
  res.json(posts);
});

app.post('/api/posts', (req, res) => {
  const { userId, content, tags = [], imageUrl = '' } = req.body || {};
  if (!userId || !content) return res.status(400).json({ error: 'userId and content are required' });
  const id = 'p-' + Date.now();
  db.prepare('INSERT INTO posts (id, user_id, content, tags, image_url) VALUES (?, ?, ?, ?, ?)')
    .run(id, userId, content, JSON.stringify(tags), imageUrl);
  res.status(201).json(db.prepare('SELECT * FROM posts WHERE id = ?').get(id));
});

app.delete('/api/posts/:id', (req, res) => {
  db.prepare('DELETE FROM posts WHERE id = ?').run(req.params.id);
  res.json({ deleted: true });
});

app.get('/api/posts/:id/comments', (req, res) => {
  const rows = db.prepare(`
    SELECT c.*, u.name AS authorName, u.handle AS authorHandle
    FROM comments c JOIN users u ON u.id = c.user_id
    WHERE c.post_id = ? ORDER BY c.created_at ASC
  `).all(req.params.id);
  res.json(rows);
});

app.post('/api/posts/:id/comments', (req, res) => {
  const { userId, text } = req.body || {};
  if (!userId || !text) return res.status(400).json({ error: 'userId and text are required' });
  const id = 'c-' + Date.now();
  db.prepare('INSERT INTO comments (id, post_id, user_id, text) VALUES (?, ?, ?, ?)').run(id, req.params.id, userId, text);
  res.status(201).json(db.prepare('SELECT * FROM comments WHERE id = ?').get(id));
});

// Likes toggle
app.post('/api/posts/:id/like', (req, res) => {
  const { userId } = req.body || {};
  if (!userId) return res.status(400).json({ error: 'userId is required' });
  const exists = db.prepare('SELECT 1 FROM likes WHERE post_id = ? AND user_id = ?').get(req.params.id, userId);
  if (exists) {
    db.prepare('DELETE FROM likes WHERE post_id = ? AND user_id = ?').run(req.params.id, userId);
  } else {
    db.prepare('INSERT INTO likes (post_id, user_id) VALUES (?, ?)').run(req.params.id, userId);
  }
  const likeCount = db.prepare('SELECT COUNT(*) AS count FROM likes WHERE post_id = ?').get(req.params.id).count;
  res.json({ liked: !exists, likeCount });
});

// Follow / Unfollow toggle
app.post('/api/users/:id/follow', (req, res) => {
  const { followerId } = req.body || {};
  const followingId = req.params.id;
  if (!followerId || followerId === followingId) return res.status(400).json({ error: 'Valid followerId required' });
  const exists = db.prepare('SELECT 1 FROM followers WHERE follower_id = ? AND following_id = ?').get(followerId, followingId);
  if (exists) {
    db.prepare('DELETE FROM followers WHERE follower_id = ? AND following_id = ?').run(followerId, followingId);
  } else {
    db.prepare('INSERT INTO followers (follower_id, following_id) VALUES (?, ?)').run(followerId, followingId);
  }
  res.json({ following: !exists });
});

app.listen(PORT, () => {
  console.log(`DreamBook social server running at http://localhost:${PORT}`);
});
