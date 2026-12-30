export type Theme = 'light' | 'dark';

export const THEME_KEY = 'valorix-theme';
export const THEME_EVENT = 'valorix-theme';
/** The colour of the browser's own bar on phones. */
export const THEME_BAR: Record<Theme, string> = { light: '#ffffff', dark: '#000000' };

/** Runs before anything is drawn, so nobody sees the wrong theme first. White and blue unless they chose otherwise. */
export const THEME_SCRIPT = `(function(){var t='light';try{if(localStorage.getItem('${THEME_KEY}')==='dark')t='dark'}catch(e){}document.documentElement.dataset.theme=t;var m=document.createElement('meta');m.name='theme-color';m.content=t==='dark'?'${THEME_BAR.dark}':'${THEME_BAR.light}';document.head.appendChild(m)})()`;
