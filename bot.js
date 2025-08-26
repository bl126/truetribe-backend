require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');
const axios = require('axios');

const token = process.env.TELEGRAM_BOT_TOKEN;
const bot = new TelegramBot(token, { polling: true });
const API_BASE = 'http://localhost:3000/api';

// Start command - directs to Mini-App with PREMIUM messaging
bot.onText(/\/start/, async (msg) => {
  const chatId = msg.chat.id;
  const userName = msg.from.first_name;
  
  const welcomeMessage = {
    reply_markup: {
      inline_keyboard: [[
        {
          text: '🚀 Launch TrueTribe', // Premium CTA
          web_app: { url: 'https://your-mini-app-url.com' } // Will be your mini-app URL
        }
      ]]
    },
    parse_mode: 'HTML' // Allows for formatting
  };

  // PREMIUM MESSAGING - No mention of "earning" or "joining"
  bot.sendMessage(chatId,
    `🤝 <b>Welcome to TrueTribe, ${userName}!</b>\n\n` +
    `We're building the most <b>trusted ecosystem</b> for digital communities.\n\n` +
    `<b>For Members:</b> Get recognized for your genuine participation.\n` +
    `<b>For Creators:</b> Grow with audiences that actually care.\n\n` +
    `Experience a new standard for Web3 communities.`,
    welcomeMessage
  );
});

// Handle any other text commands by redirecting to the mini-app
bot.on('text', async (msg) => {
  const chatId = msg.chat.id;
  // Ignore the /start command we already handled
  if (msg.text.startsWith('/start')) return; 
  
  // Reply to any other message with direction to the mini-app
  const replyMessage = {
    reply_markup: {
      inline_keyboard: [[
        {
          text: '🚀 Open TrueTribe App',
          web_app: { url: 'https://your-mini-app-url.com' }
        }
      ]]
    }
  };
  
  bot.sendMessage(chatId,
    `✨ All interactions happen in our dedicated TrueTribe experience.\n\n` +
    `Tap below to launch the app and continue. 👇`,
    replyMessage
  );
});

console.log('🤖 TrueTribe Telegram Bot is running...');