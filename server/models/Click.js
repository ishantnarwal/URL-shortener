const mongoose = require('mongoose');

/**
 * Click schema — one row per redirect (visit to a short link).
 * Parsed browser/device fields are stored so analytics queries stay fast.
 */
const clickSchema = new mongoose.Schema(
  {
    linkId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Link',
      required: true,
      index: true,
    },
    clickedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    referrer: {
      type: String,
      default: 'Direct',
    },
    userAgent: {
      type: String,
      default: '',
    },
    browser: {
      type: String,
      default: 'Other',
    },
    device: {
      type: String,
      enum: ['Mobile', 'Desktop', 'Tablet', 'Other'],
      default: 'Other',
    },
    ipHash: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: false,
  }
);

module.exports = mongoose.model('Click', clickSchema);
