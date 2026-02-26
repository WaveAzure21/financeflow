# 🚀 Quick Start Guide - Get Running in 10 Minutes

## Step 1: Extract and Install (2 minutes)

```bash
# Extract the zip file
unzip financial-budgeting-app.zip
cd financial-budgeting-app

# Install dependencies
npm install
```

## Step 2: Set Up Supabase (5 minutes)

### 2.1 Create Project
1. Go to [supabase.com](https://supabase.com)
2. Click "New Project"
3. Choose organization and fill in:
   - Name: `financial-app` (or anything you like)
   - Database Password: (generate strong password)
   - Region: (choose closest to you)
4. Click "Create new project"
5. Wait ~2 minutes for setup

### 2.2 Get Your Credentials
1. In your Supabase project, click **Settings** (bottom left)
2. Click **API**
3. Copy two things:
   - **Project URL** (looks like: `https://xxxxx.supabase.co`)
   - **anon public** key (under "Project API keys")

### 2.3 Run Database Migrations
1. In Supabase, click **SQL Editor** (left sidebar)
2. Click **New Query**
3. Copy the entire contents of `supabase/migrations/001_initial_schema.sql`
4. Paste into the query editor
5. Click **RUN** (bottom right)
6. Should see "Success" message
7. Click **New Query** again
8. Copy the entire contents of `supabase/migrations/002_rls_policies.sql`
9. Paste and **RUN**

✅ Your database is ready!

## Step 3: Configure Environment (1 minute)

```bash
# Copy the example file
cp .env.local.example .env.local

# Edit .env.local (use any text editor)
nano .env.local
# or
code .env.local
```

Replace these values:
```env
NEXT_PUBLIC_SUPABASE_URL=your_project_url_here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
```

Save and close the file.

## Step 4: Start the App (1 minute)

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Step 5: Create Your Account (1 minute)

1. Click **"Get Started"** or **"Sign up"**
2. Enter your email and password
3. Click **"Create account"**
4. You'll be automatically logged in!

---

## 🎉 You're Done! 

### What to Do Next:

1. **Add some transactions:**
   - Go to "Transactions" page
   - Click "Add Transaction"
   - Add a few income and expense entries

2. **Set budgets:**
   - Go to "Budgets" page
   - Click "Add Budget"
   - Set monthly limits for different categories

3. **View your dashboard:**
   - Go back to "Dashboard"
   - See your financial summary and charts

### Want Sample Data?

If you want to see the app with pre-filled data:

1. Get your user ID:
   ```sql
   -- In Supabase SQL Editor
   SELECT id FROM auth.users WHERE email = 'your@email.com';
   ```

2. Copy your user ID

3. Open `supabase/seed.sql`

4. Replace `YOUR_USER_ID_HERE` with your actual ID

5. Run the seed file in SQL Editor

6. Refresh your dashboard - you'll see 6 months of data!

---

## 🚢 Deploy to Production

When ready to deploy:

```bash
# Push to GitHub
git init
git add .
git commit -m "Initial commit"
git remote add origin your-repo-url
git push -u origin main
```

Then:
1. Go to [vercel.com](https://vercel.com)
2. Import your GitHub repository
3. Add environment variables (same as .env.local)
4. Click Deploy

Your app will be live at `https://your-app.vercel.app`

---

## 🆘 Troubleshooting

### Can't connect to Supabase
- Check that your `.env.local` values are correct
- Make sure there are no extra spaces or quotes
- Restart the dev server: Stop (Ctrl+C) and run `npm run dev` again

### Can't log in
- Make sure you ran both SQL migration files
- Check that RLS policies were created (in Database > Policies)

### Transactions not showing
- Make sure you're logged in with the same account
- Check that the date is in the current month

### Charts empty
- Add at least 2-3 months of transaction data
- Make sure transactions have different dates

---

## 📞 Need Help?

Check these files for more details:
- `README.md` - Overview and features
- `SETUP_GUIDE.md` - Detailed setup instructions
- `ARCHITECTURE.md` - How everything works

---

**You got this! 🎯**
