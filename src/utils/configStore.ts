import { Layout } from '../interfaces/states';
import { parseLayout } from './layoutStore';
import { readText, writeText } from './storage';

/** Layouts that the user has saved by name, as JSON object */
export const CONFIGS_KEY = 'clui.configs';

/** @returns name -> layout, still unchecked */
export function parseConfigs(text: string | null): Record<string, unknown> {
  try {
    const configs: unknown = JSON.parse(text ?? '{}');
    return configs && typeof configs === 'object' && !Array.isArray(configs) ? { ...configs } : {};
  } catch {
    return {};
  }
}

const write = (configs: Record<string, unknown>) => writeText(CONFIGS_KEY, JSON.stringify(configs));

export const saveConfig = (name: string, layout: Layout) => write({ ...parseConfigs(readText(CONFIGS_KEY)), [name]: layout });

export function deleteConfig(name: string) {
  const configs = parseConfigs(readText(CONFIGS_KEY));
  delete configs[name];
  write(configs);
}

export const loadConfig = (name: string): Layout => parseLayout(JSON.stringify(parseConfigs(readText(CONFIGS_KEY))[name] ?? null));

/** Content of a file to move the layout to another computer */
export const toConfigFile = (layout: Layout) => JSON.stringify({ app: 'clui', version: 1, layout }, null, 2);

/** @returns null if this is no file of this app */
export function parseConfigFile(text: string): Layout | null {
  const { app, layout } = parseConfigs(text);
  return (app === 'clui' && layout && typeof layout === 'object') ? parseLayout(JSON.stringify(layout)) : null;
}
