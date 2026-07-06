const express = require('express');
const router = express.Router();
const ogs = require('open-graph-scraper');

router.post('/', async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: 'URL is required' });

    const { result, error } = await ogs({ url, timeout: 5000 });

    const hostname = (() => { try { return new URL(url).hostname.replace('www.', ''); } catch { return url; } })();

    if (error || !result) {
      return res.json({ title: hostname, description: '', image: null, favicon: `https://www.google.com/s2/favicons?domain=${hostname}&sz=32`, url });
    }

    res.json({
      title:       result.ogTitle || result.twitterTitle || hostname,
      description: result.ogDescription || result.twitterDescription || '',
      image:       result.ogImage?.[0]?.url || null,
      favicon:     `https://www.google.com/s2/favicons?domain=${hostname}&sz=32`,
      url,
    });
  } catch (err) {
    /* always return 200 so the card can still show the URL */
    const hostname = (() => { try { return new URL(req.body?.url || '').hostname.replace('www.', ''); } catch { return req.body?.url || 'link'; } })();
    res.json({ title: hostname, description: '', image: null, favicon: null, url: req.body?.url || '' });
  }
});

module.exports = router;
