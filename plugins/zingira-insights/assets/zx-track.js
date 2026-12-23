/* Zingira Insights: cookie-free page counter. Stores no personal data. */
(function () {
	if (!window.ZXT || navigator.webdriver || /bot|crawl|spider|headless|lighthouse/i.test(navigator.userAgent)) return;
	var u = ZXT.u, k = Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-6);
	var t0 = Date.now(), hidden = 0, hs = 0, max = 0, sent = false;
	var art = document.body.classList.contains('zx-article');
	function depth() {
		var h = document.documentElement, b = document.body;
		var tot = Math.max(h.scrollHeight, b.scrollHeight) - window.innerHeight;
		var d = tot > 0 ? Math.round(100 * (window.scrollY || h.scrollTop) / tot) : 100;
		if (d > max) max = Math.min(100, d);
	}
	function post(o, beacon) {
		var s = JSON.stringify(o);
		try {
			if (beacon && navigator.sendBeacon) { navigator.sendBeacon(u, new Blob([s], { type: 'text/plain' })); return; }
			fetch(u, { method: 'POST', body: s, keepalive: true, headers: { 'Content-Type': 'text/plain' } });
		} catch (e) {}
	}
	var ref = '';
	try { ref = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch (e) {}
	var q = new URLSearchParams(location.search);
	var w = window.innerWidth, dev = /Mobi|Android/i.test(navigator.userAgent) ? 'm' : (w < 1024 && 'ontouchstart' in window ? 't' : 'd');
	window.addEventListener('scroll', function () { depth(); }, { passive: true });
	setTimeout(function () {
		depth();
		sent = true;
		post({ k: k, p: location.pathname, r: ref, u: q.get('utm_source') || '', d: dev, x: max });
	}, 1200);
	function secs() { return Math.round((Date.now() - t0 - hidden) / 1000); }
	function leave() {
		if (!sent) return;
		depth();
		var s = secs();
		post({ k: k, e: 1, x: max, s: s, f: art ? (max >= 85 && s >= 45 ? 1 : 0) : 0 }, true);
	}
	document.addEventListener('visibilitychange', function () {
		if (document.visibilityState === 'hidden') { hs = Date.now(); leave(); }
		else if (hs) { hidden += Date.now() - hs; hs = 0; }
	});
	window.addEventListener('pagehide', leave);
})();
