# System Architecture Documentation

## 🏗️ High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         User Interface                           │
│  ┌──────────┐  ┌──────────┐  ┌───────────┐  ┌──────────┐      │
│  │ Landing  │  │  Login/  │  │ Dashboard │  │  Budget  │      │
│  │   Page   │  │ Register │  │   Page    │  │   Page   │      │
│  └──────────┘  └──────────┘  └───────────┘  └──────────┘      │
│                                                                   │
│  Next.js App Router (React Server Components + Client Components)│
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ API Calls
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Application Layer                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐         │
│  │   Services   │  │   Utilities  │  │   Forecast   │         │
│  │              │  │              │  │   Algorithms │         │
│  │ - Transaction│  │ - Currency   │  │ - Moving Avg │         │
│  │ - Budget     │  │ - Date       │  │ - Lin. Regr. │         │
│  │ - Analytics  │  │ - Validation │  │ - Auto Select│         │
│  └──────────────┘  └──────────────┘  └──────────────┘         │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ Supabase Client
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Supabase Backend                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐         │
│  │     Auth     │  │   Database   │  │  Real-time   │         │
│  │              │  │              │  │              │         │
│  │ - Login      │  │ - PostgreSQL │  │ - Subscript. │         │
│  │ - Register   │  │ - RLS        │  │ - Updates    │         │
│  │ - Sessions   │  │ - Triggers   │  │              │         │
│  └──────────────┘  └──────────────┘  └──────────────┘         │
└─────────────────────────────────────────────────────────────────┘
```

## 📊 Database Entity Relationship Diagram

```
┌─────────────────────┐
│    auth.users       │
│ (Supabase managed)  │
└──────────┬──────────┘
           │
           │ 1:N (user_id)
           │
           ├──────────────────────────────────────────────┐
           │                                              │
           ▼                                              ▼
┌─────────────────────┐                      ┌─────────────────────┐
│   transactions      │                      │      budgets        │
├─────────────────────┤                      ├─────────────────────┤
│ id (PK)            │                      │ id (PK)            │
│ user_id (FK)       │◄─────────┐          │ user_id (FK)       │
│ type               │          │          │ category           │
│ category           │          │          │ monthly_limit      │
│ amount             │          │          │ created_at         │
│ description        │          │          │ updated_at         │
│ date               │          │          └─────────────────────┘
│ created_at         │          │
│ updated_at         │          │
└─────────────────────┘          │
           │                     │
           │ Trigger             │
           │ (auto-update)       │
           ▼                     │
┌─────────────────────┐          │
│ monthly_summaries   │          │
├─────────────────────┤          │
│ id (PK)            │          │
│ user_id (FK)       │◄─────────┘
│ year               │
│ month              │
│ total_income       │
│ total_expenses     │
│ net_savings        │
│ created_at         │
│ updated_at         │
└─────────────────────┘
           │
           │ 1:1
           ▼
┌─────────────────────┐
│ user_preferences    │
├─────────────────────┤
│ id (PK)            │
│ user_id (FK)       │
│ currency           │
│ default_categories │
│ theme              │
│ created_at         │
│ updated_at         │
└─────────────────────┘
```

## 🔄 Data Flow Example: Adding a Transaction

```
1. User Interface
   ↓
   User fills form and clicks "Add Transaction"
   ↓
2. Client Component (React)
   ↓
   Validates input data
   ↓
3. Supabase Client
   ↓
   supabase.from('transactions').insert({...})
   ↓
4. Supabase Server
   ↓
   RLS Policy Check: Is user_id = auth.uid()? ✓
   ↓
5. PostgreSQL Database
   ↓
   INSERT INTO transactions (...)
   ↓
6. Database Trigger
   ↓
   update_monthly_summary_on_transaction()
   ↓
   Automatically recalculates monthly_summaries
   ↓
7. Response
   ↓
   Success: { data: transaction, error: null }
   ↓
8. Client Updates
   ↓
   Refreshes UI, shows new transaction
```

## 🔐 Row Level Security Flow

```
┌──────────────────────────────────────────────────────────────┐
│                     Incoming Request                          │
│  User requests: SELECT * FROM transactions                    │
└─────────────────────────┬────────────────────────────────────┘
                          │
                          ▼
┌──────────────────────────────────────────────────────────────┐
│              Authentication Check                             │
│  Is user logged in? Is JWT token valid?                      │
└─────────────────────────┬────────────────────────────────────┘
                          │
                   Yes ───┼─── No → Return empty result set
                          │
                          ▼
┌──────────────────────────────────────────────────────────────┐
│              RLS Policy Evaluation                            │
│  Policy: auth.uid() = user_id                                │
│  Automatically adds: WHERE user_id = 'abc-123-def'           │
└─────────────────────────┬────────────────────────────────────┘
                          │
                          ▼
┌──────────────────────────────────────────────────────────────┐
│              Database Query Execution                         │
│  SELECT * FROM transactions WHERE user_id = 'abc-123-def'    │
└─────────────────────────┬────────────────────────────────────┘
                          │
                          ▼
┌──────────────────────────────────────────────────────────────┐
│              Return Results                                   │
│  Only returns rows belonging to authenticated user            │
└──────────────────────────────────────────────────────────────┘
```

## 📈 Forecasting Pipeline

```
┌──────────────────────────────────────────────────────────────┐
│  1. Data Collection                                           │
│     └─ Fetch monthly_summaries for last N months             │
└─────────────────────────┬────────────────────────────────────┘
                          │
                          ▼
┌──────────────────────────────────────────────────────────────┐
│  2. Data Preparation                                          │
│     ├─ Sort by date (oldest to newest)                       │
│     ├─ Extract savings values                                │
│     └─ Validate minimum data requirements                    │
└─────────────────────────┬────────────────────────────────────┘
                          │
                          ▼
┌──────────────────────────────────────────────────────────────┐
│  3. Algorithm Selection (autoForecast)                        │
│     ├─ If data < 3 months → Use Moving Average              │
│     ├─ If data ≥ 3 months → Try both algorithms             │
│     └─ Select best based on R² (if > 0.5, use linear reg)   │
└─────────────────────────┬────────────────────────────────────┘
                          │
           ┌──────────────┴──────────────┐
           │                              │
           ▼                              ▼
┌───────────────────────┐      ┌───────────────────────┐
│  Moving Average       │      │  Linear Regression     │
├───────────────────────┤      ├───────────────────────┤
│ 1. Take last N values │      │ 1. Calculate slope    │
│ 2. Calculate average  │      │ 2. Calculate intercept│
│ 3. Use as prediction  │      │ 3. Extrapolate trend  │
│ 4. Add ±20% confidence│      │ 4. Calculate R²       │
└───────────┬───────────┘      └───────────┬───────────┘
            │                              │
            └──────────────┬───────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────────┐
│  4. Generate Forecast                                         │
│     ├─ Create future data points (next 3-6 months)           │
│     ├─ Calculate predicted values                            │
│     ├─ Add confidence intervals                              │
│     └─ Format for chart display                              │
└─────────────────────────┬────────────────────────────────────┘
                          │
                          ▼
┌──────────────────────────────────────────────────────────────┐
│  5. Visualization                                             │
│     └─ Render in Recharts LineChart component                │
└──────────────────────────────────────────────────────────────┘
```

## 🎨 Component Hierarchy

```
App Layout
│
├── Landing Page (/)
│   ├── Hero Section
│   ├── Features Section
│   ├── Stats Section
│   └── CTA Section
│
├── Auth Pages (/login, /register)
│   └── AuthForm Component
│
└── Dashboard Layout (Protected)
    │
    ├── Navbar
    │   ├── Logo
    │   ├── Navigation Links
    │   └── User Menu
    │
    ├── Dashboard Page (/dashboard)
    │   ├── SummaryCard (x4)
    │   ├── OverspendingAlert
    │   ├── SpendingPieChart
    │   ├── SavingsTrendChart
    │   └── InsightCards
    │
    ├── Transactions Page (/transactions)
    │   ├── TransactionForm
    │   ├── TransactionFilters
    │   └── TransactionList
    │       └── TransactionItem (x N)
    │
    └── Budget Page (/budget)
        ├── BudgetForm
        └── BudgetProgressCard (x N)
            ├── Progress Bar
            ├── Usage Stats
            └── Alert Badge
```

## 🚀 Request/Response Cycle

### Client-Side Request
```typescript
// 1. User action triggers request
const handleSubmit = async () => {
  const supabase = createClient();
  
  // 2. Client validates input
  if (!isValid(data)) return;
  
  // 3. Make authenticated request
  const { data, error } = await supabase
    .from('transactions')
    .insert(transaction);
  
  // 4. Handle response
  if (error) {
    showError(error.message);
  } else {
    refreshData();
  }
};
```

### Server-Side Processing
```sql
-- 1. RLS Policy Check
CREATE POLICY "Users can insert own transactions"
  ON transactions
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- 2. Data Insertion
INSERT INTO transactions (user_id, type, amount, ...)
VALUES ('abc-123', 'expense', 50.00, ...);

-- 3. Trigger Execution
CREATE TRIGGER update_monthly_summary
  AFTER INSERT ON transactions
  FOR EACH ROW
  EXECUTE FUNCTION recalculate_monthly_summary();

-- 4. Automatic Calculations
UPDATE monthly_summaries
SET total_expenses = total_expenses + 50.00
WHERE user_id = 'abc-123' AND ...;
```

## 📦 Deployment Architecture (Vercel)

```
┌─────────────────────────────────────────────────────────────┐
│                        Vercel Edge Network                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Americas   │  │    Europe    │  │     Asia     │     │
│  │   (us-east)  │  │  (eu-west)   │  │  (ap-south)  │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│                                                              │
│  - Automatic HTTPS                                          │
│  - DDoS Protection                                          │
│  - CDN Caching                                              │
└─────────────────────────┬───────────────────────────────────┘
                          │
                          │ Routes to nearest
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                    Next.js Application                       │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Server Components (RSC)                             │  │
│  │  - Pre-rendered on server                            │  │
│  │  - Streamed to client                                │  │
│  └──────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Client Components                                   │  │
│  │  - Interactive elements                              │  │
│  │  - Hydrated on client                                │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────┬───────────────────────────────────┘
                          │
                          │ API Requests
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                    Supabase Cloud                            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Auth API   │  │  PostgreSQL  │  │  Storage API │     │
│  │              │  │              │  │              │     │
│  │ - JWT tokens │  │ - Database   │  │ - File store │     │
│  │ - Sessions   │  │ - RLS        │  │ (optional)   │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│                                                              │
│  - Automatic backups                                        │
│  - Connection pooling                                       │
│  - Geographic replication                                   │
└─────────────────────────────────────────────────────────────┘
```

## 🔧 Development vs Production

### Development Setup
```
localhost:3000
    │
    ├─ Hot Module Replacement
    ├─ Source maps enabled
    ├─ Detailed error messages
    └─ Development Supabase project
```

### Production Setup
```
your-app.vercel.app
    │
    ├─ Optimized bundles
    ├─ No source maps
    ├─ Error logging to console
    ├─ Production Supabase project
    └─ Environment variables from Vercel
```

## 📚 Tech Stack Justification

| Technology | Why Chosen | Alternative |
|------------|-----------|-------------|
| **Next.js 14** | App Router for modern React, built-in optimization | Create React App, Vite |
| **TypeScript** | Type safety, better developer experience | JavaScript |
| **Supabase** | Managed PostgreSQL + Auth, RLS built-in | Firebase, AWS Amplify |
| **TailwindCSS** | Utility-first, rapid development | CSS Modules, Styled Components |
| **Recharts** | Declarative charts, good TypeScript support | Chart.js, D3.js |
| **Vercel** | Zero-config deployment, edge network | Netlify, AWS |

---

**This architecture is designed to be:**
- ✅ Scalable (can handle thousands of users)
- ✅ Secure (RLS + Auth at database level)
- ✅ Maintainable (clean separation of concerns)
- ✅ Performant (optimized queries, caching)
- ✅ Developer-friendly (TypeScript, clear structure)
