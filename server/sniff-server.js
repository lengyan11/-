const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');
const cors = require('cors');
const app = express();

app.use(cors());

// 嗅探接口
app.get('/api/sniff', async (req, res) => {
    const { url } = req.query;
    if (!url) return res.json({ videoUrls: [] });
    try {
        const { data: html } = await axios.get(url, { timeout: 8000 });
        const $ = cheerio.load(html);
        let videoUrls = [];

        // <video src="...">
        $('video').each((i, el) => {
            const src = $(el).attr('src');
            if (src && !videoUrls.includes(src)) videoUrls.push(src);
            // <source src="...">
            $(el).find('source').each((_, s) => {
                const ss = $(s).attr('src');
                if (ss && !videoUrls.includes(ss)) videoUrls.push(ss);
            });
        });

        // 页面直链
        const mp4s = html.match(/https?:\/\/[^\"]+\.mp4([^\"]*)?/g) || [];
        const m3u8s = html.match(/https?:\/\/[^\"]+\.m3u8([^\"]*)?/g) || [];
        videoUrls = videoUrls.concat(mp4s, m3u8s);

        // 去重
        videoUrls = [...new Set(videoUrls)];

        res.json({ videoUrls });
    } catch (e) {
        res.json({ videoUrls: [] });
    }
});

// 静态文件服务
app.use(express.static('public'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Sniff server running on port ' + PORT));
