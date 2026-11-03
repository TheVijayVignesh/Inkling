// Run this file in the console: it imports every test file and prints one line per test.
import './Button.test';
import './Toggle.test';
import './Dialog.test';
import './Tabs.test';
import { runAll } from './harness';

await runAll();
