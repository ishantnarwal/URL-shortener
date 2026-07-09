/**
 * Group the HTTP Referer header into simple categories for charts.
 */
function parseReferrer(refererHeader) {
  if (!refererHeader || refererHeader.trim() === '') {
    return 'Direct';
  }

  const lower = refererHeader.toLowerCase();

  if (lower.includes('google.')) return 'Google';
  if (lower.includes('bing.')) return 'Bing';
  if (lower.includes('facebook.') || lower.includes('fb.')) return 'Facebook';
  if (lower.includes('twitter.') || lower.includes('t.co')) return 'Twitter/X';
  if (lower.includes('linkedin.')) return 'LinkedIn';
  if (lower.includes('youtube.')) return 'YouTube';
  if (lower.includes('instagram.')) return 'Instagram';

  return 'Other';
}

module.exports = parseReferrer;
