# Local SQLite task and audit store

Uses Node.js 22's built-in `node:sqlite`; no paid database or native npm module is required. Stores task state and audit events only. It must not be used for passwords, OAuth tokens, API keys, or device credentials.

Default database: `./data/showos-agent.sqlite`. Parent directory is created with restrictive permissions and the database file is chmod 0600 where supported. Use encrypted disk storage and OS account isolation for sensitive operational environments. This local store is separate from Academy D1 and SHOW OS Supabase.
