-- Migration v7 — document messages.
-- Run in the Supabase SQL editor after migrate-v6.sql.
-- Adds doc_file/doc_name so any file type (pdf, csv, zip, office…) can be sent.
-- Idempotent; until it runs the app omits the columns and docs won't persist.

alter table sg_messages add column if not exists doc_file text;
alter table sg_messages add column if not exists doc_name text;
