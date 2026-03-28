#!/usr/bin/env node
/**
 * Writes android/local.properties with sdk.dir so Gradle can find the Android SDK.
 */
const fs = require('fs');
const path = require('path');
const os = require('os');

const homedir = os.homedir();

function isSdkRoot(dir) {
  if (!dir || !fs.existsSync(dir)) return false;
  try {
    return (
      fs.existsSync(path.join(dir, 'platform-tools')) ||
      fs.existsSync(path.join(dir, 'build-tools')) ||
      fs.existsSync(path.join(dir, 'platforms'))
    );
  } catch {
    return false;
  }
}

const candidates = [
  process.env.ANDROID_HOME,
  process.env.ANDROID_SDK_ROOT,
  path.join(homedir, 'Library/Android/sdk'),
  path.join(homedir, 'Android/Sdk'),
  path.join(homedir, 'Android/sdk'),
  '/opt/homebrew/share/android-commandlinetools', // partial; often need parent
  '/usr/local/share/android-sdk',
].filter(Boolean);

/** Homebrew cask sometimes links here */
const brewCellar = '/opt/homebrew/Caskroom/android-sdk';
if (fs.existsSync(brewCellar)) {
  try {
    const versions = fs.readdirSync(brewCellar);
    for (const v of versions) {
      candidates.push(path.join(brewCellar, v));
    }
  } catch {
    /* ignore */
  }
}

let sdk = candidates.find(isSdkRoot);

if (!sdk) {
  console.error('Android SDK folder nahi mila. Ye paths check kiye gaye:');
  for (const c of [...new Set(candidates)]) {
    console.error('  -', c, fs.existsSync(c) ? '(exists but not a full SDK)' : '(missing)');
  }
  console.error('');
  console.error('Fix (ek hi kaafi):');
  console.error('  1) Android Studio install karo → More Actions → SDK Manager');
  console.error('     "Android SDK Location" copy karo (e.g. /Users/you/Library/Android/sdk)');
  console.error('  2) Terminal me:');
  console.error('       export ANDROID_HOME="/paste/yaha/sdk/path"');
  console.error('     phir: npm run android:apk');
  console.error('  3) Ya android/local.properties manually banao:');
  console.error('       echo \'sdk.dir=/path/to/sdk\' > android/local.properties');
  console.error('');
  console.error('Bina SDK ke sirf cloud build:  npx eas-cli build -p android --profile preview');
  process.exit(1);
}

const propsPath = path.join(__dirname, '..', 'android', 'local.properties');
if (!fs.existsSync(path.dirname(propsPath))) {
  console.error('android/ folder missing. Run: npx expo prebuild --platform android');
  process.exit(1);
}

fs.writeFileSync(propsPath, `sdk.dir=${sdk.replace(/\\/g, '/')}\n`);
console.log('Wrote', propsPath);
console.log('Using SDK:', sdk);
