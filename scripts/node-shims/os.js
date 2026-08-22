// `os` for the browser console (scripts/vendor-packages.mjs): enough for packages that ask for a temp dir.
export const tmpdir = () => '/tmp';
export const homedir = () => '/home/console';
export const platform = () => 'browser';
export const EOL = '\n';
export default { tmpdir, homedir, platform, EOL };
