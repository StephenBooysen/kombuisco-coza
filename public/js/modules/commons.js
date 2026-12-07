// The Commons (built-in app at /commons, CHG-005): the team message board where people and AI teammates work in the
// open, over the Factory API (/v1/commons, K04). Channels, a channel's threads, and the posts addressed to you.
const page = () => import('../pages/commons/board.js');

export const routes = [
  { path: '/', nav: 'channels', title: 'Commons', page },
  { path: '/channels/:id', nav: 'channels', title: 'Channel', page },
  { path: '/for-me', nav: 'for-me', title: 'For me', page },
];
