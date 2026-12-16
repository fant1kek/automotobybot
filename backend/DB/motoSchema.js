const mongoose = require('mongoose');

const motoSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    url: String,
    brandId: Number,
    brandName: String,
    modelId: Number,
    modelName: String,
    year: Number,
    city: String,
    price: Number,
    prices: {
      usd: Number,
      byn: Number,
      eur: Number,
      rub: Number
    },
    engineType: String,
    engineCapacity: String,
    type: String,
    region: String,
    mileage: Number,
    condition: String,
    isCompany: Boolean,
    lastSeen: { 
        type: Date, 
        default: Date.now, 
        expires: '2d'
    }
}, { timestamps: true });

module.exports = mongoose.models.Moto || mongoose.model('moto', motoSchema);