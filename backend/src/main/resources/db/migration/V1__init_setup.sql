CREATE TABLE IF NOT EXISTS system_metadata (
    meta_key VARCHAR(100) NOT NULL,
    meta_value VARCHAR(255) NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (meta_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO system_metadata (meta_key, meta_value)
VALUES ('setup_stage', 'WALKING_SKELETON_READY') AS new_row
ON DUPLICATE KEY UPDATE meta_value = new_row.meta_value;
