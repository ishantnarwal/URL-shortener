const validator = require('validator');
const Link = require('../models/Link');
const Click = require('../models/Click');
const generateShortCode = require('../utils/generateShortCode');
const parseReferrer = require('../utils/parseReferrer');
const parseUserAgent = require('../utils/parseUserAgent');
const hashIp = require('../utils/hashIp');

/**
 * POST /api/links
 * Create a short link. Works for anonymous and logged-in users.
 * Logged-in users may optionally set customAlias and expiresAt.
 */
async function createLink(req, res) {
  try {
    const { longUrl, customAlias, expiresAt } = req.body;

    if (!longUrl) {
      return res.status(400).json({ message: 'longUrl is required' });
    }

    // Validate URL format (must include http:// or https://)
    let normalizedUrl = longUrl.trim();
    if (!validator.isURL(normalizedUrl, { require_protocol: true })) {
      // Try adding https:// if the user forgot the protocol
      if (validator.isURL(`https://${normalizedUrl}`, { require_protocol: true })) {
        normalizedUrl = `https://${normalizedUrl}`;
      } else {
        return res.status(400).json({ message: 'Please enter a valid URL (include http:// or https://)' });
      }
    }

    const isLoggedIn = Boolean(req.session && req.session.userId);
    let shortCode;
    let isCustom = false;

    // Custom alias is only allowed for logged-in users
    if (customAlias) {
      if (!isLoggedIn) {
        return res.status(401).json({ message: 'Login required to use a custom alias' });
      }

      const alias = customAlias.trim().toLowerCase();
      if (!/^[a-z0-9-]{3,30}$/.test(alias)) {
        return res.status(400).json({
          message: 'Custom alias must be 3–30 characters (letters, numbers, hyphens only)',
        });
      }

      const taken = await Link.findOne({ shortCode: alias });
      if (taken) {
        return res.status(409).json({ message: 'That alias is already taken' });
      }

      shortCode = alias;
      isCustom = true;
    } else {
      // Auto-generate a unique code; retry on collision
      let attempts = 0;
      do {
        shortCode = generateShortCode(7);
        const exists = await Link.findOne({ shortCode });
        if (!exists) break;
        attempts++;
      } while (attempts < 10);

      if (attempts >= 10) {
        return res.status(500).json({ message: 'Could not generate a unique short code' });
      }
    }

    let parsedExpiry = null;
    if (expiresAt) {
      if (!isLoggedIn) {
        return res.status(401).json({ message: 'Login required to set an expiry date' });
      }
      parsedExpiry = new Date(expiresAt);
      if (Number.isNaN(parsedExpiry.getTime()) || parsedExpiry <= new Date()) {
        return res.status(400).json({ message: 'Expiry date must be a valid future date' });
      }
    }

    const link = await Link.create({
      longUrl: normalizedUrl,
      shortCode,
      createdBy: isLoggedIn ? req.session.userId : null,
      customAlias: isCustom,
      expiresAt: parsedExpiry,
    });

    const baseUrl = process.env.BASE_URL || `${req.protocol}://${req.get('host')}`;

    res.status(201).json({
      link: {
        id: link._id,
        longUrl: link.longUrl,
        shortCode: link.shortCode,
        shortUrl: `${baseUrl}/${link.shortCode}`,
        createdBy: link.createdBy,
        customAlias: link.customAlias,
        expiresAt: link.expiresAt,
        createdAt: link.createdAt,
      },
    });
  } catch (error) {
    console.error('Create link error:', error);
    res.status(500).json({ message: 'Server error while creating link' });
  }
}

/**
 * GET /api/links/mine
 * List all links created by the logged-in user, with click counts.
 */
async function getMyLinks(req, res) {
  try {
    const links = await Link.find({ createdBy: req.session.userId }).sort({ createdAt: -1 });

    const linkIds = links.map((l) => l._id);
    const clickCounts = await Click.aggregate([
      { $match: { linkId: { $in: linkIds } } },
      { $group: { _id: '$linkId', count: { $sum: 1 } } },
    ]);

    const countMap = Object.fromEntries(clickCounts.map((c) => [c._id.toString(), c.count]));

    const baseUrl = process.env.BASE_URL || `${req.protocol}://${req.get('host')}`;

    res.json({
      links: links.map((link) => ({
        id: link._id,
        longUrl: link.longUrl,
        shortCode: link.shortCode,
        shortUrl: `${baseUrl}/${link.shortCode}`,
        customAlias: link.customAlias,
        expiresAt: link.expiresAt,
        createdAt: link.createdAt,
        clickCount: countMap[link._id.toString()] || 0,
      })),
    });
  } catch (error) {
    console.error('Get my links error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

/**
 * DELETE /api/links/:id
 * Delete a link — only the owner can delete.
 */
async function deleteLink(req, res) {
  try {
    const link = await Link.findById(req.params.id);
    if (!link) {
      return res.status(404).json({ message: 'Link not found' });
    }

    if (!link.createdBy || link.createdBy.toString() !== req.session.userId) {
      return res.status(403).json({ message: 'You do not have permission to delete this link' });
    }

    await Click.deleteMany({ linkId: link._id });
    await link.deleteOne();

    res.json({ message: 'Link deleted successfully' });
  } catch (error) {
    console.error('Delete link error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

/**
 * GET /:shortCode
 * Redirect to the original URL and log a click event.
 */
async function redirectToLongUrl(req, res) {
  try {
    const { shortCode } = req.params;

    // Ignore common static/asset paths accidentally hit on this route
    if (shortCode === 'api' || shortCode === 'favicon.ico') {
      return res.status(404).send('Not found');
    }

    const link = await Link.findOne({ shortCode });
    if (!link) {
      return res.status(404).send(renderErrorPage('Link not found', 'This short link does not exist.'));
    }

    if (link.expiresAt && link.expiresAt < new Date()) {
      return res.status(410).send(renderErrorPage('Link expired', 'This short link has expired.'));
    }

    // Log click asynchronously — don't block the redirect
    const refererHeader = req.get('Referer') || req.get('Referrer') || '';
    const userAgentString = req.get('User-Agent') || '';
    const { browser, device } = parseUserAgent(userAgentString);
    const clientIp = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket.remoteAddress;

    Click.create({
      linkId: link._id,
      referrer: parseReferrer(refererHeader),
      userAgent: userAgentString,
      browser,
      device,
      ipHash: hashIp(clientIp, process.env.SESSION_SECRET),
    }).catch((err) => console.error('Click log error:', err));

    res.redirect(302, link.longUrl);
  } catch (error) {
    console.error('Redirect error:', error);
    res.status(500).send(renderErrorPage('Server error', 'Something went wrong. Please try again.'));
  }
}

/** Simple HTML page for missing/expired links (no React needed for redirects). */
function renderErrorPage(title, message) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <style>
    body { font-family: system-ui, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #f8fafc; color: #334155; }
    .card { text-align: center; padding: 2rem; background: white; border-radius: 12px; box-shadow: 0 4px 24px rgba(0,0,0,0.08); max-width: 400px; }
    h1 { font-size: 1.5rem; margin-bottom: 0.5rem; }
    p { color: #64748b; }
    a { color: #2563eb; text-decoration: none; }
  </style>
</head>
<body>
  <div class="card">
    <h1>${title}</h1>
    <p>${message}</p>
    <p><a href="${process.env.CLIENT_URL || '/'}">Go to homepage</a></p>
  </div>
</body>
</html>`;
}

module.exports = { createLink, getMyLinks, deleteLink, redirectToLongUrl };
