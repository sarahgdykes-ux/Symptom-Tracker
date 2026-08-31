# Symptom Tracker Setup Guide

## Environment Variables

Create a `.env.local` file in the root directory with the following variables:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# OpenAI API Key (for AI pattern insights)
OPENAI_API_KEY=your_openai_api_key
```

## Supabase Setup

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to Settings > API to get your URL and anon key
3. Run the SQL setup script in the Supabase SQL Editor to create the database schema

## Database Schema

Run this SQL in your Supabase SQL Editor:

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create symptoms table
CREATE TABLE IF NOT EXISTS symptoms (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  date DATE NOT NULL,
  symptom TEXT NOT NULL,
  severity INTEGER CHECK (severity >= 1 AND severity <= 5) NOT NULL,
  notes TEXT,
  medication TEXT,
  dosage TEXT,
  time_of_day TEXT,
  sleep_hours DECIMAL(3,1),
  mood TEXT,
  weather TEXT,
  location TEXT,
  meals TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_symptoms_user_id ON symptoms(user_id);
CREATE INDEX IF NOT EXISTS idx_symptoms_date ON symptoms(date);
CREATE INDEX IF NOT EXISTS idx_symptoms_symptom ON symptoms(symptom);

-- Enable Row Level Security
ALTER TABLE symptoms ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own symptoms"
  ON symptoms FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own symptoms"
  ON symptoms FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own symptoms"
  ON symptoms FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own symptoms"
  ON symptoms FOR DELETE
  USING (auth.uid() = user_id);

-- Function to handle updated_at
CREATE OR REPLACE FUNCTION handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update updated_at
CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON symptoms
  FOR EACH ROW
  EXECUTE FUNCTION handle_updated_at();
```

## OpenAI Setup

1. Get an API key from [platform.openai.com](https://platform.openai.com)
2. Add it to your `.env.local` file as `OPENAI_API_KEY`

## Running the Application

```bash
npm run dev
```

The application will be available at `http://localhost:3000`