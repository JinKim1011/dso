ALTER TABLE api_keys
ADD COLUMN name TEXT;

UPDATE api_keys
SET
  name = 'API Key ' || key_identifier
WHERE
  name IS NULL;

ALTER TABLE api_keys
ALTER COLUMN name
SET NOT NULL;

ALTER TABLE api_keys
ADD CONSTRAINT api_keys_name_length_check CHECK (char_length(name) BETWEEN 1 AND 64);

ALTER TABLE api_keys
ADD CONSTRAINT api_keys_name_format_check CHECK (name ~ '^[A-Za-z0-9 _-]+$');

CREATE UNIQUE INDEX api_keys_project_normalized_name_unique ON api_keys (project_id, lower(trim(name)));
