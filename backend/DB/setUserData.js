const mongoose = require('mongoose');
const User = require('./userSchema');

async function setUserData(userId, carData) {
    try {
        if (mongoose.connection.readyState === 0) {
            await mongoose.connect(process.env.MONGODB);
        }
        const subId = `${userId}_${carData.brandId}_${carData.modelId || '0'}_${carData.generationId || '0'}`;
        
        const newSub = {
            subId,
            ...carData,
            updatedAt: new Date()
        };

        await User.updateOne(
            { userId: userId },
            { $pull: { subscriptions: { subId: subId } } }
        );

        await User.updateOne(
            { userId: userId },
            { 
                $push: { subscriptions: newSub },
                $setOnInsert: { isAdmin: false, isBanned: false }
            },
            { upsert: true }
        );

        console.log(`✅ Данные пользователя ${userId} успешно сохранены`);
        return true;
    } catch (error) {
        console.error(`❌ Ошибка сохранения пользователя ${userId}:`, error);
        return false;
    }
}

module.exports = { setUserData };