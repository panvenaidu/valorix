export type Theme = 'light' | 'dark';

export const THEME_KEY = 'valorix-theme';
export const THEME_EVENT = 'valorix-theme';
/** The colour of the browser's own bar on phones. */
export const THEME_BAR: Record<Theme, string> = { light: '#ffffff', dark: '#000000' };

/** Runs first thing in the page, before anything is drawn, so nobody sees the wrong theme first. Dark and red unless they chose white and blue. */
export const THEME_SCRIPT = `(function(){var t='dark';try{if(localStorage.getItem('${THEME_KEY}')==='light')t='light'}catch(e){}document.documentElement.dataset.theme=t;var m=document.createElement('meta');m.name='theme-color';m.content=t==='light'?'${THEME_BAR.light}':'${THEME_BAR.dark}';document.head.append(m)})()`;
