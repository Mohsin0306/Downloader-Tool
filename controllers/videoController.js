const ytdlpService = require('../services/ytdlpService');
const axios = require('axios');

async function getMediaInfo(req, res) {
  try {
    const { url } = req.query;
    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: 'URL is required' });
    }

    const decodedUrl = decodeURIComponent(url);
    let items = [];

    try {
      items = await ytdlpService.getCarouselInfo(decodedUrl);
    } catch (e) {
      console.log('Carousel fetch failed, trying single video:', e.message);
    }

    if (items.length >= 2) {
      const carouselItems = items.map((item, i) => ({
        index: i + 1,
        id: item.id,
        title: item.title || `Slide ${i + 1}`,
        thumbnail: item.thumbnail || (item.thumbnails && item.thumbnails[item.thumbnails.length - 1]?.url),
        duration: item.duration,
        webpage_url: item.webpage_url,
      }));

      return res.json({
        type: 'carousel',
        title: carouselItems[0]?.title || 'Carousel',
        items: carouselItems,
        thumbnail: carouselItems[0]?.thumbnail,
      });
    }

    const info = await ytdlpService.getVideoInfo(decodedUrl);
    
    let formats = (info.formats || [])
      .filter((f) => f.vcodec !== 'none' && f.acodec !== 'none' && !String(f.format_id || '').includes('+'))
      .filter((f) => (f.ext || '').toLowerCase() === 'mp4')
      .sort((a, b) => (b.height || 0) - (a.height || 0))
      .slice(0, 12)
      .map((f) => {
        const height = f.height ? `${f.height}p` : null;
        const note = f.format_note || f.quality;
        const label = height || note || f.format_id;
        return {
          id: f.format_id,
          ext: f.ext || 'mp4',
          quality: label,
          label: `${label} MP4`,
          filesize: f.filesize,
          format: f.format,
        };
      });

    if (formats.length === 0) {
      formats = [{ id: 'best', ext: 'mp4', quality: 'Best', label: 'Best MP4 (WMP compatible)', format: 'best' }];
    }

    const thumbnail = info.thumbnail || (info.thumbnails && info.thumbnails.length > 0
      ? info.thumbnails[info.thumbnails.length - 1]?.url
      : null);

    const response = {
      type: 'video',
      id: info.id,
      title: info.title,
      thumbnail,
      duration: info.duration,
      uploader: info.uploader,
      webpage_url: info.webpage_url,
      formats,
    };

    res.json(response);
  } catch (err) {
    console.error('Video info error:', err);
    let msg = err.message || 'Failed to fetch video info';
    if (msg.includes('log in') || msg.includes('cookies') || msg.includes('authentication')) {
      msg = 'Login required for Instagram Stories. Please log in to Instagram in Chrome first, then try again.';
    }
    res.status(500).json({ error: msg });
  }
}

async function downloadVideo(req, res) {
  try {
    const { url, format = 'best', index } = req.query;
    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: 'URL is required' });
    }

    const decodedUrl = decodeURIComponent(url);

    if (index !== undefined && index !== '') {
      const idx = parseInt(index, 10);
      if (!isNaN(idx) && idx >= 1) {
        const stream = await ytdlpService.getCarouselItemStream(decodedUrl, idx);
        const filename = `slide_${idx}`;
        res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`);
        res.setHeader('Content-Type', 'application/octet-stream');
        stream.pipe(res);
        return;
      }
    }

    const info = await ytdlpService.getVideoInfo(decodedUrl);
    const title = (info.title || 'video').replace(/[<>:"/\\|?*]/g, '_').slice(0, 100);
    const ext = 'mp4';
    const filename = `${title}.${ext}`;

    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`);
    res.setHeader('Content-Type', 'video/mp4');

    const stream = await ytdlpService.getVideoStream(decodedUrl, format);
    stream.pipe(res);
  } catch (err) {
    console.error('Download error:', err);
    let msg = err.message || 'Download failed';
    if (msg.includes('log in') || msg.includes('cookies') || msg.includes('authentication')) {
      msg = 'Login required for Instagram Stories. Please log in to Instagram in Chrome first, then try again.';
    }
    res.status(500).json({ error: msg });
  }
}

async function getThumbnail(req, res) {
  try {
    const { url } = req.query;
    if (!url || typeof url !== 'string') {
      return res.status(400).send('URL required');
    }

    const response = await axios({
      method: 'get',
      url: decodeURIComponent(url),
      responseType: 'stream',
      timeout: 15000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Referer': 'https://www.instagram.com/',
        'Accept': 'image/*,*/*;q=0.8',
      },
      validateStatus: () => true,
    });

    if (response.status !== 200) {
      return res.status(response.status).send('Thumbnail fetch failed');
    }

    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('Content-Type', response.headers['content-type'] || 'image/jpeg');
    response.data.pipe(res);
  } catch (err) {
    console.error('Thumbnail error:', err);
    res.status(500).send('Thumbnail load failed');
  }
}

module.exports = {
  getMediaInfo,
  downloadVideo,
  getThumbnail,
};
