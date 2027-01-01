-- Migration 001: Add unique usernames
-- Release: ShredTracker v1.1
-- Preserve existing user accounts and records.

ALTER TABLE `User`
ADD COLUMN `username` VARCHAR(30)
CHARACTER SET ascii
COLLATE ascii_general_ci
DEFAULT NULL
AFTER `name`,
ADD CONSTRAINT `uq_user_username`
UNIQUE (`username`);