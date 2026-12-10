-- Receipt header needs the location phone (customer phone is never printed).
ALTER TABLE locations ADD COLUMN IF NOT EXISTS phone TEXT;
