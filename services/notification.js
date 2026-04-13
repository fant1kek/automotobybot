const { bot } = require('../bot');
const User = require('../DB/userSchema');
const pLimit = require('p-limit');
const limit = pLimit(15); 

async function notification(newItem) {
    let successCount = 0;
    let errorCount = 0;

    try {
        console.log(newItem.type)
        const itemType = newItem.type || 'car';
        const brandId = Number(newItem.brandId) || 0;
        const modelId = Number(newItem.modelId) || 0;
        const price = Number(newItem.price) || 0;
        const generationId = Number(newItem.generationId) || 0;

        const users = await User.find({
            isBanned: false,
            isBlocked: false,
            subscriptions: {
                $elemMatch: {
                    type: itemType,
                    brandId: brandId,
                    $and: [
                        { $or: [{ modelId: { $in: [null, 0] } }, { modelId: modelId }] },
                        { $or: [{ price: { $in: [null, 0] } }, { price: { $gte: price } }] },
                        { $or: [{ generationId: { $in: [null, 0] } }, { generationId: generationId }] }
                    ]
                }
            }
        });

        if (!users.length) return;

        const icon = itemType === 'moto' ? '🏍' : '🚗';
        const brand = `${newItem.brandName || ''} ${newItem.modelName || ''} ${newItem.generationName || ''}`.trim().toUpperCase();
        const specs = [
            newItem.year ? `${newItem.year} г.` : '',
            newItem.engineCapacity ? `${newItem.engineCapacity} л` : '',
            newItem.engineType || '',
            newItem.transmission || ''
        ].filter(Boolean).join(', ');

        const message = [
            `🚀 <b>НАЙДЕНО НОВОЕ ОБЪЯВЛЕНИЕ</b>\n`,
            `${icon} <b><a href="${newItem.url}">${brand}</a></b>`,
            specs ? `⚙️ ${specs}` : '',
            newItem.city ? `📍 Город: ${newItem.city}` : '',
            `💰 Цена: <b>${price.toLocaleString('ru-RU')} $</b>`,
        ].filter(Boolean).join('\n');

        const tasks = users.map(user => {
            return limit(async () => {
                try {
                    await bot.telegram.sendMessage(user.userId, message, {
                        parse_mode: 'HTML',
                        disable_web_page_preview: true,
                        reply_markup: {
                            inline_keyboard: [[{ text: '🌐 Открыть на av.by', url: newItem.url }]]
                        }
                    });
                    successCount++;
                } catch (e) {
                    errorCount++;
                    if (e.description?.includes('bot was blocked') || e.description?.includes('user is deactivated')) {
                        await User.updateOne({ userId: user.userId }, { isBlocked: true });
                    }
                }
            });
        });

        await Promise.allSettled(tasks);
        console.log(`[РАССЫЛКА] Объявление: ${brand} | Отправлено: ${successCount} | Ошибок: ${errorCount} | Всего: ${users.length}`);
        
    } catch (err) {
        console.error("❌ Критическая ошибка в notification:", err);
    }
}

module.exports = { notification };