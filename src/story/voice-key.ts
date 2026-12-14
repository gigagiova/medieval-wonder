// Use the *visible* localized caption. Both languages are explicitly bound
// to the same recording by the offline exporter. Never use a scene ordinal.
export function voiceKey(speaker: string, caption: string, latin = '') {
  const text = speaker + '\0' + caption + '\0' + latin;
  let n = 17;
  for (let i = 0; i < text.length; i++) n = (n * 31 + text.charCodeAt(i)) >>> 0;
  return n;
}
