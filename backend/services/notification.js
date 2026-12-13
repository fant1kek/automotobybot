const { bot } = require('../bot');
const User = require('../DB/userSchema');
const pLimit = require('p-limit');
const limit = pLimit(15); 

async function notification(newItem) {
    let successCount = 0;
    let errorCount = 0;

    try {
        const itemType = newItem.type || 'car';
        const brandId = Number(newItem.brandId) || 0;
        const modelId = Number(newItem.modelId) || 0;
        const price = Number(newItem.price) || 0;
        const generationId = Number(newItem.generationId) || 0;
        const advertYear = Number(newItem.year) || 0;
        const advertEngineType = (newItem.engineType || '').toLowerCase().trim();
        const advertTransmission = (newItem.transmission || '').toLowerCase().trim();
        const advertCapacity = newItem.engineCapacity ? parseFloat(String(newItem.engineCapacity).replace(',', '.')) : 0;
        const advertBodyType = (newItem.bodyType || '').toLowerCase().trim();
        const advertDriveType = (newItem.driveType || '').toLowerCase().trim();
        const advertRegion = (newItem.region || '').toLowerCase().trim();
        const advertCity = (newItem.city || '').toLowerCase().trim();
        const advertMileage = Number(newItem.mileage) || 0;
        const advertCondition = (newItem.condition || '').toLowerCase().trim();
        const advertIsCompany = Boolean(newItem.isCompany);

        const allUsers = await User.find({
            isBanned: false,
            isBlocked: false,
            'subscriptions.type': itemType,
            'subscriptions.brandId': brandId
        });

        const usersWithSubs = [];
        for (const user of allUsers) {
            const matchedSubs = (user.subscriptions || []).filter(sub => {
                if (sub.type !== itemType || Number(sub.brandId) !== brandId) return false;
                if (sub.modelId && Number(sub.modelId) !== 0 && Number(sub.modelId) !== modelId) return false;
                if (sub.generationId && Number(sub.generationId) !== 0 && Number(sub.generationId) !== generationId) return false;
                
                const cur = (sub.currency || 'USD').toLowerCase();
                const adPrice = newItem.prices?.[cur] ?? newItem.price;
                if (adPrice == null) return false;

                if (sub.price && Number(sub.price) !== 0 && adPrice > Number(sub.price)) return false;
                if (sub.priceFrom && Number(sub.priceFrom) !== 0 && adPrice < Number(sub.priceFrom)) return false;

                if (sub.yearFrom && Number(sub.yearFrom) !== 0 && advertYear > 0 && advertYear < Number(sub.yearFrom)) return false;
                if (sub.yearTo && Number(sub.yearTo) !== 0 && advertYear > 0 && advertYear > Number(sub.yearTo)) return false;

                // capacityFrom / capacityTo
                if (sub.capacityFrom && Number(sub.capacityFrom) > 0 && advertCapacity > 0 && advertCapacity < Number(sub.capacityFrom)) return false;
                if (sub.capacityTo && Number(sub.capacityTo) > 0 && advertCapacity > 0 && advertCapacity > Number(sub.capacityTo)) return false;

                // mileageTo
                if (sub.mileageTo && Number(sub.mileageTo) > 0 && advertMileage > 0 && advertMileage > Number(sub.mileageTo)) return false;

                // bodyType
                if (sub.bodyType && sub.bodyType.trim() !== '') {
                    const subBody = sub.bodyType.toLowerCase().trim();
                    if (advertBodyType && !advertBodyType.includes(subBody) && !subBody.includes(advertBodyType)) {
                        return false;
                    }
                }

                // driveType
                if (sub.driveType && sub.driveType.trim() !== '') {
                    const subDrive = sub.driveType.toLowerCase().trim();
                    if (advertDriveType && !advertDriveType.includes(subDrive) && !subDrive.includes(advertDriveType)) {
                        return false;
                    }
                }

                // condition
                if (sub.condition && sub.condition.trim() !== '' && sub.condition !== 'любое') {
                    const subCond = sub.condition.toLowerCase().trim();
                    if (advertCondition && !advertCondition.includes(subCond) && !subCond.includes(advertCondition)) {
                        return false;
                    }
                }

                // sellerType: 'all', 'private', 'company'
                if (sub.sellerType && sub.sellerType !== 'all') {
                    if (sub.sellerType === 'private' && advertIsCompany) return false;
                    if (sub.sellerType === 'company' && !advertIsCompany) return false;
                }

                // region / regions
                const targetRegions = sub.regions?.length ? sub.regions : (sub.region ? [sub.region] : []);
                if (targetRegions.length > 0) {
                    const normalizeRegion = (str) => str.toLowerCase().replace(/обл\.|область/g, '').trim();
                    const normAdvertRegion = normalizeRegion(advertRegion);
                    const isMatch = targetRegions.some((r) => {
                        const normSubReg = normalizeRegion(r);
                        if (normSubReg === 'минская' && advertCity && advertCity.includes('минск')) {
                            return true;
                        }
                        if (!normAdvertRegion) return false;
                        return normAdvertRegion.includes(normSubReg) || normSubReg.includes(normAdvertRegion);
                    });
                    if (!isMatch) {
                        return false;
                    }
                }

                // city
                if (sub.city && sub.city.trim() !== '') {
                    const subCity = sub.city.toLowerCase().trim();
                    if (!advertCity || !advertCity.includes(subCity)) {
                        return false;
                    }
                }

                if (sub.engineType && sub.engineType.trim() !== '') {
                    const subEng = sub.engineType.toLowerCase().trim();
                    const engMap = {
                        'petrol': ['petrol', 'бензин'],
                        'diesel': ['diesel', 'дизель'],
                        'electric': ['electric', 'электро'],
                        'hybrid': ['hybrid', 'гибрид'],
                        'бензин': ['petrol', 'бензин'],
                        'дизель': ['diesel', 'дизель'],
                        'электро': ['electric', 'электро'],
                        'гибрид': ['hybrid', 'гибрид']
                    };
                    const allowedEngines = engMap[subEng] || [subEng];
                    if (!allowedEngines.includes(advertEngineType)) {
                        return false;
                    }
                }

                if (sub.transmission && sub.transmission.trim() !== '') {
                    const subTrans = sub.transmission.toLowerCase().trim();
                    const transMap = {
                        'automatic': ['automatic', 'автоматическая', 'автомат'],
                        'manual': ['manual', 'механическая', 'механика'],
                        'автоматическая': ['automatic', 'автоматическая', 'автомат'],
                        'автомат': ['automatic', 'автоматическая', 'автомат'],
                        'механическая': ['manual', 'механическая', 'механика'],
                        'механика': ['manual', 'механическая', 'механика']
                    };
                    const allowedTrans = transMap[subTrans] || [subTrans];
                    if (!allowedTrans.includes(advertTransmission)) {
                        return false;
                    }
                }

                return true;
            });
            if (matchedSubs.length > 0) {
                usersWithSubs.push({ user, matchedSubs });
            }
        }

        if (!usersWithSubs.length) return;

        const icon = itemType === 'moto' ? '🏍' : '🚗';
        const brand = `${newItem.brandName || ''} ${newItem.modelName || ''} ${newItem.generationName || ''}`.trim().toUpperCase();
        const specs = [
            newItem.year ? `${newItem.year} г.` : '',
            newItem.engineCapacity ? `${newItem.engineCapacity} л` : '',
            newItem.engineType || '',
            newItem.transmission || ''
        ].filter(Boolean).join(', ');

        const sourceId = String(newItem.id || '');
        let sourceName = 'av.by';
        if (sourceId.startsWith('kufar_') || newItem.source === 'kufar') {
            sourceName = 'Kufar';
        } else if (sourceId.startsWith('av_') || newItem.source === 'avby') {
            sourceName = 'av.by';
        }

        const currencySymbols = {
            usd: '$',
            byn: 'BYN',
            eur: '€',
            rub: '₽'
        };

        const tasks = usersWithSubs.map(({ user, matchedSubs }) => {
            return limit(async () => {
                try {
                    // Send to user for each matched sub or a unique message. Usually unique per user.
                    // If a user has multiple matched subs with different currencies, we can format for the first or pick default.
                    const sub = matchedSubs[0];
                    const cur = (sub.currency || 'USD').toLowerCase();
                    const adPrice = newItem.prices?.[cur] ?? price;
                    const sym = currencySymbols[cur] || '$';
                    const formattedPrice = `${Math.round(adPrice).toLocaleString('ru-RU')} ${sym}`;
                    
                    let usdEq = '';
                    if (cur !== 'usd' && newItem.prices?.usd != null) {
                        usdEq = ` (${Math.round(newItem.prices.usd).toLocaleString('ru-RU')} $)`;
                    }

                    const message = [
                        `🚀 <b>НАЙДЕНО НОВОЕ ОБЪЯВЛЕНИЕ</b> [${sourceName}]\n`,
                        `${icon} <b><a href="${newItem.url}">${brand}</a></b>`,
                        specs ? `⚙️ ${specs}` : '',
                        newItem.city ? `📍 Город: ${newItem.city}` : '',
                        `💰 Цена: <b>${formattedPrice}</b>${usdEq}`,
                    ].filter(Boolean).join('\n');

                    await bot.telegram.sendMessage(user.userId, message, {
                        parse_mode: 'HTML',
                        disable_web_page_preview: true,
                        reply_markup: {
                            inline_keyboard: [[{ text: `🌐 Открыть на ${sourceName}`, url: newItem.url }]]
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
        console.log(`[РАССЫЛКА] Объявление: ${brand} | Отправлено: ${successCount} | Ошибок: ${errorCount} | Всего: ${usersWithSubs.length}`);
        
    } catch (err) {
        console.error("❌ Критическая ошибка в notification:", err);
    }
}

module.exports = { notification };