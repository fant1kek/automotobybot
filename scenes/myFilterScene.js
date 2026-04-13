const { Scenes, Markup } = require('telegraf');
const { getUserDataButton, menuButton, backButton, deleteButton } = require('../utils/buttons');
const { deleteUserData } = require('../DB/deleteUserData');
const { menu } = require('../controllers/command');

const myFilterScene = new Scenes.WizardScene('myFilterScene',
    async (ctx) => {
        const state = ctx.wizard.state;
        const cbData = ctx.callbackQuery?.data;

        if (!cbData) {
            await ctx.deleteMessage(ctx.message.message_id).catch(() => {});
            return;
        }

        const userData  = await getUserDataButton(String(ctx.from.id));
        if (typeof userData  === 'string')
        {
            try {
                await ctx.telegram.editMessageText(
                    ctx.chat.id, 
                    state.lastMessageId, 
                    null,
                    userData , 
                    { ...menuButton }
                );
            } catch (error) {
                const sentMsg = await ctx.reply(userData , { ...menuButton });
                state.lastMessageId = sentMsg.message_id;
            }
            return ctx.scene.leave();
        }

        state.cars = userData [0];
        state.userData  = userData[1];

        try {
            await ctx.telegram.editMessageText(
                ctx.chat.id, 
                state.lastMessageId, 
                null,
                '🗂 <b>Ваши активные подписки:</b>\n\nНажмите на нужную позицию, чтобы посмотреть детали или удалить её.', { 
                    parse_mode: 'HTML', 
                    ...userData[1] 
                }
            );
        } catch (error) {
            const sentMsg = await ctx.reply(
                '🗂 <b>Ваши активные подписки:</b>\n\nНажмите на нужную позицию, чтобы посмотреть детали или удалить её.',
                { parse_mode: 'HTML', ...userData[1] }
            );
            state.lastMessageId = sentMsg.message_id;
        }

        return ctx.wizard.next();
    },
    async (ctx) => {
        const state = ctx.wizard.state;
        const cbData = ctx.callbackQuery?.data;

        if (!cbData) {
            await ctx.deleteMessage(ctx.message.message_id).catch(() => {});
            return;
        }

        await ctx.answerCbQuery();

        if (cbData === 'back') {
            await ctx.telegram.editMessageText(
                ctx.chat.id, 
                state.lastMessageId, 
                null,
                'Выберите действие в меню ниже, чтобы начать отслеживание транспорта 🚗',{ 
                parse_mode: 'HTML',
                ...menuButton 
                }
            ).catch(() => null);
            return ctx.scene.leave();
        }

        const matchData = cbData.match(/^userData_(.+)$/);

        if (matchData) {
            const selectedId = matchData[1];
            const subscription = state.cars.find(item => item.subId === selectedId);

            if (!subscription) {
                return await ctx.answerCbQuery("Подписка не найдена ❌");
            }
            
            state.currentSubscription = subscription;
            const isMoto = subscription.type === 'moto' || !subscription.generationName;
            const emoji = isMoto ? '🏍' : '🚗';

            let infoMsg = `<b>Информация о подписке ${emoji}</b>\n\n`;
            infoMsg += `📍 Марка: <b>${subscription.brandName}</b>\n`;
            infoMsg += `📍 Модель: <b>${subscription.modelName || 'Любая'}</b>\n`;

            if (!isMoto) {
                infoMsg += `📍 Поколение: <b>${subscription.generationName || 'Любое'}</b>\n`;
            }

            infoMsg += `💰 Макс. цена: <b>${subscription.price ? subscription.price + '$' : 'не указана'}</b>`;

            await ctx.telegram.editMessageText(
                ctx.chat.id, 
                state.lastMessageId, 
                null,
                infoMsg,
                { parse_mode: 'HTML', ...Markup.inlineKeyboard([[backButton, deleteButton]]) }
            ).catch(() => null);
            return ctx.wizard.next();
        }
    },
    async (ctx) => {
        const state = ctx.wizard.state;
        const cbData = ctx.callbackQuery?.data;

        if (!cbData) {
            await ctx.deleteMessage(ctx.message.message_id).catch(() => {});
            return;
        }

        await ctx.answerCbQuery();

        if (cbData === 'back') {
            await ctx.telegram.editMessageText(
                ctx.chat.id, 
                state.lastMessageId, 
                null,
                '🗂 <b>Ваши активные подписки:</b>\n\nНажмите на нужную позицию, чтобы посмотреть детали или удалить её.', 
                { parse_mode: 'HTML', ...state.userData }
            ).catch(() => null);
            return ctx.wizard.back();
        }

        if (cbData === 'delete') {
            if (await deleteUserData(ctx.from.id, state.currentSubscription.subId)) {
                await ctx.telegram.editMessageText(
                    ctx.chat.id, 
                    state.lastMessageId, 
                    null,
                    `✅ Подписка на <b>${state.currentSubscription.brandName}</b> удалена.`,
                    { parse_mode: 'HTML', ...menuButton }
                ).catch(() => null);
                return ctx.scene.leave();
            } else {
                await ctx.telegram.editMessageText(
                    ctx.chat.id, 
                    state.lastMessageId, 
                    null,
                    `❌ Ошибка при удалении. Попробуйте позже.`,
                    { ...menuButton }
                ).catch(() => null);
                return ctx.scene.leave();
            }
        }
    }
);

myFilterScene.command('menu', async (ctx) => {
    await menu(ctx);
    await ctx.scene.leave();
})

module.exports = { 
    myFilterScene 
};