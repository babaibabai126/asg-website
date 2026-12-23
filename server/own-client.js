/* On our own server this file stands in for the Supabase library: the same
   calls the pages already make, answered by /api. server.js swaps it in. */
(function () {
  function call(name, body, raw) {
    return fetch("/api/" + name, {
      method: "POST", credentials: "same-origin",
      headers: raw ? { "X-ASG": "1" } : { "X-ASG": "1", "Content-Type": "application/json" },
      body: raw ? body : JSON.stringify(body || {})
    }).then(function (r) {
      return r.json().then(function (d) {
        return r.ok ? d : { error: { message: d.error || "Something went wrong", status: r.status } };
      });
    }).catch(function () { return { error: { message: "Could not reach the server. Check your internet connection." } }; });
  }
  var listeners = [];
  function tell(user) { listeners.forEach(function (f) { f("", user ? { user: user } : null); }); }

  function Query(table) { this.q = { table: table, op: "select", eq: [], order: [] }; }
  Query.prototype = {
    select: function (cols, o) { this.q.cols = cols; if (o) { this.q.count = !!o.count; this.q.head = !!o.head; } return this; },
    insert: function (v) { this.q.op = "insert"; this.q.values = v; return this; },
    update: function (v) { this.q.op = "update"; this.q.values = v; return this; },
    delete: function () { this.q.op = "delete"; return this; },
    eq: function (c, v) { this.q.eq.push([c, v]); return this; },
    order: function (c, o) { this.q.order.push([c, !!(o && o.ascending === false)]); return this; },
    limit: function (n) { this.q.limit = n; return this; },
    single: function () { this.q.single = true; return this; },
    then: function (ok, no) {
      return call("query", this.q).then(function (r) {
        if (r.error && r.error.status === 401 && listeners.length) tell(null);     // session ended: back to the login screen
        return { data: r.data === undefined ? null : r.data, count: r.count === undefined ? null : r.count, error: r.error || null };
      }).then(ok, no);
    }
  };
  window.supabase = { createClient: function () {
    window.ASG_CONFIG.supabaseUrl = location.origin;      // photos come from this server too
    return {
      from: function (t) { return new Query(t); },
      auth: {
        signInWithPassword: function (c) { return call("login", c).then(function (r) { if (r.user) tell(r.user); return { error: r.error || null }; }); },
        signOut: function () { return call("logout").then(function () { tell(null); return {}; }); },
        getSession: function () {
          return fetch("/api/session", { credentials: "same-origin" }).then(function (r) { return r.json(); })
            .then(function (d) { return { data: { session: d.user ? { user: d.user } : null } }; }, function () { return { data: { session: null } }; });
        },
        onAuthStateChange: function (f) { listeners.push(f); }
      },
      storage: { from: function () { return {
        upload: function (_path, file) { return call("upload", file, true).then(function (r) { return r.error ? r : { data: { path: r.path }, error: null }; }); },
        remove: function () { return Promise.resolve({}); }      // the server removes unused photos itself
      }; } }
    };
  } };
  document.addEventListener("DOMContentLoaded", function () {
    var side = document.getElementById("adminSide"), view = side && [].filter.call(side.querySelectorAll("a"), function (x) { return /View website/.test(x.textContent); })[0];
    if (!view) return;
    var a = view.cloneNode(false); a.href = "/api/backup"; a.removeAttribute("target"); a.textContent = "Download backup"; a.style.marginTop = "10px";
    view.parentNode.insertBefore(a, view.nextSibling);
  });
})();
