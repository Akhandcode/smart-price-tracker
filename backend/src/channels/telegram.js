// src/channels/telegram.js
async function send({ destination, title, message, url, currentPrice }) {
    // Destination should be in format: "bot_token|chat_id"
    const [token, chatId] = destination.split('|');
    
    if (!token || !chatId) {
        throw new Error('Telegram destination must be formatted as "bot_token|chat_id"');
    }

    const text = `*${title}*\n${message}\nPrice: ₹${currentPrice}\n[View Product](${url})`;

    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            chat_id: chatId,
            text: text,
            parse_mode: 'Markdown'
        })
    });

    if (!response.ok) {
        const error = await response.text();
        throw new Error(`Telegram API Error: ${error}`);
    }
    return response.json();
}

module.exports = { send };