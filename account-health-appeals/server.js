const express = require('express');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/intake', (req, res) => {
  const { sellerName, sellerEmail, storeName, marketplace, violationType, priorSubmissions, performanceNotice, affectedAsins } = req.body;

  if (!sellerName || !sellerEmail || !performanceNotice) {
    return res.status(400).json({ error: 'Missing mandatory fields' });
# Create the repo on your GitHub account and push in one go
gh repo create account-health-appeals --public --source=. --remote=origin --push

git branch -M main
git remote add origin https://github.com/lunabeargear-oss/account-health-appeals.git
git push -u origin main

# Finish server.js
@'
const express = require('express');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/intake', (req, res) => {
  const { sellerName, sellerEmail, storeName, marketplace, violationType, priorSubmissions, performanceNotice, affectedAsins } = req.body;

  if (!sellerName || !sellerEmail || !performanceNotice) {
    return res.status(400).json({ error: 'Missing mandatory fields' });
  }

  const caseRecord = {
    caseId: `AHA-${Date.now()}`,
    sellerName,
    sellerEmail,
    storeName,
    marketplace,
    violationType,
    priorSubmissions,
    performanceNotice,
    affectedAsins,
    receivedAt: new Date().toISOString()
  };

  console.log('--- EMERGENCY CASE RECEIVED ---');
  console.log(JSON.stringify(caseRecord, null, 2));

  return res.status(200).json({
    status: 'success',
    caseId: caseRecord.caseId,
    message: 'Notice received and logged for analysis'
  });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server online on port ${PORT}`);
});
