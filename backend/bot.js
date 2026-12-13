const { Telegraf, Markup } = require('telegraf');
const commands = require('./controllers/command');
const { menuButton } = require('./utils/buttons');
const { getUserData } = require('./DB/getUserData');
const User = require('./DB/userSchema');

const bot = new Telegraf(process.env.TOKEN);

const setupBot = async () => {
    bot.start(async (ctx) => {
        try {
            const userId = ctx.from.id;
            const user = await getUserData(userId);
            if (user?.isBanned) {
                return await ctx.reply(
                    `Вы были заблокированы.\nПричина: ${user.reasonBan}`, { 
                        parse_mode: 'HTML', 
                        ...menuButton 
                    }
                );
            }
            await User.findOneAndUpdate(
                { userId: userId }, 
                { isBlocked: false }, 
                { upsert: true }
            );
            await ctx.deleteMessage().catch(() => {});
            const welcomeText = 
                `<b>Добро пожаловать в Авто&Мото BY</b> 🤖\n\n` +
                `Помогаю найти лучшие предложения на рынке транспорта Беларуси.\n\n` +
                `📍 <b>Как это работает:</b>\n` +
                `1️⃣ Нажмите кнопку ниже для настройки фильтров в Telegram Mini App.\n` +
                `2️⃣ Я слежу за новыми объявлениями на <b>av.by</b> 24/7.\n` +
                `3️⃣ Присылаю уведомление сразу, как только техника появляется в продаже.\n\n` +
                `Жми на кнопку ниже, чтобы настроить подписки!`;
            
            const webAppUrl = process.env.WEBAPP_URL?.startsWith('http')
                ? process.env.WEBAPP_URL
                : `https://${process.env.WEBAPP_URL || 'automotoby.pages.dev'}`;

            ctx.reply(welcomeText, {
                parse_mode: 'HTML',
                ...Markup.inlineKeyboard([
                    [Markup.button.webApp('⚙️ Настроить фильтры', webAppUrl)]
                ])
            });
        } catch (e) {
            console.error('Ошибка при старте:', e);
        }
    });

    Object.keys(commands).forEach(cmd => {
        bot.command(cmd, commands[cmd]);
    });

    try {
        const webAppUrl = process.env.WEBAPP_URL?.startsWith('http')
            ? process.env.WEBAPP_URL
            : `https://${process.env.WEBAPP_URL || 'automotoby.pages.dev'}`;

        await bot.telegram.setChatMenuButton({
            chatId: undefined,
            menuButton: {
                type: 'web_app',
                text: 'Фильтры',
                web_app: { url: webAppUrl }
            }
        });

        await bot.telegram.setMyCommands([
            { command: 'start', description: 'Запустить бота и открыть фильтры' }
        ]);
    } catch (err) {
        console.error('Ошибка установки кнопки меню или команд:', err);
    }

    return bot;
}

module.exports = { 
    setupBot,
    bot
};