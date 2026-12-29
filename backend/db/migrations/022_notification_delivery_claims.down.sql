BEGIN;

DROP INDEX notification_delivery_attempts_claim_idx;
UPDATE notification_delivery_attempts SET status = 'pending' WHERE status = 'processing';
ALTER TABLE notification_delivery_attempts DROP COLUMN claimed_at;
ALTER TABLE notification_delivery_attempts
    DROP CONSTRAINT notification_delivery_attempts_status_check,
    ADD CONSTRAINT notification_delivery_attempts_status_check
        CHECK (status IN ('pending', 'sent', 'failed', 'skipped'));

COMMIT;
