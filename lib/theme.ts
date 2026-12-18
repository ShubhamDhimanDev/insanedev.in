export const THEME_KEY = "theme";
export const THEME_EVENT = "themechange";

export type ThemeMode = "system" | "light" | "dark";

/**
 * Runs in <head> before first paint (see docs: "Preventing flash before
 * hydration"). Sets data-theme (resolved: light|dark), data-mode
 * (system|light|dark) and color-scheme on <html>, honours ?theme=… for
 * previews (not persisted), and follows device changes while in "system".
 * Keep it dependency-free: it is inlined as a string.
 */
export const themeScript = `(function(){
  var d=document.documentElement,K="${THEME_KEY}";
  var mq=window.matchMedia("(prefers-color-scheme: light)");
  function valid(v){return v==="light"||v==="dark"||v==="system"}
  function stored(){try{var v=localStorage.getItem(K);return v==="light"||v==="dark"?v:"system"}catch(e){return "system"}}
  function apply(mode){
    var r=mode==="system"?(mq.matches?"light":"dark"):mode;
    d.setAttribute("data-theme",r);
    d.setAttribute("data-mode",mode);
    d.style.colorScheme=r;
  }
  var q;try{q=new URLSearchParams(location.search).get("theme")}catch(e){}
  apply(valid(q)?q:stored());
  if(window.matchMedia("(prefers-reduced-motion: no-preference)").matches)d.classList.add("motion-ok");
  var onChange=function(){if(d.getAttribute("data-mode")==="system")apply("system")};
  if(mq.addEventListener)mq.addEventListener("change",onChange);else if(mq.addListener)mq.addListener(onChange);
})();`;
