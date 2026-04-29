// ===== LOGIN LOGIC =====
const DEMO_EMAIL    = 'demo@smartspend.app';
const DEMO_PASSWORD = 'Spend@2024';

function fillDemo() {
    document.getElementById('login-email').value    = DEMO_EMAIL;
    document.getElementById('login-password').value = DEMO_PASSWORD;
}

function togglePassword() {
    const inp  = document.getElementById('login-password');
    const icon = document.querySelector('#toggle-pw i');
    if (inp.type === 'password') {
        inp.type = 'text';
        icon.className = 'fa-solid fa-eye-slash';
    } else {
        inp.type = 'password';
        icon.className = 'fa-solid fa-eye';
    }
}

function showApp() {
    const loginPage = document.getElementById('login-page');
    const appRoot   = document.getElementById('app-root');
    document.body.classList.remove('on-login');
    loginPage.style.transition = 'opacity 0.3s ease';
    loginPage.style.opacity    = '0';
    setTimeout(() => {
        loginPage.style.display = 'none';
        appRoot.style.display   = 'block';
        appRoot.style.opacity   = '0';
        appRoot.style.transition = 'opacity 0.3s ease';
        requestAnimationFrame(() => { appRoot.style.opacity = '1'; });
        setUserHeader();
        init();
    }, 300);
}

function setUserHeader() {
    const name    = localStorage.getItem('smartspend_username') || 'Demo User';
    const initial = name.charAt(0).toUpperCase();
    const el = document.getElementById('header-username');
    const av = document.getElementById('user-avatar-circle');
    if (el) el.textContent = name;
    if (av) av.textContent = initial;
}

function logoutUser() {
    if (!confirm('Are you sure you want to logout?')) return;
    localStorage.removeItem('smartspend_auth');
    localStorage.removeItem('smartspend_username');
    location.reload();
}

function isValidSession() {
    return localStorage.getItem('smartspend_auth') === '1';
}

document.addEventListener('DOMContentLoaded', () => {
    const loginPage       = document.getElementById('login-page');
    const appRoot         = document.getElementById('app-root');
    const loginForm       = document.getElementById('login-form');
    const loginError      = document.getElementById('login-error');
    const loginBtn        = document.getElementById('login-submit');
    const loginBtnText    = document.getElementById('login-btn-text');
    const loginEmailEl    = document.getElementById('login-email');
    const loginPasswordEl = document.getElementById('login-password');

    // ---- Auto-login if valid session exists ----
    if (isValidSession()) {
        loginPage.style.display = 'none';
        appRoot.style.display   = 'block';
        document.body.classList.remove('on-login');
        setUserHeader();
        init();
        return; // Stop here — don't bind login form
    }

    // ---- Show login page ----
    loginPage.style.display = 'flex';
    appRoot.style.display   = 'none';
    document.body.classList.add('on-login');

    // ---- Handle form submit ----
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const enteredEmail = loginEmailEl.value.trim().toLowerCase();
        const enteredPass  = loginPasswordEl.value.trim();

        // Guard: empty fields
        if (!enteredEmail || !enteredPass) {
            loginError.textContent = '⚠️ Please fill in both fields.';
            loginError.classList.remove('hidden');
            return;
        }

        // Show loading
        loginBtn.classList.add('loading');
        loginBtnText.textContent = 'Signing in…';
        loginError.classList.add('hidden');

        setTimeout(() => {
            // Accept any valid email format + password of min 4 chars
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            const validEmail = emailRegex.test(enteredEmail);
            const validPass  = enteredPass.length >= 4;

            if (validEmail && validPass) {
                // ✅ Login success - save entered email as username
                localStorage.setItem('smartspend_auth', '1');
                const userName = enteredEmail.split('@')[0];
                const displayName = userName.charAt(0).toUpperCase() + userName.slice(1);
                localStorage.setItem('smartspend_username', displayName);
                showApp();
            } else {
                // ❌ Invalid format
                loginBtn.classList.remove('loading');
                loginBtnText.textContent = 'Sign In';
                let msg = '';
                if (!validEmail) msg = '<i class="fa-solid fa-circle-exclamation"></i> Please enter a valid email address.';
                else if (!validPass) msg = '<i class="fa-solid fa-circle-exclamation"></i> Password must be at least 4 characters.';
                loginError.innerHTML = msg;
                loginError.classList.remove('hidden');
                loginPasswordEl.value = '';
                loginPasswordEl.focus();

                // Shake card
                const card = document.querySelector('.login-card');
                card.style.animation = 'none';
                card.offsetHeight;
                card.style.animation = 'shake 0.4s ease';
            }
        }, 800);
    });
});




// ===== SERVICE WORKER (PWA - Offline + Install on Device) =====
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .catch(err => console.warn('SW registration failed:', err));
    });
}

// ===== LOCAL DATA PERSISTENCE HELPERS =====

function saveTransactions() {
    localStorage.setItem('smartspend_txs', JSON.stringify(transactions));
}

function exportData() {
    if (transactions.length === 0) {
        alert("No transactions to export!");
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    // Title
    doc.setFontSize(18);
    doc.text("Smart Spend - Transaction Report", 14, 22);
    
    // Subtitle
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 30);
    doc.text(`Currency: ${currentCurrency} (${currencySymbols[currentCurrency]})`, 14, 36);

    // Filter sorted transactions (newest first)
    const sortedTxs = [...transactions].sort((a,b) => new Date(b.date) - new Date(a.date));

    // Prepare table data
    const tableRows = sortedTxs.map(t => [
        new Date(t.date).toLocaleDateString(),
        t.category,
        t.notes || "-",
        t.type.toUpperCase(),
        `${t.type === 'income' ? '+' : '-'}${formatMoney(t.amount)}`
    ]);

    // Generate Table
    doc.autoTable({
        startY: 45,
        head: [['Date', 'Category', 'Notes', 'Type', 'Amount']],
        body: tableRows,
        theme: 'striped',
        headStyles: { fillStyle: '#6366f1' },
        columnStyles: {
            4: { halign: 'right', fontStyle: 'bold' }
        },
        didParseCell: function(data) {
            if (data.column.index === 4) {
               const val = data.cell.raw;
               if (val.startsWith('+')) data.cell.styles.textColor = [16, 185, 129]; // Success Green
               if (val.startsWith('-')) data.cell.styles.textColor = [239, 68, 68]; // Danger Red
            }
        }
    });

    // Save PDF
    doc.save(`SmartSpend_Report_${new Date().toISOString().split('T')[0]}.pdf`);
}

function importData(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const parsed = JSON.parse(e.target.result);
            if (parsed.transactions && Array.isArray(parsed.transactions)) {
                transactions = parsed.transactions;
                saveTransactions();
                if (parsed.currency) {
                    currentCurrency = parsed.currency;
                    localStorage.setItem('smartspend_currency', currentCurrency);
                }
                refreshAll();
                alert(`✅ Imported ${transactions.length} transactions successfully!`);
            } else {
                alert('❌ Invalid backup file.');
            }
        } catch {
            alert('❌ Could not read file. Make sure it is a valid Smart Spend backup.');
        }
    };
    reader.readAsText(file);
}

// ===== MAIN APP JS =====

const body = document.body;
let transactions = JSON.parse(localStorage.getItem('smartspend_txs')) || [];
let currentCurrency = localStorage.getItem('smartspend_currency') || 'USD';
let isDark = localStorage.getItem('smartspend_theme') === 'dark';

// Currency Maps & Mock Rates (base USD)
const currencySymbols = { 'USD': '$', 'EUR': '€', 'INR': '₹' };
const exchangeRates = { 'USD': 1, 'EUR': 0.92, 'INR': 83.1 };

// Charts
let weeklyChartInstance = null;
let categoryChartInstance = null;

// DOM Elements
const themeToggle = document.getElementById('theme-toggle');
const currencySelector = document.getElementById('currency-selector');
const balanceEl = document.getElementById('total-balance');
const incomeEl = document.getElementById('total-income');
const expenseEl = document.getElementById('total-expense');
const mostUsedGrid = document.getElementById('most-used-grid');
const mostUsedGroup = document.getElementById('most-used-group');
const txListEl = document.getElementById('transaction-list');
const noTxMsg = document.getElementById('no-tx-message');

// Navigation DOM
const navItems = document.querySelectorAll('.nav-item');
const pageViews = document.querySelectorAll('.page-view');

// Modal DOM
const addModal = document.getElementById('addModal');
const addForm = document.getElementById('add-form');
const mAmount = document.getElementById('modal-amount');
const mCategory = document.getElementById('modal-category');
const mDate = document.getElementById('modal-date');
const mType = document.getElementById('modal-type');
const mNotes = document.getElementById('modal-notes');
const mCurrencySym = document.getElementById('modal-currency-sym');
const mSplitToggle = document.getElementById('modal-split-toggle');
const mSplitDetails = document.getElementById('modal-split-details');
const mSplitCount = document.getElementById('modal-split-count');

// Filter DOM
const searchInput = document.getElementById('search-tx');
const filterType = document.getElementById('filter-type');
const filterDate = document.getElementById('filter-date');
const clearFiltersBtn = document.getElementById('clear-filters');

// Category DOM
const catSearchInput = document.getElementById('cat-search');
const categoriesWrapper = document.getElementById('categories-wrapper');

// Icons Mapping
const categoryIcons = {
    // 🏠 Bills & Utilities
    'Electricity': { icon: 'fa-bolt', bg: 'bg-info' },
    'Water': { icon: 'fa-droplet', bg: 'bg-cyan' },
    'Gas': { icon: 'fa-fire-flame-simple', bg: 'bg-orange' },
    'Wifi / Internet': { icon: 'fa-wifi', bg: 'bg-teal' },
    'Mobile Recharge': { icon: 'fa-mobile-screen', bg: 'bg-primary' },
    'Television / OTT': { icon: 'fa-tv', bg: 'bg-purple' },
    // 🛍️ Shopping & Lifestyle
    'Shopping': { icon: 'fa-bag-shopping', bg: 'bg-pink' },
    'Groceries': { icon: 'fa-basket-shopping', bg: 'bg-emerald' },
    'Clothing': { icon: 'fa-shirt', bg: 'bg-indigo' },
    'Electronics': { icon: 'fa-laptop', bg: 'bg-teal' },
    'Online Orders': { icon: 'fa-box', bg: 'bg-orange' },
    // 🍔 Food & Dining
    'Restaurants': { icon: 'fa-utensils', bg: 'bg-warning' },
    'Fast Food': { icon: 'fa-burger', bg: 'bg-danger' },
    'Coffee': { icon: 'fa-mug-hot', bg: 'bg-warning' },
    'Food Delivery': { icon: 'fa-motorcycle', bg: 'bg-danger' },
    // 🚗 Transport & Travel
    'Fuel / Petrol': { icon: 'fa-gas-pump', bg: 'bg-info' },
    'Cab / Taxi': { icon: 'fa-taxi', bg: 'bg-orange' },
    'Bus / Train': { icon: 'fa-train', bg: 'bg-primary' },
    'Flights': { icon: 'fa-plane', bg: 'bg-cyan' },
    'Parking': { icon: 'fa-square-parking', bg: 'bg-info' },
    // 🏥 Health & Medical
    'Doctor': { icon: 'fa-user-doctor', bg: 'bg-danger' },
    'Medicines': { icon: 'fa-pills', bg: 'bg-emerald' },
    'Tests': { icon: 'fa-vial', bg: 'bg-purple' },
    'Health Insurance': { icon: 'fa-shield-heart', bg: 'bg-emerald' },
    // 💼 Finance & Payments
    'Send Money': { icon: 'fa-paper-plane', bg: 'bg-success' },
    'EMI / Installments': { icon: 'fa-calendar-check', bg: 'bg-orange' },
    'Loan Payment': { icon: 'fa-money-bill-transfer', bg: 'bg-purple' },
    'Credit Card Bill': { icon: 'fa-credit-card', bg: 'bg-indigo' },
    'Investments': { icon: 'fa-chart-line', bg: 'bg-emerald' },
    // 🎮 Entertainment & Fun
    'Movies': { icon: 'fa-film', bg: 'bg-purple' },
    'Games': { icon: 'fa-gamepad', bg: 'bg-indigo' },
    'Subscriptions': { icon: 'fa-repeat', bg: 'bg-cyan' },
    'Events': { icon: 'fa-calendar-day', bg: 'bg-pink' },
    // 🎁 Others
    'Gifts': { icon: 'fa-gift', bg: 'bg-pink' },
    'Donations': { icon: 'fa-hand-holding-heart', bg: 'bg-success' },
    'Deals / Offers': { icon: 'fa-tags', bg: 'bg-indigo' },
    'Miscellaneous': { icon: 'fa-box-open', bg: 'bg-gray' },
    // Base defaults
    'Salary': { icon: 'fa-sack-dollar', bg: 'bg-success' }
};

const getCategoryMeta = (catName) => {
    return categoryIcons[catName] || { icon: 'fa-tag', bg: 'bg-primary' }; /* default fallback */
}


// --- INITIALIZATION ---
function init() {
    // Theme
    if(isDark) {
        body.classList.add('dark-mode');
        const icon = themeToggle.querySelector('i');
        icon.classList.remove('fa-moon');
        icon.classList.add('fa-sun');
    }
    
    // Currency
    currencySelector.value = currentCurrency;
    mCurrencySym.textContent = currencySymbols[currentCurrency];

    bindEvents();
    refreshAll();
}

function refreshAll() {
    updateBalance();
    renderTransactions();
    renderMostUsed();
    renderCharts();
}


// --- EVENT LISTENERS ---
function bindEvents() {
    // Theme toggle
    themeToggle.addEventListener('click', () => {
        body.classList.toggle('dark-mode');
        isDark = body.classList.contains('dark-mode');
        localStorage.setItem('smartspend_theme', isDark ? 'dark' : 'light');
        
        // Update Icon
        const icon = themeToggle.querySelector('i');
        if(isDark) {
            icon.classList.remove('fa-moon');
            icon.classList.add('fa-sun');
        } else {
            icon.classList.remove('fa-sun');
            icon.classList.add('fa-moon');
        }
        
        renderCharts(); // Re-render charts for color updates
    });

    // Currency toggle
    currencySelector.addEventListener('change', (e) => {
        currentCurrency = e.target.value;
        localStorage.setItem('smartspend_currency', currentCurrency);
        mCurrencySym.textContent = currencySymbols[currentCurrency];
        refreshAll();
    });

    // Form submission
    addForm.addEventListener('submit', handleAddTransaction);

    // Filters
    searchInput.addEventListener('input', renderTransactions);
    filterType.addEventListener('change', renderTransactions);
    filterDate.addEventListener('change', renderTransactions);
    
    clearFiltersBtn.addEventListener('click', () => {
        searchInput.value = '';
        filterType.value = 'all';
        filterDate.value = 'all';
        renderTransactions();
    });

    // Split Toggle
    mSplitToggle.addEventListener('change', (e) => {
        if(e.target.checked) mSplitDetails.classList.remove('hidden');
        else mSplitDetails.classList.add('hidden');
    });

    // Category Grid Search
    if(catSearchInput && categoriesWrapper) {
        catSearchInput.addEventListener('input', (e) => {
            const query = e.target.value.toLowerCase();
            const groups = categoriesWrapper.querySelectorAll('.category-group');
            
            groups.forEach(group => {
                let hasVisibleChild = false;
                const items = group.querySelectorAll('.category-item');
                
                items.forEach(item => {
                    const text = item.textContent.toLowerCase();
                    if(text.includes(query)) {
                        item.style.display = 'flex';
                        hasVisibleChild = true;
                    } else {
                        item.style.display = 'none';
                    }
                });
                group.style.display = hasVisibleChild ? 'block' : 'none';
            });
        });
    }

    // Navigation Routing
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            navItems.forEach(n => n.classList.remove('active'));
            pageViews.forEach(v => v.classList.remove('active-view'));
            
            item.classList.add('active');
            const targetId = item.getAttribute('data-target');
            const targetView = document.getElementById(targetId);
            if(targetView) targetView.classList.add('active-view');

            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    });
}


// --- DATA LOGIC & RENDERING ---

// Formatting wrapper handling conversions
function formatMoney(usdAmount) {
    const converted = usdAmount * exchangeRates[currentCurrency];
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currentCurrency,
        maximumFractionDigits: 2
    }).format(converted);
}

function updateBalance() {
    const amounts = transactions.map(t => t.type === 'income' ? t.amount : -t.amount);
    
    const total = amounts.reduce((acc, item) => acc + item, 0);
    const income = amounts.filter(item => item > 0).reduce((acc, item) => acc + item, 0);
    const expense = amounts.filter(item => item < 0).reduce((acc, item) => acc + item, 0) * -1;

    balanceEl.textContent = formatMoney(total);
    incomeEl.textContent = formatMoney(income);
    expenseEl.textContent = formatMoney(expense);

    renderHealthScore(income, expense);
}

function renderHealthScore(income, expense) {
    let score = 50;
    let label = "Neutral";
    let color = '#f59e0b'; // warning
    let text = "Add both income & expenses for a score.";

    if (income > 0) {
        const ratio = expense / income;
        score = Math.max(0, Math.min(100, Math.round((1 - ratio) * 100 + 50)));
        
        if(ratio <= 0.4) { score = Math.max(90, Math.min(100, score)); }
        else if(ratio <= 0.8) { score = Math.max(70, Math.min(89, score)); }
        else if(ratio <= 1.0) { score = Math.max(50, Math.min(69, score)); }
        else { score = Math.max(10, Math.min(49, 100 - (ratio * 30))); }

        if(score >= 80) { label = "Excellent"; color = '#10b981'; text = "Great savings rate!"; }
        else if (score >= 60) { label = "Good"; color = '#6366f1';  text = "Spending is well managed."; }
        else if (score >= 40) { label = "Fair"; color = '#f59e0b'; text = "Nearing your income limit."; }
        else { label = "Poor"; color = '#ef4444'; text = "Expenses exceed income."; }
    } else if (expense > 0) {
        score = 25; label = "Poor"; color = "#ef4444"; text = "No income recorded.";
    } else if (income === 0 && expense === 0) {
        score = 0; label = "Empty"; color = "#64748b"; text = "No data yet.";
    }

    // Update DOM
    if (document.getElementById('health-score-value')) {
        document.getElementById('health-score-value').innerText = score;
        document.getElementById('health-score-label').innerText = label;
        document.getElementById('health-score-label').style.color = color;
        document.getElementById('health-score-circle').style.borderColor = color;
        document.getElementById('health-score-text').innerText = text;
    }
}

function renderMostUsed() {
    if (transactions.length === 0) {
        mostUsedGroup.classList.add('hidden');
        return;
    }
    mostUsedGroup.classList.remove('hidden');

    // Calculate frequencies
    const freq = {};
    transactions.forEach(t => {
        freq[t.category] = (freq[t.category] || 0) + 1;
    });

    // Sort ascending by freq, take top 4
    const topCategories = Object.keys(freq).sort((a,b) => freq[b] - freq[a]).slice(0, 4);

    mostUsedGrid.innerHTML = '';
    topCategories.forEach(cat => {
        const meta = getCategoryMeta(cat);
        // We guess type based on previous entries or defaults to expense
        const sampleTx = transactions.find(t => t.category === cat);
        const type = sampleTx ? sampleTx.type : 'expense';

        mostUsedGrid.innerHTML += `
            <div class="category-item" onclick="openAddModal('${cat}', '${type}')">
                <div class="cat-icon ${meta.bg}"><i class="fa-solid ${meta.icon}"></i></div>
                <span>${cat}</span>
            </div>
        `;
    });
}

function renderTransactions() {
    txListEl.innerHTML = '';
    let filtered = [...transactions].sort((a,b) => new Date(b.date) - new Date(a.date));

    // Apply Type Filter
    const fType = filterType.value;
    if (fType !== 'all') {
        filtered = filtered.filter(t => t.type === fType);
    }

    // Apply Date Filter
    const fDate = filterDate.value;
    if (fDate !== 'all') {
        const days = parseInt(fDate);
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - days);
        filtered = filtered.filter(t => new Date(t.date) >= cutoff);
    }

    // Apply Search
    const searchObj = searchInput.value.toLowerCase();
    if (searchObj.trim() !== '') {
        filtered = filtered.filter(t => 
            t.category.toLowerCase().includes(searchObj) || 
            (t.notes && t.notes.toLowerCase().includes(searchObj))
        );
    }

    if(filtered.length === 0) {
        noTxMsg.classList.remove('hidden');
    } else {
        noTxMsg.classList.add('hidden');
    }

    filtered.forEach(t => {
        const sign = t.type === 'income' ? '+' : '-';
        const colorClass = t.type === 'income' ? 'pos' : 'neg';
        const meta = getCategoryMeta(t.category);

        txListEl.innerHTML += `
            <div class="transaction-item">
                <div class="tx-left">
                    <div class="tx-icon ${meta.bg}"><i class="fa-solid ${meta.icon}" style="color:white;"></i></div>
                    <div class="tx-details">
                        <h4>${t.category} ${t.splitCount ? `<span class="chip" style="font-size:0.65rem; padding:0.15rem 0.4rem; background:var(--bg-page); color:var(--text-muted); border:1px solid var(--border);"><i class="fa-solid fa-user-group"></i> 1/${t.splitCount}</span>` : ''}</h4>
                        <p>${new Date(t.date).toLocaleDateString()} ${t.notes ? '• ' + t.notes : ''}</p>
                    </div>
                </div>
                <div class="tx-right">
                    <div class="tx-amount ${colorClass}">${sign}${formatMoney(t.amount)}</div>
                </div>
            </div>
        `;
    });
}

// --- MODAL LOGIC ---
function openAddModal(category = '', type = 'expense') {
    addModal.classList.add('show');
    addForm.reset();
    
    mDate.value = new Date().toISOString().split('T')[0];
    mType.value = type;
    
    if(category) {
        mCategory.value = category;
        setTimeout(() => mAmount.focus(), 100);
    } else {
        mCategory.value = '';
        setTimeout(() => mAmount.focus(), 100);
    }
}

function closeAddModal() {
    addModal.classList.remove('show');
}

function handleAddTransaction(e) {
    e.preventDefault();

    let rawAmount = +mAmount.value;
    
    // Splitwise Logic
    let splitCount = 1;
    if (mSplitToggle.checked && mSplitCount.value > 1 && mType.value === 'expense') {
        splitCount = parseInt(mSplitCount.value);
        rawAmount = rawAmount / splitCount; // You only pay your portion visually
    }

    let baseUsdAmount = rawAmount / exchangeRates[currentCurrency];

    const transaction = {
        id: Date.now().toString(),
        amount: baseUsdAmount, 
        category: mCategory.value.trim() || 'Other',
        date: mDate.value,
        type: mType.value,
        notes: mNotes.value.trim(),
        splitCount: splitCount > 1 ? splitCount : null
    };

    transactions.push(transaction);
    localStorage.setItem('smartspend_txs', JSON.stringify(transactions));

    closeAddModal();
    refreshAll();
}


// --- CHARTS LOGIC ---

function renderCharts() {
    if (!document.getElementById('weeklyChart')) return;
    
    renderWeeklyChart();
    renderCategoryChart();
}

function getChartColors() {
    return {
        text: isDark ? '#f8fafc' : '#0f172a',
        grid: isDark ? '#334155' : '#e2e8f0',
        primary: '#6366f1',
        success: '#10b981',
        expenses: ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#f97316', '#ec4899']
    };
}

function renderWeeklyChart() {
    const ctx = document.getElementById('weeklyChart').getContext('2d');
    const colors = getChartColors();

    const dates = [];
    const dateLabels = [];
    const spendingData = [];

    // Get last 7 days
    for(let i=6; i>=0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const iosDate = d.toISOString().split('T')[0];
        dates.push(iosDate);
        dateLabels.push(d.toLocaleDateString(undefined, { weekday: 'short' }));
        
        // aggregate expenses for this day
        const dayTotalUsd = transactions
            .filter(t => t.type === 'expense' && t.date === iosDate)
            .reduce((acc, t) => acc + t.amount, 0);
        
        // Convert to selected currency for chart
        spendingData.push(dayTotalUsd * exchangeRates[currentCurrency]);
    }

    if(weeklyChartInstance) weeklyChartInstance.destroy();

    weeklyChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: dateLabels,
            datasets: [{
                label: `Spending (${currencySymbols[currentCurrency]})`,
                data: spendingData,
                borderColor: colors.primary,
                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                borderWidth: 3,
                tension: 0.4,
                fill: true,
                pointBackgroundColor: colors.primary,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { grid: { display: false }, ticks: { color: colors.text } },
                y: { grid: { color: colors.grid }, ticks: { color: colors.text, callback: (v) => currencySymbols[currentCurrency]+v } }
            }
        }
    });
}

function renderCategoryChart() {
    const ctx = document.getElementById('categoryChart').getContext('2d');
    const colors = getChartColors();

    const expenses = transactions.filter(t => t.type === 'expense');
    const totals = {};
    expenses.forEach(t => { totals[t.category] = (totals[t.category] || 0) + t.amount; });

    const labels = Object.keys(totals);
    // Convert to target currency
    const data = Object.values(totals).map(v => v * exchangeRates[currentCurrency]);

    if(categoryChartInstance) categoryChartInstance.destroy();

    categoryChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels.length > 0 ? labels : ['No Expenses'],
            datasets: [{
                data: data.length > 0 ? data : [1],
                backgroundColor: labels.length > 0 ? colors.expenses : ['#cbd5e1'],
                borderWidth: 0,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'right', labels: { color: colors.text } }
            }
        }
    });
}

// Bootstrap is handled by login flow (showApp → init)
