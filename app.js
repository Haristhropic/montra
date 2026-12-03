/* ==========================================================================
   Montra Interactive Prototype Logic
   Follows PRD v1.0 financial rules:
   - Integer minor units (IDR)
   - Ledger-derived wallet balances
   - Transfers excluded from income, expenses, and budgets
   - Offline-first outbox queue simulation
   ========================================================================== */

(() => {
  'use strict';

  // Default Categories from PRD Section 5.4
  const CATEGORIES = {
    expense: [
      { id: 'Food', label: 'Food', icon: '🍽️' },
      { id: 'Transportation', label: 'Transport', icon: '🚌' },
      { id: 'Shopping', label: 'Shopping', icon: '🛍️' },
      { id: 'Entertainment', label: 'Fun', icon: '🎬' },
      { id: 'Education', label: 'Education', icon: '📚' },
      { id: 'Health', label: 'Health', icon: '🩺' },
      { id: 'Bills', label: 'Bills', icon: '⚡' },
      { id: 'Other', label: 'Other', icon: '📦' }
    ],
    income: [
      { id: 'Salary', label: 'Salary', icon: '💼' },
      { id: 'Allowance', label: 'Allowance', icon: '🪙' },
      { id: 'Business', label: 'Business', icon: '🏪' },
      { id: 'Freelance', label: 'Freelance', icon: '💻' },
      { id: 'Investment Return', label: 'Invest', icon: '📈' },
      { id: 'Gift', label: 'Gift', icon: '🎁' },
      { id: 'Other', label: 'Other', icon: '✨' }
    ]
  };

  // Seed State (Realistic Indonesian Personal Finance Data in IDR)
  const state = {
    activeTab: 'home',
    theme: 'light',
    isOffline: false,
    outboxCount: 0,
    hideBalances: false,
    insightsPeriod: 'monthly',
    activityFilters: {
      search: '',
      type: 'all',
      walletId: 'all'
    },
    txForm: {
      type: 'expense',
      category: 'Food'
    },
    wallets: [
      { id: 'w-bca', name: 'Bank BCA', type: 'Bank', currency: 'IDR', openingBalance: 6500000, icon: '🏦', archived: false },
      { id: 'w-gopay', name: 'GoPay', type: 'E-wallet', currency: 'IDR', openingBalance: 850000, icon: '📱', archived: false },
      { id: 'w-cash', name: 'Cash', type: 'Cash', currency: 'IDR', openingBalance: 450000, icon: '💵', archived: false }
    ],
    transactions: [
      { id: 'tx-1', type: 'income', amount: 9500000, walletId: 'w-bca', category: 'Salary', date: '2026-12-01', description: 'Monthly Salary', notes: 'December payroll' },
      { id: 'tx-2', type: 'transfer', amount: 1500000, walletId: 'w-bca', destWalletId: 'w-gopay', category: 'Transfer', date: '2026-12-01', description: 'Top up GoPay', notes: 'Weekly e-wallet budget' },
      { id: 'tx-3', type: 'expense', amount: 1250000, walletId: 'w-bca', category: 'Bills', date: '2026-12-01', description: 'Apartment & Wi-Fi', notes: 'Monthly utilities' },
      { id: 'tx-4', type: 'expense', amount: 78000, walletId: 'w-gopay', category: 'Food', date: '2026-12-02', description: 'Nasi Padang & Coffee', notes: 'Lunch near office' },
      { id: 'tx-5', type: 'expense', amount: 42000, walletId: 'w-gopay', category: 'Transportation', date: '2026-12-02', description: 'GoRide Commute', notes: '' },
      { id: 'tx-6', type: 'expense', amount: 340000, walletId: 'w-bca', category: 'Shopping', date: '2026-11-29', description: 'Uniqlo Essentials', notes: '' },
      { id: 'tx-7', type: 'expense', amount: 165000, walletId: 'w-cash', category: 'Food', date: '2026-11-28', description: 'Groceries Market', notes: 'Fruits & vegetables' },
      { id: 'tx-8', type: 'income', amount: 1200000, walletId: 'w-bca', category: 'Freelance', date: '2026-11-25', description: 'UI Consulting', notes: 'Landing page audit' }
    ],
    budgets: [
      { id: 'b-overall', category: 'Overall', limit: 4500000 },
      { id: 'b-food', category: 'Food', limit: 1500000 },
      { id: 'b-bills', category: 'Bills', limit: 1400000 },
      { id: 'b-transport', category: 'Transportation', limit: 500000 }
    ],
    goals: [
      { id: 'g-1', name: 'Emergency Fund', target: 25000000, allocated: 11500000, targetDate: '2027-06-30', status: 'Active' },
      { id: 'g-2', name: 'MacBook Air M4', target: 18000000, allocated: 4200000, targetDate: '2027-03-01', status: 'Active' },
      { id: 'g-3', name: 'Bali Weekend Trip', target: 3500000, allocated: 3500000, targetDate: '2026-11-15', status: 'Completed' }
    ]
  };

  // ==================== Helpers ====================
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function formatIDR(amount, withSign = false, type = 'neutral') {
    if (state.hideBalances) return 'Rp •••••••';
    const abs = Math.abs(Math.round(amount));
    const formatted = 'Rp ' + abs.toLocaleString('id-ID');
    if (!withSign) return formatted;
    if (type === 'income') return '+ ' + formatted;
    if (type === 'expense') return '- ' + formatted;
    return '⇄ ' + formatted;
  }

  function showToast(msg) {
    const toast = $('#app-toast');
    toast.textContent = msg;
    toast.classList.add('is-visible');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.remove('is-visible'), 2400);
  }

  // PRD 7.2: Wallet Balance = Opening Balance + Income - Expenses + Transfer Credits - Transfer Debits
  function getWalletBalance(walletId) {
    const wallet = state.wallets.find((w) => w.id === walletId);
    if (!wallet) return 0;
    let bal = wallet.openingBalance;
    for (const tx of state.transactions) {
      if (tx.voided) continue;
      if (tx.type === 'income' && tx.walletId === walletId) bal += tx.amount;
      if (tx.type === 'expense' && tx.walletId === walletId) bal -= tx.amount;
      if (tx.type === 'transfer') {
        if (tx.walletId === walletId) bal -= tx.amount;
        if (tx.destWalletId === walletId) bal += tx.amount;
      }
    }
    return bal;
  }

  function getTotalBalance() {
    return state.wallets
      .filter((w) => !w.archived)
      .reduce((sum, w) => sum + getWalletBalance(w.id), 0);
  }

  function getPeriodTransactions(period = 'monthly') {
    // Prototype treats Dec 2026 as current month; weekly = Dec 1-2, yearly = all
    return state.transactions.filter((tx) => {
      if (tx.voided) return false;
      if (period === 'weekly') return tx.date >= '2026-12-01';
      if (period === 'monthly') return tx.date.startsWith('2026-12');
      return true;
    });
  }

  function queueSyncOperation() {
    if (state.isOffline) {
      state.outboxCount += 1;
      updateSyncUI();
    } else {
      const pill = $('#sync-status-pill');
      const text = $('#sync-pill-text');
      pill.classList.add('is-syncing');
      text.textContent = 'Syncing...';
      setTimeout(() => {
        pill.classList.remove('is-syncing');
        updateSyncUI();
      }, 650);
    }
  }

  function updateSyncUI() {
    const pill = $('#sync-status-pill');
    const pillText = $('#sync-pill-text');
    const banner = $('#offline-banner');
    const outboxBadge = $('#outbox-count-badge');
    const netLabel = $('#net-label');
    const netBtn = $('#btn-toggle-offline');
    const profileSub = $('#profile-sync-sub');
    const profileBadge = $('#profile-sync-badge');

    if (state.isOffline) {
      pill.classList.add('is-offline');
      pillText.textContent = state.outboxCount > 0 ? `Offline (${state.outboxCount})` : 'Offline';
      banner.classList.add('is-visible');
      outboxBadge.textContent = `${state.outboxCount} queued`;
      netLabel.textContent = 'Offline';
      netBtn.classList.add('is-active');
      profileSub.textContent = `${state.outboxCount} pending operations in local outbox`;
      profileBadge.textContent = 'Queued';
      profileBadge.className = 'badge badge--warning';
    } else {
      pill.classList.remove('is-offline');
      pillText.textContent = 'Synced';
      banner.classList.remove('is-visible');
      netLabel.textContent = 'Online';
      netBtn.classList.remove('is-active');
      profileSub.textContent = 'All local SQLite records synced';
      profileBadge.textContent = 'Sync Now';
      profileBadge.className = 'badge badge--positive';
    }
  }

  // ==================== Navigation ====================
  const TAB_TITLES = {
    home: 'Montra',
    activity: 'Activity',
    insights: 'Insights',
    goals: 'Saving Goals',
    profile: 'Profile'
  };

  function switchTab(tab) {
    state.activeTab = tab;
    $('#header-title').textContent = TAB_TITLES[tab] || 'Montra';
    $$('.app-view').forEach((v) => v.classList.toggle('is-active', v.id === `view-${tab}`));
    $$('.tab-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.tab === tab));
    $('#app-main').scrollTop = 0;
  }

  // ==================== Renderers ====================
  function getCategoryIcon(categoryName, type) {
    if (type === 'transfer') return '⇄';
    const list = type === 'income' ? CATEGORIES.income : CATEGORIES.expense;
    const found = list.find((c) => c.id === categoryName);
    return found ? found.icon : '💳';
  }

  function renderTransactionRow(tx) {
    const wallet = state.wallets.find((w) => w.id === tx.walletId);
    const destWallet = tx.destWalletId ? state.wallets.find((w) => w.id === tx.destWalletId) : null;
    const walletLabel = tx.type === 'transfer' && destWallet
      ? `${wallet?.name || ''} → ${destWallet.name}`
      : (wallet?.name || 'Wallet');
    const title = tx.description || tx.category;
    const icon = getCategoryIcon(tx.category, tx.type);

    return `
      <button type="button" class="tx-item" data-tx-id="${tx.id}">
        <div class="tx-item__left">
          <div class="category-icon category-icon--${tx.type}">${icon}</div>
          <div class="tx-item__info">
            <div class="tx-item__title">${escapeHtml(title)}</div>
            <div class="tx-item__meta">
              <span>${escapeHtml(tx.category)}</span>
              <span>·</span>
              <span>${escapeHtml(walletLabel)}</span>
            </div>
          </div>
        </div>
        <div class="tx-item__right">
          <div class="tx-item__amount tx-item__amount--${tx.type} tabular">${formatIDR(tx.amount, true, tx.type)}</div>
          <div class="tx-item__type-tag">${tx.date}</div>
        </div>
      </button>
    `;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderHome() {
    const monthTxs = getPeriodTransactions('monthly');
    const income = monthTxs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = monthTxs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

    $('#home-total-balance').textContent = formatIDR(getTotalBalance());
    $('#home-month-income').textContent = formatIDR(income);
    $('#home-month-expense').textContent = formatIDR(expense);

    // Wallets Strip
    const strip = $('#home-wallets-strip');
    strip.innerHTML = state.wallets
      .filter((w) => !w.archived)
      .map((w) => `
        <button type="button" class="wallet-card" data-wallet-filter="${w.id}">
          <div class="wallet-card__top">
            <div class="wallet-card__icon">${w.icon}</div>
            <span class="wallet-card__type">${escapeHtml(w.type)}</span>
          </div>
          <div>
            <div class="wallet-card__name">${escapeHtml(w.name)}</div>
            <div class="wallet-card__balance tabular">${formatIDR(getWalletBalance(w.id))}</div>
          </div>
        </button>
      `).join('') + `
      <button type="button" class="wallet-card wallet-card--add" id="btn-add-wallet-card">
        <span style="font-size: 18px;">+</span>
        <span>Add Wallet</span>
      </button>
    `;

    // Monthly Budget Preview (Overall)
    const overall = state.budgets[0];
    const previewEl = $('#home-budget-preview');
    if (overall) {
      const pct = Math.round((expense / overall.limit) * 100);
      const fillClass = pct >= 100 ? 'progress-fill--negative' : pct >= 80 ? 'progress-fill--warning' : 'progress-fill--positive';
      const badge = pct >= 100
        ? '<span class="badge badge--negative">100% Exceeded</span>'
        : pct >= 80
          ? '<span class="badge badge--warning">80% Warning</span>'
          : '<span class="badge badge--positive">On Track</span>';

      previewEl.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
          <span style="font-weight: 600; font-size: 14px;">${escapeHtml(overall.category)} Budget</span>
          ${badge}
        </div>
        <div class="progress-track" style="margin-bottom: 8px;">
          <div class="progress-fill ${fillClass}" style="width: ${Math.min(pct, 100)}%;"></div>
        </div>
        <div style="display: flex; justify-content: space-between; font-size: 12px; color: var(--color-text-muted);">
          <span class="tabular">Spent: <strong>${formatIDR(expense)}</strong></span>
          <span class="tabular">Limit: ${formatIDR(overall.limit)} (${pct}%)</span>
        </div>
      `;
    }

    // Saving Goal Preview
    const activeGoal = state.goals.find((g) => g.status === 'Active') || state.goals[0];
    const goalPreview = $('#home-goal-preview');
    if (activeGoal) {
      const pct = Math.min(100, Math.round((activeGoal.allocated / activeGoal.target) * 100));
      goalPreview.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
          <span style="font-weight: 600; font-size: 14px;">🎯 ${escapeHtml(activeGoal.name)}</span>
          <span class="badge badge--neutral tabular">${pct}%</span>
        </div>
        <div class="progress-track" style="margin-bottom: 8px;">
          <div class="progress-fill progress-fill--positive" style="width: ${pct}%;"></div>
        </div>
        <div style="display: flex; justify-content: space-between; font-size: 12px; color: var(--color-text-muted);">
          <span class="tabular">${formatIDR(activeGoal.allocated)} saved</span>
          <span class="tabular">Target: ${formatIDR(activeGoal.target)}</span>
        </div>
      `;
    }

    // Recent Transactions (top 4)
    const recent = [...state.transactions]
      .filter((t) => !t.voided)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 4);
    $('#home-recent-tx').innerHTML = recent.length
      ? recent.map(renderTransactionRow).join('')
      : renderEmptyState('No transactions yet', 'Tap the + button below to record your first income or expense.');
  }

  function renderEmptyState(title, desc) {
    return `
      <div class="empty-state">
        <div class="empty-state__icon">📄</div>
        <h3 class="empty-state__title">${escapeHtml(title)}</h3>
        <p class="empty-state__desc">${escapeHtml(desc)}</p>
      </div>
    `;
  }

  function renderActivity() {
    // Wallet filter chips
    const walletRow = $('#activity-wallet-filters');
    walletRow.innerHTML = `<button type="button" class="filter-chip ${state.activityFilters.walletId === 'all' ? 'is-active' : ''}" data-filter-wallet="all">All Wallets</button>` +
      state.wallets.map((w) => `
        <button type="button" class="filter-chip ${state.activityFilters.walletId === w.id ? 'is-active' : ''}" data-filter-wallet="${w.id}">${escapeHtml(w.name)}</button>
      `).join('');

    const q = state.activityFilters.search.trim().toLowerCase();
    const filtered = state.transactions
      .filter((t) => !t.voided)
      .filter((t) => state.activityFilters.type === 'all' || t.type === state.activityFilters.type)
      .filter((t) => state.activityFilters.walletId === 'all' || t.walletId === state.activityFilters.walletId || t.destWalletId === state.activityFilters.walletId)
      .filter((t) => {
        if (!q) return true;
        const w = state.wallets.find((x) => x.id === t.walletId);
        return (t.description || '').toLowerCase().includes(q) ||
               t.category.toLowerCase().includes(q) ||
               (w?.name || '').toLowerCase().includes(q);
      })
      .sort((a, b) => b.date.localeCompare(a.date));

    const container = $('#activity-tx-container');
    if (!filtered.length) {
      container.innerHTML = renderEmptyState('No matching transactions', 'Try clearing your search or changing the active filters.');
      return;
    }

    // Group by date
    const groups = {};
    for (const tx of filtered) {
      groups[tx.date] = groups[tx.date] || [];
      groups[tx.date].push(tx);
    }

    container.innerHTML = Object.keys(groups)
      .sort((a, b) => b.localeCompare(a))
      .map((date) => `
        <div>
          <div class="tx-date-group">${date === '2026-12-02' ? 'Today · ' + date : date}</div>
          <div class="tx-list">${groups[date].map(renderTransactionRow).join('')}</div>
        </div>
      `).join('');
  }

  function renderInsights() {
    const txs = getPeriodTransactions(state.insightsPeriod);
    const income = txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const netCashFlow = income - expense;
    // PRD 5.6: If income is zero, savings rate must be shown as unavailable
    const savingsRate = income > 0 ? `${Math.round((netCashFlow / income) * 100)}%` : 'Unavailable';

    // Breakdown by category
    const byCat = {};
    for (const t of txs.filter((x) => x.type === 'expense')) {
      byCat[t.category] = (byCat[t.category] || 0) + t.amount;
    }
    const sortedCats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    const largestCat = sortedCats[0] ? sortedCats[0][0] : '—';
    const avgDaily = Math.round(expense / (state.insightsPeriod === 'weekly' ? 7 : 30));

    $('#insights-metrics-grid').innerHTML = `
      <div class="metric-tile">
        <div class="metric-tile__label">Total Income</div>
        <div class="metric-tile__value tabular" style="color: var(--color-positive-text);">${formatIDR(income)}</div>
        <div class="metric-tile__sub">Transfers excluded</div>
      </div>
      <div class="metric-tile">
        <div class="metric-tile__label">Total Expenses</div>
        <div class="metric-tile__value tabular" style="color: var(--color-negative-text);">${formatIDR(expense)}</div>
        <div class="metric-tile__sub">Avg ${formatIDR(avgDaily)}/day</div>
      </div>
      <div class="metric-tile">
        <div class="metric-tile__label">Net Cash Flow</div>
        <div class="metric-tile__value tabular">${formatIDR(netCashFlow)}</div>
        <div class="metric-tile__sub">Savings rate: ${savingsRate}</div>
      </div>
      <div class="metric-tile">
        <div class="metric-tile__label">Largest Expense</div>
        <div class="metric-tile__value">${escapeHtml(largestCat)}</div>
        <div class="metric-tile__sub">${sortedCats[0] ? formatIDR(sortedCats[0][1]) : 'No expenses'}</div>
      </div>
    `;

    // Cash Flow Chart (4-month visual comparison)
    const chartData = [
      { label: 'Sep', inc: 82, exp: 54 },
      { label: 'Oct', inc: 88, exp: 62 },
      { label: 'Nov', inc: 92, exp: 48 },
      { label: 'Dec', inc: Math.min(95, Math.max(20, Math.round(income / 120000))), exp: Math.min(95, Math.max(12, Math.round(expense / 120000))) }
    ];
    $('#insights-cashflow-chart').innerHTML = chartData.map((d) => `
      <div class="chart-bar-col">
        <div class="chart-bar-pair">
          <div class="chart-bar chart-bar--in" style="height: ${d.inc}%;" title="Income"></div>
          <div class="chart-bar chart-bar--out" style="height: ${d.exp}%;" title="Expense"></div>
        </div>
        <span class="chart-bar-label">${d.label}</span>
      </div>
    `).join('');

    // Expense Breakdown
    const breakdownEl = $('#insights-expense-breakdown');
    if (!sortedCats.length) {
      breakdownEl.innerHTML = `<div style="font-size: 13px; color: var(--color-text-muted);">No expenses recorded in this period.</div>`;
    } else {
      breakdownEl.innerHTML = sortedCats.map(([cat, val]) => {
        const pct = expense > 0 ? Math.round((val / expense) * 100) : 0;
        return `
          <div class="breakdown-row">
            <div class="breakdown-row__head">
              <span>${getCategoryIcon(cat, 'expense')} <strong>${escapeHtml(cat)}</strong></span>
              <span class="tabular">${formatIDR(val)} <span style="color: var(--color-text-subtle);">(${pct}%)</span></span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width: ${pct}%;"></div>
            </div>
          </div>
        `;
      }).join('');
    }

    // Budgets List (PRD 5.5: 80% and 100% warnings)
    const monthExpenses = getPeriodTransactions('monthly').filter((t) => t.type === 'expense');
    $('#insights-budgets-list').innerHTML = state.budgets.map((b) => {
      const spent = b.category === 'Overall'
        ? monthExpenses.reduce((s, t) => s + t.amount, 0)
        : monthExpenses.filter((t) => t.category === b.category).reduce((s, t) => s + t.amount, 0);
      const pct = Math.round((spent / b.limit) * 100);
      const fillClass = pct >= 100 ? 'progress-fill--negative' : pct >= 80 ? 'progress-fill--warning' : 'progress-fill--positive';
      const statusBadge = pct >= 100
        ? '<span class="badge badge--negative">100% Exceeded</span>'
        : pct >= 80
          ? '<span class="badge badge--warning">80% Warning</span>'
          : '<span class="badge badge--positive">Safe</span>';

      return `
        <div class="budget-item">
          <div class="budget-item__top">
            <div class="budget-item__title">${escapeHtml(b.category)}</div>
            ${statusBadge}
          </div>
          <div class="progress-track">
            <div class="progress-fill ${fillClass}" style="width: ${Math.min(pct, 100)}%;"></div>
          </div>
          <div class="budget-item__numbers tabular">
            <span>${formatIDR(spent)} spent</span>
            <span>Limit ${formatIDR(b.limit)} (${pct}%)</span>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderGoals() {
    const totalAllocated = state.goals.reduce((s, g) => s + g.allocated, 0);
    $('#goals-total-allocated').textContent = formatIDR(totalAllocated);

    $('#goals-list').innerHTML = state.goals.map((g) => {
      const pct = Math.min(100, Math.round((g.allocated / g.target) * 100));
      const isDone = g.allocated >= g.target || g.status === 'Completed';
      return `
        <div class="goal-card">
          <div class="goal-card__top">
            <div>
              <div class="goal-card__name">${escapeHtml(g.name)}</div>
              <div class="goal-card__date">${g.targetDate ? 'Target: ' + g.targetDate : 'No deadline'}</div>
            </div>
            <span class="badge ${isDone ? 'badge--positive' : 'badge--neutral'}">${isDone ? 'Completed' : 'Active'}</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill progress-fill--positive" style="width: ${pct}%;"></div>
          </div>
          <div class="goal-card__amounts tabular">
            <span><strong>${formatIDR(g.allocated)}</strong> allocated</span>
            <span style="color: var(--color-text-muted);">${formatIDR(g.target)} (${pct}%)</span>
          </div>
          <div class="goal-card__actions">
            <button type="button" class="btn btn--secondary btn--sm" style="flex: 1;" data-goal-add="${g.id}">+ Rp 250k</button>
            <button type="button" class="btn btn--outline btn--sm" style="flex: 1;" data-goal-sub="${g.id}">- Withdraw</button>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderAll() {
    renderHome();
    renderActivity();
    renderInsights();
    renderGoals();
    updateSyncUI();
  }

  // ==================== Sheets & Forms ====================
  function openSheet(id) {
    $(`#${id}`).classList.add('is-open');
  }

  function closeSheet(id) {
    $(`#${id}`).classList.remove('is-open');
  }

  function populateWalletSelects() {
    const opts = state.wallets
      .filter((w) => !w.archived)
      .map((w) => `<option value="${w.id}">${escapeHtml(w.name)} (${formatIDR(getWalletBalance(w.id))})</option>`)
      .join('');
    $('#tx-wallet').innerHTML = opts;
    $('#tx-dest-wallet').innerHTML = opts;
    if (state.wallets.length > 1) {
      $('#tx-dest-wallet').selectedIndex = 1;
    }
  }

  function renderCategoryGrid() {
    const type = state.txForm.type;
    if (type === 'transfer') return;
    const list = CATEGORIES[type];
    if (!list.some((c) => c.id === state.txForm.category)) {
      state.txForm.category = list[0].id;
    }
    $('#tx-category-grid').innerHTML = list.map((c) => `
      <button type="button" class="category-pill ${state.txForm.category === c.id ? 'is-selected' : ''}" data-cat-id="${c.id}">
        <span style="font-size: 16px;">${c.icon}</span>
        <span>${c.label}</span>
      </button>
    `).join('');
  }

  function openTransactionSheet(defaultType = 'expense') {
    state.txForm.type = defaultType;
    $$('#tx-type-tabs .segmented-control__btn').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.txType === defaultType);
    });
    const isTransfer = defaultType === 'transfer';
    $('#tx-dest-wallet-group').style.display = isTransfer ? 'flex' : 'none';
    $('#tx-category-group').style.display = isTransfer ? 'none' : 'flex';
    $('#tx-wallet-label').textContent = isTransfer ? 'Source Wallet' : 'Wallet';
    $('#tx-amount').value = '';
    $('#tx-desc').value = '';
    $('#tx-notes').value = '';
    $('#tx-date').value = '2026-12-02';
    $('#tx-amount-error').classList.remove('is-visible');
    $('#tx-transfer-error').classList.remove('is-visible');
    populateWalletSelects();
    renderCategoryGrid();
    openSheet('sheet-transaction');
  }

  function openTxDetail(txId) {
    const tx = state.transactions.find((t) => t.id === txId);
    if (!tx) return;
    const w = state.wallets.find((x) => x.id === tx.walletId);
    const dw = tx.destWalletId ? state.wallets.find((x) => x.id === tx.destWalletId) : null;

    $('#tx-detail-body').innerHTML = `
      <div class="card card--subtle" style="text-align: center;">
        <div style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--color-text-muted);">${tx.type}</div>
        <div class="tabular" style="font-family: var(--font-display); font-size: 26px; font-weight: 800; margin: 4px 0;">${formatIDR(tx.amount, true, tx.type)}</div>
        <div style="font-size: 13px; color: var(--color-text-muted);">${escapeHtml(tx.description || tx.category)}</div>
      </div>
      <div class="settings-group">
        <div class="settings-row"><span>Wallet</span><strong>${escapeHtml(w?.name || '')}${dw ? ' → ' + escapeHtml(dw.name) : ''}</strong></div>
        <div class="settings-row"><span>Category</span><strong>${escapeHtml(tx.category)}</strong></div>
        <div class="settings-row"><span>Date</span><strong class="tabular">${tx.date}</strong></div>
        ${tx.notes ? `<div class="settings-row"><span>Notes</span><span>${escapeHtml(tx.notes)}</span></div>` : ''}
      </div>
      <button type="button" class="btn btn--danger btn--full" id="btn-void-tx" data-void-id="${tx.id}">Delete Transaction</button>
    `;
    openSheet('sheet-tx-detail');
  }

  // ==================== Event Bindings ====================
  // Bottom Tab Bar & Quick Links
  $$('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.addEventListener('click', (e) => {
    const navBtn = e.target.closest('[data-nav]');
    if (navBtn) switchTab(navBtn.dataset.nav);

    const closeBtn = e.target.closest('[data-close-sheet]');
    if (closeBtn) closeSheet(closeBtn.dataset.closeSheet);

    if (e.target.classList.contains('sheet-backdrop')) {
      e.target.classList.remove('is-open');
    }

    const txItem = e.target.closest('[data-tx-id]');
    if (txItem) openTxDetail(txItem.dataset.txId);

    const walletFilterCard = e.target.closest('[data-wallet-filter]');
    if (walletFilterCard) {
      state.activityFilters.walletId = walletFilterCard.dataset.walletFilter;
      switchTab('activity');
      renderActivity();
    }

    if (e.target.closest('#btn-add-wallet-card')) openSheet('sheet-wallet');

    const catPill = e.target.closest('[data-cat-id]');
    if (catPill) {
      state.txForm.category = catPill.dataset.catId;
      renderCategoryGrid();
    }

    const voidBtn = e.target.closest('#btn-void-tx');
    if (voidBtn) {
      const tx = state.transactions.find((t) => t.id === voidBtn.dataset.voidId);
      if (tx && confirm('Delete this transaction? Balances and budgets will recalculate.')) {
        tx.voided = true;
        closeSheet('sheet-tx-detail');
        queueSyncOperation();
        renderAll();
        showToast('Transaction deleted');
      }
    }

    const goalAdd = e.target.closest('[data-goal-add]');
    if (goalAdd) {
      const g = state.goals.find((x) => x.id === goalAdd.dataset.goalAdd);
      if (g) {
        g.allocated += 250000;
        if (g.allocated >= g.target) g.status = 'Completed';
        queueSyncOperation();
        renderAll();
        showToast(`Allocated Rp 250.000 to ${g.name}`);
      }
    }

    const goalSub = e.target.closest('[data-goal-sub]');
    if (goalSub) {
      const g = state.goals.find((x) => x.id === goalSub.dataset.goalSub);
      if (g && g.allocated >= 100000) {
        g.allocated -= 100000;
        if (g.allocated < g.target) g.status = 'Active';
        queueSyncOperation();
        renderAll();
        showToast(`Withdrew Rp 100.000 from ${g.name}`);
      } else {
        showToast('Insufficient allocated funds');
      }
    }
  });

  // FAB & Transfer
  $('#btn-fab-add').addEventListener('click', () => openTransactionSheet('expense'));
  $('#btn-open-transfer').addEventListener('click', () => openTransactionSheet('transfer'));
  $('#btn-open-budget-sheet').addEventListener('click', () => openSheet('sheet-budget'));
  $('#btn-open-goal-sheet').addEventListener('click', () => openSheet('sheet-goal'));

  // Transaction Type Tabs
  $$('#tx-type-tabs .segmented-control__btn').forEach((btn) => {
    btn.addEventListener('click', () => openTransactionSheet(btn.dataset.txType));
  });

  // Save Transaction Form (PRD 6.2 & 6.3)
  $('#form-transaction').addEventListener('submit', (e) => {
    e.preventDefault();
    const amount = parseInt($('#tx-amount').value, 10);
    const walletId = $('#tx-wallet').value;
    const destWalletId = $('#tx-dest-wallet').value;
    const type = state.txForm.type;

    $('#tx-amount-error').classList.remove('is-visible');
    $('#tx-transfer-error').classList.remove('is-visible');

    if (!amount || amount <= 0) {
      $('#tx-amount-error').classList.add('is-visible');
      return;
    }
    if (type === 'transfer' && walletId === destWalletId) {
      $('#tx-transfer-error').classList.add('is-visible');
      return;
    }

    state.transactions.unshift({
      id: 'tx-' + Date.now(),
      type,
      amount,
      walletId,
      destWalletId: type === 'transfer' ? destWalletId : undefined,
      category: type === 'transfer' ? 'Transfer' : state.txForm.category,
      date: $('#tx-date').value || '2026-12-02',
      description: $('#tx-desc').value.trim(),
      notes: $('#tx-notes').value.trim()
    });

    closeSheet('sheet-transaction');
    queueSyncOperation();
    renderAll();
    showToast(state.isOffline ? 'Saved locally (queued for sync)' : 'Transaction saved');
  });

  // Save Wallet Form
  $('#form-wallet').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#wallet-name').value.trim();
    const type = $('#wallet-type').value;
    const opening = parseInt($('#wallet-opening').value, 10) || 0;
    if (!name) return;
    const icon = type === 'Bank' ? '🏦' : type === 'E-wallet' ? '📱' : '💵';
    state.wallets.push({ id: 'w-' + Date.now(), name, type, currency: 'IDR', openingBalance: opening, icon, archived: false });
    $('#wallet-name').value = '';
    $('#wallet-opening').value = '0';
    closeSheet('sheet-wallet');
    queueSyncOperation();
    renderAll();
    showToast(`Wallet "${name}" created`);
  });

  // Save Budget Form
  $('#form-budget').addEventListener('submit', (e) => {
    e.preventDefault();
    const category = $('#budget-category').value;
    const limit = parseInt($('#budget-limit').value, 10);
    if (!limit || limit <= 0) return;
    const existing = state.budgets.find((b) => b.category === category);
    if (existing) existing.limit = limit;
    else state.budgets.push({ id: 'b-' + Date.now(), category, limit });
    $('#budget-limit').value = '';
    closeSheet('sheet-budget');
    queueSyncOperation();
    renderAll();
    showToast(`Budget for ${category} saved`);
  });

  // Save Goal Form
  $('#form-goal').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#goal-name').value.trim();
    const target = parseInt($('#goal-target').value, 10);
    if (!name || !target) return;
    state.goals.push({
      id: 'g-' + Date.now(),
      name,
      target,
      allocated: 0,
      targetDate: $('#goal-date').value || '',
      status: 'Active'
    });
    $('#goal-name').value = '';
    $('#goal-target').value = '';
    closeSheet('sheet-goal');
    queueSyncOperation();
    renderAll();
    showToast(`Goal "${name}" created`);
  });

  // Activity Filters
  $('#activity-search').addEventListener('input', (e) => {
    state.activityFilters.search = e.target.value;
    renderActivity();
  });

  $$('#activity-type-filters .filter-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      state.activityFilters.type = chip.dataset.filterType;
      $$('#activity-type-filters .filter-chip').forEach((c) => c.classList.toggle('is-active', c === chip));
      renderActivity();
    });
  });

  $('#activity-wallet-filters').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-filter-wallet]');
    if (!chip) return;
    state.activityFilters.walletId = chip.dataset.filterWallet;
    renderActivity();
  });

  // Insights Period Switcher
  $$('#insights-period-control .segmented-control__btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.insightsPeriod = btn.dataset.period;
      $$('#insights-period-control .segmented-control__btn').forEach((b) => b.classList.toggle('is-active', b === btn));
      const labels = { weekly: 'This Week', monthly: 'Dec 2026', yearly: '2026', custom: 'Nov–Dec 2026' };
      $('#insights-period-label').textContent = labels[state.insightsPeriod];
      renderInsights();
    });
  });

  // Privacy Balance Toggle
  $('#btn-toggle-privacy').addEventListener('click', () => {
    state.hideBalances = !state.hideBalances;
    renderAll();
  });

  // Theme Toggle (Toolbar + Profile Switch)
  function toggleTheme() {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', state.theme);
    $('#theme-label').textContent = state.theme === 'light' ? 'Light' : 'Dark';
    const sw = $('#switch-dark-theme');
    sw.classList.toggle('is-on', state.theme === 'dark');
    sw.setAttribute('aria-checked', String(state.theme === 'dark'));
  }

  $('#btn-toggle-theme').addEventListener('click', toggleTheme);
  $('#switch-dark-theme').addEventListener('click', toggleTheme);

  // Generic Switches
  ['#switch-biometric', '#switch-alerts'].forEach((sel) => {
    $(sel).addEventListener('click', (e) => {
      const btn = e.currentTarget;
      const next = !btn.classList.contains('is-on');
      btn.classList.toggle('is-on', next);
      btn.setAttribute('aria-checked', String(next));
    });
  });

  // Offline Simulation Toggle
  $('#btn-toggle-offline').addEventListener('click', () => {
    state.isOffline = !state.isOffline;
    if (!state.isOffline && state.outboxCount > 0) {
      const synced = state.outboxCount;
      state.outboxCount = 0;
      showToast(`Reconnected — synced ${synced} queued record(s)`);
    } else {
      showToast(state.isOffline ? 'Switched to Offline mode' : 'Back Online');
    }
    updateSyncUI();
  });

  $('#btn-sync-now').addEventListener('click', () => {
    if (state.isOffline) {
      showToast('Cannot sync while offline');
      return;
    }
    state.outboxCount = 0;
    queueSyncOperation();
    showToast('Cloud sync complete');
  });

  // Export CSV
  $('#btn-export-csv').addEventListener('click', () => {
    const header = 'id,type,amount_idr,wallet,category,date,description\n';
    const rows = state.transactions
      .filter((t) => !t.voided)
      .map((t) => `${t.id},${t.type},${t.amount},${t.walletId},${t.category},${t.date},"${(t.description || '').replace(/"/g, '""')}"`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'montra-transactions.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported montra-transactions.csv');
  });

  // Account Actions
  $('#btn-logout').addEventListener('click', () => {
    if (confirm('Log out of Montra? Local credentials will be cleared.')) {
      $('#onboarding-overlay').classList.add('is-open');
      $('#onboarding-step-1').style.display = 'flex';
      $('#onboarding-step-2').style.display = 'none';
    }
  });

  $('#btn-delete-account').addEventListener('click', () => {
    if (confirm('Delete your Montra account and all financial records? This action cannot be undone.')) {
      showToast('Account deletion request submitted');
    }
  });

  // Onboarding Overlay (PRD 6.1)
  function openOnboarding() {
    $('#onboarding-step-1').style.display = 'flex';
    $('#onboarding-step-2').style.display = 'none';
    $('#onboarding-overlay').classList.add('is-open');
  }

  $('#btn-open-onboarding').addEventListener('click', openOnboarding);
  $('#btn-preview-onboarding').addEventListener('click', openOnboarding);
  $('#btn-close-onboarding').addEventListener('click', () => $('#onboarding-overlay').classList.remove('is-open'));

  const goStep2 = () => {
    $('#onboarding-step-1').style.display = 'none';
    $('#onboarding-step-2').style.display = 'flex';
  };
  $('#btn-onboard-google').addEventListener('click', goStep2);
  $('#btn-onboard-next').addEventListener('click', goStep2);

  $('#btn-onboard-finish').addEventListener('click', () => {
    const name = $('#onboard-wallet-name').value.trim();
    const type = $('#onboard-wallet-type').value;
    const bal = parseInt($('#onboard-wallet-balance').value, 10) || 0;
    if (name && !state.wallets.some((w) => w.name.toLowerCase() === name.toLowerCase())) {
      const icon = type === 'Bank' ? '🏦' : type === 'E-wallet' ? '📱' : '💵';
      state.wallets.push({ id: 'w-' + Date.now(), name, type, currency: 'IDR', openingBalance: bal, icon, archived: false });
      renderAll();
    }
    $('#onboarding-overlay').classList.remove('is-open');
    switchTab('home');
    showToast('Welcome to Montra');
  });

  // Initial Render
  renderAll();
})();
