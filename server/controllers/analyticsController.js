const Link = require('../models/Link');
const Click = require('../models/Click');

/**
 * GET /api/links/:id/analytics
 * Return analytics for a link — owner-only access.
 */
async function getLinkAnalytics(req, res) {
  try {
    const link = await Link.findById(req.params.id);
    if (!link) {
      return res.status(404).json({ message: 'Link not found' });
    }

    // Anonymous links have no owner — nobody can view analytics
    if (!link.createdBy) {
      return res.status(403).json({ message: 'Analytics are not available for anonymous links' });
    }

    if (link.createdBy.toString() !== req.session.userId) {
      return res.status(403).json({ message: 'You do not have permission to view these analytics' });
    }

    const linkId = link._id;
    const days = parseInt(req.query.days, 10) === 30 ? 30 : 7;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    const [totalClicks, timeline, referrers, browsers, devices, uniqueVisitors] = await Promise.all([
      Click.countDocuments({ linkId }),

      // Clicks grouped by day for the chart
      Click.aggregate([
        { $match: { linkId, clickedAt: { $gte: startDate } } },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$clickedAt' },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      // Referrer breakdown
      Click.aggregate([
        { $match: { linkId } },
        { $group: { _id: '$referrer', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),

      // Browser breakdown
      Click.aggregate([
        { $match: { linkId } },
        { $group: { _id: '$browser', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),

      // Device breakdown
      Click.aggregate([
        { $match: { linkId } },
        { $group: { _id: '$device', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),

      // Unique visitors (distinct ipHash values, excluding empty)
      Click.distinct('ipHash', { linkId, ipHash: { $ne: '' } }),
    ]);

    // Fill in missing days with zero counts so the chart looks continuous
    const timelineMap = Object.fromEntries(timeline.map((t) => [t._id, t.count]));
    const filledTimeline = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      filledTimeline.push({ date: key, count: timelineMap[key] || 0 });
    }

    const baseUrl = process.env.BASE_URL || `${req.protocol}://${req.get('host')}`;

    res.json({
      link: {
        id: link._id,
        longUrl: link.longUrl,
        shortCode: link.shortCode,
        shortUrl: `${baseUrl}/${link.shortCode}`,
        createdAt: link.createdAt,
        expiresAt: link.expiresAt,
      },
      analytics: {
        totalClicks,
        uniqueVisitors: uniqueVisitors.length,
        days,
        timeline: filledTimeline,
        referrers: referrers.map((r) => ({ name: r._id, count: r.count })),
        browsers: browsers.map((b) => ({ name: b._id, count: b.count })),
        devices: devices.map((d) => ({ name: d._id, count: d.count })),
      },
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { getLinkAnalytics };
