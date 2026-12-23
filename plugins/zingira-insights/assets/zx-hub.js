/* Insights hub: topic counts on the filter, and a quick route from the hero to the articles. */
(function () {
	var f = document.querySelector('#articles .zi-filter');
	if (!f) return;
	document.body.classList.add('zx-hub');
	var cards = [].slice.call(document.querySelectorAll('#articles .zi-card'));
	f.querySelectorAll('button[data-f]').forEach(function (b) {
		var k = b.getAttribute('data-f');
		var n = k === 'all' ? cards.length : cards.filter(function (c) { return (' ' + (c.getAttribute('data-topics') || '') + ' ').indexOf(' ' + k + ' ') > -1; }).length;
		if (!n && k !== 'all') { b.hidden = true; return; }
		var s = document.createElement('small'); s.textContent = n; b.appendChild(s);
	});
	document.querySelectorAll('.zv-car .zv-sc .btn').forEach(function (btn) {
		var a = document.createElement('a');
		a.className = 'zx-browse'; a.href = '#articles';
		a.textContent = 'Browse all ' + cards.length + ' articles ↓';
		a.addEventListener('click', function (e) {
			e.preventDefault();
			var t = document.getElementById('articles');
			var hh = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--zp-hh'), 10) || 74;
			window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - hh, behavior: 'smooth' });
		});
		btn.insertAdjacentElement('afterend', a);
	});
})();
