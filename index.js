require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
const routes = require('./routes');
app.use('/api', routes);

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// Test database connection
pool.connect((err, client, release) => {
  if (err) {
    return console.error('❌ Error connecting to database:', err.message);
  }
  console.log('✅ Successfully connected to the TrueTribe database!');
  release();
});

// NEW ENDPOINTS FOR CREATOR DASHBOARD

// Get creator by Telegram ID
app.get('/api/creator/:telegramId', async (req, res) => {
  try {
    const { telegramId } = req.params;
    
    const result = await pool.query(
      'SELECT * FROM creators WHERE telegram_id = $1',
      [telegramId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Creator not found' 
      });
    }

    res.json({ 
      success: true, 
      creator: result.rows[0] 
    });
  } catch (error) {
    console.error('Error fetching creator:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
});

// Get campaigns for a creator
app.get('/api/campaigns/:creatorId', async (req, res) => {
  try {
    const { creatorId } = req.params;
    
    const result = await pool.query(
      `SELECT c.*, 
              (SELECT COUNT(*) FROM user_tasks 
               WHERE campaign_id = c.id AND status = 'completed') as current_members
       FROM campaigns c 
       WHERE c.creator_id = $1`,
      [creatorId]
    );

    // Calculate verification and retention rates (simulated for now)
    const campaigns = result.rows.map(campaign => ({
      ...campaign,
      verification_rate: Math.floor(Math.random() * 10) + 90, // 90-99%
      retention_rate: Math.floor(Math.random() * 10) + 85     // 85-94%
    }));

    res.json({ 
      success: true, 
      campaigns 
    });
  } catch (error) {
    console.error('Error fetching campaigns:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
});

// Verify channel connection
app.post('/api/verify-channel', async (req, res) => {
  try {
    const { channel_id } = req.body;
    
    // Simulate channel verification (in production, this would check Telegram API)
    const isVerified = Math.random() > 0.2; // 80% success rate
    
    if (isVerified) {
      res.json({ 
        success: true, 
        message: 'Channel verified successfully' 
      });
    } else {
      res.status(400).json({ 
        success: false, 
        error: 'Channel verification failed. Please ensure @TrueTribeTrackerBot is added as admin.' 
      });
    }
  } catch (error) {
    console.error('Error verifying channel:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
});

// Get creator analytics
app.get('/api/analytics/:creatorId', async (req, res) => {
  try {
    const { creatorId } = req.params;
    
    // Simulate analytics data
    const analytics = {
      total_members: 1247,
      retention_rate: 94,
      cost_per_member: 0.15,
      total_campaigns: 3,
      active_campaigns: 1
    };

    res.json({ 
      success: true, 
      analytics 
    });
  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error' 
    });
  }
});

// Root endpoint
app.get('/', (req, res) => {
  res.send('🚀 TrueTribe Server is Running!');
});

// Start server
app.listen(port, () => {
  console.log(`🐘 TrueTribe server listening on port ${port}`);
});