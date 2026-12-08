CREATE TABLE student_activity (
  user_id TEXT PRIMARY KEY NOT NULL,
  language TEXT CHECK (language IN ('en', 'fr', 'hi', 'pa')),
  interests TEXT NOT NULL DEFAULT '[]',
  stage INTEGER NOT NULL DEFAULT 0 CHECK (stage BETWEEN 0 AND 2),
  joined INTEGER NOT NULL DEFAULT 0 CHECK (joined IN (0, 1))
);