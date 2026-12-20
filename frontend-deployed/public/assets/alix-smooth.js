/**
 * ALIX route switching.
 *
 * Navigation swaps content immediately: no View Transition snapshot and no
 * entry animation, so tapping a tab shows the next page without a wait. The
 * flag is kept so anything that expects this module can detect it.
 */
(function () {
  'use strict';
  window.__alixSmoothRoutes = true;
})();
