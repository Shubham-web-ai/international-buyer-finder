import Buyer from '../models/Buyer.js';

const ALLOWED_STATUSES = ['New', 'Contacted', 'Qualified', 'Negotiation', 'Closed'];

function cleanString(value, maxLen = 200) {
  return String(value ?? '').trim().slice(0, maxLen);
}

function escapeRegex(str) {
  // Prevent regex injection / ReDoS-like patterns in simple contains searches
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function pickBuyerPayload(body = {}) {
  // Whitelist fields to prevent unexpected/unwanted fields from being saved.
  // `user` is never accepted from the request body; the server assigns it.
  return {
    companyName: cleanString(body.companyName, 120),
    contactPerson: cleanString(body.contactPerson, 120),
    email: cleanString(body.email, 120).toLowerCase(),
    phone: cleanString(body.phone, 60),
    country: cleanString(body.country, 80),
    city: cleanString(body.city, 80),
    website: cleanString(body.website, 200),
    industry: cleanString(body.industry, 120),
    productInterest: cleanString(body.productInterest, 200),
    status: cleanString(body.status, 40) || 'New',
    source: cleanString(body.source, 80),
    notes: cleanString(body.notes, 2000),
  };
}

function validateBuyerPayload(payload, { partial = false } = {}) {
  const errors = [];

  if (!partial || payload.companyName !== undefined) {
    if (!payload.companyName) errors.push('Company name is required.');
  }
  if (!partial || payload.country !== undefined) {
    if (!payload.country) errors.push('Country is required.');
  }
  if (payload.email) {
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email);
    if (!ok) errors.push('Please provide a valid email address.');
  }
  if (payload.status && !ALLOWED_STATUSES.includes(payload.status)) {
    errors.push('Invalid status value.');
  }
  if (payload.website) {
    try {
      const u = new URL(payload.website.startsWith('http') ? payload.website : `https://${payload.website}`);
      // normalize
      payload.website = u.toString();
    } catch {
      errors.push('Please provide a valid website URL.');
    }
  }

  return errors;
}

/**
 * GET /api/buyers
 * Return buyers owned by the signed-in user, newest first.
 * Supports optional query params: ?country=India&status=New&search=acme
 */
export const getBuyers = async (req, res) => {
  try {
    const country = cleanString(req.query.country, 80);
    const status = cleanString(req.query.status, 40);
    const search = cleanString(req.query.search, 80);

    // Always scope to the authenticated owner.
    const filter = { user: req.ownerId };
    if (country) filter.country = { $regex: escapeRegex(country), $options: 'i' };
    if (status) {
      if (!ALLOWED_STATUSES.includes(status)) {
        return res.status(400).json({ message: 'Invalid status filter.' });
      }
      filter.status = status;
    }
    if (search) {
      const safe = escapeRegex(search);
      // Case-insensitive search across key fields
      filter.$or = [
        { companyName: { $regex: safe, $options: 'i' } },
        { contactPerson: { $regex: safe, $options: 'i' } },
        { productInterest: { $regex: safe, $options: 'i' } },
        { industry: { $regex: safe, $options: 'i' } },
        { city: { $regex: safe, $options: 'i' } },
        { email: { $regex: safe, $options: 'i' } },
      ];
    }

    const buyers = await Buyer.find(filter).sort({ createdAt: -1 }).limit(500);
    res.json(buyers);
  } catch (error) {
    console.error('getBuyers error:', error.message);
    res.status(500).json({ message: 'Failed to fetch buyers.' });
  }
};

/**
 * GET /api/buyers/:id
 * Return a single buyer, but only if it belongs to the signed-in user.
 */
export const getBuyerById = async (req, res) => {
  try {
    const buyer = await Buyer.findOne({ _id: req.params.id, user: req.ownerId });
    if (!buyer) {
      return res.status(404).json({ message: 'Buyer not found' });
    }
    res.json(buyer);
  } catch (error) {
    console.error('getBuyerById error:', error.message);
    res.status(500).json({ message: 'Failed to fetch buyer.' });
  }
};

/**
 * POST /api/buyers
 * Create a new buyer owned by the signed-in user.
 */
export const createBuyer = async (req, res) => {
  try {
    const payload = pickBuyerPayload(req.body);
    const errors = validateBuyerPayload(payload);
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    const buyer = await Buyer.create({ ...payload, user: req.ownerId });
    res.status(201).json(buyer);
  } catch (error) {
    // Mongoose validation errors come back as error.name === 'ValidationError'
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: 'Validation error', error: error.message });
    }
    console.error('createBuyer error:', error.message);
    res.status(500).json({ message: 'Failed to create buyer.' });
  }
};

/**
 * PUT /api/buyers/:id
 * Update a buyer only when it belongs to the signed-in user.
 */
export const updateBuyer = async (req, res) => {
  try {
    const payload = pickBuyerPayload(req.body);
    const errors = validateBuyerPayload(payload);
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    const buyer = await Buyer.findOneAndUpdate(
      { _id: req.params.id, user: req.ownerId },
      payload,
      {
        new: true, // return the updated document
        runValidators: true, // enforce schema validation on update
      }
    );
    if (!buyer) {
      return res.status(404).json({ message: 'Buyer not found' });
    }
    res.json(buyer);
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: 'Validation error', error: error.message });
    }
    console.error('updateBuyer error:', error.message);
    res.status(500).json({ message: 'Failed to update buyer.' });
  }
};

/**
 * DELETE /api/buyers/:id
 * Remove a buyer only when it belongs to the signed-in user.
 */
export const deleteBuyer = async (req, res) => {
  try {
    const buyer = await Buyer.findOneAndDelete({ _id: req.params.id, user: req.ownerId });
    if (!buyer) {
      return res.status(404).json({ message: 'Buyer not found' });
    }
    res.json({ message: 'Buyer deleted successfully' });
  } catch (error) {
    console.error('deleteBuyer error:', error.message);
    res.status(500).json({ message: 'Failed to delete buyer.' });
  }
};

/**
 * GET /api/buyers/stats/summary
 * Private stats for the signed-in user only.
 */
export const getBuyerStats = async (req, res) => {
  try {
    const ownerFilter = { user: req.ownerId };

    const total = await Buyer.countDocuments(ownerFilter);
    const byStatus = await Buyer.aggregate([
      { $match: ownerFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);
    const byCountry = await Buyer.aggregate([
      { $match: ownerFilter },
      { $group: { _id: '$country', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]);
    const countriesAgg = await Buyer.distinct('country', ownerFilter);
    // Filter out empty strings just in case
    const countriesCovered = countriesAgg.filter((c) => c && c.trim()).length;

    // Recent buyers for the dashboard
    const recentBuyers = await Buyer.find(ownerFilter).sort({ createdAt: -1 }).limit(5);

    res.json({ demo: false, total, countriesCovered, byStatus, byCountry, recentBuyers });
  } catch (error) {
    console.error('getBuyerStats error:', error.message);
    res.status(500).json({ message: 'Failed to fetch stats.' });
  }
};
