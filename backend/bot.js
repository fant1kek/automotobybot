const { Telegraf } = require('telegraf');
const commands = require('./controllers/command');
const { menuButton } = require('./utils/buttons');
const { getUserData } = require('./DB/getUserData');
const User = require('./DB/userSchema');

const bot = new Telegraf(process.env.TOKEN);

const setupBot = () => {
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
            ctx.reply(welcomeText, {
                parse_mode: 'HTML',
                ...menuButton
            });
        } catch (e) {
            console.error('Ошибка при старте:', e);
        }
    });

    Object.keys(commands).forEach(cmd => {
        bot.command(cmd, commands[cmd]);
    });

    return bot;
}

module.exports = { 
    setupBot,
    bot
};