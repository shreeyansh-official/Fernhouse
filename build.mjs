import { readFile, writeFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');
const [html, css, js] = await Promise.all([
  read('./src/index.html'),
  read('./src/styles.css'),
  read('./src/app.js'),
]);

const stylesheet = '<link rel="stylesheet" href="./styles.css">';
const script = '<script src="./app.js"></script>';
const download = 'href="../demo/fernhouse.html"';

for (const entry of [stylesheet, script, download]) {
  if (html.split(entry).length !== 2) {
    throw new Error('Expected exactly one build entry in src/index.html: ' + entry);
  }
}

if (/<\/script(?=[\s/>])/i.test(js) || /<\/style(?=[\s/>])/i.test(css)) {
  throw new Error('Standalone build cannot embed literal closing script or style tags.');
}

const demo = html
  .replace(stylesheet, () => '<style>\n' + css + '</style>')
  .replace(script, () => '<script>\n' + js + '</script>')
  .replace(download, 'href="./fernhouse.html"');

await writeFile(new URL('./demo/fernhouse.html', import.meta.url), demo);
console.log('Built demo/fernhouse.html');
