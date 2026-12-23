<?php
/**
 * Plugin Name: Zingira Insights
 * Description: Story layout for Zingira Pesa Insights articles (chapters, reading route, listen mode, quizzes, in-page tools, highlight sharing) and a private, cookie-free traffic report.
 * Version: 1.0.4
 * Author: Pentarch Systems Solutions
 * Text Domain: zingira-insights
 */

defined( 'ABSPATH' ) || exit;

define( 'ZX_VER', '1.0.4' );
define( 'ZX_URL', plugin_dir_url( __FILE__ ) );
define( 'ZX_DIR', plugin_dir_path( __FILE__ ) );

final class ZX_Insights {

	const NOT_ARTICLES = array( 'tools', 'glossary', 'publications' );

	public static function init() {
		add_action( 'wp_enqueue_scripts', array( __CLASS__, 'assets' ), 30 );
		add_filter( 'body_class', array( __CLASS__, 'body_class' ) );
		add_action( 'wp_head', array( __CLASS__, 'embed_css' ), 99 );
		add_action( 'template_redirect', array( __CLASS__, 'redirects' ), 1 );
		add_action( 'rest_api_init', array( __CLASS__, 'rest' ) );
		add_action( 'admin_menu', array( __CLASS__, 'menu' ) );
		add_action( 'zx_prune', array( __CLASS__, 'prune' ) );
		add_filter( 'script_loader_tag', array( __CLASS__, 'defer' ), 10, 2 );
		register_activation_hook( __FILE__, array( __CLASS__, 'install' ) );
		add_action( 'plugins_loaded', array( __CLASS__, 'maybe_install' ) );
	}

	/* ------------------------------------------------------------ routing */

	private static function path() {
		$p = wp_parse_url( isset( $_SERVER['REQUEST_URI'] ) ? wp_unslash( $_SERVER['REQUEST_URI'] ) : '/', PHP_URL_PATH );
		return '/' . trim( (string) $p, '/' ) . '/';
	}

	public static function article_slug() {
		if ( ! is_page() ) {
			return '';
		}
		if ( preg_match( '#^/insights/([a-z0-9-]+)/$#', self::path(), $m ) && ! in_array( $m[1], self::NOT_ARTICLES, true ) ) {
			return $m[1];
		}
		return '';
	}

	private static function is_embed() {
		return isset( $_GET['zx'] ) && 'embed' === $_GET['zx']; // phpcs:ignore WordPress.Security.NonceVerification
	}

	public static function body_class( $c ) {
		if ( self::article_slug() ) {
			$c[] = 'zx-article';
		}
		if ( self::is_embed() ) {
			$c[] = 'zx-embed';
		}
		return $c;
	}

	public static function redirects() {
		/* WordPress's sample post was indexed by Google. Send it somewhere useful. */
		if ( preg_match( '#^/2026/02/22/hello-world/$#', self::path() ) ) {
			wp_safe_redirect( home_url( '/insights/' ), 301 );
			exit;
		}
	}

	/* ------------------------------------------------------------- assets */

	public static function assets() {
		if ( is_admin() ) {
			return;
		}
		if ( ! is_user_logged_in() || ! current_user_can( 'edit_pages' ) ) {
			wp_enqueue_script( 'zx-track', ZX_URL . 'assets/zx-track.js', array(), ZX_VER, true );
			wp_localize_script( 'zx-track', 'ZXT', array( 'u' => esc_url_raw( rest_url( 'zx/v1/h' ) ) ) );
		}
		if ( is_page() && '/insights/' === self::path() ) {
			wp_enqueue_style( 'zx-hub', ZX_URL . 'assets/zx-hub.css', array(), ZX_VER );
			wp_enqueue_script( 'zx-hub', ZX_URL . 'assets/zx-hub.js', array(), ZX_VER, true );
		}
		$slug = self::article_slug();
		if ( ! $slug || self::is_embed() ) {
			return;
		}
		wp_enqueue_style( 'zx', ZX_URL . 'assets/zx.css', array(), ZX_VER );
		wp_enqueue_script( 'zx', ZX_URL . 'assets/zx.js', array(), ZX_VER, true );
		$data = json_decode( (string) file_get_contents( ZX_DIR . 'assets/articles.json' ), true );
		wp_localize_script(
			'zx',
			'ZX',
			array(
				'slug' => $slug,
				'a'    => isset( $data[ $slug ] ) ? $data[ $slug ] : new stdClass(),
				'tools' => isset( $data['_tools'] ) ? $data['_tools'] : new stdClass(),
			)
		);
	}

	public static function defer( $tag, $handle ) {
		if ( 'zx-track' === $handle ) {
			return str_replace( ' src=', ' defer src=', $tag );
		}
		return $tag;
	}

	public static function embed_css() {
		if ( ! self::is_embed() ) {
			return;
		}
		echo '<style id="zx-embed">html{scroll-padding-top:0!important;margin-top:0!important}#wpadminbar,header,.site-header,.pagelayer-header,[class*="topbar"],[class*="top-bar"],footer,.site-footer,.pagelayer-footer,[class*="cookieadmin"],[id*="cookieadmin"],.zv-cue,.crumb,.zi-cta,.zv-next{display:none!important}body{padding-top:0!important;margin-top:0!important}.zp-ph,.zi-hero{min-height:0!important;height:auto!important;padding-top:36px!important;padding-bottom:30px!important}</style>';
		echo '<script>window.addEventListener("load",function(){document.querySelectorAll("body *").forEach(function(n){var p=getComputedStyle(n).position;if(p==="fixed"){n.style.setProperty("display","none","important")}})});document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href]");if(a&&a.host===location.host&&!/[?&]zx=embed/.test(a.href)&&a.getAttribute("href").charAt(0)!=="#"){a.target="_top"}},true);</script>';
	}

	/* ---------------------------------------------------------- analytics */

	private static function table() {
		global $wpdb;
		return $wpdb->prefix . 'zx_hits';
	}

	public static function maybe_install() {
		if ( get_option( 'zx_db' ) !== '2' ) {
			self::install();
		}
	}

	public static function install() {
		global $wpdb;
		require_once ABSPATH . 'wp-admin/includes/upgrade.php';
		$t = self::table();
		$c = $wpdb->get_charset_collate();
		dbDelta(
			"CREATE TABLE $t (
			id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
			t datetime NOT NULL,
			tok char(12) NOT NULL DEFAULT '',
			path varchar(191) NOT NULL DEFAULT '',
			ref varchar(120) NOT NULL DEFAULT '',
			src varchar(60) NOT NULL DEFAULT '',
			dev char(1) NOT NULL DEFAULT '',
			depth tinyint(3) unsigned NOT NULL DEFAULT 0,
			secs smallint(5) unsigned NOT NULL DEFAULT 0,
			fin tinyint(1) unsigned NOT NULL DEFAULT 0,
			PRIMARY KEY  (id),
			KEY t (t),
			KEY tok (tok),
			KEY path (path)
			) $c;"
		);
		$wpdb->query( "DELETE FROM $t WHERE path='/zx-selftest/'" ); // phpcs:ignore
		update_option( 'zx_db', '2', false );
		if ( ! wp_next_scheduled( 'zx_prune' ) ) {
			wp_schedule_event( time() + HOUR_IN_SECONDS, 'daily', 'zx_prune' );
		}
	}

	public static function prune() {
		global $wpdb;
		$t = self::table();
		$wpdb->query( $wpdb->prepare( "DELETE FROM $t WHERE t < %s", gmdate( 'Y-m-d H:i:s', time() - 400 * DAY_IN_SECONDS ) ) ); // phpcs:ignore
	}

	public static function rest() {
		register_rest_route(
			'zx/v1',
			'/h',
			array(
				'methods'             => 'POST',
				'permission_callback' => '__return_true',
				'callback'            => array( __CLASS__, 'hit' ),
			)
		);
	}

	private static function clean( $s, $len, $re = '/[^a-z0-9._\/\-]/i' ) {
		return substr( preg_replace( $re, '', (string) $s ), 0, $len );
	}

	public static function hit( WP_REST_Request $r ) {
		global $wpdb;
		$ua = isset( $_SERVER['HTTP_USER_AGENT'] ) ? strtolower( wp_unslash( $_SERVER['HTTP_USER_AGENT'] ) ) : '';
		if ( '' === $ua || preg_match( '/bot|crawl|spider|slurp|headless|lighthouse|pingdom|preview|python|curl|wget/', $ua ) ) {
			return new WP_REST_Response( null, 204 );
		}
		$j = json_decode( $r->get_body(), true );
		if ( ! is_array( $j ) ) {
			return new WP_REST_Response( null, 204 );
		}
		$t   = self::table();
		$tok = self::clean( isset( $j['k'] ) ? $j['k'] : '', 12, '/[^a-z0-9]/i' );
		if ( strlen( $tok ) < 8 ) {
			return new WP_REST_Response( null, 204 );
		}
		$depth = max( 0, min( 100, (int) ( isset( $j['x'] ) ? $j['x'] : 0 ) ) );
		$secs  = max( 0, min( 3600, (int) ( isset( $j['s'] ) ? $j['s'] : 0 ) ) );
		$fin   = ! empty( $j['f'] ) ? 1 : 0;
		if ( ! empty( $j['e'] ) ) {
			/* Update when the visitor leaves the page. */
			$wpdb->query( $wpdb->prepare( "UPDATE $t SET depth=GREATEST(depth,%d), secs=GREATEST(secs,%d), fin=GREATEST(fin,%d) WHERE tok=%s ORDER BY id DESC LIMIT 1", $depth, $secs, $fin, $tok ) ); // phpcs:ignore
			return new WP_REST_Response( null, 204 );
		}
		$path = '/' . trim( self::clean( isset( $j['p'] ) ? $j['p'] : '/', 180 ), '/' ) . '/';
		$path = '//' === $path ? '/' : $path;
		$ref  = strtolower( self::clean( isset( $j['r'] ) ? $j['r'] : '', 120, '/[^a-z0-9.\-]/i' ) );
		$host = strtolower( (string) wp_parse_url( home_url(), PHP_URL_HOST ) );
		if ( $ref === $host || 'www.' . $ref === $host || $ref === 'www.' . $host ) {
			$ref = '(internal)';
		}
		$wpdb->insert(
			$t,
			array(
				't'     => current_time( 'mysql', true ),
				'tok'   => $tok,
				'path'  => $path,
				'ref'   => $ref,
				'src'   => strtolower( self::clean( isset( $j['u'] ) ? $j['u'] : '', 60, '/[^a-z0-9._\-]/i' ) ),
				'dev'   => in_array( isset( $j['d'] ) ? $j['d'] : '', array( 'm', 't', 'd' ), true ) ? $j['d'] : 'd',
				'depth' => $depth,
				'secs'  => $secs,
				'fin'   => $fin,
			)
		);
		return new WP_REST_Response( null, 204 );
	}

	/* -------------------------------------------------------------- report */

	public static function menu() {
		add_dashboard_page( 'Site traffic', 'Site traffic', 'edit_pages', 'zx-traffic', array( __CLASS__, 'report' ) );
	}

	private static function source( $ref, $src ) {
		if ( $src ) {
			return ucfirst( $src ) . ' (campaign)';
		}
		if ( '' === $ref ) {
			return 'Direct or app';
		}
		if ( '(internal)' === $ref ) {
			return 'From another page on the site';
		}
		$map = array(
			'google'    => 'Google',
			'bing'      => 'Bing',
			'duckduckgo' => 'DuckDuckGo',
			'yahoo'     => 'Yahoo',
			'linkedin'  => 'LinkedIn',
			'lnkd'      => 'LinkedIn',
			'facebook'  => 'Facebook',
			'fb.'       => 'Facebook',
			't.co'      => 'X (Twitter)',
			'twitter'   => 'X (Twitter)',
			'x.com'     => 'X (Twitter)',
			'whatsapp'  => 'WhatsApp',
			'instagram' => 'Instagram',
			'youtube'   => 'YouTube',
			'chatgpt'   => 'ChatGPT',
			'openai'    => 'ChatGPT',
			'perplexity' => 'Perplexity',
			'claude'    => 'Claude',
			'gemini'    => 'Gemini',
			'copilot'   => 'Copilot',
		);
		foreach ( $map as $k => $v ) {
			if ( false !== strpos( $ref, $k ) ) {
				return $v;
			}
		}
		return $ref;
	}

	public static function report() {
		global $wpdb;
		$t    = self::table();
		$days = isset( $_GET['d'] ) ? max( 1, min( 365, (int) $_GET['d'] ) ) : 30; // phpcs:ignore
		$from = gmdate( 'Y-m-d H:i:s', time() - $days * DAY_IN_SECONDS );
		// phpcs:disable WordPress.DB.PreparedSQL.InterpolatedNotPrepared
		$tot   = $wpdb->get_row( $wpdb->prepare( "SELECT COUNT(*) v, AVG(depth) dp, SUM(fin) f, AVG(NULLIF(secs,0)) s, SUM(path REGEXP '^/insights/[a-z0-9-]+/$' AND path NOT IN ('/insights/tools/','/insights/glossary/','/insights/publications/')) a FROM $t WHERE t>=%s", $from ) );
		$daily = $wpdb->get_results( $wpdb->prepare( "SELECT DATE(t) d, COUNT(*) v FROM $t WHERE t>=%s GROUP BY DATE(t) ORDER BY d", $from ), OBJECT_K );
		$pages = $wpdb->get_results( $wpdb->prepare( "SELECT path, COUNT(*) v, AVG(depth) dp, SUM(fin) f, AVG(NULLIF(secs,0)) s FROM $t WHERE t>=%s GROUP BY path ORDER BY v DESC LIMIT 40", $from ) );
		$refs  = $wpdb->get_results( $wpdb->prepare( "SELECT ref, src, COUNT(*) v FROM $t WHERE t>=%s GROUP BY ref, src ORDER BY v DESC LIMIT 200", $from ) );
		$devs  = $wpdb->get_results( $wpdb->prepare( "SELECT dev, COUNT(*) v FROM $t WHERE t>=%s GROUP BY dev", $from ), OBJECT_K );
		// phpcs:enable
		$src = array();
		foreach ( $refs as $r ) {
			$k         = self::source( $r->ref, $r->src );
			$src[ $k ] = ( isset( $src[ $k ] ) ? $src[ $k ] : 0 ) + (int) $r->v;
		}
		arsort( $src );
		$v   = max( 1, (int) $tot->v );
		$max = 1;
		$ser = array();
		for ( $i = $days - 1; $i >= 0; $i-- ) {
			$d         = gmdate( 'Y-m-d', time() - $i * DAY_IN_SECONDS );
			$n         = isset( $daily[ $d ] ) ? (int) $daily[ $d ]->v : 0;
			$ser[ $d ] = $n;
			$max       = max( $max, $n );
		}
		$dn = array( 'm' => 'Phone', 't' => 'Tablet', 'd' => 'Computer' );
		?>
		<div class="wrap zx-rep">
			<style>
			.zx-rep h1{margin-bottom:6px}.zx-rep .sub{color:#50575e;margin:0 0 18px}
			.zx-rep .tabs a{display:inline-block;padding:6px 14px;border:1px solid #c3c4c7;border-radius:99px;margin-right:6px;text-decoration:none;background:#fff}
			.zx-rep .tabs a.on{background:#11303F;color:#fff;border-color:#11303F}
			.zx-k{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin:18px 0}
			.zx-k div{background:#fff;border:1px solid #dcdcde;border-radius:10px;padding:14px 16px}
			.zx-k b{display:block;font-size:26px;line-height:1.1;color:#11303F}.zx-k span{color:#50575e;font-size:12.5px}
			.zx-bars{display:flex;align-items:flex-end;gap:2px;height:120px;background:#fff;border:1px solid #dcdcde;border-radius:10px;padding:12px}
			.zx-bars i{flex:1;background:#2E9A4D;border-radius:2px 2px 0 0;min-height:1px}
			.zx-g{display:grid;grid-template-columns:2fr 1fr;gap:18px;margin-top:18px}@media(max-width:1100px){.zx-g{grid-template-columns:1fr}}
			.zx-rep table{width:100%;border-collapse:collapse;background:#fff;border:1px solid #dcdcde;border-radius:10px;overflow:hidden}
			.zx-rep th,.zx-rep td{padding:8px 10px;border-bottom:1px solid #f0f0f1;text-align:left;font-size:13px}.zx-rep th{background:#f6f7f7}
			.zx-rep td.n{text-align:right;font-variant-numeric:tabular-nums}
			.zx-rep .meter{display:inline-block;width:70px;height:6px;background:#f0f0f1;border-radius:9px;vertical-align:middle;margin-right:6px}.zx-rep .meter i{display:block;height:100%;background:#1B76BD;border-radius:9px}
			</style>
			<h1>Site traffic</h1>
			<p class="sub">Counted on zingirapesa.com without cookies or personal data. Your own visits while signed in are not counted. Search Console shows what people searched on Google; this shows what they did once they arrived.</p>
			<div class="tabs"><?php foreach ( array( 7, 30, 90, 365 ) as $o ) : ?><a class="<?php echo $o === $days ? 'on' : ''; ?>" href="<?php echo esc_url( admin_url( 'index.php?page=zx-traffic&d=' . $o ) ); ?>">Last <?php echo (int) $o; ?> days</a><?php endforeach; ?></div>
			<div class="zx-k">
				<div><b><?php echo number_format_i18n( (int) $tot->v ); ?></b><span>page views</span></div>
				<div><b><?php echo (int) round( (float) $tot->dp ); ?>%</b><span>average scroll depth</span></div>
				<div><b><?php echo $tot->a ? (int) round( 100 * (int) $tot->f / max( 1, (int) $tot->a ) ) . '%' : '–'; ?></b><span>of article views read to the end</span></div>
				<div><b><?php echo $tot->s ? esc_html( gmdate( 'i:s', (int) $tot->s ) ) : '–'; ?></b><span>average time on page (min:sec)</span></div>
			</div>
			<div class="zx-bars" title="Page views per day"><?php foreach ( $ser as $d => $n ) : ?><i style="height:<?php echo (int) round( 100 * $n / $max ); ?>%" title="<?php echo esc_attr( $d . ': ' . $n ); ?>"></i><?php endforeach; ?></div>
			<div class="zx-g">
				<div>
					<h2>Pages</h2>
					<table><thead><tr><th>Page</th><th class="n">Views</th><th>Scroll depth</th><th class="n">Read to end</th><th class="n">Avg time</th></tr></thead><tbody>
					<?php foreach ( $pages as $p ) : ?>
						<tr><td><a href="<?php echo esc_url( home_url( $p->path ) ); ?>" target="_blank"><?php echo esc_html( $p->path ); ?></a></td><td class="n"><?php echo (int) $p->v; ?></td><td><span class="meter"><i style="width:<?php echo (int) round( $p->dp ); ?>%"></i></span><?php echo (int) round( $p->dp ); ?>%</td><td class="n"><?php echo (int) $p->f ? (int) round( 100 * $p->f / max( 1, $p->v ) ) . '%' : '–'; ?></td><td class="n"><?php echo $p->s ? esc_html( gmdate( 'i:s', (int) $p->s ) ) : '–'; ?></td></tr>
					<?php endforeach; ?>
					<?php if ( ! $pages ) : ?><tr><td colspan="5">No visits counted yet. Counting started when this plugin was switched on.</td></tr><?php endif; ?>
					</tbody></table>
				</div>
				<div>
					<h2>Where visitors came from</h2>
					<table><tbody>
					<?php foreach ( array_slice( $src, 0, 20, true ) as $k => $n ) : ?>
						<tr><td><?php echo esc_html( $k ); ?></td><td class="n"><?php echo (int) $n; ?></td><td class="n"><?php echo (int) round( 100 * $n / $v ); ?>%</td></tr>
					<?php endforeach; ?>
					</tbody></table>
					<h2>Devices</h2>
					<table><tbody>
					<?php foreach ( $dn as $k => $name ) : $n = isset( $devs[ $k ] ) ? (int) $devs[ $k ]->v : 0; ?>
						<tr><td><?php echo esc_html( $name ); ?></td><td class="n"><?php echo (int) $n; ?></td><td class="n"><?php echo (int) round( 100 * $n / $v ); ?>%</td></tr>
					<?php endforeach; ?>
					</tbody></table>
				</div>
			</div>
		</div>
		<?php
	}
}

ZX_Insights::init();
