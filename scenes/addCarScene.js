const { Scenes, Markup } = require('telegraf');
const { cancelButton, carModelButton, menuButton, skipButton, generationButton } = require('../utils/buttons');
const { getCarBrandId } = require('../services/getCarBrandId');
const { setUserData } = require('../DB/setUserData');
const { menu } = require('../controllers/command');

const addCarScene = new Scenes.WizardScene('addCarScene',
    async (ctx) => {
        const state = ctx.wizard.state;
        try {
            await ctx.telegram.editMessageText(
                ctx.chat.id, 
                state.lastMessageId, 
                null,
                'Введите марку машины 🚗\nНапример: <b>Audi, BMW, Toyota</b>',{ 
                    parse_mode: 'HTML', ...Markup.inlineKeyboard([cancelButton]) 
                }
            );
        } catch (error) {
            const sentMsg = await ctx.reply(
                'Введите марку машины 🚗\nНапример: <b>Audi, BMW, Toyota</b>',{ 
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
                    'Добавление авто отменено. 🚫', 
                    { ...menuButton }
                );
                return ctx.scene.leave();
            }

            if (ctx.message?.text) {
                await ctx.deleteMessage(ctx.message.message_id).catch(() => {});

                const brandNameInput = ctx.message.text;
                const data = await getCarBrandId(brandNameInput);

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

                const modelKeyboard = await carModelButton(data.id);
                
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
                    'Добавление авто отменено. 🚫', 
                    { ...menuButton }
                );
                return ctx.scene.leave();
            }

            if (cbData === 'skip') {
                state.modelId = null;
                state.modelName = null;
                state.generationId = null;
                state.generationName = null; 

                await ctx.telegram.editMessageText(
                    ctx.chat.id, state.lastMessageId, null,
                    'Укажите максимальную цену за авто в долларах ($) 💵\nНапример: 15000',
                    Markup.inlineKeyboard([[skipButton, cancelButton]])
                );

                return ctx.wizard.selectStep(4);
            }

            const matchModel = cbData.match(/^model_(\d+)$/);

            if (matchModel) {
                const modelName = ctx.callbackQuery.message.reply_markup.inline_keyboard
                .flat()
                .find(btn => btn.callback_data === ctx.callbackQuery.data)?.text;

                state.modelName = modelName;
                state.modelId = matchModel[1];

                const generationKeyboard = await generationButton(state.brandId, state.modelId);

                await ctx.telegram.editMessageText(
                    ctx.chat.id,
                    ctx.wizard.state.lastMessageId,
                    null,
                    `Марка: <b>${state.brandName}</b>\nМодель: <b>${state.modelName}</b>\n\nВыберите поколение:`,
                    { parse_mode: 'HTML', ...generationKeyboard }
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

            if (!cbData) {
                await ctx.deleteMessage(ctx.message.message_id).catch(() => {});
                return;
            }

            const state = ctx.wizard.state;
            await ctx.answerCbQuery();

            if (cbData === 'cancel') {
                await ctx.telegram.editMessageText(
                    ctx.chat.id, 
                    state.lastMessageId, 
                    null,
                    'Добавление авто отменено. 🚫', 
                    { ...menuButton }
                );
                return ctx.scene.leave();
            }

            if (cbData === 'skip') {
                state.generationId = null;
                state.generationName = null;
                await ctx.telegram.editMessageText(
                    ctx.chat.id, state.lastMessageId, null,
                    'Укажите максимальную цену за авто в долларах ($) 💵\nНапример: 10500',
                    Markup.inlineKeyboard([[skipButton, cancelButton]])
                );
                return ctx.wizard.next();
            }

            if (cbData === 'back') {
                state.generationId = null;
                state.generationName = null;
                const modelKeyboard = await carModelButton(state.brandId);
                await ctx.telegram.editMessageText(
                    ctx.chat.id, 
                    state.lastMessageId, 
                    null,
                    `Выбрана марка: <b>${data.name}</b> ✅\nТеперь выберите модель:`,
                    { parse_mode: 'HTML', ...modelKeyboard }
                );
                return ctx.wizard.back();
            }

            const matchGeneration = cbData.match(/^generation_(\d+)$/);

            if (matchGeneration) {
                const generationName = ctx.callbackQuery.message.reply_markup.inline_keyboard
                .flat()
                .find(btn => btn.callback_data === ctx.callbackQuery.data)?.text;

                state.generationId = matchGeneration[1];
                state.generationName = generationName;
                
                await ctx.telegram.editMessageText(
                    ctx.chat.id,
                    ctx.wizard.state.lastMessageId,
                    null,
                    'Укажите максимальную цену за авто в долларах ($) 💵\nНапример: 7777',
                    Markup.inlineKeyboard([[skipButton, cancelButton]])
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
            const carData = {
                brandName: state.brandName, 
                brandId: state.brandId, 
                modelName: state.modelName, 
                modelId: state.modelId, 
                generationName: state.generationName, 
                generationId: state.generationId, 
                price: state.price,
                type: 'car'
            };

            if (cbData) {
                await ctx.answerCbQuery();
                
                if (cbData === 'cancel') {
                    await ctx.telegram.editMessageText(
                        ctx.chat.id, 
                        state.lastMessageId, 
                        null, 
                        'Добавление авто отменено. 🚫', 
                        { ...menuButton }
                    );

                    return ctx.scene.leave();
                }

                if (cbData === 'skip') {
                    state.price = 'не указана.';
                    carData.price = null;
                    const userId = ctx.from?.id?.toString();

                    if(await setUserData(userId, carData)) {
                        await ctx.telegram.editMessageText(
                            ctx.chat.id,
                            ctx.wizard.state.lastMessageId,
                            null,
                            `✅ <b>Авто добавлено в подписки!</b>\n\n🚗 ${carData.brandName} ${carData.modelName || ''} ${carData.generationName || ''}\n💰 Цена: <i>любая</i>`, 
                            { parse_mode: 'HTML', ...menuButton }
                        );
                    } else {
                        await ctx.telegram.editMessageText(
                            ctx.chat.id,
                            ctx.wizard.state.lastMessageId,
                            null,
                            '❌ Ошибка при сохранении. Попробуйте еще раз.',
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
            carData.price = priceValue;
            const userId = ctx.from?.id?.toString();

            if(await setUserData(userId, carData)) {
                await ctx.telegram.editMessageText(
                    ctx.chat.id,
                    ctx.wizard.state.lastMessageId,
                    null,
                    `Машина: ${carData.brandName} ${carData.modelName || ''} ${carData.generationName || ''}\nМаксимальная цена: ${carData.price}$\nУспешно добавлена!`, 
                    { ...menuButton }
                );
            } else {
                await ctx.telegram.editMessageText(
                    ctx.chat.id,
                    ctx.wizard.state.lastMessageId,
                    null,
                    `✅ <b>Авто успешно добавлено!</b>\n\n🚗 ${carData.brandName} ${carData.modelName || ''} ${carData.generationName || ''}\n💰 Макс. цена: <b>${carData.price}$</b>`, 
                    { parse_mode: 'HTML', ...menuButton }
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

addCarScene.command('menu', async (ctx) => {
    await menu(ctx);
    await ctx.scene.leave();
})

module.exports = { 
    addCarScene 
};