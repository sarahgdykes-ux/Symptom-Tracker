# Symptom Tracker Setup Guide

## 🎮 Quick Start - Demo Mode

**NEW: Try the app immediately without any setup!**

1. Start the development server:
   ```bash
   npm run dev
   ```

2. Open http://localhost:3000 in your browser

3. Click "Start Demo Mode" on the landing page

4. Enter any email address (this is just for demo purposes)

5. Start logging symptoms or load sample data

**Demo Mode Benefits:**
- ✅ No account required
- ✅ No database setup needed
- ✅ Works offline
- ✅ Full feature access
- ✅ Privacy focused (data stays on your device)
- ✅ Perfect for testing

## Full Setup - Supabase Mode

For persistent data storage and multi-user support, configure Supabase:

### Environment Variables

Create a `.env.local` file in the root directory with the following variables:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

**Note:** These variables are only required for Supabase mode. The app works in Demo Mode without them.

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

## Switching Between Modes

The application supports two modes:

### Demo Mode (Default)
- No setup required
- Data stored in browser localStorage
- Perfect for testing and evaluation
- Single-user experience
- Data persists across browser sessions but not across devices

### Supabase Mode
- Requires Supabase setup (above)
- Data stored in cloud database
- Multi-user support with authentication
- Data accessible from any device
- Requires environment variables

To switch from Demo Mode to Supabase Mode:
1. Complete the Supabase setup above
2. Add environment variables to `.env.local`
3. Restart the development server
4. Sign up for a real account instead of using Demo Mode

## Troubleshooting

### Build fails with "supabaseUrl is required"
- Solution: Either set up the environment variables above, or use Demo Mode (which doesn't require them)

### Authentication errors
- Verify your environment variables are correct
- Check that RLS policies are enabled
- Ensure you're using the correct Supabase project

### Database connection issues
- Check your Supabase project is active
- Verify the project URL and anon key are correct
- Check Supabase status page for outages

### Demo Mode not working
- Ensure you're clicking "Start Demo Mode" on the landing page
- Check that localStorage is enabled in your browser
- Try refreshing the page

## Architecture Notes

- **Frontend:** Next.js 16 with App Router, React, TypeScript
- **Styling:** Tailwind CSS v4
- **UI Components:** shadcn/ui
- **Database:** Supabase (PostgreSQL) or localStorage (Demo Mode)
- **Authentication:** Supabase Auth or local demo auth
- **Charts:** Recharts
- **CSV:** PapaParse
- **Pattern Analysis:** Local algorithms (no external AI API required)

## Data Privacy

- In Supabase mode: Data is stored in your Supabase project and protected by RLS policies
- In Demo Mode: Data is stored in your browser's localStorage only
- No data is shared with third parties
- The app does not collect analytics or tracking data
- No external AI API calls are made for pattern analysis