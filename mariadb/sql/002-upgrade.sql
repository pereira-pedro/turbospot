-- Additive migration for the original nine-table schema, also applied on fresh installs.
ALTER TABLE user
  MODIFY password varchar(255) NOT NULL,
  ADD COLUMN IF NOT EXISTS session_version int unsigned NOT NULL DEFAULT 1;
ALTER TABLE radacct
  MODIFY nasipaddress varchar(45) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS framedipv6address varchar(45) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS framedipv6prefix varchar(45) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS framedinterfaceid varchar(44) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS delegatedipv6prefix varchar(45) NOT NULL DEFAULT '';
ALTER TABLE nas MODIFY secret varchar(128) NOT NULL;
