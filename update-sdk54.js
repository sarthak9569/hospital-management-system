const fs = require('fs'), path = require('path');
const base = path.join(__dirname, 'mobile');

function w(p, c) {
  const full = path.join(base, p);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, c, 'utf8');
  console.log('wrote ' + p);
}

w('package.json', JSON.stringify({
  "name": "carequeue-mobile",
  "version": "1.0.0",
  "main": "expo-router/entry",
  "scripts": {
    "start": "expo start",
    "android": "expo start --android",
    "ios": "expo start --ios"
  },
  "dependencies": {
    "expo": "~52.0.0",
    "expo-status-bar": "~2.0.0",
    "expo-camera": "~16.0.0",
    "expo-notifications": "~0.29.0",
    "expo-device": "~7.0.0",
    "react": "18.3.1",
    "react-native": "0.76.5",
    "@react-navigation/native": "^6.1.17",
    "@react-navigation/bottom-tabs": "^6.5.20",
    "@react-navigation/native-stack": "^6.9.26",
    "react-native-safe-area-context": "4.12.0",
    "react-native-screens": "~4.0.0",
    "axios": "^1.6.5",
    "react-native-svg": "15.8.0"
  },
  "devDependencies": {
    "@babel/core": "^7.24.0"
  }
}, null, 2));

w('app.json', JSON.stringify({
  "expo": {
    "name": "CareQueue",
    "slug": "carequeue",
    "version": "1.0.0",
    "sdkVersion": "52.0.0",
    "orientation": "portrait",
    "userInterfaceStyle": "light",
    "splash": { "backgroundColor": "#0f2744" },
    "android": {
      "adaptiveIcon": { "backgroundColor": "#0f2744" },
      "permissions": ["CAMERA", "RECEIVE_BOOT_COMPLETED", "VIBRATE"],
      "package": "com.carequeue.hospital"
    },
    "ios": {
      "supportsTablet": true,
      "bundleIdentifier": "com.carequeue.hospital",
      "infoPlist": {
        "NSCameraUsageDescription": "CareQueue uses camera to scan QR codes at hospital departments."
      }
    },
    "plugins": [
      ["expo-camera", { "cameraPermission": "CareQueue needs camera to scan QR codes." }],
      ["expo-notifications", { "sounds": [] }]
    ]
  }
}, null, 2));

console.log('\nSDK updated to 52 (compatible with Expo Go latest)!');
console.log('Now run:');
console.log('  cd mobile');
console.log('  npm install');
console.log('  npx expo start --tunnel');
