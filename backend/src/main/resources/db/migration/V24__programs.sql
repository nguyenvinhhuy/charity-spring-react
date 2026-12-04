-- Charity programs (4 groups, 14 seeded) that campaigns belong to, plus the publicly listed support recipients.
-- campaigns.program_id is a plain id with no foreign key: cross-feature links are by id only.

CREATE TABLE programs (
    id                BIGSERIAL PRIMARY KEY,
    slug              VARCHAR(255) NOT NULL UNIQUE,
    name              VARCHAR(255) NOT NULL,
    name_en           VARCHAR(255),
    program_group     VARCHAR(20)  NOT NULL CHECK (program_group IN ('REGULAR', 'ANNUAL', 'LONG_TERM', 'BUDDHIST')),
    icon              VARCHAR(30)  NOT NULL,
    summary           VARCHAR(500),
    summary_en        VARCHAR(500),
    description       TEXT,
    description_en    TEXT,
    schedule_note     VARCHAR(200),
    schedule_note_en  VARCHAR(200),
    thumbnail_url     VARCHAR(500),
    display_order     INTEGER      NOT NULL DEFAULT 0,
    is_active         BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_programs_group_order ON programs (program_group, display_order);

CREATE TABLE program_beneficiaries (
    id                   BIGSERIAL PRIMARY KEY,
    program_id           BIGINT       NOT NULL REFERENCES programs (id) ON DELETE CASCADE,
    campaign_id          BIGINT,
    full_name            VARCHAR(150) NOT NULL,
    area                 VARCHAR(150),
    support_description  VARCHAR(500) NOT NULL,
    amount               BIGINT       CHECK (amount >= 0),
    supported_on         DATE,
    note                 VARCHAR(500),
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at           TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_program_beneficiaries_program ON program_beneficiaries (program_id, supported_on DESC);

ALTER TABLE campaigns ADD COLUMN program_id BIGINT;
CREATE INDEX idx_campaigns_program_id ON campaigns (program_id);

INSERT INTO programs (slug, name, name_en, program_group, icon, summary, summary_en, schedule_note, schedule_note_en,
                      display_order)
VALUES
    ('hoc-bong-huong-sen', 'Học bổng Hương Sen', 'Huong Sen Scholarships', 'REGULAR', 'graduation-cap',
     'Trao học bổng giúp học sinh, sinh viên có hoàn cảnh khó khăn tiếp tục đến trường.',
     'Scholarships that keep students from disadvantaged backgrounds in school.',
     '1–2 lần/tháng', '1–2 times a month', 1),
    ('am-long-nguoi-cao-tuoi', 'Ấm lòng người cao tuổi', 'Warming Hearts of the Elderly', 'REGULAR', 'hand-heart',
     'Thăm hỏi và hỗ trợ các cụ già neo đơn, hoàn cảnh khó khăn.',
     'Visits and support for elderly people living alone or in hardship.',
     '1–2 lần/tháng', '1–2 times a month', 2),
    ('nang-luong-yeu-thuong', 'Năng lượng yêu thương', 'Energy of Love', 'REGULAR', 'soup',
     'Những bữa cơm, suất ăn nóng gửi tới người bệnh và người lao động nghèo.',
     'Warm meals for patients and low-income workers.',
     '1–2 lần/tháng', '1–2 times a month', 3),
    ('xuan-yeu-thuong-tet-an-vui', 'Xuân yêu thương – Tết an vui', 'Spring of Love – A Joyful Tet', 'ANNUAL', 'sparkles',
     'Trao quà Tết để mọi gia đình khó khăn đều có một cái Tết đủ đầy.',
     'Tet gifts so that every family in need can celebrate a full Lunar New Year.',
     'Hằng năm, dịp Tết Nguyên đán', 'Every year, around Lunar New Year', 4),
    ('quoc-te-thieu-nhi', 'Quốc tế thiếu nhi', 'International Children''s Day', 'ANNUAL', 'party-popper',
     'Mang niềm vui và những phần quà đến các em nhỏ nhân ngày 1/6.',
     'Joy and gifts for children on June 1st.',
     'Hằng năm, ngày 1/6', 'Every year, on June 1st', 5),
    ('trung-thu-yeu-thuong-trang-bien-gioi', 'Trung thu yêu thương – Trăng biên giới',
     'Loving Mid-Autumn – Moon over the Border', 'ANNUAL', 'moon',
     'Tổ chức Trung thu và tặng quà cho trẻ em vùng biên giới, vùng cao.',
     'Mid-Autumn festivals and gifts for children in border and highland areas.',
     'Hằng năm, dịp Trung thu', 'Every year, around Mid-Autumn', 6),
    ('dong-am-vung-cao', 'Đông ấm vùng cao', 'Warm Winter for the Highlands', 'ANNUAL', 'snowflake',
     'Gửi áo ấm, chăn và nhu yếu phẩm cho bà con vùng cao trước mùa rét.',
     'Warm clothes, blankets and essentials for highland communities before winter.',
     'Hằng năm, mùa đông', 'Every year, in winter', 7),
    ('nha-hanh-phuc', 'Nhà Hạnh phúc', 'Houses of Happiness', 'LONG_TERM', 'house',
     'Xây mới và sửa chữa nhà ở cho các hộ nghèo, hộ có hoàn cảnh đặc biệt.',
     'Building and repairing homes for poor and special-circumstance households.',
     'Triển khai theo từng công trình', 'Delivered project by project', 8),
    ('dien-nuoc-vung-cao', 'Điện nước vùng cao', 'Power and Water for the Highlands', 'LONG_TERM', 'zap',
     'Đưa điện và nước sạch đến các điểm trường, bản làng còn thiếu thốn.',
     'Bringing electricity and clean water to schools and villages in need.',
     'Triển khai theo từng công trình', 'Delivered project by project', 9),
    ('nha-ve-sinh-cho-em', 'Nhà vệ sinh cho em', 'Toilets for Children', 'LONG_TERM', 'droplets',
     'Xây nhà vệ sinh sạch, an toàn cho học sinh ở các điểm trường khó khăn.',
     'Clean, safe toilets for pupils at under-resourced schools.',
     'Triển khai theo từng công trình', 'Delivered project by project', 10),
    ('ho-tro-sinh-ke', 'Hỗ trợ sinh kế', 'Livelihood Support', 'LONG_TERM', 'sprout',
     'Hỗ trợ giống, vật nuôi và phương tiện để các hộ nghèo tự vươn lên.',
     'Seeds, livestock and tools that help poor households become self-reliant.',
     'Triển khai theo từng hộ', 'Delivered household by household', 11),
    ('phung-su-cac-dai-le-phat-giao', 'Phụng sự các đại lễ Phật giáo', 'Serving Major Buddhist Festivals', 'BUDDHIST',
     'flower-2',
     'Đồng hành, phục vụ Phật tử trong các đại lễ như Phật đản, Vu lan.',
     'Supporting worshippers at major festivals such as Vesak and Vu Lan.',
     'Theo lịch các đại lễ', 'Following the festival calendar', 12),
    ('khoa-tu-mua-he-mua-dong', 'Khóa tu mùa Hè – mùa Đông', 'Summer and Winter Retreats', 'BUDDHIST', 'sun',
     'Hỗ trợ tổ chức các khóa tu cho thanh thiếu niên và Phật tử.',
     'Helping organise retreats for young people and worshippers.',
     'Mỗi năm hai khóa: Hè và Đông', 'Two a year: summer and winter', 13),
    ('cung-duong-tam-bao', 'Cúng dường Tam bảo', 'Offerings to the Triple Gem', 'BUDDHIST', 'gift',
     'Tịnh tài cúng dường Tam bảo, hồi hướng công đức đến tất cả chúng sinh.',
     'Offerings to the Triple Gem, with the merit dedicated to all beings.',
     'Quanh năm', 'All year round', 14);
