// Simple expense tracker frontend (vanilla JS)

const api = {
    list: () => fetch('/api/expenses').then(r => r.json()),
    get: id => fetch(`/api/expenses/${id}`).then(r => r.json()),
    create: payload => fetch('/api/expenses', {method:'POST',headers:{'Content-Type':'application/json'},body: JSON.stringify(payload)}).then(r=>r.json()),
    update: (id, payload) => fetch(`/api/expenses/${id}`, {method:'PUT',headers:{'Content-Type':'application/json'},body: JSON.stringify(payload)}).then(r=>r.json()),
    del: id => fetch(`/api/expenses/${id}`, {method:'DELETE'}).then(r=>r.json()),
    summary: () => fetch('/api/summary').then(r => r.json())
  };
  
  const form = document.getElementById('expense-form');
  const amountEl = document.getElementById('amount');
  const categoryEl = document.getElementById('category');
  const dateEl = document.getElementById('date');
  const descEl = document.getElementById('description');
  const idEl = document.getElementById('expense-id');
  const resetBtn = document.getElementById('reset-btn');
  const expensesList = document.getElementById('expenses-list');
  const summaryTotal = document.getElementById('summary-total');
  const summaryByCat = document.getElementById('summary-bycat');
  
  function formatCurrency(n) {
    // basic formatting — you can tweak currency symbol
    return '₹' + Number(n).toFixed(2);
  }
  
  function clearForm() {
    idEl.value = '';
    amountEl.value = '';
    categoryEl.value = '';
    dateEl.value = '';
    descEl.value = '';
    document.getElementById('save-btn').textContent = 'Save';
  }
  
  resetBtn.addEventListener('click', (e) => {
    clearForm();
  });
  
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      amount: parseFloat(amountEl.value),
      category: categoryEl.value.trim(),
      date: dateEl.value,
      description: descEl.value.trim()
    };
    if (!payload.amount && payload.amount !== 0) {
      alert('Amount is required');
      return;
    }
  
    try {
      if (idEl.value) {
        await api.update(idEl.value, payload);
      } else {
        await api.create(payload);
      }
      clearForm();
      await refresh();
    } catch (err) {
      console.error(err);
      alert('Something went wrong');
    }
  });
  
  async function refresh() {
    const expenses = await api.list();
    renderList(expenses);
    const summary = await api.summary();
    renderSummary(summary);
  }
  
  function renderSummary(summary) {
    summaryTotal.textContent = `Total: ${formatCurrency(summary.total || 0)}`;
    const bc = summary.byCategory || {};
    summaryByCat.innerHTML = Object.keys(bc).length
      ? Object.entries(bc).map(([k,v]) => `<div>${k}: ${formatCurrency(v)}</div>`).join('')
      : '<div>No expenses yet</div>';
  }
  
  function renderList(expenses) {
    if (!Array.isArray(expenses) || expenses.length === 0) {
      expensesList.innerHTML = '<div class="expense"><div>No expenses added yet.</div></div>';
      return;
    }
    expensesList.innerHTML = expenses.map(exp => {
      const desc = exp.description ? `<div class="meta">${escapeHtml(exp.description)}</div>` : '';
      const cat = exp.category ? `<div class="meta">${escapeHtml(exp.category)} • ${escapeHtml(exp.date)}</div>` : `<div class="meta">${escapeHtml(exp.date)}</div>`;
      return `
        <div class="expense" data-id="${exp.id}">
          <div class="main">
            <div>
              <div style="font-weight:700">${escapeHtml(exp.category || 'Uncategorized')}</div>
              ${desc}
              ${cat}
            </div>
          </div>
          <div style="display:flex;align-items:center;">
            <div class="amount">${formatCurrency(exp.amount)}</div>
            <div class="controls">
              <button class="edit" data-id="${exp.id}">Edit</button>
              <button class="del" data-id="${exp.id}">Delete</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  
    // attach handlers
    document.querySelectorAll('.del').forEach(btn => {
      btn.addEventListener('click', async (ev) => {
        const id = ev.currentTarget.getAttribute('data-id');
        if (!confirm('Delete this expense?')) return;
        await api.del(id);
        await refresh();
      });
    });
  
    document.querySelectorAll('.edit').forEach(btn => {
      btn.addEventListener('click', async (ev) => {
        const id = ev.currentTarget.getAttribute('data-id');
        const data = await api.get(id);
        idEl.value = data.id;
        amountEl.value = data.amount;
        categoryEl.value = data.category;
        dateEl.value = data.date ? data.date.slice(0,10) : '';
        descEl.value = data.description;
        document.getElementById('save-btn').textContent = 'Update';
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
  }
  
  // small helper to avoid XSS
  function escapeHtml(unsafe) {
    if (unsafe == null) return '';
    return String(unsafe)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }
  
  // initial date default to today
  dateEl.value = new Date().toISOString().slice(0,10);
  
  // initial load
  refresh();
  