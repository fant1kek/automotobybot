const User = require('./userSchema');
const mongoose = require('mongoose');

async function deleteUserData(userId, subId) {
    try {
        if (mongoose.connection.readyState === 0) {
            await mongoose.connect(process.env.MONGODB);
        }
        const result = await User.updateOne(
            { userId: Number(userId) }, 
            { 
                $pull: { 
                    subscriptions: { subId: subId } 
                } 
            }
        );
        if (result.modifiedCount > 0) {
            console.log(`🗑️ Подписка ${subId} удалена для пользователя ${userId}`);
            return true;
        } else {
            console.log(`⚠️ Подписка не найдена в списке пользователя`);
            return false;
        }
    } catch (err) {
        console.error('Ошибка при удалении из MongoDB:', err.message);
        return false;
    }
}

module.exports = { deleteUserData };