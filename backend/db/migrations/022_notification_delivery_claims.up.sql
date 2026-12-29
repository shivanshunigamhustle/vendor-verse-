BEGIN;

ALTER TABLE notification_delivery_attempts
    DROP CONSTRAINT notification_delivery_attempts_status_check;

ALTER TABLE notification_delivery_attempts
    ADD CONSTRAINT notification_delivery_attempts_status_check
        CHECK (status IN ('pending', 'processing', 'sent', 'failed', 'skipped')),
    ADD COLUMN claimed_at timestamptz;

CREATE INDEX notification_delivery_attempts_claim_idx
    ON notification_delivery_attempts (claimed_at)
    WHERE status = 'processing';

COMMIT;
