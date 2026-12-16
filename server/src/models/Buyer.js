import mongoose from 'mongoose';

/**
 * Buyer schema defines the shape of a buyer document in MongoDB.
 * Each field has a type and optional validation rules.
 *
 * This model supports the manual buyer entry module.
 */
const buyerSchema = new mongoose.Schema(
  {
    // Owner of the record. Set automatically from the JWT on every write.
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
    },
    contactPerson: {
      type: String,
      trim: true,
      default: '',
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
      // Validate email format only when a value is provided.
      validate: {
        validator: function (value) {
          if (!value) return true; // allow empty (optional field)
          return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
        },
        message: 'Please enter a valid email address',
      },
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    country: {
      type: String,
      required: [true, 'Country is required'],
      trim: true,
    },
    city: {
      type: String,
      trim: true,
      default: '',
    },
    website: {
      type: String,
      trim: true,
      default: '',
    },
    industry: {
      type: String,
      trim: true,
      default: '',
    },
    productInterest: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['New', 'Contacted', 'Qualified', 'Negotiation', 'Closed'],
      default: 'New',
    },
    source: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    // Automatically adds createdAt and updatedAt fields
    timestamps: true,
  }
);

// Create and export the model. The collection will be named "buyers".
const Buyer = mongoose.model('Buyer', buyerSchema);

export default Buyer;
