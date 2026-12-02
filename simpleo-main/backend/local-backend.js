/* Simple Cook: backend selector. This build runs in LOCAL mode (accounts and data are stored in each visitor's browser).
   A shared server backend (railway-adapter.js) would replace this file and set mode = "railway". */
(function () {
  "use strict";
  var SC = (window.SC = window.SC || {});
  SC.backend = { mode: "local" };
  // Local mode needs no async start-up; adapters override Api.init to load remote data.
  if (SC.Api && typeof SC.Api.init !== "function") SC.Api.init = function () { return Promise.resolve(); };
})();
