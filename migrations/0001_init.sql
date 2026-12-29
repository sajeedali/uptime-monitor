CREATE TABLE monitors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE checks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  monitor_id INTEGER NOT NULL REFERENCES monitors(id) ON DELETE CASCADE,
  ok INTEGER NOT NULL,
  status INTEGER,          -- HTTP status, NULL if no response arrived
  ms INTEGER NOT NULL,     -- response time
  error TEXT,
  checked_at INTEGER NOT NULL
);

CREATE INDEX checks_by_monitor ON checks (monitor_id, checked_at);

CREATE TABLE incidents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  monitor_id INTEGER NOT NULL REFERENCES monitors(id) ON DELETE CASCADE,
  started_at INTEGER NOT NULL,
  ended_at INTEGER,        -- NULL while the incident is still open
  reason TEXT NOT NULL
);

-- The database itself allows only one open incident per monitor.
CREATE UNIQUE INDEX one_open_incident ON incidents (monitor_id) WHERE ended_at IS NULL;
