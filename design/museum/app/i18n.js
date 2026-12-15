// Language: English ⇄ Sinhala. Strings come from museum-content.json (ui.en / ui.si and the {en, si} fields).
// Labels the content file does not have yet (EXTRA) have English only: in Sinhala they fall back to English rather
// than being machine-translated (the project's rule). The list is in docs/progress.md for CSP to supply.
export const EXTRA_EN = {
  exit: 'Exit tour', resume: 'Resume', previous: 'Previous', stop: 'Stop',
  morning: 'Morning', sunset: 'Sunset', night: 'Night',
  contemporary: 'Contemporary', futuristic: 'Futuristic',
  soundOn: 'Sound on', soundOff: 'Sound off', aoOn: 'Shadows: soft', aoOff: 'Shadows: simple',
  philosopher: 'Philosopher', book: 'Primary text', cspBook: 'CSP publication',
  standIn: 'Portrait: stand-in — licensed portrait to come',
  keys: 'W A S D or arrows to walk · drag to look · click the floor or a marker to go there',
  step: 'Stop', of: 'of', hall: 'Hall', more: 'More settings', eyeView: 'Eye view', visitorView: 'Visitor view',
  openBook: 'Open book',
  mapHint: 'Click a room to go there', goHere: 'Go here', goingTo: 'Going to',
  help: 'Help', helpTitle: 'How to visit the museum', helpOk: 'Start exploring',
  helpLead: 'Welcome to the virtual museum of the Colombo School of Philosophy. You can walk through it as if you were there. Here is all you need to know.',
};

export function createI18n(content) {
  const ui = content.ui || {};
  let lang = 'en';
  try { lang = localStorage.getItem('csp-lang') === 'si' ? 'si' : 'en'; } catch (e) { /* private mode */ }
  const listeners = [];
  const api = {
    get lang() { return lang; },
    t(key) { return (ui[lang] && ui[lang][key]) || (lang === 'en' ? EXTRA_EN[key] : undefined) || (ui.en && ui.en[key]) || EXTRA_EN[key] || key; },
    /** a {en, si} field (or a plain string) in the current language, falling back to English */
    pick(v) { return v && typeof v === 'object' ? (v[lang] || v.en || '') : (v || ''); },
    set(l) {
      lang = l === 'si' ? 'si' : 'en';
      try { localStorage.setItem('csp-lang', lang); } catch (e) { /* ignore */ }
      document.documentElement.lang = lang;
      listeners.forEach(f => f(lang));
    },
    onChange(f) { listeners.push(f); },
  };
  document.documentElement.lang = lang;
  return api;
}
