-- Add certification columns to shops table
ALTER TABLE shops 
ADD COLUMN IF NOT EXISTS is_certified BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS certified_at DATETIME NULL;

-- Create index on is_certified for faster queries
CREATE INDEX IF NOT EXISTS idx_shops_is_certified ON shops(is_certified);

