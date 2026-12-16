const crypto = require('crypto');
const User = require('../DB/userSchema');

function validateTelegramInitData(req, res, next) {
    const initData = req.headers['x-telegram-init-data'];
    if (!initData) {
        return res.status(401).json({ error: 'No initData provided' });
    }

    const botToken = process.env.TOKEN;
    if (!botToken) {
        return res.status(500).json({ error: 'Bot token not configured' });
    }

    try {
        const urlParams = new URLSearchParams(initData);
        const hash = urlParams.get('hash');
        urlParams.delete('hash');

        const paramsList = [];
        urlParams.sort();
        for (const [key, value] of urlParams.entries()) {
            paramsList.push(`${key}=${value}`);
        }
        const dataCheckString = paramsList.join('\n');

        const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
        const calculatedHash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

        if (calculatedHash !== hash) {
            return res.status(403).json({ error: 'Invalid Telegram signature' });
        }

        const userParam = urlParams.get('user');
        if (!userParam) {
            return res.status(400).json({ error: 'No user data found in initData' });
        }

        const userObj = JSON.parse(userParam);
        req.telegramUserId = userObj.id;
        next();
    } catch (err) {
        console.error('Validation error:', err);
        return res.status(400).json({ error: 'Invalid initData format' });
    }
}

async function getSubscriptions(req, res) {
    try {
        const user = await User.findOne({ userId: req.telegramUserId });
        const popularAgg = await User.aggregate([
            { $unwind: '$subscriptions' },
            { $match: { 'subscriptions.brandName': { $nin: [null, ''] } } },
            {
                $group: {
                    _id: { type: '$subscriptions.type', brandName: '$subscriptions.brandName' },
                    count: { $sum: 1 }
                }
            },
            { $sort: { count: -1 } },
            { $limit: 12 }
        ]);
        const popularBrands = popularAgg.map(item => ({
            type: item._id.type || 'car',
            brandName: item._id.brandName,
            count: item.count
        }));
        res.json({ subscriptions: user?.subscriptions || [], popularBrands });
    } catch (err) {
        console.error('Error fetching subscriptions:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
}

async function addSubscription(req, res) {
    try {
        const { brandName, brandId, modelName, modelId, generationName, generationId, yearFrom, yearTo, engineType, transmission, price, priceFrom, currency, capacityFrom, capacityTo, bodyType, driveType, region, regions, city, mileageTo, condition, sellerType, type, isActive } = req.body;
        
        let user = await User.findOne({ userId: req.telegramUserId });
        if (!user) {
            user = new User({ userId: req.telegramUserId, subscriptions: [] });
        }

        if (user.subscriptions.length >= 5) {
            return res.status(400).json({ error: 'Maximum limit of 5 subscriptions reached' });
        }

        const subId = crypto.randomBytes(8).toString('hex');
        const newSub = {
            subId,
            brandName,
            brandId,
            modelName,
            modelId,
            generationName,
            generationId,
            yearFrom: yearFrom ? Number(yearFrom) : undefined,
            yearTo: yearTo ? Number(yearTo) : undefined,
            engineType: engineType || undefined,
            transmission: transmission || undefined,
            price: price ? Number(price) : undefined,
            priceFrom: priceFrom ? Number(priceFrom) : undefined,
            currency: currency || 'USD',
            capacityFrom: capacityFrom ? Number(capacityFrom) : undefined,
            capacityTo: capacityTo ? Number(capacityTo) : undefined,
            bodyType: bodyType || undefined,
            driveType: driveType || undefined,
            region: region || undefined,
            regions: Array.isArray(regions) ? regions : [],
            city: city || undefined,
            mileageTo: mileageTo ? Number(mileageTo) : undefined,
            condition: condition || undefined,
            sellerType: sellerType || undefined,
            type: type || 'car',
            isActive: isActive !== undefined ? Boolean(isActive) : true,
            updatedAt: new Date()
        };

        user.subscriptions.push(newSub);
        await user.save();

        res.status(201).json(newSub);
    } catch (err) {
        console.error('Error adding subscription:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
}

async function deleteSubscription(req, res) {
    try {
        const { subId } = req.params;
        const user = await User.findOne({ userId: req.telegramUserId });
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        const initialLength = user.subscriptions.length;
        user.subscriptions = user.subscriptions.filter(sub => sub.subId !== subId);

        if (user.subscriptions.length === initialLength) {
            return res.status(404).json({ error: 'Subscription not found' });
        }

        await user.save();
        res.json({ success: true, subId });
    } catch (err) {
        console.error('Error deleting subscription:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
}

async function updateSubscription(req, res) {
    try {
        const { subId } = req.params;
        const { brandName, brandId, modelName, modelId, generationName, generationId, yearFrom, yearTo, engineType, transmission, price, priceFrom, currency, capacityFrom, capacityTo, bodyType, driveType, region, regions, city, mileageTo, condition, sellerType, type, isActive } = req.body;

        const user = await User.findOne({ userId: req.telegramUserId });
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        const sub = user.subscriptions.find(s => s.subId === subId);
        if (!sub) {
            return res.status(404).json({ error: 'Subscription not found' });
        }

        if (brandId !== undefined) sub.brandId = brandId;
        if (brandName !== undefined) sub.brandName = brandName;
        if (modelId !== undefined) sub.modelId = modelId;
        if (modelName !== undefined) sub.modelName = modelName;
        if (generationId !== undefined) sub.generationId = generationId;
        if (generationName !== undefined) sub.generationName = generationName;
        if (yearFrom !== undefined) sub.yearFrom = yearFrom ? Number(yearFrom) : undefined;
        if (yearTo !== undefined) sub.yearTo = yearTo ? Number(yearTo) : undefined;
        if (engineType !== undefined) sub.engineType = engineType || undefined;
        if (transmission !== undefined) sub.transmission = transmission || undefined;
        if (price !== undefined) sub.price = price ? Number(price) : undefined;
        if (priceFrom !== undefined) sub.priceFrom = priceFrom ? Number(priceFrom) : undefined;
        if (currency !== undefined) sub.currency = currency || 'USD';
        if (capacityFrom !== undefined) sub.capacityFrom = capacityFrom ? Number(capacityFrom) : undefined;
        if (capacityTo !== undefined) sub.capacityTo = capacityTo ? Number(capacityTo) : undefined;
        if (bodyType !== undefined) sub.bodyType = bodyType || undefined;
        if (driveType !== undefined) sub.driveType = driveType || undefined;
        if (region !== undefined) sub.region = region || undefined;
        if (regions !== undefined) sub.regions = Array.isArray(regions) ? regions : [];
        if (city !== undefined) sub.city = city || undefined;
        if (mileageTo !== undefined) sub.mileageTo = mileageTo ? Number(mileageTo) : undefined;
        if (condition !== undefined) sub.condition = condition || undefined;
        if (sellerType !== undefined) sub.sellerType = sellerType || undefined;
        if (type !== undefined) sub.type = type;
        if (isActive !== undefined) sub.isActive = Boolean(isActive);
        sub.updatedAt = new Date();

        await user.save();
        res.json(sub);
    } catch (err) {
        console.error('Error updating subscription:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
}

module.exports = {
    validateTelegramInitData,
    getSubscriptions,
    addSubscription,
    deleteSubscription,
    updateSubscription
};
