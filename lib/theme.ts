export const THEME_KEY = 'pt-theme';

/** Runs before first paint (inlined in <head>) so dark mode never flashes white. */
export const THEME_SCRIPT = `try{if(localStorage.getItem('${THEME_KEY}')==='dark')document.documentElement.dataset.theme='dark'}catch(e){}`;
