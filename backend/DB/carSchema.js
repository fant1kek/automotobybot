const mongoose = require('mongoose');

const carSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    url: String,
    brandId: Number,
    brandName: String,
    modelId: Number,
    modelName: String,
    generationId: Number,
    generationName: String,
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
    transmission: String,
    type: String,
    bodyType: String,
    driveType: String,
    region: String,
    city: String,
    mileage: Number,
    condition: String,
    isCompany: Boolean,
    lastSeen: { 
        type: Date, 
        default: Date.now, 
        expires: '2d'
    }
}, { timestamps: true });

module.exports = mongoose.models.Car || mongoose.model('Car', carSchema);