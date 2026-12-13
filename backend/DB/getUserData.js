const User = require('./userSchema');
const mongoose = require('mongoose');

async function getUserData(userId) {
    try {
        if (mongoose.connection.readyState === 0) {
            await mongoose.connect(process.env.MONGODB);
        }
        const user = await User.findOne({ userId: userId }).lean();

        // if (!user) {
        //     return null;
        // }
        return user;
    } catch (err) {
        console.error('Ошибка при чтении MongoDB:', err.message);
        return null;
    }
}

module.exports = {
    getUserData
};