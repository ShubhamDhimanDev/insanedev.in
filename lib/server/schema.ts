/**
 * MySQL / MariaDB schema. Plain statements, no imports, so both the app
 * (lib/server/db.ts) and `npm run db:migrate` can use it. Every statement is
 * safe to run again (IF NOT EXISTS).
 */
export const SCHEMA: string[] = [
  `CREATE TABLE IF NOT EXISTS schema_migrations (
    id VARCHAR(80) NOT NULL PRIMARY KEY,
    applied_at DATETIME(3) NOT NULL
  ) DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS posts (
    id CHAR(36) NOT NULL PRIMARY KEY,
    slug VARCHAR(80) NOT NULL,
    status VARCHAR(12) NOT NULL DEFAULT 'draft',
    title VARCHAR(200) NOT NULL,
    excerpt VARCHAR(400) NOT NULL DEFAULT '',
    content MEDIUMTEXT NOT NULL,
    meta JSON NOT NULL,
    published_at DATETIME(3) NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    UNIQUE KEY posts_slug (slug),
    KEY posts_status_pub (status, published_at)
  ) DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS leads (
    id CHAR(36) NOT NULL PRIMARY KEY,
    received_at DATETIME(3) NOT NULL,
    source VARCHAR(12) NOT NULL DEFAULT 'form',
    name VARCHAR(100) NOT NULL,
    email VARCHAR(200) NOT NULL,
    types JSON NOT NULL,
    goal TEXT NOT NULL,
    budget VARCHAR(100) NULL,
    start_when VARCHAR(100) NULL,
    link VARCHAR(300) NULL,
    utm JSON NULL,
    status VARCHAR(12) NOT NULL DEFAULT 'new',
    follow_up_at DATE NULL,
    updated_at DATETIME(3) NOT NULL,
    KEY leads_status (status),
    KEY leads_received (received_at),
    KEY leads_email (email)
  ) DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS lead_notes (
    id CHAR(36) NOT NULL PRIMARY KEY,
    lead_id CHAR(36) NOT NULL,
    at DATETIME(3) NOT NULL,
    kind VARCHAR(10) NOT NULL DEFAULT 'note',
    text TEXT NOT NULL,
    KEY lead_notes_lead (lead_id, at),
    CONSTRAINT lead_notes_lead_fk FOREIGN KEY (lead_id) REFERENCES leads (id) ON DELETE CASCADE
  ) DEFAULT CHARSET=utf8mb4`,

  // One row per section ("seo", "aeo", "booking"), and one row "smtp" (kept apart from the public sections).
  `CREATE TABLE IF NOT EXISTS settings (
    name VARCHAR(20) NOT NULL PRIMARY KEY,
    value JSON NOT NULL,
    updated_at DATETIME(3) NOT NULL
  ) DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS sent_mail (
    id CHAR(36) NOT NULL PRIMARY KEY,
    at DATETIME(3) NOT NULL,
    recipients JSON NOT NULL,
    cc JSON NULL,
    subject VARCHAR(200) NOT NULL,
    body MEDIUMTEXT NOT NULL,
    status VARCHAR(10) NOT NULL,
    error VARCHAR(400) NULL,
    lead_id CHAR(36) NULL,
    via VARCHAR(8) NOT NULL,
    KEY sent_mail_at (at)
  ) DEFAULT CHARSET=utf8mb4`,

  // Images for blog posts. data and thumb are emptied once the files are safely on disk (lib/server/image-files.ts).
  // "data" is the display copy (resized, WebP); "thumb" is a small copy for the admin grid and for Claude.
  `CREATE TABLE IF NOT EXISTS media (
    id CHAR(36) NOT NULL PRIMARY KEY,
    filename VARCHAR(200) NOT NULL,
    mime VARCHAR(40) NOT NULL,
    bytes INT NOT NULL,
    width INT NOT NULL DEFAULT 0,
    height INT NOT NULL DEFAULT 0,
    alt VARCHAR(200) NOT NULL DEFAULT '',
    note VARCHAR(400) NOT NULL DEFAULT '',
    data MEDIUMBLOB NOT NULL,
    thumb MEDIUMBLOB NULL,
    created_at DATETIME(3) NOT NULL,
    KEY media_created (created_at)
  ) DEFAULT CHARSET=utf8mb4`,

  // Emails written by Claude that wait for your approval before they are sent.
  `CREATE TABLE IF NOT EXISTS mail_queue (
    id CHAR(36) NOT NULL PRIMARY KEY,
    created_at DATETIME(3) NOT NULL,
    kind VARCHAR(10) NOT NULL,
    recipients JSON NOT NULL,
    subject VARCHAR(200) NOT NULL,
    body MEDIUMTEXT NOT NULL,
    lead_id CHAR(36) NULL,
    in_reply_to VARCHAR(500) NULL,
    refs TEXT NULL,
    status VARCHAR(10) NOT NULL DEFAULT 'pending',
    decided_at DATETIME(3) NULL,
    error VARCHAR(400) NULL,
    KEY mail_queue_status (status, created_at)
  ) DEFAULT CHARSET=utf8mb4`,

  // Which queued emails Claude showed the owner before asking to send them (see reviewOutreach in mailqueue.ts).
  `CREATE TABLE IF NOT EXISTS send_reviews (
    id CHAR(36) NOT NULL PRIMARY KEY,
    created_at DATETIME(3) NOT NULL,
    email_ids JSON NOT NULL
  ) DEFAULT CHARSET=utf8mb4`,

  // Addresses we must never email again (they asked to stop, bounced, or you added them).
  `CREATE TABLE IF NOT EXISTS suppressed (
    email VARCHAR(200) NOT NULL PRIMARY KEY,
    reason VARCHAR(200) NOT NULL DEFAULT '',
    created_at DATETIME(3) NOT NULL
  ) DEFAULT CHARSET=utf8mb4`,

  // OAuth 2.1 for MCP clients such as claude.ai (see lib/server/oauth.ts). Secrets are stored only as SHA-256 hashes.
  `CREATE TABLE IF NOT EXISTS oauth_clients (
    id CHAR(36) NOT NULL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    redirect_uris JSON NOT NULL,
    created_at DATETIME(3) NOT NULL
  ) DEFAULT CHARSET=utf8mb4`,

  // One row per authorization code. "family_id" ties the code to the tokens it produced, so reusing a code revokes them.
  `CREATE TABLE IF NOT EXISTS oauth_codes (
    hash CHAR(64) NOT NULL PRIMARY KEY,
    client_id CHAR(36) NOT NULL,
    family_id CHAR(36) NOT NULL,
    redirect_uri VARCHAR(500) NOT NULL,
    challenge VARCHAR(128) NOT NULL,
    created_at DATETIME(3) NOT NULL,
    expires_at DATETIME(3) NOT NULL,
    used_at DATETIME(3) NULL,
    KEY oauth_codes_expires (expires_at)
  ) DEFAULT CHARSET=utf8mb4`,

  // Access and refresh tokens. Refresh tokens rotate; a family is everything issued from one approval.
  `CREATE TABLE IF NOT EXISTS oauth_tokens (
    id CHAR(36) NOT NULL PRIMARY KEY,
    hash CHAR(64) NOT NULL,
    kind VARCHAR(8) NOT NULL,
    client_id CHAR(36) NOT NULL,
    family_id CHAR(36) NOT NULL,
    created_at DATETIME(3) NOT NULL,
    expires_at DATETIME(3) NOT NULL,
    used_at DATETIME(3) NULL,
    revoked_at DATETIME(3) NULL,
    last_used_at DATETIME(3) NULL,
    UNIQUE KEY oauth_tokens_hash (hash),
    KEY oauth_tokens_family (family_id),
    KEY oauth_tokens_expires (expires_at)
  ) DEFAULT CHARSET=utf8mb4`,

  `CREATE TABLE IF NOT EXISTS mcp_tokens (
    id CHAR(36) NOT NULL PRIMARY KEY,
    name VARCHAR(60) NOT NULL,
    hash CHAR(64) NOT NULL,
    created_at DATETIME(3) NOT NULL,
    last_used_at DATETIME(3) NULL,
    UNIQUE KEY mcp_tokens_hash (hash)
  ) DEFAULT CHARSET=utf8mb4`,

  // Reader comments on blog posts. One level of replies: parent_id points at a top-level comment.
  // status: pending (waiting for you), approved (public) or spam. Email is optional and never shown.
  `CREATE TABLE IF NOT EXISTS comments (
    id CHAR(36) NOT NULL PRIMARY KEY,
    post_id CHAR(36) NOT NULL,
    parent_id CHAR(36) NULL,
    created_at DATETIME(3) NOT NULL,
    name VARCHAR(80) NOT NULL,
    email VARCHAR(200) NULL,
    body TEXT NOT NULL,
    status VARCHAR(10) NOT NULL DEFAULT 'pending',
    is_admin TINYINT(1) NOT NULL DEFAULT 0,
    KEY comments_post (post_id, status, created_at),
    KEY comments_status (status, created_at),
    KEY comments_parent (parent_id),
    CONSTRAINT comments_post_fk FOREIGN KEY (post_id) REFERENCES posts (id) ON DELETE CASCADE,
    CONSTRAINT comments_parent_fk FOREIGN KEY (parent_id) REFERENCES comments (id) ON DELETE CASCADE
  ) DEFAULT CHARSET=utf8mb4`,

  // Ready-to-copy social posts (see lib/server/social.ts). Written by you or by Claude; nothing is posted automatically.
  // status: draft (ready to post) or posted (you posted it). post_id is the blog post it promotes, if any.
  `CREATE TABLE IF NOT EXISTS social_posts (
    id CHAR(36) NOT NULL PRIMARY KEY,
    platform VARCHAR(12) NOT NULL,
    kind VARCHAR(10) NOT NULL DEFAULT 'other',
    title VARCHAR(100) NOT NULL,
    body TEXT NOT NULL,
    link VARCHAR(500) NOT NULL DEFAULT '',
    post_id CHAR(36) NULL,
    status VARCHAR(8) NOT NULL DEFAULT 'draft',
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    posted_at DATETIME(3) NULL,
    KEY social_status (status, created_at),
    KEY social_platform (platform, status, created_at),
    CONSTRAINT social_post_fk FOREIGN KEY (post_id) REFERENCES posts (id) ON DELETE SET NULL
  ) DEFAULT CHARSET=utf8mb4`,

  // Prompts for images the site needs (see lib/server/image-prompts.ts). The owner makes the image and uploads it.
  // status: draft, queue (ready to be made) or uploaded (media_id points at the image). size is "1600x900".
  `CREATE TABLE IF NOT EXISTS image_prompts (
    id CHAR(36) NOT NULL PRIMARY KEY,
    title VARCHAR(120) NOT NULL,
    prompt TEXT NOT NULL,
    used_for VARCHAR(10) NOT NULL DEFAULT 'other',
    size VARCHAR(9) NOT NULL,
    alt VARCHAR(200) NOT NULL DEFAULT '',
    note VARCHAR(400) NOT NULL DEFAULT '',
    reference_text VARCHAR(1000) NOT NULL DEFAULT '',
    post_id CHAR(36) NULL,
    media_id CHAR(36) NULL,
    status VARCHAR(10) NOT NULL DEFAULT 'draft',
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    uploaded_at DATETIME(3) NULL,
    KEY image_prompts_status (status, created_at),
    CONSTRAINT image_prompts_post_fk FOREIGN KEY (post_id) REFERENCES posts (id) ON DELETE SET NULL,
    CONSTRAINT image_prompts_media_fk FOREIGN KEY (media_id) REFERENCES media (id) ON DELETE SET NULL
  ) DEFAULT CHARSET=utf8mb4`,

  // Reference pictures for an image prompt, e.g. a product's logo to give to the image generator. Kept apart
  // from the library: they belong to other people and are never shown on the site. data is always a PNG.
  `CREATE TABLE IF NOT EXISTS image_prompt_refs (
    id CHAR(36) NOT NULL PRIMARY KEY,
    prompt_id CHAR(36) NOT NULL,
    filename VARCHAR(100) NOT NULL,
    note VARCHAR(400) NOT NULL DEFAULT '',
    width INT UNSIGNED NOT NULL,
    height INT UNSIGNED NOT NULL,
    data MEDIUMBLOB NOT NULL,
    created_at DATETIME(3) NOT NULL,
    KEY image_prompt_refs_prompt (prompt_id, created_at),
    CONSTRAINT image_prompt_refs_fk FOREIGN KEY (prompt_id) REFERENCES image_prompts (id) ON DELETE CASCADE
  ) DEFAULT CHARSET=utf8mb4`,

  // The owner's private to-do list (see lib/server/tasks.ts). due_on is a calendar day in the owner's time zone.
  // status: pending, in_progress, on_hold, completed (completed_at is set) or cancelled.
  `CREATE TABLE IF NOT EXISTS tasks (
    id CHAR(36) NOT NULL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    details TEXT NOT NULL,
    status VARCHAR(12) NOT NULL DEFAULT 'pending',
    priority VARCHAR(8) NOT NULL DEFAULT 'normal',
    due_on DATE NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    completed_at DATETIME(3) NULL,
    KEY tasks_status (status, due_on)
  ) DEFAULT CHARSET=utf8mb4`,

  // First-party, cookie-free analytics (see lib/server/events.ts). vid is an anonymous hash that changes every UTC day.
  `CREATE TABLE IF NOT EXISTS events (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    ts DATETIME(3) NOT NULL,
    event VARCHAR(40) NOT NULL,
    path VARCHAR(120) NOT NULL,
    vid CHAR(16) NOT NULL,
    device VARCHAR(8) NOT NULL,
    browser VARCHAR(20) NULL,
    os VARCHAR(12) NULL,
    country CHAR(2) NULL,
    props JSON NULL,
    KEY events_ts (ts),
    KEY events_event_ts (event, ts),
    KEY events_path_ts (path, ts)
  ) DEFAULT CHARSET=utf8mb4`,

  // Daily summary of events, so the Analytics page does not count every event again on each visit (see
  // lib/server/analytics.ts). It is only a copy: empty it and it is made again from the events.
  `CREATE TABLE IF NOT EXISTS event_days (
    day DATE NOT NULL,
    metric VARCHAR(20) NOT NULL,
    k1 VARCHAR(120) NOT NULL,
    k2 VARCHAR(80) NOT NULL,
    views INT UNSIGNED NOT NULL,
    visitors INT UNSIGNED NOT NULL,
    PRIMARY KEY (day, metric, k1, k2)
  ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin`,

  // Today's random key for the anonymous visitor ids (see lib/server/events.ts). Older days are deleted.
  `CREATE TABLE IF NOT EXISTS event_salts (
    day DATE NOT NULL PRIMARY KEY,
    salt CHAR(32) NOT NULL
  ) DEFAULT CHARSET=utf8mb4`,
];

/** Tables whose rows go to the Trash first (see soft-delete.ts). deleted_at is empty while a row is in use. */
export const SOFT_DELETE_TABLES = ["posts", "comments", "leads", "media", "image_prompts", "image_prompt_refs", "social_posts", "tasks", "mail_queue", "sent_mail", "suppressed"] as const;

/**
 * Changes to tables that already exist, applied once each and in this order (lib/server/db.ts keeps the list
 * of applied ones in schema_migrations). Add new ones at the end and never edit one that has shipped.
 * Only additive changes: a deploy applies them while the previous version of the site is still running.
 */
export const MIGRATIONS: { id: string; sql: string[] }[] = [
  {
    id: "2026-12-22-soft-deletes",
    sql: [
      ...SOFT_DELETE_TABLES.map((t) => `ALTER TABLE ${t} ADD COLUMN deleted_at DATETIME(3) NULL`),
      // A post in the Trash gives its address free: live_slug is empty for it, and only live_slug must be unique.
      "ALTER TABLE posts ADD COLUMN live_slug VARCHAR(80) GENERATED ALWAYS AS (IF(deleted_at IS NULL, slug, NULL)) VIRTUAL",
      "ALTER TABLE posts ADD UNIQUE KEY posts_live_slug (live_slug)",
      "ALTER TABLE posts DROP INDEX posts_slug",
    ],
  },
  {
    id: "2026-12-22-lighter-lists",
    sql: [
      // Counted when a post is saved, so lists do not have to load every post's text. NULL = not counted yet.
      "ALTER TABLE posts ADD COLUMN words INT NULL",
      // For the daily outreach limit, which is checked before every send.
      "ALTER TABLE sent_mail ADD KEY sent_mail_via (via, status, at)",
    ],
  },
  {
    // The files move to disk (lib/server/image-files.ts); an empty column means the file is there.
    id: "2026-12-22-images-on-disk",
    sql: ["ALTER TABLE media MODIFY data MEDIUMBLOB NULL", "ALTER TABLE image_prompt_refs MODIFY data MEDIUMBLOB NULL"],
  },
];

/**
 * Columns added after a table first shipped, before MIGRATIONS existed. CREATE TABLE IF NOT EXISTS does not touch a table that
 * already exists, so lib/server/db.ts adds any of these that are missing (works on MySQL and MariaDB).
 */
export const COLUMN_ADDITIONS = [
  { table: "events", column: "browser", ddl: "VARCHAR(20) NULL" },
  { table: "events", column: "os", ddl: "VARCHAR(12) NULL" },
  { table: "events", column: "country", ddl: "CHAR(2) NULL" },
  { table: "mail_queue", column: "cc", ddl: "JSON NULL" },
  { table: "mail_queue", column: "reply_to", ddl: "VARCHAR(200) NULL" },
  // Place in the sending order (lowest first). NULL = queued before this column existed; those come first.
  { table: "mail_queue", column: "send_order", ddl: "INT NULL" },
  { table: "mail_queue", column: "archived_at", ddl: "DATETIME(3) NULL" },
  { table: "image_prompts", column: "note", ddl: "VARCHAR(400) NOT NULL DEFAULT ''" },
  { table: "image_prompts", column: "reference_text", ddl: "VARCHAR(1000) NOT NULL DEFAULT ''" },
] as const;
