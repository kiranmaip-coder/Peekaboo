// Puts the Peekaboo icon and name on the Windows exe (electron-builder skips this when signing is off).
const path = require('path');

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'win32') return;
  const mod = require('rcedit');
  const rcedit = mod.rcedit || mod.default || mod;
  const exe = path.join(context.appOutDir, context.packager.appInfo.productFilename + '.exe');
  await rcedit(exe, {
    icon: path.join(context.packager.projectDir, 'icon.ico'),
    'version-string': {
      ProductName: 'Peekaboo',
      FileDescription: 'Peekaboo',
      InternalName: 'Peekaboo',
      OriginalFilename: 'Peekaboo.exe'
    },
    'file-version': '1.0.0',
    'product-version': '1.0.0'
  });
};
