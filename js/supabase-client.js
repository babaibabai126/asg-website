/* Supabase client initialiser.
   Loads lazily from the UMD CDN included on each page.
   Exposes window.sb (the client) and window.sbReady(). */
(function () {
  function init() {
    if (window.ASG_READY && window.ASG_READY()) {
      var c = window.ASG_CONFIG;
      window.sb = window.supabase.createClient(c.supabaseUrl, c.supabaseAnonKey, {
        auth: { persistSession: true, autoRefreshToken: true }
      });
    } else {
      window.sb = null; // not configured yet — pages fall back to static data
    }
  }
  if (window.supabase) {
    init();
  } else {
    // wait for the CDN script
    var t = setInterval(function () {
      if (window.supabase) { clearInterval(t); init(); }
    }, 50);
  }
  window.sbReady = function () { return !!window.sb; };
})();
