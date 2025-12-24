/**
 * Digital Wallet Fraud Detection System
 * Data Structures Implementation:
 * - Queue: Used for Recent Transactions (Fixed size 3, FIFO)
 * - Stack: Used for Transaction History (LIFO)
 * - List: Simulated with Array for User Management
 */

class Transaction {
  constructor(amount) {
    this.amount = amount;
    this.timestamp = new Date();
    this.id = Math.random().toString(36).substr(2, 9).toUpperCase();
  }
}

class User {
  constructor(userId, initialBalance) {
    this.userId = userId;
    this.balance = initialBalance;
    this.isBlocked = false;
    this.lastTxnTime = 0;

    /**
     * Stack: Transaction History
     * Behavior: Last In, First Out (LIFO)
     */
    this.historyStack = [];

    /**
     * Queue: Recent Transactions
     * Behavior: First In, First Out (FIFO)
     */
    this.recentQueue = [];
  }

  addTransaction(amount) {
    if (this.isBlocked) return false;

    const now = Date.now();

    // Fraud Detection Rules
    const isAmountFraud = amount > 50000;

    // New Velocity Check: 3 transactions in 10 seconds
    let isVelocityFraud = false;
    // To check for 3 transactions in 10 seconds, we need at least 2 previous transactions
    // (making a total of 3 including the current one).
    if (this.historyStack.length >= 2) {
      // Get the timestamp of the transaction that occurred two positions before the current one.
      // If historyStack is [T1, T2], and we're adding T3, then twoTxnsAgo is T1.
      const twoTxnsAgo = this.historyStack[this.historyStack.length - 2];
      // Check if the time difference between the current transaction (now) and
      // the transaction two positions ago is less than 10 seconds (10000 milliseconds).
      if (now - twoTxnsAgo.timestamp.getTime() < 10000) {
        isVelocityFraud = true;
      }
    }

    if (isAmountFraud || isVelocityFraud) {
      this.isBlocked = true;
      let reason = "Security verification required";
      if (isAmountFraud) reason = "Transaction exceeds limit (Max ₹50,000)";
      if (isVelocityFraud) reason = "Velocity burst detected (3 in 10s)";

      console.log(`[Security] Account Paused: ${this.userId} | ${reason}`);

      const alertEl = document.getElementById('fraud-alert');
      alertEl.innerText = `🛡️ Security Alert: ${reason} – Account Paused`;
    }

    // Process Transaction
    const txn = new Transaction(amount);
    this.historyStack.push(txn);
    this.recentQueue.push(txn);

    if (this.recentQueue.length > 3) {
      this.recentQueue.shift();
    }

    this.balance -= amount;
    this.lastTxnTime = now;
    return true;
  }
}

// Global State
let currentUser = null;

// DOM Elements
const elements = {
  pages: {
    home: document.getElementById('home-page'),
    profile: document.getElementById('profile-page'),
    payments: document.getElementById('payments-page')
  },
  auth: {
    create: document.getElementById('create-user-section'),
    info: document.getElementById('active-user-info'),
    loginReminder: document.getElementById('login-reminder'),
    paymentsContent: document.getElementById('payments-content')
  },
  inputs: {
    userId: document.getElementById('userId'),
    balance: document.getElementById('initialBalance'),
    txnAmount: document.getElementById('txnAmount')
  },
  btns: {
    create: document.getElementById('btn-create-account'),
    logout: document.getElementById('btn-logout'),
    transact: document.getElementById('btn-make-transaction')
  },
  displays: {
    profileId: document.getElementById('display-profile-userId'),
    profileBalance: document.getElementById('display-profile-balance'),
    profileStatus: document.getElementById('display-profile-status'),
    dashId: document.getElementById('display-userId-dash'),
    dashBalance: document.getElementById('display-balance'),
    dashStatus: document.getElementById('display-status-dash'),
    fraudAlert: document.getElementById('fraud-alert'),
    historyList: document.getElementById('history-stack-list'),
    queueViz: document.getElementById('queue-visual'),
    stackViz: document.getElementById('stack-visual'),
    chart: document.getElementById('spending-chart')
  },
  navProfile: document.getElementById('nav-profile')
};

/**
 * Router Implementation
 */
function handleRouting() {
  const hash = window.location.hash || '#home';
  Object.values(elements.pages).forEach(page => page.style.display = 'none');
  const pageId = hash.replace('#', '');
  const activePage = elements.pages[pageId];
  if (activePage) activePage.style.display = 'block';

  document.querySelectorAll('.nav-links a').forEach(link => {
    link.classList.toggle('active', link.getAttribute('href') === hash);
  });

  updateUI();
}

window.addEventListener('hashchange', handleRouting);
handleRouting();

/**
 * Visual Logic Functions
 */
function updateVisualizers() {
  if (!currentUser) return;

  // Queue (FIFO) - Horizontal Ribbon
  elements.displays.queueViz.innerHTML = currentUser.recentQueue.map(txn => {
    return `<div class="viz-item">₹${txn.amount.toLocaleString()}</div>`;
  }).join('');

  // Stack (LIFO) - Horizontal Grid in Bento
  const stackItems = [...currentUser.historyStack].slice(-4);
  elements.displays.stackViz.innerHTML = stackItems.map(txn => {
    return `<div class="viz-item">₹${txn.amount.toLocaleString()}</div>`;
  }).join('');
}

function updateChart() {
  if (!currentUser) return;

  const history = currentUser.historyStack;
  if (history.length === 0) {
    elements.displays.chart.innerHTML = '<p class="empty-state">No activity</p>';
    return;
  }

  // Localized Scaling: Use max of last 5 transactions only
  const visibleHistory = history.slice(-5);
  const maxAmount = Math.max(...visibleHistory.map(t => t.amount), 1);

  elements.displays.chart.innerHTML = visibleHistory.map(txn => {
    const height = (txn.amount / maxAmount) * 100;
    const cleanAmount = txn.amount >= 1000 ? (txn.amount / 1000).toFixed(1) + 'k' : txn.amount;
    return `
      <div class="chart-bar-container">
        <div class="chart-bar" style="height: ${Math.max(height, 8)}%">
          <span class="bar-value">₹${cleanAmount}</span>
        </div>
      </div>`;
  }).join('');
}

/**
 * UI Functions
 */
function updateUI() {
  if (currentUser) {
    elements.navProfile.innerText = currentUser.userId.toUpperCase();
    elements.navProfile.classList.add('active');

    elements.auth.create.style.display = 'none';
    elements.auth.info.style.display = 'block';
    elements.auth.loginReminder.style.display = 'none';
    elements.auth.paymentsContent.style.display = 'block';

    elements.displays.profileId.innerText = currentUser.userId;
    elements.displays.profileBalance.innerText = `₹${currentUser.balance.toLocaleString()}`;
    elements.displays.dashBalance.innerText = `₹${currentUser.balance.toLocaleString()}`;
    elements.displays.dashId.innerText = `User: ${currentUser.userId}`;

    const isBlocked = currentUser.isBlocked;
    elements.displays.profileStatus.innerText = isBlocked ? '🔴 Blocked' : '🟢 Active';
    elements.displays.profileStatus.className = `status-badge ${isBlocked ? 'status-blocked' : 'status-active'}`;

    elements.displays.dashStatus.innerText = isBlocked ? 'Blocked' : 'Active';
    elements.displays.dashStatus.className = `status-badge ${isBlocked ? 'status-blocked' : 'status-active'}`;

    if (isBlocked) {
      elements.btns.transact.disabled = true;
      elements.inputs.txnAmount.disabled = true;
      elements.displays.fraudAlert.style.display = 'flex';
    } else {
      elements.btns.transact.disabled = false;
      elements.inputs.txnAmount.disabled = false;
      elements.displays.fraudAlert.style.display = 'none';
    }

    elements.displays.historyList.innerHTML = currentUser.historyStack.length === 0
      ? '<li class="empty-state">Secure history will appear here</li>'
      : [...currentUser.historyStack].reverse().map(txn => createTxnElement(txn)).join('');

    updateVisualizers();
    updateChart();
  } else {
    elements.navProfile.innerText = 'Register';
    elements.navProfile.classList.remove('active');
    elements.auth.create.style.display = 'block';
    elements.auth.info.style.display = 'none';
    elements.auth.loginReminder.style.display = 'block';
    elements.auth.paymentsContent.style.display = 'none';
    elements.displays.fraudAlert.style.display = 'none';
  }
}

function createTxnElement(txn) {
  return `
    <li class="transaction-item">
      <div>
        <div class="transaction-amount">₹${txn.amount.toLocaleString()}</div>
        <div class="transaction-id" style="font-size: 0.65rem; opacity: 0.4;">TXID: ${txn.id}</div>
      </div>
      <div class="transaction-date">${txn.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
    </li>
  `;
}

/**
 * Event Listeners
 */
elements.btns.create.addEventListener('click', () => {
  const userId = elements.inputs.userId.value.trim();
  const balance = parseFloat(elements.inputs.balance.value);

  if (!userId || isNaN(balance)) {
    alert('Please enter valid credentials');
    return;
  }

  currentUser = new User(userId, balance);
  updateUI();
  window.location.hash = '#payments';
});

elements.btns.logout.addEventListener('click', () => {
  currentUser = null;
  elements.inputs.userId.value = '';
  elements.inputs.balance.value = '';
  updateUI();
  window.location.hash = '#profile';
});

elements.btns.transact.addEventListener('click', () => {
  if (!currentUser) return;

  const amount = parseFloat(elements.inputs.txnAmount.value);
  if (isNaN(amount) || amount <= 0) return;

  if (amount > currentUser.balance) {
    alert('Insufficient wallet balance');
    return;
  }

  currentUser.addTransaction(amount);
  elements.inputs.txnAmount.value = '';
  updateUI();
});

console.log('ShieldWallet Ready');
