declare module '*.gz' {
  const data: Uint8Array<ArrayBuffer>;
  export default data;
}
declare module '*.webp' {
  const url: string;
  export default url;
}
