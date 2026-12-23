/* Zingira Insights: story layout for articles. Runs before the page's own article scripts. */
(function () {
	'use strict';
	var D = window.ZX || {}, A = D.a || {}, TOOLS = D.tools || {};
	var page = document.querySelector('.zi');
	var L = page && page.querySelector('.zi-layout');
	var body = L && L.querySelector('.zi-body');
	if (!body || L.classList.contains('zx-story')) return;
	var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var WPM = 225;

	function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
	function words(n) { return ((n.textContent || '').trim().match(/\S+/g) || []).length; }
	function pad(n) { return (n < 10 ? '0' : '') + n; }
	function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
	function hh() { return (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--zp-hh'), 10) || 74) + 16; }
	function goTo(node) { window.scrollTo({ top: node.getBoundingClientRect().top + window.scrollY - hh(), behavior: reduce ? 'auto' : 'smooth' }); }

	/* Topic colour from the first hero chip. */
	var chip = document.querySelector('.zi-hero .zi-chip');
	var tone = chip ? getComputedStyle(chip).getPropertyValue('--c').trim() : '';
	if (!tone) tone = '#1B76BD';
	page.style.setProperty('--zx', tone);

	/* ------------------------------------------------------------ split into chapters */
	var SPECIAL = /frequently asked|related insights|keep reading/i;
	var kids = [].slice.call(body.childNodes);
	var intro = [], chapters = [], tail = [], cur = null, inTail = false;
	kids.forEach(function (n) {
		if (n.nodeType === 1 && n.tagName === 'H2') {
			if (SPECIAL.test(n.textContent)) { inTail = true; cur = null; tail.push(n); return; }
			if (!inTail) { cur = { h: n, nodes: [] }; chapters.push(cur); return; }
		}
		if (inTail) tail.push(n);
		else if (cur) cur.nodes.push(n);
		else intro.push(n);
	});
	/* Author box and sources always go to the end, after the quiz. */
	var outro = [];
	[].slice.call(body.querySelectorAll(':scope > .zi-author, :scope > .zi-src')).forEach(function (n) { outro.push(n); });
	function drop(list) { return list.filter(function (n) { return outro.indexOf(n) < 0; }); }
	tail = drop(tail);
	chapters.forEach(function (c) { c.nodes = drop(c.nodes); });
	if (chapters.length < 2) return;

	var total = 0;
	chapters.forEach(function (c) { c.w = words(c.h) + c.nodes.reduce(function (s, n) { return s + words(n); }, 0); total += c.w; });
	total += intro.reduce(function (s, n) { return s + words(n); }, 0);
	/* Keep the article's own stated reading time, and share it across the chapters. */
	var meta = document.querySelector('.zi-hero .zi-meta'), mm = meta && meta.textContent.match(/(\d+)\s*min/);
	var totalMin = mm ? +mm[1] : Math.max(1, Math.round(total / WPM));
	WPM = total / totalMin;

	L.classList.add('zx-story');
	document.documentElement.classList.add('zx-on');
	var aside = L.querySelector('.zi-toc');
	if (aside) aside.classList.add('zx-hide');

	function col(nodes) { var w = el('div', 'zi-body zx-col'); nodes.forEach(function (n) { w.appendChild(n); }); return w; }

	/* Intro: lede, at-a-glance stats, key takeaways. */
	var introSec = el('section', 'zx-intro');
	introSec.appendChild(col(intro));
	var lede = introSec.querySelector('.zi-lede');
	if (lede) lede.classList.add('zx-drop');

	/* ------------------------------------------------------------ contour art */
	function contour(seed, n) {
		var r = seed * 9301 + 49297, rnd = function () { r = (r * 9301 + 49297) % 233280; return r / 233280; };
		var cx = 120 + rnd() * 160, cy = 110 + rnd() * 120, s = '';
		for (var k = 0; k < 9; k++) {
			var pts = [], R = 26 + k * 24, M = 28;
			for (var i = 0; i < M; i++) {
				var a = i / M * Math.PI * 2, w = 1 + 0.18 * Math.sin(a * 3 + seed + k * 0.4) + 0.1 * Math.cos(a * 5 + k);
				pts.push((cx + Math.cos(a) * R * w * 1.25).toFixed(1) + ',' + (cy + Math.sin(a) * R * w).toFixed(1));
			}
			s += '<polygon points="' + pts.join(' ') + '" fill="none" stroke="currentColor" stroke-width="' + (k % 3 === 0 ? 1.6 : 0.8) + '" opacity="' + (0.85 - k * 0.07).toFixed(2) + '"/>';
		}
		return '<svg class="zx-topo" viewBox="0 0 400 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + s + '</svg>';
	}

	/* Four generated motifs drawn from the brand's elements: land, water, data, air. */
	function motif(i, seed) {
		var r = seed * 9301 + 49297, rnd = function () { r = (r * 9301 + 49297) % 233280; return r / 233280; };
		var k = i % 4, s = '', j;
		if (k === 0) return contour(seed, i);
		if (k === 1) {
			var c1 = [110 + rnd() * 80, 120 + rnd() * 100], c2 = [250 + rnd() * 80, 180 + rnd() * 100];
			for (j = 1; j < 14; j++) {
				s += '<circle cx="' + c1[0].toFixed(0) + '" cy="' + c1[1].toFixed(0) + '" r="' + (j * 22) + '" fill="none" stroke="currentColor" stroke-width="' + (j % 4 ? 0.8 : 1.6) + '" opacity="' + (0.9 - j * 0.055).toFixed(2) + '"/>';
				s += '<circle cx="' + c2[0].toFixed(0) + '" cy="' + c2[1].toFixed(0) + '" r="' + (j * 16) + '" fill="none" stroke="currentColor" stroke-width=".7" opacity="' + (0.6 - j * 0.04).toFixed(2) + '"/>';
			}
		} else if (k === 2) {
			for (var y = 0; y < 12; y++) for (var x = 0; x < 15; x++) {
				var v = 0.5 + 0.5 * Math.sin(x * 0.5 + seed) * Math.cos(y * 0.45 + seed * 0.3) + (rnd() - 0.5) * 0.35;
				s += '<rect x="' + (14 + x * 26) + '" y="' + (14 + y * 27) + '" width="20" height="20" rx="4" fill="currentColor" opacity="' + Math.max(0.05, Math.min(0.85, v * 0.7)).toFixed(2) + '"/>';
			}
		} else {
			for (j = 0; j < 16; j++) {
				var d = 'M-10,' + (30 + j * 19), a = 8 + rnd() * 18, ph = rnd() * 6;
				for (var xx = 0; xx <= 420; xx += 20) d += ' L' + xx + ',' + (30 + j * 19 + Math.sin(xx / 48 + ph + j * 0.35) * a).toFixed(1);
				s += '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (j % 5 ? 0.9 : 1.8) + '" opacity="' + (0.35 + 0.5 * Math.sin(j / 3)).toFixed(2) + '"/>';
			}
		}
		return '<svg class="zx-topo" viewBox="0 0 400 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + s + '</svg>';
	}

	/* ------------------------------------------------------------ build chapters */
	var story = el('div', 'zx-chapters');
	var chEls = [];
	chapters.forEach(function (c, i) {
		var n = i + 1, min = Math.max(1, Math.round(c.w / WPM));
		var sec = el('section', 'zx-ch zx-t' + (i % 3));
		var id = c.h.id || (c.h.textContent || 'chapter').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
		c.h.id = '';
		sec.id = id;
		var op = el('header', 'zx-op' + (i % 2 ? ' zx-flip' : ''));
		var art = el('div', 'zx-art');
		/* Use the chapter's own photo for the opener when it has one. */
		var fig = null;
		c.nodes.some(function (nd) {
			if (nd.nodeType !== 1) return false;
			if (nd.matches('.zi-pfig') || (nd.tagName === 'FIGURE' && nd.querySelector('img') && !nd.querySelector('svg'))) { fig = nd; return true; }
			return false;
		});
		if (fig) {
			var img = fig.querySelector('img'), cap = fig.querySelector('figcaption');
			var im = img.cloneNode(true);
			im.removeAttribute('width'); im.removeAttribute('height'); im.setAttribute('loading', 'lazy');
			art.appendChild(im);
			art.classList.add('zx-photo');
			if (cap) art.appendChild(el('span', 'zx-cap', cap.innerHTML));
			c.nodes.splice(c.nodes.indexOf(fig), 1);
			fig.remove();
		} else {
			art.innerHTML = motif(i, n * 7 + id.length);
		}
		art.appendChild(el('b', 'zx-num', pad(n)));
		var ot = el('div', 'zx-ot');
		ot.appendChild(el('span', 'zx-k', 'Chapter ' + pad(n) + ' <i></i> ' + min + ' min'));
		ot.appendChild(c.h);
		/* The first short paragraph becomes the chapter standfirst. */
		var first = c.nodes.filter(function (nd) { return nd.nodeType === 1; })[0];
		if (first && first.tagName === 'P' && words(first) < 70) { first.classList.add('zx-stand'); ot.appendChild(first); c.nodes.splice(c.nodes.indexOf(first), 1); }
		op.appendChild(art); op.appendChild(ot);
		sec.appendChild(op);
		var cbody = col(c.nodes);
		sec.appendChild(cbody);
		story.appendChild(sec);
		chEls.push({ sec: sec, title: c.h.getAttribute('data-toc') || c.h.textContent.trim(), min: min, w: c.w });
	});

	/* ------------------------------------------------------------ the route (river) */
	function routeSvg(N) {
		var W = 1000, H = 190, pts = [];
		for (var i = 0; i < N; i++) {
			var x = 50 + i * (W - 100) / (N - 1);
			var y = 95 + Math.sin(i * 1.15 + 0.6) * 52;
			pts.push([x, y]);
		}
		var d = 'M0,' + (pts[0][1] + 30).toFixed(1) + ' C25,' + (pts[0][1] + 20) + ' 30,' + pts[0][1] + ' ' + pts[0][0] + ',' + pts[0][1];
		for (var j = 1; j < N; j++) {
			var p = pts[j - 1], q = pts[j], mx = (p[0] + q[0]) / 2;
			d += ' C' + mx.toFixed(1) + ',' + p[1].toFixed(1) + ' ' + mx.toFixed(1) + ',' + q[1].toFixed(1) + ' ' + q[0].toFixed(1) + ',' + q[1].toFixed(1);
		}
		var last = pts[N - 1];
		d += ' C' + (last[0] + 25) + ',' + last[1] + ' ' + (W - 10) + ',' + (last[1] - 30) + ' ' + W + ',' + (last[1] - 34);
		var g = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="zx-river" aria-hidden="true">' +
			'<defs><linearGradient id="zxg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="' + W + '" y2="0"><stop offset="0" stop-color="#56B4E5"/><stop offset=".6" stop-color="#2E9A4D"/><stop offset="1" stop-color="#D2A343"/></linearGradient></defs>' +
			'<path class="zx-bank" d="' + d + '"/><path class="zx-bed" d="' + d + '"/><path class="zx-flow" d="' + d + '"/>';
		pts.forEach(function (p, k) {
			g += '<g class="zx-stone" data-i="' + k + '" transform="translate(' + p[0].toFixed(1) + ',' + p[1].toFixed(1) + ')"><circle r="19"/><text y="5">' + pad(k + 1) + '</text></g>';
		});
		return g + '</svg>';
	}
	var route = el('section', 'zx-route');
	route.innerHTML =
		'<div class="zx-rw">' +
		'<div class="zx-rh"><div><span class="zx-ey">Your route through this piece</span><h2 class="zx-rt">' + chEls.length + ' chapters, ' + totalMin + ' minutes</h2></div>' +
		'<div class="zx-rbtn"><button type="button" class="zx-play" aria-pressed="false"><span class="ic"></span><span class="lb">Take the guided tour</span></button>' +
		('speechSynthesis' in window ? '<button type="button" class="zx-listen-b"><span class="ic"></span><span class="lb">Listen</span></button>' : '') + '</div></div>' +
		'<div class="zx-rmap">' + routeSvg(chEls.length) + '</div>' +
		'<ol class="zx-rlist">' + chEls.map(function (c, i) {
			return '<li><a href="#' + c.sec.id + '" data-i="' + i + '"><b>' + pad(i + 1) + '</b><span>' + esc(c.title) + '</span><em>' + c.min + ' min</em></a></li>';
		}).join('') + '</ol></div>';

	/* ------------------------------------------------------------ tail: FAQ etc. */
	var tailSec = tail.length ? el('section', 'zx-tail') : null;
	if (tailSec) tailSec.appendChild(col(tail));

	/* ------------------------------------------------------------ quiz */
	var quiz = null;
	if (A.quiz && A.quiz.length) {
		quiz = el('section', 'zx-quiz');
		var qs = A.quiz.map(function (q, i) {
			var opts = [q.a].concat(q.w);
			for (var k = opts.length - 1; k > 0; k--) { var j = (i * 7 + k * 3) % (k + 1), t = opts[k]; opts[k] = opts[j]; opts[j] = t; }
			return '<div class="zx-q" data-i="' + i + '"><p class="zx-qq"><b>' + (i + 1) + '</b>' + esc(q.q) + '</p><div class="zx-qo">' +
				opts.map(function (o) { return '<button type="button" data-ok="' + (o === q.a ? 1 : 0) + '">' + esc(o) + '</button>'; }).join('') +
				'</div><p class="zx-qy" hidden>' + esc(q.y || '') + '</p></div>';
		}).join('');
		quiz.innerHTML = '<div class="zx-qw"><div class="zx-qh"><span class="zx-ey">Check what stuck</span><h2>Three quick questions</h2><p>No sign-up. Your answers stay on this page.</p></div>' + qs +
			'<div class="zx-qs" hidden><b class="zx-score"></b><span class="zx-qmsg"></span><div class="zx-qa"><button type="button" class="zx-share-score">Share your score</button><button type="button" class="zx-again">Try again</button></div></div></div>';
	}

	/* ------------------------------------------------------------ tools */
	var toolSec = null;
	function toolCard(k) {
		var t = TOOLS[k] || [k.replace(/-/g, ' '), ''];
		return '<a class="zx-tool" href="/insights/tools/' + k + '/" data-tool="' + k + '"><span class="zx-ti"></span><b>' + esc(t[0]) + '</b><span>' + esc(t[1]) + '</span><em>Open here →</em></a>';
	}
	/* An article's own "Try the free tools" box becomes tool cards where it stands. */
	var tries = [].slice.call(story.querySelectorAll('.zi-try')).concat([].slice.call(introSec.querySelectorAll('.zi-try')));
	tries.forEach(function (box) {
		var keys = [];
		box.querySelectorAll('a[href*="/insights/tools/"]').forEach(function (a) { var m = a.getAttribute('href').match(/\/insights\/tools\/([a-z0-9-]+)/); if (m && keys.indexOf(m[1]) < 0) keys.push(m[1]); });
		if (!keys.length) return;
		var all = box.querySelector('a[href$="/insights/tools/"]');
		var wrap = el('div', 'zx-tinline');
		wrap.innerHTML = '<span class="zx-ey">Try it on your own numbers</span><div class="zx-tg">' + keys.map(toolCard).join('') + '</div>' + (all ? '<a class="zx-tall" href="/insights/tools/">See all free tools →</a>' : '');
		box.replaceWith(wrap);
	});
	if (!tries.length && A.tools && A.tools.length) {
		toolSec = el('section', 'zx-tools');
		toolSec.innerHTML = '<div class="zx-tw"><span class="zx-ey">Put it to work</span><h2>Try it on your own numbers</h2><div class="zx-tg">' +
			A.tools.map(toolCard).join('') + '</div></div>';
	}

	/* ------------------------------------------------------------ assemble */
	L.innerHTML = '';
	if (aside) L.appendChild(aside);
	L.appendChild(introSec);
	L.appendChild(route);
	L.appendChild(story);
	if (tailSec) L.appendChild(tailSec);
	if (quiz) L.appendChild(quiz);
	if (toolSec) L.appendChild(toolSec);
	if (outro.length) { var o = el('section', 'zx-outro'); o.appendChild(col(outro)); L.appendChild(o); }

	/* Original body stays in place (empty) so the page's own scripts still find it. */
	body.innerHTML = '';
	body.classList.add('zx-hide');
	L.appendChild(body);

	/* ------------------------------------------------------------ rail, pill, phone bar */
	var rail = el('nav', 'zx-rail');
	rail.setAttribute('aria-label', 'Chapters');
	rail.innerHTML = chEls.map(function (c, i) { return '<a href="#' + c.sec.id + '" data-i="' + i + '"><i></i><span>' + esc(c.title) + '</span></a>'; }).join('');
	document.body.appendChild(rail);

	var bar = el('div', 'zx-bar');
	bar.innerHTML = '<i class="zx-bp"></i><button type="button" class="zx-bt" aria-expanded="false"><b class="zx-bc">Chapter 1 of ' + chEls.length + '</b><span class="zx-bm">' + totalMin + ' min left</span></button>' +
		('speechSynthesis' in window ? '<button type="button" class="zx-bl" aria-label="Listen to this article"></button>' : '') +
		'<button type="button" class="zx-bs" aria-label="Share this article"></button>';
	document.body.appendChild(bar);
	var sheet = el('div', 'zx-sheet');
	sheet.innerHTML = '<div class="zx-sh"><b>Chapters</b><button type="button" class="zx-x" aria-label="Close">×</button></div><ol>' +
		chEls.map(function (c, i) { return '<li><a href="#' + c.sec.id + '" data-i="' + i + '"><b>' + pad(i + 1) + '</b><span>' + esc(c.title) + '</span><em>' + c.min + ' min</em></a></li>'; }).join('') + '</ol>';
	document.body.appendChild(sheet);

	function closeSheet() { sheet.classList.remove('on'); bar.querySelector('.zx-bt').setAttribute('aria-expanded', 'false'); }
	bar.querySelector('.zx-bt').addEventListener('click', function () { var on = !sheet.classList.contains('on'); sheet.classList.toggle('on', on); this.setAttribute('aria-expanded', String(on)); });
	sheet.querySelector('.zx-x').addEventListener('click', closeSheet);

	/* Jump links everywhere. */
	document.addEventListener('click', function (e) {
		var a = e.target.closest && e.target.closest('.zx-rlist a, .zx-rail a, .zx-sheet a');
		if (!a) return;
		e.preventDefault();
		stopTour();
		closeSheet();
		goTo(chEls[+a.getAttribute('data-i')].sec);
	});
	route.querySelectorAll('.zx-stone').forEach(function (s) {
		s.addEventListener('click', function () { stopTour(); goTo(chEls[+s.getAttribute('data-i')].sec); });
		s.setAttribute('role', 'presentation');
	});

	/* ------------------------------------------------------------ progress */
	var flow = route.querySelector('.zx-flow'), flen = flow.getTotalLength ? flow.getTotalLength() : 1000;
	flow.style.strokeDasharray = flen; flow.style.strokeDashoffset = flen;
	var stones = route.querySelectorAll('.zx-stone'), rl = route.querySelectorAll('.zx-rlist a'), ra = rail.querySelectorAll('a'), sa = sheet.querySelectorAll('a');
	var active = -1, ticking = false;
	function measure() {
		ticking = false;
		var y = window.scrollY + window.innerHeight * 0.35;
		var start = chEls[0].sec.offsetTop + L.offsetTop * 0;
		var top0 = chEls[0].sec.getBoundingClientRect().top + window.scrollY;
		var lastEl = chEls[chEls.length - 1].sec, endY = lastEl.getBoundingClientRect().top + window.scrollY + lastEl.offsetHeight;
		var idx = -1, wDone = 0;
		chEls.forEach(function (c, i) {
			var t = c.sec.getBoundingClientRect().top + window.scrollY;
			if (y >= t) idx = i;
		});
		chEls.forEach(function (c, i) {
			var t = c.sec.getBoundingClientRect().top + window.scrollY, h = c.sec.offsetHeight;
			var f = Math.max(0, Math.min(1, (y - t) / h));
			wDone += c.w * f;
		});
		var p = Math.max(0, Math.min(1, (y - top0) / (endY - top0)));
		flow.style.strokeDashoffset = flen * (1 - p);
		var left = Math.max(0, Math.round((total - wDone) / WPM));
		if (idx !== active) {
			active = idx;
			[stones, rl, ra, sa].forEach(function (list) { list.forEach(function (n, i) { n.classList.toggle('on', i === idx); n.classList.toggle('done', i < idx); }); });
			bar.querySelector('.zx-bc').textContent = idx < 0 ? 'Start reading' : 'Chapter ' + (idx + 1) + ' of ' + chEls.length;
		}
		bar.querySelector('.zx-bm').textContent = p >= 0.995 ? 'Finished' : (left < 1 ? 'Under a minute left' : left + ' min left');
		bar.querySelector('.zx-bp').style.width = (p * 100).toFixed(1) + '%';
		var inStory = window.scrollY + window.innerHeight > top0 && window.scrollY < endY - window.innerHeight * 0.3;
		rail.classList.toggle('on', inStory);
		bar.classList.toggle('on', window.scrollY > route.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.5 && window.scrollY < endY);
	}
	function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(measure); } }
	window.addEventListener('scroll', onScroll, { passive: true });
	window.addEventListener('resize', onScroll);
	setTimeout(measure, 60);

	/* ------------------------------------------------------------ guided tour */
	var tour = null, tourI = 0, playBtn = route.querySelector('.zx-play');
	function stopTour() {
		if (!tour) return;
		clearTimeout(tour); tour = null;
		playBtn.setAttribute('aria-pressed', 'false');
		playBtn.querySelector('.lb').textContent = 'Take the guided tour';
		document.documentElement.classList.remove('zx-touring');
	}
	function stepTour() {
		if (tourI >= chEls.length) { stopTour(); return; }
		var c = chEls[tourI];
		goTo(c.sec);
		c.sec.classList.add('zx-pulse');
		setTimeout(function () { c.sec.classList.remove('zx-pulse'); }, 1600);
		tourI++;
		tour = setTimeout(stepTour, 5200);
	}
	playBtn.addEventListener('click', function () {
		if (tour) { stopTour(); return; }
		playBtn.setAttribute('aria-pressed', 'true');
		playBtn.querySelector('.lb').textContent = 'Stop the tour';
		document.documentElement.classList.add('zx-touring');
		tourI = Math.max(0, active);
		stepTour();
	});
	['wheel', 'touchstart', 'keydown'].forEach(function (ev) { window.addEventListener(ev, function () { if (tour) stopTour(); }, { passive: true }); });

	/* ------------------------------------------------------------ listen */
	var synth = window.speechSynthesis, speaking = false, queue = [], qi = 0, rate = 1;
	function pickVoice() {
		var v = synth ? synth.getVoices() : [];
		var pref = ['en-KE', 'en-ZA', 'en-GB', 'en-NG', 'en-US'];
		for (var i = 0; i < pref.length; i++) { var m = v.filter(function (x) { return x.lang === pref[i] || x.lang.replace('_', '-') === pref[i]; }); if (m.length) return m[0]; }
		return v.filter(function (x) { return /^en/i.test(x.lang); })[0] || null;
	}
	var player = el('div', 'zx-player');
	player.innerHTML = '<button type="button" class="zx-pp" aria-label="Pause"></button><div class="zx-pi"><b>Listening</b><span class="zx-pc"></span></div><button type="button" class="zx-pr" aria-label="Reading speed">1×</button><button type="button" class="zx-pn" aria-label="Next chapter">⏭</button><button type="button" class="zx-px" aria-label="Stop listening">×</button>';
	function buildQueue() {
		queue = [];
		chEls.forEach(function (c, ci) {
			c.sec.querySelectorAll('h2, .zx-stand, .zx-col > p, .zx-col > ul > li, .zx-col > ol > li, .zx-col > blockquote').forEach(function (n) {
				var t = (n.innerText || '').trim();
				if (t.length > 1) queue.push({ n: n, t: t, c: ci });
			});
		});
	}
	function speak() {
		if (qi >= queue.length) { stopListen(); return; }
		var item = queue[qi];
		document.querySelectorAll('.zx-speaking').forEach(function (n) { n.classList.remove('zx-speaking'); });
		item.n.classList.add('zx-speaking');
		var r = item.n.getBoundingClientRect();
		if (r.top < hh() || r.bottom > window.innerHeight - 90) window.scrollTo({ top: r.top + window.scrollY - window.innerHeight * 0.3, behavior: 'smooth' });
		player.querySelector('.zx-pc').textContent = 'Chapter ' + (item.c + 1) + ' · ' + chEls[item.c].title;
		var u = new SpeechSynthesisUtterance(item.t);
		var v = pickVoice(); if (v) u.voice = v;
		u.lang = v ? v.lang : 'en-GB'; u.rate = rate;
		u.onend = function () { if (speaking) { qi++; speak(); } };
		u.onerror = function (e) { if (speaking && e.error !== 'interrupted' && e.error !== 'canceled') { qi++; speak(); } };
		synth.speak(u);
	}
	function startListen() {
		if (!synth) return;
		buildQueue();
		var from = Math.max(0, active);
		qi = 0;
		for (var i = 0; i < queue.length; i++) { if (queue[i].c >= from) { qi = i; break; } }
		speaking = true;
		document.body.appendChild(player);
		player.classList.add('on');
		player.querySelector('.zx-pp').classList.remove('paused');
		synth.cancel();
		speak();
	}
	function stopListen() {
		speaking = false;
		if (synth) synth.cancel();
		player.classList.remove('on');
		document.querySelectorAll('.zx-speaking').forEach(function (n) { n.classList.remove('zx-speaking'); });
	}
	if (synth) {
		synth.getVoices();
		if ('onvoiceschanged' in synth) synth.onvoiceschanged = function () {};
		var lb = route.querySelector('.zx-listen-b'), blb = bar.querySelector('.zx-bl');
		[lb, blb].forEach(function (b) { if (b) b.addEventListener('click', function () { speaking ? stopListen() : startListen(); }); });
		player.querySelector('.zx-px').addEventListener('click', stopListen);
		player.querySelector('.zx-pp').addEventListener('click', function () {
			if (synth.paused) { synth.resume(); this.classList.remove('paused'); this.setAttribute('aria-label', 'Pause'); }
			else { synth.pause(); this.classList.add('paused'); this.setAttribute('aria-label', 'Resume'); }
		});
		player.querySelector('.zx-pr').addEventListener('click', function () {
			rate = rate >= 1.5 ? 0.9 : Math.round((rate + 0.25) * 100) / 100;
			this.textContent = (rate === 0.9 ? '0.9' : rate) + '×';
			synth.cancel(); speak();
		});
		player.querySelector('.zx-pn').addEventListener('click', function () {
			var c = queue[qi] ? queue[qi].c : 0;
			while (qi < queue.length && queue[qi].c === c) qi++;
			synth.cancel(); speak();
		});
		window.addEventListener('pagehide', function () { synth.cancel(); });
	}

	/* ------------------------------------------------------------ share */
	var url = location.origin + location.pathname, ttl = (document.querySelector('.zi-hero h1') || document).textContent.trim().replace(/\s+/g, ' ');
	function shareLinks(text, link) {
		var t = encodeURIComponent(text), u = encodeURIComponent(link);
		return {
			x: 'https://twitter.com/intent/tweet?text=' + t + '&url=' + u,
			li: 'https://www.linkedin.com/sharing/share-offsite/?url=' + u,
			wa: 'https://wa.me/?text=' + encodeURIComponent(text + ' ' + link)
		};
	}
	function nativeShare(text, link) {
		if (navigator.share) { navigator.share({ title: ttl, text: text, url: link }).catch(function () {}); return true; }
		return false;
	}
	bar.querySelector('.zx-bs').addEventListener('click', function () {
		if (!nativeShare(ttl, url)) { var s = shareLinks(ttl, url); window.open(s.li, '_blank', 'noopener'); }
	});

	/* Highlight a sentence to share it. */
	var pop = el('div', 'zx-hl');
	pop.innerHTML = '<span>Share this line</span><a data-k="x" target="_blank" rel="noopener">X</a><a data-k="li" target="_blank" rel="noopener">in</a><a data-k="wa" target="_blank" rel="noopener">WhatsApp</a><button type="button" data-k="cp">Copy link</button>';
	document.body.appendChild(pop);
	var selText = '', selLink = '';
	function hidePop() { pop.classList.remove('on'); }
	document.addEventListener('mouseup', function (e) {
		if (pop.contains(e.target)) return;
		setTimeout(function () {
			var s = window.getSelection(), t = s ? String(s).trim().replace(/\s+/g, ' ') : '';
			if (!t || t.length < 18 || t.length > 280 || !s.rangeCount) { hidePop(); return; }
			var node = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentNode);
			if (!node || !node.closest('.zx-col, .zx-ot')) { hidePop(); return; }
			var r = s.getRangeAt(0).getBoundingClientRect();
			selText = '“' + t + '”';
			var frag = t.split(' ');
			selLink = url + '#:~:text=' + encodeURIComponent(frag.length > 8 ? frag.slice(0, 4).join(' ') : t) + (frag.length > 8 ? ',' + encodeURIComponent(frag.slice(-4).join(' ')) : '');
			var l = shareLinks(selText + ' — Zingira Pesa', selLink);
			pop.querySelector('[data-k="x"]').href = l.x;
			pop.querySelector('[data-k="li"]').href = l.li;
			pop.querySelector('[data-k="wa"]').href = l.wa;
			pop.style.left = Math.max(12, Math.min(window.innerWidth - 300, r.left + r.width / 2 - 145)) + 'px';
			pop.style.top = (r.top + window.scrollY - 52) + 'px';
			pop.classList.add('on');
		}, 10);
	});
	pop.querySelector('[data-k="cp"]').addEventListener('click', function () {
		var b = this;
		try { navigator.clipboard.writeText(selText + '\n' + selLink); b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy link'; hidePop(); }, 1200); } catch (e) {}
	});
	window.addEventListener('scroll', function () { if (pop.classList.contains('on') && !String(window.getSelection())) hidePop(); }, { passive: true });

	/* ------------------------------------------------------------ quiz logic */
	if (quiz) {
		var got = 0, done = 0, N = A.quiz.length;
		quiz.addEventListener('click', function (e) {
			var b = e.target.closest('.zx-qo button');
			if (b) {
				var q = b.closest('.zx-q');
				if (q.classList.contains('answered')) return;
				q.classList.add('answered');
				var ok = b.getAttribute('data-ok') === '1';
				b.classList.add(ok ? 'ok' : 'no');
				q.querySelectorAll('button').forEach(function (x) { if (x.getAttribute('data-ok') === '1') x.classList.add('ok'); x.disabled = true; });
				var y = q.querySelector('.zx-qy'); y.hidden = false; y.insertAdjacentHTML('afterbegin', '<b>' + (ok ? 'Right. ' : 'Not quite. ') + '</b>');
				done++; if (ok) got++;
				if (done === N) {
					var s = quiz.querySelector('.zx-qs');
					s.hidden = false;
					s.querySelector('.zx-score').textContent = got + ' / ' + N;
					s.querySelector('.zx-qmsg').textContent = got === N ? 'Full marks. You read this properly.' : got ? 'Good. The chapter route above takes you back to anything you missed.' : 'Worth another look. Use the chapter route above to jump back in.';
				}
				return;
			}
			if (e.target.closest('.zx-again')) {
				got = done = 0;
				quiz.querySelectorAll('.zx-q').forEach(function (q) { q.classList.remove('answered'); var y = q.querySelector('.zx-qy'); y.hidden = true; var bb = y.querySelector('b'); if (bb) bb.remove(); q.querySelectorAll('button').forEach(function (x) { x.disabled = false; x.classList.remove('ok', 'no'); }); });
				quiz.querySelector('.zx-qs').hidden = true;
				return;
			}
			if (e.target.closest('.zx-share-score')) {
				var txt = 'I scored ' + got + '/' + N + ' on the quick quiz for “' + ttl + '” from Zingira Pesa.';
				if (!nativeShare(txt, url)) window.open(shareLinks(txt, url).wa, '_blank', 'noopener');
			}
		});
	}

	/* ------------------------------------------------------------ tools in a panel */
	var modal = null;
	function openTool(href, name) {
		if (!modal) {
			modal = el('div', 'zx-modal');
			modal.innerHTML = '<div class="zx-mbox" role="dialog" aria-modal="true"><div class="zx-mh"><b></b><a class="zx-mfull" target="_blank" rel="noopener">Open full page ↗</a><button type="button" class="zx-mx" aria-label="Close">×</button></div><iframe title="Tool" loading="lazy"></iframe></div>';
			document.body.appendChild(modal);
			modal.addEventListener('click', function (e) { if (e.target === modal || e.target.closest('.zx-mx')) closeTool(); });
			document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal.classList.contains('on')) closeTool(); });
		}
		modal.querySelector('b').textContent = name;
		modal.querySelector('.zx-mfull').href = href;
		modal.querySelector('iframe').src = href + (href.indexOf('?') < 0 ? '?' : '&') + 'zx=embed';
		modal.classList.add('on');
		document.documentElement.classList.add('zx-lock');
	}
	function closeTool() { modal.classList.remove('on'); document.documentElement.classList.remove('zx-lock'); modal.querySelector('iframe').src = 'about:blank'; }
	L.addEventListener('click', function (e) {
		var a = e.target.closest('a[href*="/insights/tools/"]');
		if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
		var m = a.getAttribute('href').match(/\/insights\/tools\/([a-z0-9-]+)\/?/);
		if (!m) return;
		e.preventDefault();
		var t = TOOLS[m[1]];
		openTool('/insights/tools/' + m[1] + '/', t ? t[0] : a.textContent.trim());
	});

	/* ------------------------------------------------------------ figures: tap to enlarge */
	var lb2 = el('div', 'zx-lb');
	lb2.innerHTML = '<img alt=""><span></span>';
	document.body.appendChild(lb2);
	lb2.addEventListener('click', function () { lb2.classList.remove('on'); document.documentElement.classList.remove('zx-lock'); });
	L.addEventListener('click', function (e) {
		var img = e.target.closest('.zx-art.zx-photo img, .zx-col figure img');
		if (!img || img.closest('a')) return;
		lb2.querySelector('img').src = img.currentSrc || img.src;
		lb2.querySelector('span').textContent = img.alt || '';
		lb2.classList.add('on');
		document.documentElement.classList.add('zx-lock');
	});

	/* ------------------------------------------------------------ counters and reveals */
	if (!reduce && 'IntersectionObserver' in window) {
		var nums = [].slice.call(L.querySelectorAll('.zi-stat b, .zv-g b'));
		var cio = new IntersectionObserver(function (es) {
			es.forEach(function (en) {
				if (!en.isIntersecting) return;
				cio.unobserve(en.target);
				var b = en.target, txt = b.textContent, m = txt.match(/^([^0-9]*)([0-9][0-9,]*\.?[0-9]*)(.*)$/);
				if (!m || /→/.test(txt)) return;
				var target = parseFloat(m[2].replace(/,/g, '')), dec = (m[2].split('.')[1] || '').length, t0 = performance.now(), comma = m[2].indexOf(',') > -1;
				function f(v) { var s = v.toFixed(dec); return comma ? Number(s).toLocaleString('en-GB', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : s; }
				(function step(t) { var p = Math.min(1, (t - t0) / 1100), e = 1 - Math.pow(1 - p, 3); b.textContent = m[1] + f(target * e) + m[3]; if (p < 1) requestAnimationFrame(step); else b.textContent = txt; })(t0);
			});
		}, { threshold: 0.6 });
		nums.forEach(function (n) { cio.observe(n); });
		var ops = [].slice.call(L.querySelectorAll('.zx-op, .zx-route, .zx-quiz .zx-q, .zx-tool'));
		ops.forEach(function (o) { o.classList.add('zx-pre'); });
		var oio = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('zx-in'); oio.unobserve(en.target); } }); }, { rootMargin: '0px 0px -10% 0px' });
		ops.forEach(function (o) { oio.observe(o); });
		/* Gentle parallax on chapter photos. */
		var photos = [].slice.call(L.querySelectorAll('.zx-art.zx-photo img'));
		var pt = false;
		window.addEventListener('scroll', function () {
			if (pt) return; pt = true;
			requestAnimationFrame(function () {
				pt = false;
				photos.forEach(function (im) {
					var r = im.parentNode.getBoundingClientRect();
					if (r.bottom < 0 || r.top > window.innerHeight) return;
					var p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
					im.style.transform = 'scale(1.12) translateY(' + (p * -6).toFixed(2) + '%)';
				});
			});
		}, { passive: true });
	}

	/* Arriving on a chapter link (#id) after the layout change. */
	if (location.hash.length > 1) {
		var target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
		if (target) setTimeout(function () { goTo(target); }, 120);
	}
})();
