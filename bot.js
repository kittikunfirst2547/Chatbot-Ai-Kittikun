require('dotenv').config();
const { Client, GatewayIntentBits } = require('discord.js');
const OpenAI = require('openai');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ]
});

const openai = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY,
});

const AI_CHANNEL_ID = process.env.AI_CHANNEL_ID;
const userHistories = new Map();

client.once('ready', () => {
  console.log(`✅ Bot ออนไลน์แล้ว: ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  if (message.channel.id !== AI_CHANNEL_ID) return;

  const userId = message.author.id;
  const username = message.author.username;
  const userMessage = message.content.trim();
  if (!userMessage) return;

  if (userMessage.toLowerCase() === '!reset') {
    userHistories.delete(userId);
    return message.reply('🔄 ล้างประวัติแชทแล้วครับ เริ่มใหม่ได้เลย!');
  }

  if (!userHistories.has(userId)) userHistories.set(userId, []);
  const history = userHistories.get(userId);

  history.push({ role: 'user', content: userMessage });
  if (history.length > 20) history.splice(0, 2);

  try {
    await message.channel.sendTyping();

    const response = await openai.chat.completions.create({
      model: 'arcee-ai/trinity-large-preview:free',
      messages: [
        {
          role: 'system',
          content: `คุณคือ AI ผู้ช่วยประจำ Discord ของ กิตติคุณตบไก่ 🐔
                    ตอบเป็นกันเอง สนุกสนาน ใช้ภาษาไทย
                    ถ้าถามเรื่อง Roblox ตอบได้เลย
                    กำลังคุยกับ: ${username}`
        },
        ...history
      ],
    });

    const reply = response.choices[0].message.content;
    history.push({ role: 'assistant', content: reply });

    if (reply.length > 2000) {
      const chunks = reply.match(/.{1,1990}/gs);
      for (const chunk of chunks) await message.reply(chunk);
    } else {
      await message.reply(reply);
    }

  } catch (error) {
    console.error(error);
    await message.reply('⚠️ AI งงนิดนึง ลองพิมพ์ใหม่อีกทีนะครับ!');
  }
});

client.login(process.env.DISCORD_TOKEN);