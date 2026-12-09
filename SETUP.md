# Symptom Tracker Setup Guide

## Quick Start - On-Device Storage

No setup needed to keep entries on this device:

1. Start the development server:
   ```bash
   npm run dev
   ```

2. Open http://localhost:3000 in your browser

3. Click "Use on this device" on the landing page

4. Start logging symptoms or load sample data

**On-device storage:**
- No account or database needed
- Entries are saved in this browser's localStorage only and never sent to a server
- Not shared across devices; clearing browser data deletes the entries
- "Exit" asks whether to keep or delete the entries on this device

## Full Setup - Account Storage (Supabase)

For persistent data storage and multi-user support, configure Supabase:

### Environment Variables

Create a `.env.local` file in the root directory with the following variables:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

**Note:** These variables are only required for account storage. Until they're set, the landing page shows "Save to my account" as not set up, and on-device storage still works.

### Supabase Setup

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to Settings > API to get your URL and anon key
3. Run the SQL setup script in the Supabase SQL Editor to create the database schema

### Database Schema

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

## Running the Application

```bash
npm run dev
```

The application will be available at `http://localhost:3000`

## Production Build

To build for production:

```bash
npm run build
npm start
```

## Storage Options

Users choose on the landing page:

### On this device
- No setup required
- Data stored in browser localStorage only; pattern insights and doctor summaries are calculated in the browser
- Single user per browser
- Data persists across browser sessions but not across devices

### Account (Supabase)
- Requires Supabase setup (above)
- Data stored in the Supabase database, protected by row-level security
- Data accessible from any device after signing in

To turn on account storage:
1. Complete the Supabase setup above
2. Add environment variables to `.env.local`
3. Restart the development server
4. "Create Account" on the landing page becomes available

## Troubleshooting

### Build fails with "supabaseUrl is required"
- Solution: Either set up the environment variables above, or use on-device storage (which doesn't require them)

### Authentication errors
- Verify your environment variables are correct
- Check that RLS policies are enabled
- Ensure you're using the correct Supabase project

### Database connection issues
- Check your Supabase project is active
- Verify the project URL and anon key are correct
- Check Supabase status page for outages

### On-device storage not working
- Ensure you're clicking "Use on this device" on the landing page
- Check that localStorage is enabled in your browser
- Try refreshing the page

## Architecture Notes

- **Frontend:** Next.js 16 with App Router, React, TypeScript
- **Styling:** Tailwind CSS v4
- **UI Components:** shadcn/ui
- **Storage:** Supabase (PostgreSQL) or browser localStorage (on-device)
- **Authentication:** Supabase Auth (account storage only)
- **Charts:** Recharts
- **CSV:** PapaParse
- **Pattern Analysis:** Local algorithms (no external AI API required)

## Data Privacy

- In Supabase mode: Data is stored in your Supabase project and protected by RLS policies
- On this device: Data is stored in your browser's localStorage only and is not sent to the server
- No data is shared with third parties
- The app does not collect analytics or tracking data
- No external AI API calls are made for pattern analysis