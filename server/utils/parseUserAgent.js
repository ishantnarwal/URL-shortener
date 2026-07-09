const UAParser = require('ua-parser-js');

/**
 * Parse User-Agent string into browser name and device type.
 */
function parseUserAgent(userAgentString) {
  const parser = new UAParser(userAgentString || '');
  const browser = parser.getBrowser().name || 'Other';
  const deviceType = parser.getDevice().type;

  let device = 'Desktop';
  if (deviceType === 'mobile') device = 'Mobile';
  else if (deviceType === 'tablet') device = 'Tablet';
  else if (!parser.getOS().name && !parser.getBrowser().name) device = 'Other';

  return {
    browser: browser === 'undefined' ? 'Other' : browser,
    device,
  };
}

module.exports = parseUserAgent;
