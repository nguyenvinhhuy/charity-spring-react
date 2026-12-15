-- Bank transaction reference of a donation imported from a bank statement; NULL for hand-entered ones.
-- source_account is the bank account that received it. The partial unique index is per account, not per campaign,
-- so importing the same statement into a second campaign sharing that account cannot count a transaction twice.

ALTER TABLE donations ADD COLUMN external_ref  VARCHAR(255);
ALTER TABLE donations ADD COLUMN source_account VARCHAR(50);

CREATE UNIQUE INDEX uq_donations_account_external_ref
    ON donations (source_account, external_ref)
    WHERE external_ref IS NOT NULL;
