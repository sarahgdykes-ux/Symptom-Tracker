# Symptom Tracker

A comprehensive web application for tracking symptoms, identifying patterns, and preparing for doctor visits. Built with Next.js, TypeScript, Supabase, and modern React patterns.

## 🎮 Demo Mode

**New Feature!** You can now try the application in Demo Mode without any setup:

- **No account required** - Just click "Start Demo Mode" on the landing page
- **Works offline** - Data is stored locally in your browser
- **Full feature access** - Test all features including sample data
- **Privacy focused** - Your data stays on your device
- **Perfect for testing** - Experience the full application before committing

**To use Demo Mode:**
1. Open the application
2. Click "Start Demo Mode" on the landing page
3. Enter any email (this is just for demo purposes)
4. Start logging symptoms or load sample data

**To exit Demo Mode:**
- Click "Exit Demo" in the navigation bar
- Or "Sign Out" to return to the landing page

## Features

- **Symptom Logging**: Easy-to-use form for recording symptoms with severity, notes, medications, and contextual factors
- **Symptom History**: Searchable, filterable, and sortable symptom records
- **Data Visualization**: Interactive charts showing symptom frequency, severity trends, and time-based patterns
- **AI Pattern Insights**: Intelligent analysis of symptom patterns based on your actual data
- **Doctor Visit Prep**: Generate comprehensive summaries to share with healthcare professionals
- **CSV Import/Export**: Backup and restore your symptom data
- **Authentication**: Secure user authentication with Supabase
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile devices
- **Privacy First**: Row-level security ensures users can only access their own data

## Tech Stack

- **Frontend**: Next.js 14 (App Router), TypeScript, React
- **Styling**: Tailwind CSS, shadcn/ui components
- **Backend**: Supabase (PostgreSQL, Authentication, Row Level Security)
- **Charts**: Recharts for data visualization
- **Forms**: React Hook Form with Zod validation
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

#### AI Patterns
- AI-powered pattern detection
- Identifies correlations in your data
- Provides actionable insights
- Grounded in your actual data (no hallucinations)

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
│   ├── api/              # API routes
│   ├── auth/             # Authentication pages
│   ├── add/              # Add symptom page
│   ├── history/          # Symptom history page
│   ├── insights/         # Data visualization page
│   ├── patterns/         # AI pattern insights page
│   ├── doctor-prep/      # Doctor visit preparation page
│   ├── edit/[id]/        # Edit symptom page
│   ├── layout.tsx        # Root layout
│   └── page.tsx          # Dashboard page
├── components/
│   ├── ui/               # shadcn/ui components
│   └── Navigation.tsx    # Main navigation component
├── contexts/
│   └── AuthContext.tsx   # Authentication context
├── lib/
│   ├── supabase.ts       # Supabase client
│   ├── csvUtils.ts       # CSV import/export utilities
│   ├── sampleData.ts     # Sample data generator
│   └── utils.ts          # Utility functions
└── types/
    └── symptom.ts        # TypeScript types
```

## Security Features

- **Row Level Security**: Database-level security ensures users can only access their own data
- **Authentication**: Secure authentication via Supabase Auth
- **Input Validation**: Zod schemas validate all form inputs
- **API Security**: Server-side API routes for sensitive operations
- **No API Keys in Client**: All sensitive keys are server-side only

## Medical Disclaimer

This application is designed to help users track symptoms and identify patterns. It does not provide medical advice, diagnosis, or treatment. Always consult with qualified healthcare professionals for medical concerns. The AI insights and pattern analysis are based on self-reported data and should be used to facilitate discussions with healthcare providers, not as a substitute for professional medical advice.

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint

### Adding New Features

The project uses a modular component structure. To add new features:

1. Create new pages in `src/app/`
2. Add reusable components in `src/components/`
3. Update types in `src/types/`
4. Add API routes in `src/app/api/` if needed

## Testing

The application includes comprehensive error handling and validation. Test coverage includes:

- Authentication flows (sign up, login, logout)
- Symptom CRUD operations
- Data visualization with various data states
- CSV import/export functionality
- Responsive design across devices
- Error states and loading states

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