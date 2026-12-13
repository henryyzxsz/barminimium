import {cp, mkdir} from 'node:fs/promises';

const publicFiles = [
  'index.html', 'app.js', 'data.js', 'styles.css', 'dashboard.css',
  'film.js', 'film-audio.js', 'film.css', 'history.js', 'history.css',
  'performance.js', 'performance-data.js', 'performance.css', 'sample-history.js',
  'assets/objects.png', 'assets/favicon.svg', 'assets/fuji.svg',
  'assets/fonts/dm-sans-latin.woff2', 'assets/fonts/manrope-latin.woff2',
  'assets/fonts/dm-sans-OFL.txt', 'assets/fonts/manrope-OFL.txt'
];
await mkdir('dist/assets/fonts', {recursive:true});
await Promise.all(publicFiles.map(path=>cp(path, 'dist/'+path)));
console.log('Built Meeple in dist/');
