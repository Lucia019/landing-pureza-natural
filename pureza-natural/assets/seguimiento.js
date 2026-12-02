/* Seguimiento de Pureza Natural: Google Analytics 4 + Meta Pixel.
   Un código que diga PEGAR_... no se carga. */
(function () {
  'use strict';
  var GA_ID = 'G-PEGAR_AQUI';      // Google Analytics 4 directo: déjalo así, porque ya lo carga Tag Manager
  var PIXEL_ID = '1709415957558898';     // Meta: ID del píxel (solo números)

  var GTM_ID = 'GTM-TGFJLRQM';     // Google Tag Manager: ID del contenedor (empieza por GTM-)
  var GA_EN_GTM = 'G-XDZP1Q41QQ';  // La propiedad de Analytics configurada en Tag Manager: a ella van los eventos

  var gaOn = /^G-[A-Z0-9]{6,}$/.test(GA_ID);
  var pxOn = /^\d{8,}$/.test(PIXEL_ID);
  var gtmOn = /^GTM-[A-Z0-9]{4,}$/.test(GTM_ID);

  /* ---- Google Tag Manager ---- */
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  if (gtmOn) {
    window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
    var g = document.createElement('script');
    g.async = true; g.src = 'https://www.googletagmanager.com/gtm.js?id=' + GTM_ID;
    document.head.appendChild(g);
  }

  /* ---- Google Analytics 4 (directo; no lo uses si ya lo cargas desde GTM) ---- */
  if (gaOn) {
    var s = document.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
    gtag('js', new Date());
    gtag('config', GA_ID);
  }

  /* ---- Meta Pixel ---- */
  if (pxOn) {
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', PIXEL_ID);
    fbq('track', 'PageView');
  }

  /* ---- Origen del cliente: de dónde llegó la primera vez (utm, red social, Google, directo) ---- */
  function limpio(x) { return String(x || '').toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30); }
  function paginaCorta() {
    var p = location.pathname.replace(/index\.html$/, '').replace(/^\/+|\/+$/g, '');
    return limpio(p.replace(/^blog\//, 'blog-')) || 'landing';
  }
  function primerOrigen() {
    var ft = null;
    try { ft = JSON.parse(localStorage.getItem('pn_origen') || 'null'); } catch (e) {}
    if (ft && ft.src) return ft;
    var q = new URLSearchParams(location.search), host = '';
    try { host = new URL(document.referrer).hostname.replace(/^www\./, ''); } catch (e) {}
    if (host === location.hostname.replace(/^www\./, '')) host = '';
    var src = limpio(q.get('utm_source')) || limpio(host.replace(/\.(com|co|net|org)$/, '')) || 'directo';
    ft = { src: src, med: limpio(q.get('utm_medium')), camp: limpio(q.get('utm_campaign')), pag: paginaCorta() };
    try { localStorage.setItem('pn_origen', JSON.stringify(ft)); } catch (e) {}
    return ft;
  }
  var origenCliente = primerOrigen();
  function textoOrigen() {
    var o = origenCliente;
    return o.src + (o.camp ? '/' + o.camp : '') + ' > ' + o.pag + (paginaCorta() !== o.pag ? ' > ' + paginaCorta() : '');
  }
  function etiquetaOrigen() { return '[ref: ' + textoOrigen() + ']'; }
  window.pnOrigen = textoOrigen; /* la landing lo guarda en cada pedido de la hoja */
  /* Agrega la etiqueta al mensaje de WhatsApp para que Clara y la hoja sepan de dónde salió el cliente */
  function conEtiqueta(url) {
    try {
      var u = new URL(url, location.href);
      var txt = u.searchParams.get('text') || '';
      if (txt.indexOf('[ref:') > -1) return url;
      u.searchParams.set('text', (txt ? txt + '\n\n' : '') + etiquetaOrigen());
      return u.toString().replace(/\+/g, '%20');
    } catch (e) { return url; }
  }

  var ruta = location.pathname;
  var page = ruta.indexOf('/blog/') > -1 ? 'blog' : ruta.indexOf('catalogo') > -1 ? 'catalogo' : 'landing';

  var gaDestino = gaOn ? GA_ID : (gtmOn ? GA_EN_GTM : '');

  /* Evento hacia Analytics. Tag Manager solo carga la propiedad: los eventos propios
     llegan por gtag (no crees en Tag Manager etiquetas para ellos, se contarían doble). */
  function medir(evento, params) {
    var d = { event: evento }, g = { send_to: gaDestino };
    for (var k in (params || {})) { d[k] = params[k]; g[k] = params[k]; }
    if (gtmOn) window.dataLayer.push(d);
    if (gaDestino) gtag('event', evento, g);
  }

  function send(ga, name, params, px) {
    medir(ga, params);
    if (pxOn) fbq('track', px || name, params || {});
  }

  /* Clic o envío hacia WhatsApp = lead. Evita contar dos veces el mismo intento. */
  var lastLead = 0;
  function lead(origen) {
    var now = Date.now();
    if (now - lastLead < 1500) return;
    lastLead = now;
    send('generate_lead', 'Lead', { origen: origen, pagina: page, pagina_ruta: paginaCorta(), fuente_primera: origenCliente.src, campana_primera: origenCliente.camp || '(ninguna)', currency: 'COP' }, 'Contact');
    if (pxOn) fbq('track', 'Lead', { origen: origen });
  }

  /* Cualquier enlace a WhatsApp (los botones "Comprar" no cuentan: abren la ventana de pedido) */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="wa.me"]');
    if (a) { a.href = conEtiqueta(a.href); lead('boton_whatsapp'); }

    /* Catálogo: agregar al pedido */
    var b = e.target.closest && e.target.closest('[data-add]');
    if (b) {
      var id = b.getAttribute('data-add') || 'sin_id';
      send('add_to_cart', 'AddToCart', { item_id: id, currency: 'COP', pagina: page });
    }
  }, true);

  /* Formularios que abren WhatsApp con window.open */
  var open0 = window.open;
  window.open = function (url) {
    var args = arguments;
    if (typeof url === 'string' && url.indexOf('wa.me') > -1) { lead('formulario'); args = Array.prototype.slice.call(arguments); args[0] = conEtiqueta(url); }
    return open0.apply(window, args);
  };

  /* La lectura del blog también va a Meta, como evento personalizado */
  function lectura(ga, params, px) {
    medir(ga, params);
    if (pxOn && page === 'blog') fbq('trackCustom', px, params);
  }

  /* Cuánto lee la gente: 25, 50, 75 y 90 % de la página */
  var hitos = [25, 50, 75, 90], vistos = {};
  window.addEventListener('scroll', function () {
    var h = document.documentElement.scrollHeight - innerHeight;
    if (h <= 0) return;
    var p = scrollY / h * 100;
    hitos.forEach(function (m) {
      if (p >= m && !vistos[m]) { vistos[m] = 1; lectura('scroll_profundo', { porcentaje: m, pagina: page }, 'LecturaBlog'); }
    });
  }, { passive: true });

  /* Visitas de calidad: 30 s con la pestaña abierta */
  setTimeout(function () { lectura('visita_30s', { pagina: page }, 'VisitaBlog30s'); }, 30000);
})();
