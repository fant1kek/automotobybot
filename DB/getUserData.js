const User = require('./userSchema');
const mongoose = require('mongoose');

async function getUserData(userId) {
    try {
        if (mongoose.connection.readyState === 0) {
            await mongoose.connect(process.env.MONGODB);
        }
        const user = await User.findOne({ userId: userId }).lean();

        if (!user || !user.subscriptions || user.subscriptions.length === 0) {
            return null;
        }
        return user.subscriptions;
    } catch (err) {
        console.error('Ошибка при чтении MongoDB:', err.message);
        return null;
    }
}

module.exports = {
    getUserData
};