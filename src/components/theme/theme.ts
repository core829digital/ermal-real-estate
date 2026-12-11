/** Tema chiaro/scuro senza flash: script inline (con nonce) + classe `.dark` su <html>. */
export const THEME_STORAGE_KEY = "cn-theme";
export type ThemePreference = "light" | "dark" | "system";

export const themeInitScript = `(function(){try{var p=localStorage.getItem("${THEME_STORAGE_KEY}");var d=p==="dark"||((!p||p==="system")&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light";}catch(e){}})();`;
