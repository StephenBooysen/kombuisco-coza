// Development pages (built-in app at /dev, only with NOOBLY_DEV_LOGIN=true): the styleguide, the Kombuis component gallery,
// the layouts (K08) over the factory's own records, the dev clock and the Teams simulator.
export const routes = [
  { path: '/', redirect: '/styleguide' },
  { path: '/styleguide', nav: 'styleguide', title: 'Styleguide', page: () => import('../pages/styleguide.js') },
  { path: '/kombuisco', nav: 'kombuisco', title: 'Kombuis components', page: () => import('../pages/dev/kombuisco.js') },
  { path: '/layouts', nav: 'layouts', title: 'Kombuis layouts', page: () => import('../pages/dev/layouts.js') },
  { path: '/clock', nav: 'clock', title: 'Dev clock', page: () => import('../pages/dev/clock.js') },
  { path: '/teams', nav: 'teams', title: 'Teams simulator', page: () => import('../pages/dev/teams-simulator.js') },
];
