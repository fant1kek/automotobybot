const { Scenes, Markup } = require('telegraf');
const { cancelButton, motoModelButton, menuButton, skipButton } = require('../utils/buttons');
const { getMotoBrandId } = require('../services/getMotoBrandId');
const { setUserData } = require('../DB/setUserData');
const { menu } = require('../controllers/command');

const addMotoScene = new Scenes.WizardScene('addMotoScene',
    async (ctx) => {
        const state = ctx.wizard.state;
        try {
            await ctx.telegram.editMessageText(
                ctx.chat.id, 
                state.lastMessageId, 
                null,
                'Введите марку мотоцикла 🏍\nНапример: <b>BMW, Honda, Suzuki</b>', { 
                    parse_mode: 'HTML', ...Markup.inlineKeyboard([cancelButton]) 
                }
            );
        } catch (error) {
            const sentMsg = await ctx.reply(
                'Введите марку мотоцикла 🏍\nНапример: <b>BMW, Honda, Suzuki</b>', { 
                    parse_mode: 'HTML', ...Markup.inlineKeyboard([cancelButton]) 
                }
            );
            state.lastMessageId = sentMsg.message_id;
        }
        return ctx.wizard.next();
    },
    async (ctx) => {
        try {
            const state = ctx.wizard.state;
            const cbData = ctx.callbackQuery?.data;

            if (cbData === 'cancel') {
                await ctx.answerCbQuery();
                await ctx.telegram.editMessageText(
                    ctx.chat.id, 
                    state.lastMessageId, 
                    null,
                    'Добавление мотоцикла отменено. 🚫',
                    { ...menuButton }
                );
                return ctx.scene.leave();
            }

            if (ctx.message?.text) {
                await ctx.deleteMessage(ctx.message.message_id).catch(() => {});

                const brandNameInput = ctx.message.text;
                const data = await getMotoBrandId(brandNameInput);

                if (typeof data === 'string') {
                    await ctx.telegram.editMessageText(
                        ctx.chat.id, 
                        state.lastMessageId, 
                        null,
                        `${data}\nПопробуйте написать еще раз или нажмите отмена.`, {
                            parse_mode: 'HTML',
                            reply_markup: Markup.inlineKeyboard([[cancelButton]]).reply_markup
                        }
                    ).catch((err) => {
                        if (err.description.includes('message is not modified')) {
                            return;
                        }
                        throw err;
                    });
                    return;
                }

                state.brandName = data.name;
                state.brandId = data.id;

                const modelKeyboard = await motoModelButton(data.id);
                
                await ctx.telegram.editMessageText(
                    ctx.chat.id, 
                    state.lastMessageId, 
                    null,
                    `Выбрана марка: <b>${data.name}</b> ✅\nТеперь выберите модель:`,
                    { parse_mode: 'HTML', ...modelKeyboard }
                );
                
                return ctx.wizard.next();
            }
        } catch (error) {
            console.error(`Ошибка: ${error}`);
            await ctx.telegram.editMessageText(
                ctx.chat.id, 
                state.lastMessageId, 
                null,
                '❌ Ошибка при добавлении в базу. Попробуйте позже.',
                { ...menuButton }
            );
            return ctx.scene.leave();
        }
    },
    async (ctx) => {
        try {
            const cbData = ctx.callbackQuery?.data;
            const state = ctx.wizard.state;
            
            if (!cbData) {
                await ctx.deleteMessage(ctx.message.message_id).catch(() => {});
                return;
            }

            await ctx.answerCbQuery();

            if (cbData === 'cancel') {
                await ctx.telegram.editMessageText(
                    ctx.chat.id, 
                    state.lastMessageId, 
                    null,
                    'Добавление мотоцикла отменено. 🚫',
                    { ...menuButton }
                );
                return ctx.scene.leave();
            }

            if (cbData === 'skip' || cbData.startsWith('model_')) {
                if (cbData === 'skip') {
                    state.modelId = null;
                    state.modelName = null;
                } else {
                    const matchModel = cbData.match(/^model_(\d+)$/);
                    state.modelId = matchModel[1];
                    state.modelName = ctx.callbackQuery.message.reply_markup.inline_keyboard
                        .flat().find(btn => btn.callback_data === cbData)?.text;
                }

                state.generationId = null;
                state.generationName = null; 

                await ctx.telegram.editMessageText(
                    ctx.chat.id, state.lastMessageId, null,
                    `Марка: <b>${state.brandName}</b>\nМодель: <b>${state.modelName || 'Все'}</b>\n\nУкажите макс. цену в долларах ($) 💵`,
                    { parse_mode: 'HTML', ...Markup.inlineKeyboard([[skipButton, cancelButton]]) }
                );

                return ctx.wizard.next();
            }
            } catch (error) {
                console.error(`Ошибка: ${error}`);
                await ctx.telegram.editMessageText(
                    ctx.chat.id, 
                    state.lastMessageId, 
                    null,
                    '❌ Ошибка при добавлении в базу. Попробуйте позже.',
                { ...menuButton }
                );
            return ctx.scene.leave();
        }
    },
    async (ctx) => {
        try {
            const cbData = ctx.callbackQuery?.data;
            const state = ctx.wizard.state;
            const motoData = {
                brandName: state.brandName, 
                brandId: state.brandId, 
                modelName: state.modelName, 
                modelId: state.modelId, 
                generationName: null, 
                generationId: null, 
                price: state.price,
                type: 'moto'
            };

            if (cbData) {
                await ctx.answerCbQuery();
                
                if (cbData === 'cancel') {
                    await ctx.telegram.editMessageText(
                        ctx.chat.id, 
                        state.lastMessageId, 
                        null, 
                        'Добавление мотоцикла отменено. 🚫', 
                        { ...menuButton }
                    );

                    return ctx.scene.leave();
                }

                if (cbData === 'skip') {
                    state.price = 'не указана.';
                    motoData.price = null;
                    const userId = ctx.from?.id?.toString();

                    if(await setUserData(userId, motoData)) {
                        await ctx.telegram.editMessageText(
                            ctx.chat.id,
                            ctx.wizard.state.lastMessageId,
                            null,
                            `✅ <b>Мотоцикл успешно добавлен!</b>\n\n🏍 ${motoData.brandName} ${motoData.modelName || ''}\n💰 Цена: <i>любая</i>`, 
                            { parse_mode: 'HTML', ...menuButton }
                        );
                    } else {
                        await ctx.telegram.editMessageText(
                            ctx.chat.id,
                            ctx.wizard.state.lastMessageId,
                            null,
                            '❌ Ошибка при сохранении.', 
                            { ...menuButton }
                        );
                    }

                    return ctx.scene.leave();
                }
            }

            const inputText = ctx.message?.text;
            const priceValue = parseFloat(inputText); 

            await ctx.deleteMessage(ctx.message.message_id).catch(() => {});

            if (!inputText || isNaN(priceValue)) {
                return await ctx.telegram.editMessageText(
                    ctx.chat.id,
                    ctx.wizard.state.lastMessageId,
                    null,
                    '⚠️ Пожалуйста, введите <b>только цифры</b> или нажмите "Пропустить".',
                    { parse_mode: 'HTML', ...Markup.inlineKeyboard([[skipButton, cancelButton]]) }
                ).catch((err) => {
                    if (err.description.includes('message is not modified')) {
                        return; 
                    }
                    throw err;
                });
            }

            state.price = priceValue;
            motoData.price = priceValue;
            const userId = ctx.from?.id?.toString();

            if(await setUserData(userId, motoData)) {
                await ctx.telegram.editMessageText(
                    ctx.chat.id,
                    ctx.wizard.state.lastMessageId,
                    null,
                    `✅ <b>Мотоцикл успешно добавлен!</b>\n\n🏍 ${motoData.brandName} ${motoData.modelName || ''}\n💰 Макс. цена: <b>${motoData.price}$</b>`, 
                    { parse_mode: 'HTML', ...menuButton }
                );
            } else {
                await ctx.telegram.editMessageText(
                    ctx.chat.id,
                    ctx.wizard.state.lastMessageId,
                    null,
                    'Ошибка при добавлении мотоцикла в базу.\nПопробуйте еще раз.',
                    { ...menuButton }
                );
            }

            return ctx.scene.leave();
        } catch (error) {
            console.error(`Ошибка: ${error}`);
            await ctx.telegram.editMessageText(
                ctx.chat.id, 
                state.lastMessageId, 
                null,
                '❌ Ошибка при добавлении в базу. Попробуйте позже.',
                { ...menuButton }
            );
            return ctx.scene.leave();
        }
    }
);

addMotoScene.command('menu', async (ctx) => {
    await menu(ctx);
    await ctx.scene.leave();
})

module.exports = { 
    addMotoScene 
};