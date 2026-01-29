// ==UserScript==
// @name         Robinhood Activity P&L
// @namespace    https://example.com
// @version      0.2
// @description  Show realized P&L and running balance from the Activity feed and block money made
// @match        https://robinhood.com/*
// @grant        none
// ==/UserScript==

(() => {
  /* ------------ Utility helpers ------------ */

  // Element sets we’ve already processed → never double-count.
  const processed = new WeakSet();

  // Determine side from the title text.
  const sideOf = (title) => {
    const t = title.toLowerCase();
    if (t.includes('buy'))  return 'buy';
    if (t.includes('sell')) return 'sell';
    return null;                    // ignore dividends, transfers, etc.
  };

  // Parse a $-formatted number → float.
  const dollars = (str) => parseFloat(str.replace(/[,$]/g, ''));

  /* ------------ Core logic ------------ */

  let balance = 0;

  const handleRow = (row) => {
    if (processed.has(row)) return;

    const amountEl = row.querySelector('.css-5a1gnn h3');
    if (!amountEl) return;

    const amountText = amountEl.textContent.trim();
    if (amountText.toLowerCase() === 'canceled') return;   // ignore canceled orders

    const value = dollars(amountText);
    if (Number.isNaN(value)) return;

    const titleEl = row.querySelector('.css-16mmcnu h3');
    if (!titleEl) return;

    const qtyEl   = row.querySelector('.css-5a1gnn span');
    const title   = titleEl.textContent.trim();
    const qtyText = qtyEl ? qtyEl.textContent.trim() : '';

    const side = sideOf(title);              // buy → negative, sell → positive
    if (!side) return;

    const signed = side === 'buy' ? -value : value;
    balance += signed;

    // Minimal, readable debug log
    console.log(
      `[P&L] ${title} | ${qtyText} → ${signed >= 0 ? '+' : ''}${signed.toFixed(2)} | Balance: ${balance.toFixed(2)}`
    );

    processed.add(row);
    let display = document.getElementById('pnl-display');
  if (!display) {
      display = document.createElement('div');
      display.id = 'pnl-display';
      display.style.cssText = 'font-size: 18px; font-weight: bold; margin: 16px 0;';
      document.querySelector('.main-container')?.prepend(display);
  }

  display.style.color = balance >= 0 ? 'green' : 'red';
  display.textContent = `Total P&L: $${balance.toFixed(2)}`;
  };

  // Scan current DOM once.
  const scan = () =>
    document.querySelectorAll("div[data-testid='activity-item']").forEach(handleRow);

  /* ------------ Observe for new rows (infinite scroll) ------------ */

  const obs = new MutationObserver(() => scan());
  obs.observe(document.body, { childList: true, subtree: true });



  /* ------------ Remove portfolio performance widget ------------ */

const removePerformanceValue = () => {
  document
    .querySelectorAll('.performance-portfolio-value')
    .forEach(el => el.remove());
};

// Run once immediately
removePerformanceValue();

// Keep removing it if Robinhood re-inserts it
const perfObserver = new MutationObserver(removePerformanceValue);
perfObserver.observe(document.body, { childList: true, subtree: true });



  // Initial run (after static HTML loads)
  window.addEventListener('load', scan);
})();
