const { Telegraf, Scenes, session } = require('telegraf');
const { addCarScene } = require('./scenes/addCarScene');
const { addMotoScene } = require('./scenes/addMotoScene');
const { myFilterScene } = require('./scenes/myFilterScene');
const commands = require('./controllers/command');
const { menuButton } = require('./utils/buttons');
const { getUserData } = require('./DB/getUserData');
const User = require('./DB/userSchema');

const bot = new Telegraf(process.env.TOKEN);

const stage = new Scenes.Stage([addCarScene, addMotoScene, myFilterScene]);

const setupBot = () => {
    bot.use(session()); 
    bot.use(stage.middleware());

    bot.start(async (ctx) => {
        try {
            const userId = ctx.from.id;
            const user = await getUserData(userId);
            if (user?.isBanned) {
                return await ctx.telegram.editMessageText(
                    ctx.chat.id, 
                    ctx.callbackQuery.message.message_id, 
                    null,
                    `Вы были заблокированы.\nПричина: ${user.reasonBan}`, { 
                        parse_mode: 'HTML', 
                        ...menuButton 
                    }
                ).catch(() => null);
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
                `1️⃣ Выбираешь тип транспорта (машина или мотоцикл), марку и цену.\n` +
                `2️⃣ Я слежу за новыми объявлениями на <b>av.by</b> 24/7.\n` +
                `3️⃣ Присылаю уведомление сразу, как только техника появляется в продаже.\n\n` +
                `💡 <i>Хочешь отслеживать что-то еще? Просто напиши команду</i> /menu.\n\n` +
                `Жми на кнопку ниже, чтобы начать!`;
            ctx.reply(welcomeText, {
                parse_mode: 'HTML',
                ...menuButton
            });
        } catch (e) {
            console.error('Ошибка при разблокировке:', e);
        }
    });

    Object.keys(commands).forEach(cmd => {
        bot.command(cmd, commands[cmd]);
    });

    bot.action('addCar', async (ctx) => {
        try {
            const user = await getUserData(ctx.from.id);
            await ctx.answerCbQuery();
            if (user?.isBanned) {
                return await ctx.telegram.editMessageText(
                    ctx.chat.id, 
                    ctx.callbackQuery.message.message_id, 
                    null,
                    `Вы были заблокированы.\nПричина: ${user.reasonBan}`, { 
                        parse_mode: 'HTML', 
                        ...menuButton 
                    }
                ).catch(() => null);
            }
            if (user?.subscriptions?.length >= 5) {
                await ctx.telegram.editMessageText(
                    ctx.chat.id, 
                    ctx.callbackQuery.message.message_id, 
                    null,
                    '⚠️ <b>Достигнут лимит!</b>\nМаксимум можно добавить 5 объявлений.\n\nУдалить лишние: <b>Мои фильтры</b> ⚙️', { 
                        parse_mode: 'HTML', 
                        ...menuButton 
                    }
                ).catch(() => null);
            } else {
                return await ctx.scene.enter('addCarScene', { lastMessageId: ctx.callbackQuery.message.message_id });
            }
        } catch (e) {
            console.error(`Ошибка addCar: ${e}`);
        }
    });

    bot.action('addMoto', async (ctx) => {
        try {
            const user = await getUserData(ctx.from.id); 
            await ctx.answerCbQuery();
            if (user?.isBanned) {
                return await ctx.telegram.editMessageText(
                    ctx.chat.id, 
                    ctx.callbackQuery.message.message_id, 
                    null,
                    `Вы были заблокированы.\nПричина: ${user.reasonBan}`, { 
                        parse_mode: 'HTML', 
                        ...menuButton 
                    }
                ).catch(() => null);
            }
            if (user?.subscriptions?.length >= 5) {
                await ctx.telegram.editMessageText(
                    ctx.chat.id, 
                    ctx.callbackQuery.message.message_id, 
                    null,
                    '⚠️ <b>Достигнут лимит!</b>\nМаксимум можно добавить 5 объявлений.\n\nУдалить лишние: <b>Мои фильтры</b> ⚙️', { 
                        parse_mode: 'HTML', 
                        ...menuButton 
                    }
                ).catch(() => null);
            } else {
                return await ctx.scene.enter('addMotoScene', { lastMessageId: ctx.callbackQuery.message.message_id });
            }
        } catch (e) {
            console.error(`Ошибка addMoto: ${e}`);
        }
    });

    bot.action('myFilter', async (ctx) => {
        try {
            const user = await getUserData(ctx.from.id); 
            await ctx.answerCbQuery();
            if (user?.isBanned) {
                return await ctx.telegram.editMessageText(
                    ctx.chat.id, 
                    ctx.callbackQuery.message.message_id, 
                    null,
                    `Вы были заблокированы.\nПричина: ${user.reasonBan}`, { 
                        parse_mode: 'HTML', 
                        ...menuButton 
                    }
                ).catch(() => null);
            }
            return await ctx.scene.enter('myFilterScene', {lastMessageId: ctx.callbackQuery.message.message_id});
        } catch (e) {
            console.error(e);
        }
    });
    return bot;
}

module.exports = { 
    setupBot,
    bot
};