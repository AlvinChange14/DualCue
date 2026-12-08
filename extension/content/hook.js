// Runs in the YouTube page itself (MAIN world):
// 1) read the player's caption track list  2) capture the player's own caption requests
//    (YouTube caption URLs often need a token that only the page can generate)
(() => {
  const TAG = 'dualcue-hook';
  const post = (type, payload) => window.postMessage({ source: TAG, type, payload }, '*');
  const isTimedtext = (url) => typeof url === 'string' && url.includes('/api/timedtext');

  const origFetch = window.fetch;
  window.fetch = async function (...args) {
    const res = await origFetch.apply(this, args);
    try {
      const url = typeof args[0] === 'string' ? args[0] : args[0]?.url;
      if (isTimedtext(url)) res.clone().text().then((t) => post('timedtext', { url, body: t }));
    } catch { /* ignore */ }
    return res;
  };
  const origOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    if (isTimedtext(String(url))) {
      this.addEventListener('load', () => {
        try { post('timedtext', { url: String(url), body: this.responseText }); } catch { /* ignore */ }
      });
    }
    return origOpen.call(this, method, url, ...rest);
  };

  const player = () => document.getElementById('movie_player');

  window.addEventListener('message', async (e) => {
    if (e.source !== window || e.data?.source !== 'dualcue-content') return;
    const { type, id } = e.data;
    const reply = (payload) => window.postMessage({ source: TAG, type: 'reply', id, payload }, '*');
    try {
      if (type === 'getTracks') {
        const pr = player()?.getPlayerResponse?.() || window.ytInitialPlayerResponse;
        const tracks = pr?.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
        reply({
          videoId: pr?.videoDetails?.videoId,
          title: pr?.videoDetails?.title,
          lengthSeconds: Number(pr?.videoDetails?.lengthSeconds || 0),
          tracks: tracks.map((t) => ({ baseUrl: t.baseUrl, languageCode: t.languageCode, kind: t.kind || '', name: t.name?.simpleText || '' })),
        });
      } else if (type === 'fetchTrack') {
        const r = await origFetch(e.data.url, { credentials: 'include' });
        reply({ ok: r.ok, body: await r.text() });
      } else if (type === 'enableTrack') {
        // Ask the player to turn on the track itself so we can capture its timedtext request
        const p = player();
        p?.loadModule?.('captions');
        p?.setOption?.('captions', 'track', { languageCode: e.data.languageCode, kind: e.data.kind || undefined });
        reply({ ok: true });
      } else if (type === 'disableTrack') {
        player()?.setOption?.('captions', 'track', {});
        reply({ ok: true });
      }
    } catch (err) {
      reply({ ok: false, error: String(err) });
    }
  });
})();
