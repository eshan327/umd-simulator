// The portable build embeds the same public assets in its single HTML document.
declare const __MALL_FILES__: Record<string, string> | undefined
export function asset(file: string) {
  return typeof __MALL_FILES__ === 'undefined'
    ? import.meta.env.BASE_URL + 'assets/' + file
    : __MALL_FILES__[file]
}
