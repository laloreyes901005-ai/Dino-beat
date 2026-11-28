import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve('android-native/src/main/java/com/dino/music');
const required = [
  'core/api/DinoApiClient.java',
  'core/models/RadioStation.java',
  'core/radio/RadioBrowserApi.java',
  'core/radio/DinoRadioPlugin.java',
  'MainActivity.java'
];
for (const file of required) {
  assert.ok(fs.existsSync(path.join(root, file)), `missing native source: ${file}`);
}
const workflow = fs.readFileSync('.github/workflows/android.yml', 'utf8');
assert.ok(workflow.includes('android-native/src/main/java/com/dino/music'), 'workflow copies native sources');
assert.ok(workflow.includes('./gradlew assembleDebug'), 'workflow builds APK');
const plugin = fs.readFileSync(path.join(root, 'core/radio/DinoRadioPlugin.java'), 'utf8');
assert.ok(plugin.includes('@CapacitorPlugin(name = "DinoRadio")'), 'native plugin annotated');
assert.ok(plugin.includes('searchStations'), 'search method exposed');
console.log('native-source.test OK');
