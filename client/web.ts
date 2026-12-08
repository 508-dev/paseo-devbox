import { Platform } from "react-native";
import { isComputerId } from "./commands";

const aliases = new Map<string, string>();

function storage() {
  if (Platform.OS !== "web") return undefined;
  return (
    globalThis as {
      localStorage?: {
        getItem(key: string): string | null;
        setItem(key: string, value: string): void;
        removeItem(key: string): void;
      };
    }
  ).localStorage;
}

export function savedAlias(host: string): string {
  let alias = aliases.get(host);
  try {
    alias ??= storage()?.getItem(`paseo-devbox:alias:${host}`) ?? undefined;
  } catch {}
  return alias && isComputerId(alias) ? alias : "";
}

export function saveAlias(host: string, alias: string): void {
  if (alias && !isComputerId(alias)) return;
  aliases.set(host, alias);
  const key = `paseo-devbox:alias:${host}`;
  try {
    if (alias) storage()?.setItem(key, alias);
    else storage()?.removeItem(key);
  } catch {}
}
