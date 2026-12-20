ALTER TABLE "otp_challenges"
  ADD CONSTRAINT "otp_challenges_attempts_nonnegative" CHECK ("attempts" >= 0);

ALTER TABLE "contests"
  ADD CONSTRAINT "contests_valid_time_window" CHECK ("locks_at" > "opens_at"),
  ADD CONSTRAINT "contests_positive_scoring_version" CHECK ("scoring_version" > 0);

ALTER TABLE "predictions"
  ADD CONSTRAINT "predictions_positive_version" CHECK ("version" > 0);

ALTER TABLE "point_ledger_entries"
  ADD CONSTRAINT "point_ledger_positive_scoring_version" CHECK ("scoring_version" > 0);

ALTER TABLE "ad_campaigns"
  ADD CONSTRAINT "ad_campaigns_valid_time_window" CHECK ("ends_at" > "starts_at"),
  ADD CONSTRAINT "ad_campaigns_nonnegative_rates" CHECK ("cpm_paise" >= 0 AND "cpc_paise" >= 0);

CREATE FUNCTION "reject_append_only_mutation"() RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION '% is append-only; use a compensating entry instead', TG_TABLE_NAME;
END;
$$;

CREATE TRIGGER "point_ledger_entries_append_only"
  BEFORE UPDATE OR DELETE ON "point_ledger_entries"
  FOR EACH ROW EXECUTE FUNCTION "reject_append_only_mutation"();

CREATE TRIGGER "admin_audit_logs_append_only"
  BEFORE UPDATE OR DELETE ON "admin_audit_logs"
  FOR EACH ROW EXECUTE FUNCTION "reject_append_only_mutation"();
