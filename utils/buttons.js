const { Markup } = require('telegraf');
const { getCarModelData } = require('../services/getCarModelData');
const { getCarGenerationData } = require('../services/getCarGenerationData');
const { getMotoModelData } = require('../services/getMotoModelData');
const { getUserData } = require('../DB/getUserData')

const menuButton = Markup.inlineKeyboard([
    [Markup.button.callback('➕ Добавить авто 🚗', 'addCar')],
    [Markup.button.callback('➕ Добавить мотоцикл 🏍', 'addMoto')],
    [Markup.button.callback('⚙️ Мои подписки', 'myFilter')] 
]);

const skipButton = Markup.button.callback('Пропустить ⏩', 'skip');
const cancelButton = Markup.button.callback('Отмена 🚫', 'cancel');
const backButton = Markup.button.callback('⬅️ Назад', 'back');
const deleteButton = Markup.button.callback('Удалить 🗑', 'delete');

const carModelButton = async (brandId) => {
    const models = await getCarModelData(brandId); 
    const buttons = models.map(model => 
        Markup.button.callback(model.name, `model_${model.id}`)
    );
    const rows = [];
    while (buttons.length > 0) {
        rows.push(buttons.splice(0, 4));
    }
    rows.push([skipButton, cancelButton]);

    return Markup.inlineKeyboard(rows);
} 

const generationButton = async (brandId, modelId) => {
    const generations = await getCarGenerationData(brandId, modelId); 
    const buttons = generations.map(generation => 
        Markup.button.callback(generation.name, `generation_${generation.id}`)
    );
    const rows = [];
    while (buttons.length > 0) {
        rows.push(buttons.splice(0, 3));
    }
    rows.push([backButton, skipButton, cancelButton]);

    return Markup.inlineKeyboard(rows);
}

const motoModelButton = async (brandId) => {
    const models = await getMotoModelData(brandId); 
    const buttons = models.map(model => 
        Markup.button.callback(model.name, `model_${model.id}`)
    );
    const rows = [];
    while (buttons.length > 0) {
        rows.push(buttons.splice(0, 4));
    }
    rows.push([skipButton, cancelButton]);

    return Markup.inlineKeyboard(rows);
} 

const getUserDataButton = async (userId) => {
    const user = await getUserData(userId);
    
    if (!user.subscriptions) {
        return 'У вас нет активных подписок. 📂\nНажмите на кнопку ниже, чтобы добавить авто или мотоцикл.';
    }

    const buttons = (user.subscriptions).map(sub => {
        const icon = sub.type === 'moto' ? '🏍' : '🚗';
        const label = `${icon} ${sub.brandName} ${sub.modelName || ''} ${sub.price ? '(' + sub.price + '$)' : '(Цена: любая)'}`;
        return Markup.button.callback(label, `userData_${sub.subId}`);
    });

    const rows = [];
    while (buttons.length > 0) {
        rows.push(buttons.splice(0, 1));
    }
    rows.push([backButton]);

    return [user.subscriptions, Markup.inlineKeyboard(rows)];
}

module.exports = {
    menuButton,
    cancelButton,
    carModelButton,
    skipButton,
    generationButton,
    getUserDataButton,
    backButton,
    deleteButton,
    motoModelButton
}