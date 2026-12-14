import town from './town-it.json';

export type Language = 'en' | 'it';
let language: Language = 'it';
if (typeof location !== 'undefined') {
  const requested = new URLSearchParams(location.search).get('lang');
  let saved;
  try {
    saved = localStorage.getItem('beneventum-language');
  } catch {}
  if ((requested ?? saved) === 'en') language = 'en';
}

export function selectLanguage(next: Language) {
  language = next;
  document.documentElement.lang = next;
  try {
    localStorage.setItem('beneventum-language', next);
  } catch {}
}
export function t(en: string, it: string) {
  return language === 'it' ? it : en;
}
export function local(text: string) {
  return t(text, (town as Record<string, string>)[text] ?? text);
}
