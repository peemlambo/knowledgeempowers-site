/* Talks to the Google Apps Script back office from a normal web page.
   Works like google.script.run: google.script.run.withSuccessHandler(fn).someFunction(args)

   Google sometimes holds a request for a long time without starting it. For the requests in
   SAFE (they only read, or save the same thing again), if no answer has come after WAIT_MS we
   send the same request again, up to TRIES copies in all. The first answer to arrive is used
   and the rest are ignored, so nothing that would have answered is thrown away.
   Requests that add a new row (free maths check results, contact details) are sent once only,
   so they can never be saved twice. */
(function () {
  var WAIT_MS = 8000, TRIES = 3;
  var SAFE = { signIn: 1, openTopic: 1, openPack: 1, loadProgress: 1, saveProgress: 1 };

  function call(api, name, args, ok, bad) {
    var body = JSON.stringify({ fn: name, args: args });
    var tries = SAFE[name] ? TRIES : 1, sent = 0, failed = 0, done = false, timer = null;

    function finish(fn, value) { if (done) return; done = true; clearTimeout(timer); if (fn) fn(value); }
    function send() {
      sent++;
      if (sent < tries) timer = setTimeout(function () { if (!done) send(); }, WAIT_MS);   // still waiting: ask again
      fetch(api, { method: 'POST', body: body })
        .then(function (r) { return r.json(); })
        .then(function (r) { finish(ok, r); })
        .catch(function (e) {
          if (done) return;
          failed++;
          if (sent < tries) { clearTimeout(timer); send(); }          // that copy failed: try again now
          else if (failed === sent) finish(bad, e);                   // every copy failed
        });
    }
    send();
  }

  function runner(ok, bad) {
    return new Proxy({}, { get: function (_, k) {
      if (k === 'withSuccessHandler') return function (f) { return runner(f, bad); };
      if (k === 'withFailureHandler') return function (f) { return runner(ok, f); };
      if (k === 'withUserObject') return function () { return runner(ok, bad); };
      return function () { call(window.KE_API, k, [].slice.call(arguments), ok, bad); };
    } });
  }
  window.google = { script: { run: runner(null, null) } };
})();
