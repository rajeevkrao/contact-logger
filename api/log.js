export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: No token provided' });
  }
  const token = authHeader.substring(7); // Remove 'Bearer ' prefix
  if (token !== process.env.AUTH_TOKEN) {
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }

  try {
    const log = req.body;

    const string = Object.entries(log)
      .map(([key, value]) => `**${key}:** ${value}`)
      .join('\n');

    if (!string) {
      return res.status(400).json({ error: 'Empty log data' });
    }

    // Prepare payload for Telegram API
    const payload = {
      chat_id: process.env.TELEGRAM_ADMIN,
      text: string,
      parse_mode: 'Markdown'
    };

    // Send via fetch to Telegram API
    const token = process.env.TBOT_TOKEN;
    if (!token) {
      return res.status(500).json({ error: 'Bot token not configured' });
    }

    const apiResponse = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!apiResponse.ok) {
      const errorData = await apiResponse.json();
      console.error('Telegram error:', errorData);
      return res.status(500).json({ error: 'Failed to send message', details: errorData });
    }

    const result = await apiResponse.json();
    return res.status(200).json({ success: true, message_id: result.result.message_id });
  } catch (error) {
    console.error('Handler error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
