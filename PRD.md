# Montra --- Product Requirements Document (PRD)

**Document version:** 1.0\
**Status:** Product baseline\
**Platforms:** Android and iOS\
**Product type:** Personal Finance Management\
**Primary market:** Indonesia initially\
**Default currency:** Indonesian Rupiah (IDR)

> **Product tagline:** Take control of your money. Understand where it
> goes.

------------------------------------------------------------------------

## 1. Product Overview

### 1.1 Product Summary

Montra is a personal finance management application that helps
individuals record, organize, monitor, and understand their financial
activities in one place.

Users can manage multiple wallets, record income and expenses, transfer
money between wallets, create budgets, analyze spending patterns, and
track savings goals. Montra uses a hybrid offline-first architecture:
core financial activities remain available without an internet
connection, while data synchronizes with the cloud when connectivity is
available.

Montra is designed to be more than a transaction recorder. It should
help users understand:

-   How much money they have across their wallets.
-   Where their money comes from.
-   Where their money goes.
-   How much of their budget has been used.
-   How close they are to their savings goals.
-   How their financial situation changes over time.

### 1.2 Product Vision

Make personal money management simple, transparent, reliable, and
understandable.

### 1.3 Product Objectives

1.  Make income and expense recording quick and straightforward.
2.  Bring cash, bank accounts, and e-wallet balances into one personal
    overview.
3.  Help users plan and control spending through budgets.
4.  Turn transaction history into understandable financial insights.
5.  Help users plan and track savings goals.
6.  Keep core features usable offline and synchronize data reliably.
7.  Protect the privacy, integrity, and availability of personal
    financial data.

### 1.4 Product Principles

  -----------------------------------------------------------------------
  Principle                           Meaning
  ----------------------------------- -----------------------------------
  Simplicity                          Common financial actions should
                                      require minimal effort.

  Transparency                        Users should be able to understand
                                      how balances and reports are
                                      calculated.

  Reliability                         Financial records and balances must
                                      remain consistent.

  Privacy                             Each user's financial data must
                                      remain private.

  Offline-first                       Core operations should work without
                                      an internet connection.

  Clarity                             Financial information should be
                                      easy to read and interpret.
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 2. Target Users and Use Cases

### 2.1 Primary Target Audience

Individuals who want to manage their personal finances, including
students, university students, employees, and other individuals who want
better visibility and control over their money.

### 2.2 Primary User Needs

-   Record income and expenses.
-   Separate money by cash, bank, and e-wallet.
-   Track spending by category.
-   Set monthly spending limits.
-   Understand spending patterns.
-   Save toward specific goals.
-   Access financial records when offline.
-   Keep records synchronized across supported devices.

### 2.3 Primary User Persona

**Individual money manager**

A person who wants a clear picture of their personal finances without
needing a complex accounting application. They may have several sources
of money and want to understand their overall balance, spending habits,
and progress toward financial goals.

------------------------------------------------------------------------

## 3. Product Scope

### 3.1 Core Modules

  -----------------------------------------------------------------------
  Module                  Priority                Description
  ----------------------- ----------------------- -----------------------
  Authentication          P0                      Email and Google
                                                  sign-in, registration,
                                                  and session management.

  Dashboard               P0                      Personal financial
                                                  overview.

  Wallet Management       P0                      Manage multiple cash,
                                                  bank, and e-wallet
                                                  accounts.

  Transaction Management  P0                      Record income,
                                                  expenses, and
                                                  transfers.

  Offline Storage and     P0                      Persist local data and
  Sync                                            synchronize with the
                                                  cloud.

  Budget Management       P1                      Set and monitor
                                                  spending limits.

  Financial Analytics     P1                      Visualize income,
                                                  expenses, and spending
                                                  patterns.

  Saving Goals            P1                      Create and track
                                                  savings targets.

  Profile and Settings    P1                      Manage profile and
                                                  application
                                                  preferences.
  -----------------------------------------------------------------------

**Priority definitions**

-   **P0:** Required for the initial MVP.
-   **P1:** Required for the first complete product release after the
    MVP foundation is stable.
-   **P2:** Potential future enhancements.

### 3.2 Out of Scope for Initial Releases

The following are explicitly excluded from the initial product scope:

-   Direct bank account integration.
-   Automatic transaction detection from SMS or notifications.
-   Payment gateway functionality.
-   Cryptocurrency portfolio tracking.
-   Stock and investment portfolio tracking.
-   Shared family or multi-user household accounts.
-   AI financial advisor.
-   Automatic bank statement parsing.

These features may be evaluated in future releases after the core
financial ledger, balances, and synchronization are reliable.

------------------------------------------------------------------------

## 4. Application Navigation and Information Architecture

Montra uses five primary bottom-navigation destinations.

  -----------------------------------------------------------------------
  Navigation                          Responsibilities
  ----------------------------------- -----------------------------------
  Home                                Financial overview, wallet summary,
                                      budget preview, recent
                                      transactions.

  Activity                            Transaction history, search,
                                      filters, and transaction details.

  Insights                            Budgets, analytics, and financial
                                      reports.

  Goals                               Saving goals and contribution
                                      history.

  Profile                             User profile, preferences,
                                      security, and account settings.
  -----------------------------------------------------------------------

A prominent add-transaction action should be accessible from the main
application experience. It should allow users to choose between income,
expense, and transfer.

### 4.1 Home Dashboard

The dashboard should present:

-   Total balance across active wallets.
-   Income for the selected period.
-   Expenses for the selected period.
-   Wallet summary.
-   Monthly budget overview.
-   Recent transactions.
-   Saving-goal preview.
-   Synchronization status.

### 4.2 Navigation Requirements

-   The current destination must be visually identifiable.
-   Navigation must remain consistent across supported platforms.
-   Important financial actions should be reachable without unnecessary
    navigation.
-   Screens must support loading, empty, error, and offline states.

------------------------------------------------------------------------

## 5. Functional Requirements

## 5.1 Authentication

**Priority:** P0

### Features

-   Email registration.
-   Email login.
-   Google Sign-in.
-   Password reset.
-   Persistent authenticated session.
-   Logout.
-   Account deletion.
-   Authentication state handling.

### Requirements

1.  Every account must have a unique user identity.
2.  Users must only access their own financial records.
3.  Authentication credentials and tokens must be stored securely.
4.  Access tokens and refresh tokens must not be stored in ordinary
    unencrypted application storage.
5.  Logout must remove relevant local credentials and invalidate or
    revoke the session according to the authentication design.
6.  Google and email authentication may be linked to the same user only
    through a verified account-linking process.
7.  Authentication failures must produce clear, non-sensitive error
    messages.

### Acceptance Criteria

-   A user can register and log in with email.
-   A user can authenticate using Google.
-   A valid session can be restored after application restart.
-   An expired session can be refreshed or the user can be asked to
    authenticate again.
-   A user cannot access another user's records by changing an
    identifier in a request.

## 5.2 Dashboard

**Priority:** P0

### Features

-   Total balance.
-   Period-based income and expenses.
-   Wallet summary.
-   Recent transactions.
-   Monthly budget preview.
-   Saving-goal preview.
-   Sync status.

### Business Rules

-   Total balance is the sum of balances from active wallets, grouped by
    currency.
-   Income and expenses are calculated for the selected reporting
    period.
-   Transfers between the user's own wallets are excluded from income
    and expense totals.
-   Deleted or voided transactions are excluded from financial
    calculations.
-   Dashboard figures must be derived from consistent financial data.
-   If the user has multiple currencies, balances must not be added
    together as though they were the same currency. Currency conversion
    is outside the initial scope unless explicitly added later.

## 5.3 Wallet Management

**Priority:** P0

### Wallet Types

  Type       Examples
  ---------- -------------------
  Cash       Physical cash
  Bank       BCA, BRI, Mandiri
  E-wallet   GoPay, OVO, DANA

### Features

-   Create wallet.
-   Edit wallet.
-   Archive wallet.
-   View wallet balance.
-   View wallet transaction history.
-   Set opening balance.
-   Customize wallet name, icon, and color.
-   Transfer money between wallets.

### Business Rules

1.  Each wallet belongs to exactly one user.
2.  Each wallet has its own currency and balance.
3.  Opening balance represents the wallet's starting amount.
4.  Wallet balance is derived from opening balance and posted ledger
    entries.
5.  A wallet with transaction history must not be permanently deleted
    without a deliberate reconciliation process.
6.  Archived wallets retain their transaction history and remain
    available for historical reporting.
7.  A transfer must debit the source wallet and credit the destination
    wallet atomically.
8.  A transfer must not increase or decrease the user's combined balance
    when both wallets use the same currency.
9.  Transfers between different currencies are excluded from the initial
    scope unless a conversion-rate and fee model is designed.

### Acceptance Criteria

-   Users can create multiple wallets.
-   Users can identify each wallet by name and type.
-   Opening balances are reflected accurately.
-   Archiving a wallet does not remove its financial history.
-   Transfers update both wallet balances consistently.

## 5.4 Transaction Management

**Priority:** P0

### Transaction Types

-   Income.
-   Expense.
-   Transfer.

### Transaction Attributes

  -----------------------------------------------------------------------
  Attribute               Required                Description
  ----------------------- ----------------------- -----------------------
  ID                      Yes                     Unique transaction
                                                  identifier.

  Type                    Yes                     Income, expense, or
                                                  transfer.

  Amount                  Yes                     Positive monetary
                                                  amount.

  Wallet                  Yes                     Wallet affected by the
                                                  transaction.

  Category                Conditional             Required for income and
                                                  expense; not required
                                                  for a transfer.

  Date and time           Yes                     When the transaction
                                                  occurred.

  Description             No                      Short transaction
                                                  description.

  Notes                   No                      Additional details.

  Attachment              No                      Optional file or
                                                  receipt reference.

  Created at              System                  Record creation time.

  Updated at              System                  Last modification time.
  -----------------------------------------------------------------------

### Features

-   Add transaction.
-   Edit transaction.
-   Delete or void transaction.
-   View transaction details.
-   View transaction history.
-   Search transactions.
-   Filter by type, category, wallet, and date.
-   Configure recurring transaction templates.

### Default Categories

  Income Categories   Expense Categories
  ------------------- --------------------
  Salary              Food
  Allowance           Transportation
  Business            Shopping
  Freelance           Entertainment
  Investment Return   Education
  Gift                Health
  Other               Bills
                      Other

Users should be able to create and manage custom categories.

### Business Rules

1.  Amount must be greater than zero.
2.  The selected wallet must belong to the authenticated user and be
    active.
3.  Expense transactions must follow the configured insufficient-balance
    policy.
4.  Transfers must use distinct source and destination wallets.
5.  Transfers must not be counted as income or expense.
6.  A transaction edit must update all affected calculations.
7.  A deletion must be represented in a way that can synchronize to
    other devices.
8.  Financial writes must be idempotent so a retry cannot create
    duplicate records.
9.  Monetary values must use integer minor units or another exact
    decimal representation, never binary floating-point.

### Acceptance Criteria

-   Users can create income and expense transactions.
-   Users can transfer money between wallets.
-   Users can edit and delete transactions.
-   Transaction filters return the correct records.
-   Wallet balances and analytics update after successful changes.
-   Retrying the same write request does not create duplicate financial
    activity.

## 5.5 Budget Management

**Priority:** P1

### Features

-   Create an overall budget.
-   Create category-specific budgets.
-   Set budget periods.
-   Edit and delete budgets.
-   View spending progress.
-   Receive budget warnings.

### Business Rules

-   A budget must have a defined start and end date.
-   Category spending is calculated from expense transactions in the
    budget period.
-   Income does not consume an expense budget.
-   Transfers do not consume an expense budget.
-   Editing or deleting an expense must recalculate budget usage.
-   The application should warn users at 80% and 100% of the configured
    budget.
-   Budget notifications must not be duplicated unnecessarily.

### Acceptance Criteria

-   Users can create and edit budgets.
-   Budget usage is calculated from eligible expenses.
-   Progress updates when transactions change.
-   Warning thresholds are triggered correctly.

## 5.6 Financial Analytics

**Priority:** P1

### Required Visualizations

  Visualization         Purpose
  --------------------- ----------------------------------------
  Income vs. Expense    Compare income and expenses.
  Expense Breakdown     Show expense distribution by category.
  Monthly Cash Flow     Show cash flow over time.
  Spending Trends       Identify changes in spending.
  Wallet Distribution   Show balances by wallet.
  Savings Progress      Show progress toward savings goals.

### Filters

-   Weekly.
-   Monthly.
-   Yearly.
-   Custom date range.

### Key Metrics

-   Total income.
-   Total expenses.
-   Net cash flow.
-   Average daily spending.
-   Largest expense category.
-   Savings rate.

### Formulas

**Net Cash Flow**

`Net Cash Flow = Income - Expenses`

**Savings Rate**

`Savings Rate = ((Income - Expenses) / Income) × 100%`

If income is zero, savings rate must be shown as unavailable rather than
dividing by zero.

### Business Rules

-   All analytics must use the same financial calculation rules as the
    dashboard.
-   Transfers must be excluded from income and expense metrics.
-   Date boundaries must use the user's configured reporting timezone.
-   Charts must clearly display the selected period and currency.
-   Reports must not combine different currencies without an explicit
    conversion model.

## 5.7 Saving Goals

**Priority:** P1

### Features

-   Create a saving goal.
-   Edit a goal.
-   Archive or delete a goal.
-   Set target amount.
-   Set target date.
-   Record contributions.
-   Record withdrawals.
-   View progress.
-   Mark a goal as completed.

### Goal Attributes

  Attribute                  Description
  -------------------------- ---------------------------------
  Name                       Goal title.
  Target amount              Desired amount.
  Current allocated amount   Contributions less withdrawals.
  Target date                Optional deadline.
  Status                     Active, completed, or archived.
  Currency                   Goal currency.

### Business Rules

1.  A contribution must represent a real allocation of money.
2.  Contributions funded from a wallet must be reflected in the
    financial ledger or allocation model.
3.  A contribution must not create money or inflate the user's total
    balance.
4.  A withdrawal must reduce the goal's allocated amount.
5.  Goal progress must be calculated from valid contributions and
    withdrawals.
6.  Goal completion must not automatically create a new income
    transaction.
7.  The same funds must not be counted both as freely available money
    and as separately held savings.

The initial product should use a clearly defined allocation model. A
goal is a designation of existing funds, not an independent source of
money.

## 5.8 Profile and Settings

**Priority:** P1

### Features

-   View and edit user profile.
-   Update profile photo.
-   Set preferred currency.
-   Set language preference.
-   Choose light or dark theme.
-   Configure notifications.
-   Enable optional biometric app lock.
-   Export financial data.
-   View backup and synchronization status.
-   Log out.
-   Delete account.

### Business Rules

-   Profile changes must synchronize to the cloud.
-   Biometric lock is an additional local access control, not a
    replacement for server authentication.
-   Account deletion must follow a deliberate confirmation and
    data-deletion workflow.
-   Exported data must be limited to the authenticated user's records.

------------------------------------------------------------------------

## 6. User Flows

## 6.1 First-Time Onboarding

1.  User launches Montra.
2.  Welcome screen is displayed.
3.  User reviews the product introduction.
4.  User chooses Google Sign-in or email authentication.
5.  Authentication is completed.
6.  User profile is created or retrieved.
7.  User creates their first wallet.
8.  User enters an opening balance, which may be zero.
9.  User chooses preferences.
10. User arrives at the Home Dashboard.

**Acceptance criteria**

-   New users are directed to onboarding.
-   Users can choose Google or email authentication.
-   At least one wallet is required before completing initial setup.
-   An opening balance of zero is valid.
-   Existing users with completed onboarding go directly to the main
    application.

## 6.2 Add Transaction

1.  User opens the add-transaction action.
2.  User selects income, expense, or transfer.
3.  User selects the relevant wallet.
4.  User enters the amount.
5.  User selects a category when applicable.
6.  User selects the date and optionally enters a description or note.
7.  User reviews the details.
8.  Application validates the operation.
9.  Application writes the operation to local storage.
10. Application updates the local financial view.
11. Application queues the operation for synchronization.
12. User receives confirmation.

**Acceptance criteria**

-   Amount must be greater than zero.
-   Wallet must be active and owned by the user.
-   Required fields must be validated.
-   Local persistence must complete before the application reports that
    the transaction is saved.
-   The transaction and its balance effects must be committed atomically
    in the local database.

## 6.3 Wallet Transfer

1.  User opens wallet management.
2.  User selects transfer.
3.  User chooses a source wallet.
4.  User chooses a destination wallet.
5.  User enters an amount.
6.  User reviews the transfer.
7.  Application validates ownership, wallet status, currency, and
    available funds.
8.  Application records the transfer atomically.
9.  Source and destination balances update.
10. Transfer is queued for cloud synchronization.

**Acceptance criteria**

-   Source and destination wallets must be different.
-   Both wallets must belong to the user.
-   The transfer must be atomic.
-   A failed transfer must not leave only one side recorded.
-   A same-currency transfer must not change the user's combined
    balance.

## 6.4 Create Budget

1.  User opens Insights.
2.  User opens Budget Management.
3.  User chooses create budget.
4.  User selects a period.
5.  User selects an overall budget or a category.
6.  User enters the budget amount.
7.  User reviews and saves.
8.  Application calculates existing eligible expenses.
9.  Budget progress is displayed.

## 6.5 Offline Synchronization

1.  User performs an action.
2.  Application validates the input.
3.  SQLite persists the operation locally.
4.  An outbox item is created.
5.  UI updates immediately.
6.  Sync engine checks connectivity.
7.  If offline, the operation remains queued.
8.  When connectivity returns, the client sends pending changes.
9.  Server validates authorization and business rules.
10. Server commits accepted changes.
11. Client receives acknowledgement and server revision.
12. Client pulls remote changes since its last cursor.
13. Local records are reconciled.
14. Synchronization status is updated.

### Synchronization Rules

-   Local SQLite is the operational data store while offline.
-   The server is authoritative for accepted cloud records.
-   Records use stable UUID identifiers.
-   Changes use revision or version metadata.
-   Write endpoints support idempotency.
-   Failed synchronization uses bounded retries with exponential
    backoff.
-   Conflicts must be detected and reconciled rather than silently
    overwriting financial values.
-   Deletions use tombstones or soft-delete metadata so they can
    synchronize across devices.

------------------------------------------------------------------------

## 7. Data and Domain Requirements

The detailed physical database schema is maintained in `DATABASE.md`.
The following entities define the initial product domain.

  -----------------------------------------------------------------------
  Entity                              Purpose
  ----------------------------------- -----------------------------------
  User                                Account and profile identity.

  Wallet                              Cash, bank, and e-wallet accounts.

  Category                            Income and expense classification.

  Transaction                         Income, expense, and transfer
                                      records.

  Budget                              Overall or category-specific
                                      spending limits.

  Saving Goal                         Target amount and progress.

  Goal Contribution                   Contributions and withdrawals
                                      associated with a goal.

  Sync Device                         Device registration and
                                      synchronization metadata.

  Sync Operation                      Pending or acknowledged local
                                      changes.
  -----------------------------------------------------------------------

### 7.1 Financial Data Rules

1.  Use UUIDs for record identity.
2.  Store monetary values using integer minor units or exact decimal
    types.
3.  Never use floating-point values for persisted monetary amounts.
4.  Use foreign keys and ownership checks to preserve referential
    integrity.
5.  Use database transactions for multi-record financial operations.
6.  Index frequently queried fields such as user ID, wallet ID, category
    ID, and transaction date.
7.  Restrict all financial queries to the authenticated owner.
8.  Use soft deletion or tombstones for synchronizable records.
9.  Avoid destructive cascade deletion of financial history.
10. Store timestamps consistently in UTC and convert them for display
    using the user's timezone.

### 7.2 Balance Calculation

Wallet balance should be derived from the opening balance and posted
ledger entries.

Conceptually:

`Wallet Balance = Opening Balance + Income - Expenses + Transfer Credits - Transfer Debits`

A cached balance may be used for performance, but it must be
reconcilable against the underlying ledger.

### 7.3 Transfer Integrity

A transfer must have a linked source and destination effect. Both
effects must be committed atomically. The system must prevent duplicate
transfer creation when clients retry a request.

### 7.4 Multi-Currency Policy

The initial default currency is IDR. Wallets should carry an explicit
currency field so the domain model can support future expansion.

Until foreign-exchange conversion is implemented:

-   Do not combine balances from different currencies into one numeric
    total.
-   Do not silently convert currencies.
-   Keep reports currency-specific.
-   Transfers between different currencies should be disabled.

------------------------------------------------------------------------

## 8. Technical Product Constraints

### 8.1 Mobile Application

  Area             Technology
  ---------------- -------------------------------------------------------
  Framework        React Native
  Platform         Expo
  Language         TypeScript
  Navigation       Expo Router
  UI styling       NativeWind or a consistent token-based styling system
  Client state     Zustand
  Server state     TanStack Query
  Local database   Expo SQLite
  Secure storage   Expo SecureStore
  Charts           React Native Gifted Charts
  Notifications    Expo Notifications

### 8.2 Backend

  -----------------------------------------------------------------------
  Area                                Technology
  ----------------------------------- -----------------------------------
  Runtime                             Node.js

  Framework                           Express

  API style                           REST

  Database                            SQLite

  ORM                                 Prisma

  Authentication                      Google OAuth / OpenID Connect and
                                      email authentication

  Validation                          zod or equivalent

  Deployment                          Docker

  CI/CD                               GitHub Actions
  -----------------------------------------------------------------------

### 8.3 Architecture Direction

Use a modular monolith for the initial backend. Keep authentication,
users, wallets, transactions, budgets, analytics, goals, and
synchronization in separate modules.

Do not introduce microservices in the initial release. The expected
scale and development needs do not justify the additional operational
complexity.

### 8.4 Hybrid Data Architecture

The mobile application contains:

-   SQLite local database.
-   Repository layer.
-   Sync outbox.
-   Sync engine.
-   Secure credential storage.
-   UI and feature modules.

The cloud contains:

-   Express REST API.
-   Authentication and authorization.
-   Business logic.
-   SQLite.
-   Synchronization service.
-   Backup and recovery processes.

------------------------------------------------------------------------

## 9. Security and Privacy Requirements

Security is a core product requirement because Montra stores personal
financial information.

  -----------------------------------------------------------------------
  Area                                Requirement
  ----------------------------------- -----------------------------------
  Authentication                      Secure email authentication and
                                      Google OpenID Connect.

  Authorization                       Verify ownership for every
                                      financial resource.

  Transport                           HTTPS/TLS.

  Password storage                    Argon2id or appropriately
                                      configured bcrypt.

  Token storage                       Expo SecureStore or equivalent
                                      platform-secure storage.

  Database                            Restricted network and
                                      least-privilege access.

  Input validation                    Validate client input on the
                                      server.

  API protection                      Rate limiting and abuse protection.

  Session                             Secure refresh-token handling and
                                      rotation.

  Logging                             Do not log passwords, tokens, or
                                      unnecessary financial details.

  Backup                              Protected backups and tested
                                      restoration.

  Privacy                             Collect only data required for
                                      product functionality.
  -----------------------------------------------------------------------

### Additional Security Rules

-   Never store plaintext passwords.
-   Never embed private backend secrets in the mobile application.
-   Never trust a client-provided user ID as proof of ownership.
-   Derive the authenticated user identity from the verified server
    session.
-   Validate wallet and category ownership before accepting a
    transaction.
-   Protect account deletion and data export.
-   Apply authorization checks to every financial endpoint.
-   Test backup restoration regularly.
-   Provide a clear account and data deletion process.

------------------------------------------------------------------------

## 10. UI/UX Requirements

### 10.1 Visual Direction

**Modern Minimalist --- Premium, Clean, Elegant**

Montra should feel like a considered financial product rather than a
generic expense-tracking template.

Design characteristics:

-   Clean layouts.
-   Strong typography hierarchy.
-   Generous whitespace.
-   Subtle borders and surfaces.
-   Restrained colors.
-   Clear financial data presentation.
-   Consistent iconography.
-   Purposeful animations.

### 10.2 Proposed Color Palette

  Token        Color          Hex
  ------------ -------------- -----------
  Primary      Forest Green   `#173B2F`
  Secondary    Soft Sage      `#E9EFE8`
  Background   Warm Ivory     `#F7F7F2`
  Text         Charcoal       `#252A27`
  Positive     Muted Green    `#6A9B78`
  Negative     Muted Coral    `#D9826B`

The design system should define dark-theme equivalents and semantic
color tokens. Color must not be the only way to communicate financial
status.

### 10.3 Typography

Suggested typefaces:

-   Inter for general interface typography.
-   Manrope as an optional secondary typeface.
-   Tabular numerals for financial values.
-   Medium or semibold headings.
-   Regular body text.

### 10.4 Reusable UI Components

-   Button.
-   Icon Button.
-   Input.
-   Text.
-   Card.
-   Badge.
-   Modal.
-   Bottom Sheet.
-   Progress Bar.
-   Empty State.
-   Balance Card.
-   Wallet Card.
-   Transaction Item.
-   Category Icon.
-   Budget Progress.
-   Savings Goal Card.
-   Financial Chart.
-   Bottom Tab Bar.

### 10.5 UX Requirements

-   Common transaction entry should require as few steps as reasonably
    possible.
-   Amount input should be easy to reach.
-   Forms must provide clear validation.
-   Loading, error, empty, and offline states must be designed.
-   Destructive actions require confirmation.
-   Charts must show readable values and date ranges.
-   Currency formatting must respect locale preferences.
-   Animations must not delay critical financial operations.
-   Include accessibility labels and screen-reader support.

------------------------------------------------------------------------

## 11. Non-Functional Requirements

  -----------------------------------------------------------------------
  Category                            Requirement
  ----------------------------------- -----------------------------------
  Performance                         Fast initial screen rendering and
                                      responsive interactions.

  Offline                             Core transaction functions
                                      available without connectivity.

  Consistency                         Accurate and reconcilable financial
                                      calculations.

  Reliability                         No partial transfers or silent
                                      financial data loss.

  Security                            Authenticated and authorized
                                      access.

  Privacy                             Strict user data isolation.

  Scalability                         Modular backend architecture.

  Maintainability                     Feature-based code organization.

  Accessibility                       Accessible navigation and controls.

  Recovery                            Backup and restoration capability.
  -----------------------------------------------------------------------

### 11.1 Proposed Performance Targets

These are engineering targets to validate on representative devices and
environments, not guarantees.

-   Cached dashboard rendering: target under 1 second.
-   Local transaction persistence: target under 300 ms under normal
    device conditions.
-   Paginated transaction API response: target under 500 ms under
    expected test load.
-   Retried financial operations must not create duplicates.
-   The UI must remain usable while background synchronization runs.

### 11.2 Financial Integrity Requirements

These requirements are non-negotiable:

1.  No floating-point arithmetic for persisted monetary amounts.
2.  No double counting between wallets.
3.  Transfers must not be treated as income or expense.
4.  Saving-goal allocations must not double count money.
5.  Offline operations must not be silently lost.
6.  Transfers must not partially commit.
7.  Financial changes must be auditable and reconcilable.

------------------------------------------------------------------------

## 12. Quality Assurance and Testing

### 12.1 Testing Strategy

  -----------------------------------------------------------------------
  Testing Layer           Scope                   Suggested Tools
  ----------------------- ----------------------- -----------------------
  Unit Testing            Financial calculations  Jest
                          and business rules      

  Component Testing       Mobile UI components    React Native Testing
                                                  Library

  Integration Testing     API and database        Jest
                          interactions            

  API Testing             Endpoint behavior       Supertest

  E2E Testing             Complete user journeys  Maestro

  Security Testing        Authentication and      Automated and manual
                          authorization           testing

  Performance Testing     API and database load   k6
  -----------------------------------------------------------------------

### 12.2 Critical Test Scenarios

**Wallets**

-   Create a wallet with zero balance.
-   Create a wallet with an opening balance.
-   Archive a wallet.
-   Verify balance after income and expense transactions.
-   Transfer between two wallets.
-   Verify transfer atomicity.

**Transactions**

-   Create income.
-   Create expense.
-   Edit transaction amount.
-   Change transaction category.
-   Delete or void a transaction.
-   Reject invalid amounts.
-   Reject unauthorized wallet access.

**Budgets**

-   Calculate budget utilization.
-   Verify the 80% warning.
-   Verify the 100% warning.
-   Recalculate after transaction edits.
-   Handle overlapping budget periods according to defined rules.

**Offline Synchronization**

-   Create a transaction without internet.
-   Restart the application.
-   Verify locally persisted data.
-   Reconnect to the internet.
-   Retry failed synchronization.
-   Verify duplicate prevention.
-   Test simultaneous edits from multiple devices.

**Authentication**

-   Register with email.
-   Log in with email.
-   Authenticate with Google.
-   Refresh session.
-   Log out.
-   Attempt unauthorized resource access.
-   Delete account.

### 12.3 MVP Acceptance Criteria

The MVP is ready for release candidate evaluation when:

-   Users can register and authenticate.
-   Users can create multiple wallets.
-   Users can create income and expense transactions.
-   Users can transfer between wallets.
-   Wallet balances remain accurate.
-   Transaction history can be filtered.
-   Financial records persist after application restart.
-   Offline transactions synchronize correctly.
-   Users cannot access another user's records.
-   No critical financial integrity defects remain.

------------------------------------------------------------------------

## 13. Development Roadmap

**Estimated timeline:** 8--12 weeks for a focused development effort.
Actual duration depends on available development time, testing depth,
and implementation complexity.

  -----------------------------------------------------------------------
  Phase                   Timeline                Deliverables
  ----------------------- ----------------------- -----------------------
  01 --- Foundation and   Week 1                  Finalized requirements,
  Planning                                        design tokens, Expo
                                                  setup, Express setup,
                                                  SQLite, Prisma, Git
                                                  and CI.

  02 --- UI/UX and        Week 2                  Onboarding, login,
  Authentication                                  registration, Google
                                                  authentication,
                                                  navigation, reusable
                                                  components.

  03 --- Wallet and       Weeks 3--4              SQLite, wallet
  Transactions                                    management, income,
                                                  expenses, transfers,
                                                  transaction history,
                                                  balance calculations.

  04 --- Backend and      Week 5                  API integration,
  Synchronization                                 authorization, sync
                                                  queue, offline
                                                  persistence, conflict
                                                  handling.

  05 --- Budget           Week 6                  Budget creation,
  Management                                      category budgets,
                                                  spending progress,
                                                  alerts.

  06 --- Financial        Week 7                  Cash flow charts,
  Analytics                                       category breakdown,
                                                  monthly reports,
                                                  financial insights.

  07 --- Saving Goals     Week 8                  Goal creation,
                                                  contributions,
                                                  withdrawals, progress
                                                  tracking.

  08 --- QA and Security  Weeks 9--10             Automated tests, E2E
                                                  tests, synchronization
                                                  testing, security
                                                  review, performance
                                                  optimization.

  09 --- Production       Weeks 11--12            Deployment, backup and
  Preparation                                     recovery testing, app
                                                  icon, splash screen,
                                                  Android/iOS builds,
                                                  release preparation.
  -----------------------------------------------------------------------

### 13.1 Release Strategy

  -----------------------------------------------------------------------
  Release                             Scope
  ----------------------------------- -----------------------------------
  MVP                                 Authentication, dashboard, wallets,
                                      transactions, offline storage and
                                      synchronization.

  V1.1                                Budget management and analytics.

  V1.2                                Saving goals and monthly reports.

  V1.3                                Notifications, export, and backup
                                      improvements.

  V2.0                                Advanced insights and additional
                                      integrations.
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 14. Product Success Metrics

Montra should measure product quality and user value, not merely the
number of implemented features.

  Metric                   Measurement
  ------------------------ -----------------------------------------
  Transaction Completion   Successful transaction creation rate.
  Sync Reliability         Successfully synchronized operations.
  Data Integrity           Ledger reconciliation errors.
  App Stability            Crash-free sessions.
  Performance              Screen-rendering and API latency.
  User Engagement          Active usage and transaction frequency.
  Retention                Returning users over time.

### Primary Quality Metric

**Financial Data Integrity**

A finance application that looks polished but produces incorrect
balances is not a successful finance application. Financial correctness
must take precedence over visual polish or feature quantity.

------------------------------------------------------------------------

## 15. Product Decisions and Open Questions

### 15.1 Confirmed Product Decisions

  Decision               Specification
  ---------------------- --------------------------------------------
  Product                Montra
  Target users           Individual users
  Platforms              Android and iOS
  Mobile framework       React Native + Expo
  Language               TypeScript
  Backend                Express
  Database               SQLite (server + mobile local)
  ORM                    Prisma
  Data architecture      Hybrid offline-first
  Authentication         Google Sign-in + Email
  Wallets                Multiple wallets: Cash, Bank, E-wallet
  Default currency       IDR
  Design direction       Modern minimalist, premium, clean, elegant
  Backend architecture   Modular monolith

### 15.2 Decisions to Finalize Before Implementation

1.  **Multi-currency:** The initial release defaults to IDR. Confirm
    whether users may create wallets in other currencies in the first
    release or whether all wallets must use IDR initially.
2.  **Saving-goal allocation:** Finalize whether goals use virtual
    allocations within a wallet or a dedicated savings-wallet model. The
    selected approach must prevent double counting.
3.  **Concurrent synchronization:** Define the exact conflict-resolution
    and user-reconciliation experience when the same financial record is
    edited on multiple devices.
4.  **Insufficient balance:** Decide whether expenses that exceed a
    wallet's available balance are blocked or whether negative balances
    can be enabled.
5.  **Recurring transactions:** Decide whether the first release only
    supports recurring templates or also automatically posts
    transactions.
6.  **Attachments:** Decide whether receipt images are included in the
    initial release or deferred.

These open questions must be resolved in the relevant technical
specifications before their features are implemented.

------------------------------------------------------------------------

## 16. Definition of Done

A feature is considered complete only when:

-   Requirements and acceptance criteria are satisfied.
-   UI handles loading, success, empty, error, and offline states where
    applicable.
-   Input validation exists on the client and server.
-   Authorization and ownership checks are implemented.
-   Financial calculations are covered by tests.
-   Local persistence and synchronization behavior are tested where
    applicable.
-   No critical or high-severity defects remain.
-   Documentation is updated.
-   Changes pass code review and CI checks.

------------------------------------------------------------------------

## 17. Final Product Direction

Montra will be developed as an offline-first personal finance
application with a strong emphasis on financial integrity, privacy, and
a premium minimalist user experience.

The initial development strategy is:

1.  Establish a reliable financial data model.
2.  Build local-first transaction and wallet functionality.
3.  Implement reliable cloud synchronization.
4.  Add budgeting and analytics.
5.  Add saving goals and reporting.
6.  Complete security, QA, and production preparation.

**Core engineering principle:**

> Correctness first. Offline reliability second. User experience third.

All three must work together. The application must never sacrifice
financial accuracy for convenience or visual presentation.

------------------------------------------------------------------------

**End of document --- Montra PRD v1.0**
