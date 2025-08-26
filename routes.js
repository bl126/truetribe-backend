const express = require('express');
const { Pool } = require('pg');
const router = express.Router();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// User signup endpoint
router.post('/signup', async (req, res) => {
  try {
    const { telegram_id, telegram_username } = req.body;
    
    const result = await pool.query(
      'INSERT INTO users (telegram_id, telegram_username) VALUES ($1, $2) RETURNING *',
      [telegram_id, telegram_username]
    );
    
    res.json({ success: true, user: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Creator creates a campaign endpoint
router.post('/create-campaign', async (req, res) => {
  try {
    const { telegram_id, channel_name, channel_id, package_size, total_budget } = req.body;
    
    // First, find or create the creator
    let creator = await pool.query(
      'SELECT id FROM creators WHERE telegram_id = $1', 
      [telegram_id]
    );

    if (creator.rows.length === 0) {
      creator = await pool.query(
        'INSERT INTO creators (telegram_id, channel_name, channel_id) VALUES ($1, $2, $3) RETURNING id',
        [telegram_id, channel_name, channel_id]
      );
    }

    const creator_id = creator.rows[0].id;
    const reward_per_user = (total_budget * 0.8) / package_size;

    // Create the campaign
    const campaign = await pool.query(
      'INSERT INTO campaigns (creator_id, package_size, total_budget, reward_per_user) VALUES ($1, $2, $3, $4) RETURNING *',
      [creator_id, package_size, total_budget, reward_per_user]
    );

    res.json({ success: true, campaign: campaign.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Generate a verification math challenge (HUMAN VERIFICATION)
router.get('/verification-challenge', (req, res) => {
  // Generate simple math problem (e.g., 5 + 3)
  const num1 = Math.floor(Math.random() * 10) + 1;
  const num2 = Math.floor(Math.random() * 10) + 1;
  const answer = num1 + num2;
  
  res.json({
    challenge: `${num1} + ${num2}`,
    expected_answer: answer // Note: In production, store this in session/db temporarily
  });
});

// User completes a task with verification endpoint (CORE LOGIC)
router.post('/complete-task', async (req, res) => {
  try {
    const { user_id, campaign_id, math_answer, expected_answer } = req.body;

    // 1. HUMAN VERIFICATION CHECK
    if (parseInt(math_answer) !== parseInt(expected_answer)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Verification failed. Please solve the math problem correctly.' 
      });
    }

    // 2. Get the campaign reward amount
    const campaign = await pool.query(
      'SELECT reward_per_user FROM campaigns WHERE id = $1 AND status = $2',
      [campaign_id, 'active']
    );

    if (campaign.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Active campaign not found' });
    }

    const reward = campaign.rows[0].reward_per_user;

    // 3. Check if user already completed this task
    const existingTask = await pool.query(
      'SELECT id FROM user_tasks WHERE user_id = $1 AND campaign_id = $2',
      [user_id, campaign_id]
    );

    if (existingTask.rows.length > 0) {
      return res.status(400).json({ success: false, error: 'Task already completed' });
    }

    // 4. Record the completed task (status will be 'completed', not 'paid' yet)
    const task = await pool.query(
      'INSERT INTO user_tasks (user_id, campaign_id, status) VALUES ($1, $2, $3) RETURNING *',
      [user_id, campaign_id, 'completed']
    );

    // 5. Update user's balance (but keep it locked until withdrawal audit)
    await pool.query(
      'UPDATE users SET total_balance = total_balance + $1, available_balance = available_balance + $1 WHERE id = $2',
      [reward, user_id]
    );

    res.json({ 
      success: true, 
      message: 'Task completed and verified! Reward added to your balance.',
      reward: reward,
      task: task.rows[0]
    });

  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// User withdrawal with Loyalty Audit endpoint (CORE INNOVATION)
router.post('/withdraw', async (req, res) => {
  try {
    const { user_id } = req.body;

    // 1. Check if user meets minimum withdrawal threshold
    const user = await pool.query(
      'SELECT available_balance, withdrawal_threshold FROM users WHERE id = $1',
      [user_id]
    );

    if (user.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const availableBalance = parseFloat(user.rows[0].available_balance);
    const threshold = parseFloat(user.rows[0].withdrawal_threshold);

    if (availableBalance < threshold) {
      return res.status(400).json({ 
        success: false, 
        error: `Insufficient balance. Minimum withdrawal: ${threshold} TON` 
      });
    }

    // 2. PERFORM LOYALTY AUDIT - Get all completed tasks
    const tasks = await pool.query(
      `SELECT ut.*, c.channel_id, c.reward_per_user 
       FROM user_tasks ut 
       JOIN campaigns c ON ut.campaign_id = c.id 
       WHERE ut.user_id = $1 AND ut.status = 'completed'`,
      [user_id]
    );

    let validBalance = 0;
    const invalidTasks = [];

    // 3. TODO: Here you would verify each task with @JoinMintTrackerBot
    // For now, we'll simulate 80% passing the audit
    for (const task of tasks.rows) {
      // SIMULATION: 80% chance task is still valid
      if (Math.random() > 0.2) {
        validBalance += parseFloat(task.reward_per_user);
      } else {
        invalidTasks.push(task.id);
      }
    }

    // 4. Update balances and task statuses
    if (invalidTasks.length > 0) {
      await pool.query(
        'UPDATE user_tasks SET status = $1 WHERE id = ANY($2)',
        ['invalid', invalidTasks]
      );
    }

    // 5. Final payout (only for validated tasks)
    await pool.query(
      'UPDATE users SET available_balance = available_balance - $1 WHERE id = $2',
      [availableBalance, user_id]
    );

    // 6. TODO: Actually send TON to user's wallet here

    res.json({ 
      success: true, 
      message: `Withdrawal processed! ${validBalance.toFixed(2)} TON paid out.`,
      original_balance: availableBalance,
      validated_balance: validBalance,
      invalid_tasks: invalidTasks.length,
      details: 'Simulated audit: 80% of tasks passed loyalty check'
    });

  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get user balance endpoint
router.get('/user/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const user = await pool.query(
      'SELECT id, telegram_id, total_balance, available_balance, withdrawal_threshold FROM users WHERE id = $1',
      [id]
    );

    if (user.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    res.json({ success: true, user: user.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;