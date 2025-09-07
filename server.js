const express = require('express');
const path = require('path');
const fs = require('fs');

const DATA_FILE = path.join(__dirname, 'data', 'expenses.json');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve frontend
app.use(express.static(path.join(__dirname, 'public')));

// Helper: ensure data folder + file exist
function ensureDataFile() {
  const dataDir = path.join(__dirname, 'data');
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, JSON.stringify([] , null, 2));
}

// Helper: read/write
function readExpenses() {
  ensureDataFile();
  const raw = fs.readFileSync(DATA_FILE, 'utf8');
  try {
    return JSON.parse(raw);
  } catch (err) {
    return [];
  }
}

function writeExpenses(data) {
  ensureDataFile();
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Simple id generator
function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2,8);
}

// API routes
app.get('/api/expenses', (req, res) => {
  const expenses = readExpenses();
  res.json(expenses);
});

app.get('/api/expenses/:id', (req, res) => {
  const expenses = readExpenses();
  const found = expenses.find(e => e.id === req.params.id);
  if (!found) return res.status(404).json({ error: 'Not found' });
  res.json(found);
});

app.post('/api/expenses', (req, res) => {
  const { amount, category, date, description } = req.body;
  if (amount == null || isNaN(Number(amount))) {
    return res.status(400).json({ error: 'Amount is required and must be a number' });
  }
  const newExpense = {
    id: genId(),
    amount: Number(amount),
    category: category || 'Uncategorized',
    date: date || new Date().toISOString().slice(0,10),
    description: description || ''
  };
  const expenses = readExpenses();
  expenses.unshift(newExpense); // newest first
  writeExpenses(expenses);
  res.status(201).json(newExpense);
});

app.put('/api/expenses/:id', (req, res) => {
  const { amount, category, date, description } = req.body;
  const expenses = readExpenses();
  const idx = expenses.findIndex(e => e.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });

  if (amount != null && isNaN(Number(amount))) {
    return res.status(400).json({ error: 'Amount must be a number' });
  }

  const updated = {
    ...expenses[idx],
    amount: amount != null ? Number(amount) : expenses[idx].amount,
    category: category != null ? category : expenses[idx].category,
    date: date != null ? date : expenses[idx].date,
    description: description != null ? description : expenses[idx].description
  };

  expenses[idx] = updated;
  writeExpenses(expenses);
  res.json(updated);
});

app.delete('/api/expenses/:id', (req, res) => {
  const expenses = readExpenses();
  const idx = expenses.findIndex(e => e.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  const removed = expenses.splice(idx, 1)[0];
  writeExpenses(expenses);
  res.json({ deleted: removed.id });
});

// summary endpoint: totals by category and overall
app.get('/api/summary', (req, res) => {
  const expenses = readExpenses();
  const total = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const byCategory = {};
  for (const e of expenses) {
    const cat = e.category || 'Uncategorized';
    byCategory[cat] = (byCategory[cat] || 0) + Number(e.amount || 0);
  }
  res.json({ total, byCategory, count: expenses.length });
});

// fallback - serve index.html for routes not matched (optional)
// fallback for any route not matched
app.use((req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
  });
  

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  ensureDataFile();
  console.log(`Expense tracker running on http://localhost:${PORT}`);
});
