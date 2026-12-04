-- Financial-transparency documents (bank statements, PDFs on Cloudinary). program_id / campaign_id / post_id are
-- plain ids with no foreign key: cross-feature links are by id only, and the programs table does not exist yet.

CREATE TABLE statements (
    id               BIGSERIAL PRIMARY KEY,
    title            VARCHAR(255) NOT NULL,
    title_en         VARCHAR(255),
    period_year      INTEGER      NOT NULL,
    period_month     INTEGER      CHECK (period_month BETWEEN 1 AND 12),
    file_url         VARCHAR(500) NOT NULL,
    file_size_bytes  BIGINT       CHECK (file_size_bytes >= 0),
    original_name    VARCHAR(255),
    program_id       BIGINT,
    campaign_id      BIGINT,
    post_id          BIGINT,
    created_by       BIGINT,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_statements_period      ON statements (period_year DESC, period_month DESC);
CREATE INDEX idx_statements_campaign_id ON statements (campaign_id);
CREATE INDEX idx_statements_post_id     ON statements (post_id);
CREATE INDEX idx_statements_program_id  ON statements (program_id);

-- Moves each legacy campaigns.statement_url into the new table (the old column is kept). The period is taken from
-- the campaign's last update; the file size and original name are unknown, so they stay NULL.
INSERT INTO statements (title, title_en, period_year, period_month, file_url, campaign_id, created_by,
                        created_at, updated_at)
SELECT LEFT(c.title, 240) || ' - Sao kê',
       CASE WHEN c.title_en IS NULL OR c.title_en = '' THEN NULL ELSE LEFT(c.title_en, 240) || ' - Statement' END,
       EXTRACT(YEAR FROM c.updated_at)::INTEGER,
       EXTRACT(MONTH FROM c.updated_at)::INTEGER,
       c.statement_url,
       c.id,
       c.created_by,
       c.updated_at AT TIME ZONE 'UTC',
       c.updated_at AT TIME ZONE 'UTC'
FROM campaigns c
WHERE c.statement_url IS NOT NULL AND btrim(c.statement_url) <> '';
