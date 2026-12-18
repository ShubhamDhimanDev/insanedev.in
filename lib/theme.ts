export const THEME_KEY = "theme";
export const THEME_EVENT = "themechange";

export type ThemeMode = "light" | "dark";

/**
 * Runs in <head> before first paint (see docs: "Preventing flash before
 * hydration"). Dark is the default: the device setting is ignored, and light is
 * used only if the visitor chose it with the toggle (stored). Sets data-theme,
 * data-mode and color-scheme on <html>, and honours ?theme=… for previews (not
 * persisted). Keep it dependency-free: it is inlined as a string.
 */
export const themeScript = `(function(){
  var d=document.documentElement,K="${THEME_KEY}";
  function valid(v){return v==="light"||v==="dark"}
  function stored(){try{var v=localStorage.getItem(K);return valid(v)?v:"dark"}catch(e){return "dark"}}
  var q;try{q=new URLSearchParams(location.search).get("theme")}catch(e){}
  var r=valid(q)?q:stored();
  d.setAttribute("data-theme",r);
  d.setAttribute("data-mode",r);
  d.style.colorScheme=r;
  if(window.matchMedia("(prefers-reduced-motion: no-preference)").matches)d.classList.add("motion-ok");
})();`;
