-- ============================================================
-- Photo albums for posts and campaigns, plus tracking of images embedded
-- inside post HTML so the media cleanup job never deletes them.
-- ============================================================

CREATE TABLE post_images (
    id          BIGSERIAL PRIMARY KEY,
    post_id     BIGINT       NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    url         VARCHAR(500) NOT NULL,
    caption     VARCHAR(500),
    caption_en  VARCHAR(500),
    alt         VARCHAR(255),
    sort_order  INTEGER      NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_post_images_post ON post_images (post_id, sort_order);

CREATE TABLE campaign_images (
    id          BIGSERIAL PRIMARY KEY,
    campaign_id BIGINT       NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    url         VARCHAR(500) NOT NULL,
    caption     VARCHAR(500),
    caption_en  VARCHAR(500),
    alt         VARCHAR(255),
    sort_order  INTEGER      NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_campaign_images_campaign ON campaign_images (campaign_id, sort_order);

CREATE TABLE post_inline_images (
    id      BIGSERIAL PRIMARY KEY,
    post_id BIGINT       NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    url     VARCHAR(500) NOT NULL,
    UNIQUE (post_id, url)
);

-- Legacy campaigns.images[] -> campaign_images, keeping array order. The old column stays but is no longer read.
INSERT INTO campaign_images (campaign_id, url, sort_order)
SELECT c.id, u.url, (u.ord - 1)::INTEGER
FROM campaigns c
CROSS JOIN LATERAL unnest(c.images) WITH ORDINALITY AS u(url, ord)
WHERE u.url IS NOT NULL AND u.url <> '';

-- Backfill images already embedded in existing post HTML (Cloudinary-hosted <img src="..."> only).
INSERT INTO post_inline_images (post_id, url)
SELECT DISTINCT p.id, m[1]
FROM posts p
CROSS JOIN LATERAL regexp_matches(
        coalesce(p.content, '') || ' ' || coalesce(p.content_en, ''),
        '<img[^>]*?\ssrc\s*=\s*"(https://res\.cloudinary\.com/[^"]+/image/upload/[^"]+)"', 'g') AS m
WHERE length(m[1]) <= 500
ON CONFLICT (post_id, url) DO NOTHING;
