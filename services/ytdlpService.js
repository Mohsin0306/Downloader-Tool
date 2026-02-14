const YTDlpWrap = require('yt-dlp-wrap').default;
const path = require('path');
const fs = require('fs');

let ytDlpWrap = null;

async function getYtDlp() {
  if (ytDlpWrap) return ytDlpWrap;

  const binPaths = ['yt-dlp', 'yt-dlp.exe'];
  
  for (const bin of binPaths) {
    try {
      const instance = new YTDlpWrap(bin);
      await instance.getVersion();
      ytDlpWrap = instance;
      return ytDlpWrap;
    } catch (e) {
      continue;
    }
  }

  const binDir = path.join(__dirname, '..', 'bin');
  const binPath = path.join(binDir, process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp');
  
  if (fs.existsSync(binPath)) {
    ytDlpWrap = new YTDlpWrap(binPath);
    return ytDlpWrap;
  }

  try {
    if (!fs.existsSync(binDir)) fs.mkdirSync(binDir, { recursive: true });
    await YTDlpWrap.downloadFromGithub(binPath);
    ytDlpWrap = new YTDlpWrap(binPath);
    return ytDlpWrap;
  } catch (err) {
    throw new Error('yt-dlp not found. Please install: winget install yt-dlp.yt-dlp');
  }
}

function getCookieArgs(url) {
  if (url && url.includes('instagram.com')) {
    return ['--cookies-from-browser', 'chrome'];
  }
  return [];
}

async function getVideoInfo(url) {
  const yt = await getYtDlp();
  const args = [url, '--no-playlist', '-f', 'b', ...getCookieArgs(url)];
  const result = await yt.getVideoInfo(args);
  return typeof result === 'string' ? JSON.parse(result) : result;
}

async function getCarouselInfo(url) {
  const yt = await getYtDlp();
  const args = [url, '--dump-json', ...getCookieArgs(url)];
  const raw = (await yt.execPromise(args)).trim();

  try {
    const single = JSON.parse(raw);
    if (single._type === 'playlist' && single.entries) {
      return single.entries.filter((e) => e && (e.id || e.url));
    }
    if (single.id || single.url) return [single];
  } catch (e) {}

  const lines = raw.split('\n').filter(Boolean);
  const items = [];
  for (const line of lines) {
    try {
      const obj = JSON.parse(line);
      if (obj._type === 'playlist' && obj.entries) {
        for (const e of obj.entries) {
          if (e && (e.id || e.url)) items.push(e);
        }
      } else if (obj._type === 'video' || obj.id || obj.url) {
        items.push(obj);
      }
    } catch (err) {
      continue;
    }
  }
  return items;
}

async function getDirectUrl(url, format = 'best') {
  const yt = await getYtDlp();
  const args = [url, '-g', '-f', format, '--no-playlist', ...getCookieArgs(url)];
  return await yt.execPromise(args);
}

function getVideoStream(url, format = 'best') {
  return getYtDlp().then((yt) => {
    const fmt = format === 'best' ? 'best[ext=mp4]/best' : format;
    const args = [url, '-f', fmt, '--no-playlist', '-o', '-', ...getCookieArgs(url)];
    return yt.execStream(args);
  });
}

function getCarouselItemStream(url, index) {
  return getYtDlp().then((yt) => {
    const args = [url, '--playlist-items', String(index), '-f', 'best', '-o', '-', ...getCookieArgs(url)];
    return yt.execStream(args);
  });
}

module.exports = {
  getVideoInfo,
  getCarouselInfo,
  getDirectUrl,
  getVideoStream,
  getCarouselItemStream,
};
