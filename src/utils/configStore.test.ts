import { beforeEach, expect, test } from 'vitest';
import { defaultLayout } from '../statics/config';
import { CONFIGS_KEY, deleteConfig, loadConfig, parseConfigFile, parseConfigs, saveConfig, toConfigFile } from './configStore';
import { withBank } from './layoutStore';

const layout = withBank(defaultLayout, 'leftBlock', 0, { name: 'Band' });
const names = () => Object.keys(parseConfigs(localStorage.getItem(CONFIGS_KEY)));

beforeEach(() => localStorage.clear());

test('saves layouts by name', () => {
  saveConfig('Sunday', layout);
  saveConfig('Default', defaultLayout);
  expect(names()).toEqual(['Sunday', 'Default']);
  expect(loadConfig('Sunday')).toEqual(layout);
  deleteConfig('Sunday');
  expect(names()).toEqual(['Default']);
});

test('a file can be read again, other files are rejected', () => {
  expect(parseConfigFile(toConfigFile(layout))).toEqual(layout);
  for (const text of ['', 'text', '[]', '{}', '{"app":"other","layout":{}}', '{"app":"clui"}', 'null']) expect(parseConfigFile(text)).toBeNull();
});
