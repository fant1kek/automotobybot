const mongoose = require('mongoose');
const { FmtString } = require('telegraf/format');

const carSubscriptionSchema = new mongoose.Schema({
    subId: { type: String, required: true },
    brandName: String,
    brandId: Number,
    modelName: String,
    modelId: Number,
    generationName: String,
    generationId: Number,
    yearFrom: Number,
    yearTo: Number,
    engineType: String,
    transmission: String,
    price: Number,
    priceFrom: Number,
    currency: { type: String, enum: ['USD', 'BYN', 'EUR', 'RUB'], default: 'USD' },
    capacityFrom: Number,
    capacityTo: Number,
    bodyType: String,
    driveType: String,
    region: String,
    regions: { type: [String], default: [] },
    city: String,
    mileageTo: Number,
    condition: String,
    sellerType: String,
    type: { type: String, enum: ['car', 'moto'], default: 'car' },
    isActive: { type: Boolean, default: true },
    updatedAt: { type: Date, default: Date.now }
});

const userSchema = new mongoose.Schema({
    userId: { type: Number, required: true, unique: true, index: true },
    isAdmin: { type: Boolean, default: false },
    isBanned: { type: Boolean, default: false },
    reasonBan: {type: String, default: 'null'},
    isBlocked: { type: Boolean, default: false },
    subscriptions: [carSubscriptionSchema]
});

module.exports = mongoose.models.User || mongoose.model('User', userSchema);