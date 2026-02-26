# Financial Budgeting & Forecasting Platform - Project Structure

```
financial-app/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   │   └── page.tsx
│   │   └── register/
│   │       └── page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx                 # Protected layout with auth check
│   │   ├── dashboard/
│   │   │   └── page.tsx               # Main dashboard
│   │   ├── transactions/
│   │   │   └── page.tsx               # Transactions list & add
│   │   └── budget/
│   │       └── page.tsx               # Budget management
│   ├── layout.tsx                      # Root layout
│   ├── page.tsx                        # Landing page
│   └── globals.css                     # Global styles
│
├── components/
│   ├── ui/                             # Reusable UI components
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Input.tsx
│   │   ├── Select.tsx
│   │   ├── Modal.tsx
│   │   └── ProgressBar.tsx
│   ├── charts/                         # Chart components
│   │   ├── SpendingPieChart.tsx
│   │   ├── SavingsTrendChart.tsx
│   │   └── BudgetBarChart.tsx
│   ├── dashboard/                      # Dashboard-specific
│   │   ├── SummaryCard.tsx
│   │   ├── OverspendingAlert.tsx
│   │   └── QuickActions.tsx
│   ├── transactions/
│   │   ├── TransactionForm.tsx
│   │   ├── TransactionList.tsx
│   │   └── TransactionFilters.tsx
│   ├── budget/
│   │   ├── BudgetForm.tsx
│   │   └── BudgetProgressCard.tsx
│   ├── layout/
│   │   ├── Navbar.tsx
│   │   └── Sidebar.tsx
│   └── auth/
│       └── AuthForm.tsx
│
├── lib/
│   ├── supabase/
│   │   ├── client.ts                   # Supabase client setup
│   │   ├── server.ts                   # Server-side client
│   │   └── middleware.ts               # Auth middleware
│   ├── types/
│   │   ├── database.ts                 # Generated database types
│   │   ├── transactions.ts
│   │   └── budgets.ts
│   ├── utils/
│   │   ├── currency.ts                 # Currency formatting
│   │   ├── dates.ts                    # Date utilities
│   │   └── calculations.ts             # Financial calculations
│   ├── services/
│   │   ├── transactionService.ts       # Transaction CRUD
│   │   ├── budgetService.ts            # Budget CRUD
│   │   └── analyticsService.ts         # Analytics logic
│   ├── forecast.ts                      # Forecasting algorithms
│   └── constants.ts                     # App constants
│
├── hooks/
│   ├── useTransactions.ts
│   ├── useBudgets.ts
│   ├── useDashboardData.ts
│   └── useAuth.ts
│
├── supabase/
│   ├── migrations/
│   │   ├── 001_initial_schema.sql
│   │   └── 002_rls_policies.sql
│   └── seed.sql                        # Sample data for development
│
├── public/
│   └── assets/
│       └── icons/
│
├── .env.local                          # Environment variables
├── next.config.js
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

## Key Architecture Decisions

### 1. Route Organization
- **(auth)**: Route group for authentication pages (no dashboard layout)
- **(dashboard)**: Protected route group with sidebar navigation
- Uses Next.js App Router with layout composition

### 2. Component Structure
- **ui/**: Primitive, reusable components (buttons, inputs, cards)
- **Feature folders**: Domain-specific components (dashboard/, transactions/, budget/)
- **charts/**: Isolated visualization components for easy testing

### 3. Business Logic Separation
- **services/**: All API calls and data operations
- **lib/utils/**: Pure utility functions
- **lib/forecast.ts**: Isolated forecasting algorithms
- **hooks/**: Custom React hooks for data fetching and state management

### 4. Type Safety
- Generated types from Supabase schema
- Custom TypeScript interfaces for business logic
- Strict type checking enabled

### 5. Authentication Flow
- Middleware checks auth on (dashboard) routes
- Server-side and client-side Supabase clients
- RLS policies enforce data access control

## Development Workflow

1. Set up Supabase project
2. Run migrations to create schema
3. Configure RLS policies
4. Set environment variables
5. Install dependencies
6. Run development server
7. Test with seed data

## Deployment

- Vercel deployment with edge functions
- Environment variables configured in Vercel dashboard
- Automatic previews for pull requests
