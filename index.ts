import { registerRootComponent } from 'expo';

import App from './App';

// The engine only clones serializable state. Older Hermes runtimes may omit this API.
if (typeof globalThis.structuredClone !== 'function') {
    globalThis.structuredClone = <T>(value: T): T => JSON.parse(JSON.stringify(value));
}

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
