# Symptom Tracker

A comprehensive web application for tracking symptoms, identifying patterns, and preparing for doctor visits. Built with Next.js, TypeScript, Supabase, and modern React patterns.

## Where your data is saved

When you open the app you choose one of two storage options:

**Keep it on this device** (no setup needed)
- No account required. Entries are saved in this browser's localStorage only
- Nothing is sent to a server: pattern insights and doctor summaries are calculated in the browser
- Entries don't appear on other devices, and clearing browser data deletes them (export a CSV to keep a copy)
- Anyone using the same browser can see the entries, so avoid shared computers
- Sample data can be loaded for testing
- **Exit** in the navigation bar asks whether to keep or delete the entries on this device

**Save to my account** (needs Supabase, see SETUP.md)
- Entries are saved in a Supabase database linked to your account
- Sign in from any device; row-level security means each account can only read its own entries
- Until Supabase is configured, this option is shown as not set up

## Features

- **Symptom Logging**: Easy-to-use form for recording symptoms with severity (1 Very mild to 5 Extreme), notes, medications, and contextual factors. Choosing Severe or Extreme shows a note about when to contact a healthcare professional or emergency services
- **Symptom History**: Searchable, filterable, and sortable symptom records
- **Data Visualization**: Interactive charts showing symptom frequency, severity trends, and time-based patterns
- **Pattern Insights**: Rule-based analysis of patterns in your logged data (no AI model is used)
- **Doctor Visit Prep**: Generate comprehensive summaries to share with healthcare professionals
- **CSV Import/Export**: Backup and restore your symptom data
- **Two storage options**: Keep entries on this device, or save them to an account (Supabase)
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile devices
- **Access control**: In account mode, row-level security ensures users can only access their own data

## Tech Stack

- **Frontend**: Next.js 16 (App Router), TypeScript, React
- **Styling**: Tailwind CSS, shadcn/ui components
- **Backend**: Supabase (PostgreSQL, Authentication, Row Level Security)
- **Charts**: Recharts for data visualization
- **CSV Processing**: PapaParse

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- A Supabase account (free tier works)

### Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd Symptom-Tracker
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:

Create a `.env.local` file in the root directory:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

4. Set up Supabase database:

Create a new project at [supabase.com](https://supabase.com), then run the following SQL in the Supabase SQL Editor:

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

-- Create indexes for faster queries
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

5. Run the development server:
```bash
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000) in your browser

## Usage

### First Time Setup

1. Sign up for a new account
2. Optionally load sample data to explore the features
3. Start logging your symptoms

### Main Features

#### Dashboard
- View recent symptoms
- See symptom statistics
- Quick access to all features

#### Log Symptom
- Record symptoms with required fields (date, symptom, severity)
- Add optional context (medication, sleep, mood, weather, etc.)
- Form validation ensures data quality

#### History
- View all symptom records
- Search by symptom name, notes, or medication
- Filter by symptom type and date
- Sort by date or severity
- Edit or delete individual records

#### Insights
- Symptom frequency charts
- Severity trends over time
- Time of day patterns
- Weekly patterns
- Statistical summaries

#### Patterns
- Rule-based pattern detection, calculated in the browser
- Points out differences in your data (for example, symptoms logged with less sleep)
- Observations only: they don't show cause and aren't a diagnosis

#### Doctor Visit Prep
- Generates comprehensive summaries
- Includes symptom overview, timeline, medications
- Context factors (sleep, mood, time patterns)
- Suggested questions for your healthcare provider
- Export as text file or copy to clipboard

#### CSV Import/Export
- Export all symptom data as CSV
- Import symptoms from CSV files
- Validates data integrity
- Handles various date formats

## Project Structure

```
src/
├── app/
│   ├── auth/             # Authentication pages
│   ├── add/              # Add symptom page
│   ├── history/          # Symptom history page
│   ├── insights/         # Data visualization page
│   ├── patterns/         # Pattern insights page
│   ├── doctor-prep/      # Doctor visit preparation page
│   ├── edit/[id]/        # Edit symptom page
│   ├── layout.tsx        # Root layout
│   └── page.tsx          # Dashboard page
├── components/
│   ├── ui/               # shadcn/ui components
│   ├── Navigation.tsx    # Main navigation component
│   ├── SymptomForm.tsx   # Form shared by Log Symptom and Edit Symptom
│   └── SevereSymptomNotice.tsx # "Get help" note for Severe/Extreme ratings
├── contexts/
│   ├── AuthContext.tsx   # Account (Supabase) authentication
│   └── DeviceStorageContext.tsx # On-device storage mode
├── hooks/
│   └── useSymptoms.ts    # Loads the signed-in user's entries
├── lib/
│   ├── supabase.ts       # Supabase client
│   ├── analysis.ts       # Pattern insights and doctor summary (runs in the browser)
│   ├── dateUtils.ts      # Local-time date helpers
│   ├── deviceStorage.ts  # On-device (localStorage) storage
│   ├── symptomInput.ts   # Validation for symptom lists
│   ├── symptomSchema.ts  # Zod rules for the symptom form
│   ├── symptomRows.ts    # Turns form data into database rows
│   ├── csvUtils.ts       # CSV import/export utilities
│   ├── sampleData.ts     # Sample data generator
│   └── utils.ts          # Utility functions
└── types/
    └── symptom.ts        # TypeScript types

tests/
├── unit/                 # Vitest tests for the logic in src/lib
└── e2e/                  # Playwright tests that click through the app
```

## Security Features

- **Row Level Security** (account mode): database rules ensure users can only access their own data
- **Authentication** (account mode): Supabase Auth
- **On-device mode**: entries stay in the browser and are never sent to a server
- **Input validation**: forms, CSV imports and the analysis code check dates, severity and sleep hours
- **Keys**: only the Supabase anon key is used in the browser; it is designed to be public and relies on row-level security

## Medical Disclaimer

This application is designed to help users track symptoms and identify patterns. It does not provide medical advice, diagnosis, or treatment. Always consult with qualified healthcare professionals for medical concerns. The pattern insights are based on self-reported data and should be used to facilitate discussions with healthcare providers, not as a substitute for professional medical advice.

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint
- `npm run typecheck` - Check TypeScript types
- `npm test` - Run the unit tests once (`npm run test:watch` re-runs them as you edit)
- `npm run test:e2e` - Run the browser tests (starts the dev server if it isn't running)

GitHub Actions runs lint, type-check, unit tests, build and browser tests on every push to `main` and on every pull request (see `.github/workflows/ci.yml`).

### Adding New Features

The project uses a modular component structure. To add new features:

1. Create new pages in `src/app/`
2. Add reusable components in `src/components/`
3. Update types in `src/types/`
4. Add unit tests in `tests/unit/` for new logic in `src/lib/`

## Testing

**Unit tests** (`tests/unit/`, Vitest) cover the logic that doesn't need a browser: local dates, CSV import and export, the symptom form rules, input checks and the pattern and doctor-summary analysis. They run in a timezone west of UTC (set in `vitest.config.mts`) so date bugs show up.

**Browser tests** (`tests/e2e/`, Playwright) click through on-device mode: logging a symptom, form errors, the severe-symptom note, editing and deleting, CSV export, and exiting with and without deleting entries. The first time, install a browser with `npx playwright install chromium`.

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import project in Vercel
3. Add environment variables
4. Deploy

### Other Platforms

The application can be deployed to any platform that supports Next.js:
- Netlify
- Railway
- AWS Amplify
- DigitalOcean App Platform

## Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is open source and available under the MIT License.

## Support

For issues, questions, or contributions, please open an issue on GitHub.

## Acknowledgments

- Built with [Next.js](https://nextjs.org/)
- UI components from [shadcn/ui](https://ui.shadcn.com/)
- Backend powered by [Supabase](https://supabase.com/)
- Charts by [Recharts](https://recharts.org/)
- Forms managed by [React Hook Form](https://react-hook-form.com/)