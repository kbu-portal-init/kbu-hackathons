-- Singleton row only, and revealAt must be a sane timestamp.
ALTER TABLE "kickoff_config" ADD CONSTRAINT "kickoff_config_singleton_check" CHECK ("id" = 1);
ALTER TABLE "kickoff_config" ADD CONSTRAINT "kickoff_config_reveal_at_check"
  CHECK ("revealAt" > TIMESTAMPTZ '2020-01-01 00:00:00+07');
