# Financial Budgeting & Forecasting App - Complete Setup Guide

A production-ready, portfolio-quality financial management application built with Next.js, TypeScript, Supabase, and TailwindCSS.

## 🎯 Project Overview

This application demonstrates:
- **Clean Architecture**: Separation of concerns with organized folder structure
- **Relational Database Design**: PostgreSQL with foreign keys and triggers
- **Row Level Security**: User data isolation at the database level
- **Financial Forecasting**: Moving average and linear regression algorithms
- **Data Visualization**: Professional charts with Recharts
- **Type Safety**: Comprehensive TypeScript types
- **Modern UI/UX**: Professional fintech-inspired design

## 📋 Prerequisites

- Node.js 18+ and npm
- A Supabase account (free tier works)
- Git (for version control)
- VS Code or similar IDE (recommended)

## 🚀 Quick Start (5 steps)

### 1. Clone and Install

```bash
# Clone the repository
git clone <your-repo-url>
cd financial-budgeting-app

# Install dependencies
npm install
```

### 2. Set Up Supabase

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Wait for the project to be ready (~2 minutes)
3. Go to **Project Settings** > **API**
4. Copy your project URL and anon key

### 3. Configure Environment Variables

```bash
# Copy the example file
cp .env.local.example .env.local

# Edit .env.local and add your Supabase credentials
NEXT_PUBLIC_SUPABASE_URL=your_project_url_here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
```

### 4. Run Database Migrations

In your Supabase project dashboard:

1. Go to **SQL Editor**
2. Click **New Query**
3. Copy and paste the contents of `001_initial_schema.sql`
4. Click **Run**
5. Repeat for `002_rls_policies.sql`

**Verify**: You should see tables in the **Database** > **Tables** section.

### 5. Start Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📁 Project Structure Explained

```
├── app/
│   ├── (auth)/              # Authentication pages (login, register)
│   ├── (dashboard)/         # Protected dashboard pages
│   │   ├── dashboard/       # Main overview
│   │   ├── transactions/    # Transaction management
│   │   └── budget/          # Budget tracking
│   └── page.tsx             # Landing page
│
├── components/
│   ├── ui/                  # Reusable UI components
│   ├── charts/              # Recharts visualizations
│   ├── dashboard/           # Dashboard-specific components
│   ├── transactions/        # Transaction components
│   └── budget/              # Budget components
│
├── lib/
│   ├── supabase/            # Database client setup
│   ├── types/               # TypeScript type definitions
│   ├── utils/               # Utility functions
│   ├── services/            # Business logic services
│   └── forecast.ts          # Forecasting algorithms
│
└── supabase/
    └── migrations/          # Database schema and RLS policies
```

## 🗄️ Database Schema

### Tables

1. **transactions**: All financial transactions
   - Columns: id, user_id, type, category, amount, date, description
   - Indexes: user_id, date, category
   - Triggers: Auto-updates monthly_summaries

2. **budgets**: Monthly spending limits per category
   - Columns: id, user_id, category, monthly_limit
   - Unique constraint: (user_id, category)

3. **monthly_summaries**: Pre-calculated statistics
   - Columns: id, user_id, year, month, totals
   - Auto-updated by triggers

4. **user_preferences**: User settings
   - Columns: id, user_id, currency, theme, categories

### Row Level Security (RLS)

Every table has RLS enabled with policies ensuring:
- Users can only SELECT their own data (WHERE user_id = auth.uid())
- Users can only INSERT/UPDATE/DELETE their own data
- No user can access another user's financial information

## 📊 Forecasting Algorithms

Located in `lib/forecast.ts`:

### 1. Moving Average Forecast
```typescript
movingAverageForecast(data, periods, window)
```
- Uses simple moving average of last N months
- Good for stable, consistent savings patterns
- Returns predictions with confidence intervals

### 2. Linear Regression Forecast
```typescript
linearRegressionForecast(data, periods)
```
- Fits trend line using least squares method
- Calculates R² for accuracy measurement
- Better for trending data (increasing/decreasing)

### 3. Auto Forecast
```typescript
autoForecast(data, periods)
```
- Automatically selects best method
- Uses regression if R² > 0.5, otherwise moving average
- Recommended for production use

## 🎨 Design Philosophy

The UI follows a **professional fintech aesthetic**:

- **Minimal & Clean**: No unnecessary decorations
- **Refined Typography**: System fonts for performance
- **Subtle Shadows**: Depth without distraction
- **Smart Color Usage**: 
  - Emerald for income/positive
  - Rose for expenses/alerts
  - Blue for savings/primary actions
- **Responsive**: Mobile-first approach
- **Professional**: Corporate, mature design language

## 🧪 Testing the Application

### Create Test Data

1. Register a new account
2. Add some sample transactions:
   - Income: Salary ($5,000)
   - Expenses: Food ($400), Housing ($1,200), Entertainment ($200)
3. Set budgets for each category
4. Add transactions over multiple months to see trends

### Test Forecasting

1. Add at least 3 months of transaction data
2. Navigate to Dashboard
3. View the "6-Month Savings Trend" chart
4. The dashed line shows the forecast

## 🚢 Deployment to Vercel

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin <your-github-repo>
git push -u origin main
```

### 2. Deploy to Vercel

1. Go to [vercel.com](https://vercel.com) and sign in
2. Click **New Project**
3. Import your GitHub repository
4. Add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
5. Click **Deploy**

Your app will be live at: `https://your-app.vercel.app`

## 🔐 Security Best Practices

✅ **Already Implemented:**
- Row Level Security on all tables
- Supabase Auth for user management
- Environment variables for secrets
- Input validation on forms
- Prepared statements (Supabase handles this)

⚠️ **For Production:**
- Enable email verification in Supabase Auth settings
- Set up custom email templates
- Configure password reset flow
- Add rate limiting (Vercel automatically provides some)
- Enable HTTPS (Vercel does this automatically)

## 📈 Performance Optimization

**Current Optimizations:**
- Server-side rendering with Next.js App Router
- Database indexes on frequently queried columns
- Materialized monthly summaries via triggers
- Client-side caching of user data
- Optimized images and fonts

**Future Enhancements:**
- Implement SWR or React Query for data fetching
- Add pagination for transaction lists
- Lazy load charts on dashboard
- Add service worker for offline support

## 🐛 Common Issues & Solutions

### Issue: Can't connect to Supabase
**Solution**: Check your environment variables and ensure they're correctly set in `.env.local`

### Issue: RLS prevents data access
**Solution**: Ensure you're logged in and your policies match the schema

### Issue: Transactions not appearing
**Solution**: Check that the date is in the current month, or adjust filters

### Issue: Forecast not showing
**Solution**: Add at least 2-3 months of transaction data

### Issue: Build fails on Vercel
**Solution**: Ensure all environment variables are set in Vercel project settings

## 📚 Learning Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Supabase Documentation](https://supabase.com/docs)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Recharts Documentation](https://recharts.org/)
- [TailwindCSS Documentation](https://tailwindcss.com/docs)

## 🎓 Portfolio Presentation Tips

When showcasing this project:

1. **Highlight Architecture**: Show the clean folder structure and separation of concerns
2. **Demonstrate Security**: Explain RLS and how it protects user data
3. **Discuss Algorithms**: Walk through the forecasting logic
4. **Show Database Design**: Display the schema diagram with relationships
5. **Performance**: Mention indexes, triggers, and optimization strategies
6. **Type Safety**: Highlight comprehensive TypeScript usage
7. **UI/UX**: Discuss the design decisions and user experience flow

## 📝 License

This project is open source and available under the MIT License.

## 🤝 Contributing

This is a portfolio project, but feedback and suggestions are welcome!

---

**Built with ❤️ for learning and portfolio purposes**
