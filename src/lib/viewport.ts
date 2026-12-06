export function isWebDesktopViewport(width: number, height: number): boolean {
  return width >= 1024 || (width >= 768 && height >= 500 && width > height);
}
