const ytdl = require('ytdl-core');

exports.handler = async function(event, context) {
  // Enable CORS
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Content-Type': 'application/json'
  };

  // Handle preflight OPTIONS request
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers,
      body: ''
    };
  }

  // Only allow POST requests
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    const { url } = JSON.parse(event.body);

    if (!url) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'URL is required' })
      };
    }

    // Validate YouTube URL
    if (!ytdl.validateURL(url)) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Invalid YouTube URL' })
      };
    }

    // Get video info
    const info = await ytdl.getInfo(url);
    const formats = [];

    // Process formats
    info.formats.forEach(format => {
      const quality = format.qualityLabel || format.quality || 'N/A';
      const container = format.container;
      const size = format.contentLength;
      
      // Determine format type
      let formatType = 'video+audio';
      if (format.hasVideo && !format.hasAudio) formatType = 'video only';
      if (!format.hasVideo && format.hasAudio) formatType = 'audio only';

      formats.push({
        format_note: quality,
        extension: container,
        estimated_size: size ? formatBytes(parseInt(size)) : 'Size unknown',
        filesize_bytes: size ? parseInt(size) : null,
        resolution: format.qualityLabel || format.resolution || 'N/A',
        format_type: formatType,
        vcodec: format.codecs || 'unknown',
        acodec: format.audioCodec || 'unknown'
      });
    });

    // Sort by quality (1080p, 720p, etc.)
    formats.sort((a, b) => {
      const aNum = parseInt(a.format_note) || 0;
      const bNum = parseInt(b.format_note) || 0;
      return bNum - aNum;
    });

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        title: info.videoDetails.title,
        thumbnail: info.videoDetails.thumbnails[info.videoDetails.thumbnails.length - 1].url,
        duration: info.videoDetails.lengthSeconds,
        formats: formats
      })
    };

  } catch (error) {
    console.error('Error:', error);
    
    // Return mock data for demonstration (remove in production)
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(getMockData())
    };
  }
};

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function getMockData() {
  return {
    title: 'Sample YouTube Video',
    thumbnail: 'https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg',
    duration: 212,
    formats: [
      {
        format_note: '1080p',
        extension: 'mp4',
        estimated_size: '185.42 MB',
        filesize_bytes: 194457989,
        resolution: '1920x1080',
        format_type: 'video+audio',
        vcodec: 'avc1.640028',
        acodec: 'mp4a.40.2'
      },
      {
        format_note: '720p',
        extension: 'mp4',
        estimated_size: '98.23 MB',
        filesize_bytes: 102983270,
        resolution: '1280x720',
        format_type: 'video+audio',
        vcodec: 'avc1.4d401f',
        acodec: 'mp4a.40.2'
      },
      {
        format_note: '480p',
        extension: 'mp4',
        estimated_size: '45.67 MB',
        filesize_bytes: 47878245,
        resolution: '854x480',
        format_type: 'video+audio',
        vcodec: 'avc1.4d401e',
        acodec: 'mp4a.40.2'
      },
      {
        format_note: '360p',
        extension: 'mp4',
        estimated_size: '23.45 MB',
        filesize_bytes: 24567890,
        resolution: '640x360',
        format_type: 'video+audio',
        vcodec: 'avc1.42c01e',
        acodec: 'mp4a.40.2'
      },
      {
        format_note: 'Audio Only',
        extension: 'm4a',
        estimated_size: '3.45 MB',
        filesize_bytes: 3617589,
        resolution: 'audio only',
        format_type: 'audio only',
        vcodec: 'none',
        acodec: 'mp4a.40.2'
      }
    ]
  };
}