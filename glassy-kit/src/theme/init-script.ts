// Script anti-flash : à coller dans index.html, dans <head>, AVANT le bundle.
// Il applique le thème, le mode et le rendu mémorisés avant le premier rendu React.
export const glassyInitScript = `(function(){try{var d=document.documentElement,s=localStorage,t=s.getItem("glassy-theme")||"zenith",m=s.getItem("glassy-mode")||"system";
var r=m==="system"?(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"):m;d.dataset.theme=t;d.dataset.mode=r;d.dataset.glass=s.getItem("glassy-render")||"classic";
d.dataset.motion=d.dataset.motion||"auto";d.classList.toggle("dark",r==="dark");}catch(e){}})()`;
