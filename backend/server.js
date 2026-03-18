require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const cvRoutes = require('./routes/cv');
const jobsRoutes = require('./routes/jobs');
const aiRoutes = require('./routes/ai');
const applicationsRoutes = require('./routes/applications');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/cv', cvRoutes);
app.use('/api/jobs', jobsRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/applications', applicationsRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Serve built frontend
const frontendDist = path.join(__dirname, '../frontend/dist');
app.use(express.static(frontendDist));
app.get('*', (req, res) => {
  res.sendFile(path.join(frontendDist, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`CV Tailor running on http://localhost:${PORT}`);
});
