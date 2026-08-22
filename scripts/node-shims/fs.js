// `fs` for the browser console (scripts/vendor-packages.mjs): there is no file system here, so every call fails with a
// clear message (for Multer, use memoryStorage() instead of diskStorage()).
const unavailable = (name) =>
  function () {
    throw new Error(`fs.${name} isn't available in the browser console: there is no file system here (for Multer, use multer.memoryStorage())`);
  };
const names = ['readFile', 'readFileSync', 'writeFile', 'writeFileSync', 'createReadStream', 'createWriteStream', 'unlink', 'unlinkSync', 'mkdir', 'mkdirSync', 'stat', 'statSync', 'existsSync'];
const fs = Object.fromEntries(names.map((n) => [n, unavailable(n)]));
export const { readFile, readFileSync, writeFile, writeFileSync, createReadStream, createWriteStream, unlink, unlinkSync, mkdir, mkdirSync, stat, statSync, existsSync } = fs;
export default fs;
