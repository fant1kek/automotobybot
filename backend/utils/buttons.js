const { Markup } = require('telegraf');

const menuButton = Markup.inlineKeyboard([
    [Markup.button.webApp('⚙️ Настроить фильтры авто/мото', process.env.WEBAPP_URL || 'https://example.pages.dev')]
]);

module.exports = {
    menuButton
}