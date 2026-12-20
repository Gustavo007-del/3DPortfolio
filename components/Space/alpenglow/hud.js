// Static markup and styles from the bundled starter, isolated from the portfolio.
export const hud = `<style>*{box-sizing:border-box}
:host{font-family:"Segoe UI",Arial,sans-serif;color:#fffdf6;background:#263833;--pad:clamp(20px,2.6vw,54px)}
button,input,select{font:inherit;color:inherit;cursor:pointer}
button{border:0;background:none;padding:0}
[hidden]{display:none!important}
button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid #ffe3a2;outline-offset:4px}
button{transition:transform .18s,background .18s}
button:active{transform:scale(.95)}
#app,#view,#hud,#veil{position:absolute;inset:0;width:100%;height:100%}
#app{touch-action:none;user-select:none}
#view{display:block;cursor:grab;outline:none}
#view:active{cursor:grabbing}
#veil,#hud{pointer-events:none}
#veil{background:linear-gradient(180deg,rgba(15,25,32,.24),transparent 18%,transparent 74%,rgba(8,18,13,.34)),radial-gradient(ellipse at 50% 42%,transparent 56%,rgba(34,23,5,.14))}
#hud{transition:opacity .35s}
#hud button,#joystick{pointer-events:auto}
:host(.hide) #hud{opacity:0}
:host(.hide) #hud button,:host(.hide) #joystick{pointer-events:none}
header,.tools,.brand,.actions,.heading,.row,#instructions,#instructions span,.key-group{display:flex;align-items:center}
header{position:absolute;top:max(24px,env(safe-area-inset-top),3.6vh);left:var(--pad);right:var(--pad);justify-content:space-between}
.brand{font:normal clamp(26px,2.2vw,37px)/1 Georgia,'Times New Roman',serif;letter-spacing:-1.1px;gap:11px;text-shadow:0 1px 10px #192d355e}
.brand img{width:1.58em;filter:drop-shadow(0 1px 4px #0003)}
.tools{gap:11px}
svg{display:block;width:21px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.circle,#north{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:#1b292e47;box-shadow:inset 0 0 0 1px #ffffff52,0 3px 9px #1f231a0d;backdrop-filter:blur(13px)}
.circle:hover,#north:hover{background:#17292cb0}
.on,[aria-pressed=true] .off{display:none}
[aria-pressed=true] .on{display:block}
#instructions{position:absolute;bottom:calc(4.45vh + 5px);left:50%;transform:translateX(-50%);gap:clamp(14px,2vw,36px);font:500 14px/1.25 "Segoe UI",Arial,sans-serif;white-space:nowrap;color:#fffef8;text-shadow:0 1px 5px #172514c9;transition:opacity .6s,translate .6s}
#instructions.dim,:host(.noHints) #instructions {opacity:0;translate:0 8px}
#instructions span{gap:9px}
#instructions svg{width:21px;filter:drop-shadow(0 1px 2px #0005)}
.key-group{gap:4px}
kbd{font:500 13px "Segoe UI",Arial,sans-serif;display:inline-grid;place-items:center;min-width:25px;height:26px;padding:0 7px;border-radius:6px;border:1px solid #fff9;border-bottom-width:2px;box-shadow:0 2px 5px #15190926;background:#27312459;backdrop-filter:blur(8px)}
.key-group kbd{padding:0 4px}
#north{position:absolute;bottom:var(--pad);left:var(--pad);background:#18241e47;width:76px;height:76px;box-shadow:none;backdrop-filter:blur(6px)}
#north svg{width:100%;height:100%}
#north text{font-weight:600;fill:white;stroke:none;font-size:14px}
dialog{width:min(394px,92vw);max-height:92dvh;border-radius:24px;padding:26px;background:#18231fe6;backdrop-filter:blur(30px);border:1px solid #ffffff47;color:#fffdf5;box-shadow:0 20px 80px #151e1a57;font-size:14px}
dialog::backdrop{background:#0f1c172e;backdrop-filter:blur(4px)}
.heading,.row,.actions{justify-content:space-between;gap:10px}
.heading{margin-bottom:20px}
.heading .circle{width:34px;height:34px}
.heading svg{width:17px}
h2{font:normal 30px Georgia,serif;letter-spacing:-.8px;margin:0}
.row{min-height:39px}
input{accent-color:#ffe1a2;margin:0}
input[type=checkbox]{width:18px;height:18px}
select{background:#37423b;border-radius:7px;padding:4px 8px;border:1px solid #fff5}
h3{font-size:12px;text-transform:uppercase;letter-spacing:1.8px;color:#ffe2af;border-top:1px solid #fff3;padding-top:21px}
dl{display:grid;grid-template-columns:auto auto;row-gap:10px}
dd{text-align:right;color:#ffffffb3}
.actions{margin-top:26px}
.actions button{flex:1;padding:12px 6px;border-radius:10px;background:#ffffff19;font-weight:500}
#resume{background:#ffe3aa;color:#18231f}
#touch,.mobile{display:none}
@media (pointer:coarse),(max-width:720px){
  :host{--pad:17px}
  header{top:max(16px,env(safe-area-inset-top))}
  .brand{gap:6px;font-size:23px}
  .tools{gap:6px}
  .circle{width:38px;height:38px}
  .circle svg{width:18px}
  #touch,.mobile{display:block}
  #instructions,#bindings,.row:has(#hints){display:none}
  #north{top:77px;bottom:auto;width:53px;height:53px}
  #joystick,#jump{position:absolute;bottom:max(30px,env(safe-area-inset-bottom));box-shadow:inset 0 0 0 1px #ffffff8a;background:#1b292e44;border-radius:50%}
  #joystick{left:26px;width:105px;height:105px;display:grid;place-items:center}
  #joystick i{display:block;width:44px;height:44px;border-radius:50%;background:#ffffff99}
  #jump{right:29px;width:64px;height:64px;bottom:49px}
  #jump svg{width:32px}
  .mobile{line-height:1.6;color:#fffC}
}
@media(max-width:380px){#fullscreen{display:none}}

.interaction{
  position:absolute;right:var(--pad);bottom:calc(var(--pad) + 110px);display:flex;align-items:center;gap:9px;
  border-radius:26px;background:#182920b8;color:#fff9eb;font-size:14px;padding:11px 16px;
  box-shadow:inset 0 0 0 1px #fff6d769,0 5px 18px #14241d36;white-space:nowrap;
}
.interaction svg{color:#ffe3ab;width:19px}
.interaction kbd{border:1px solid #fff7;border-radius:6px;padding:2px 6px;font:12px "Segoe UI",sans-serif}
.interaction:hover{background:#14281edf}
.interaction:disabled{opacity:.76;cursor:default}
#zipline:disabled kbd{display:none}
#boating{flex-direction:column;gap:7px;padding:10px;border-radius:19px;max-width:calc(100vw - 2 * var(--pad))}
.boat-heading,.boat-actions,#boating button{display:flex;align-items:center;gap:7px}
.boat-heading{font-size:12px;padding:0 6px;color:#fff3d5}
#boat-status{max-width:min(255px,70vw);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#boating button{border-radius:12px;background:#fffbe51c;padding:9px 11px;font-size:13px;min-height:38px;justify-content:center;flex:1}
#boating button:hover{background:#fffbe532}
#boating #boat-drive{background:#ffe3ab;color:#2d392a}
#boating #boat-drive kbd{border-color:#2d392a70}
#boating button:disabled{opacity:.58;cursor:default}
#boating .boat-actions{align-self:stretch}
#boating .boat-actions:has(#boat-use[hidden]+#boat-drive[hidden]){display:none}
#app:has(dialog[open]) .interaction{visibility:hidden}
@media(pointer:coarse),(max-width:720px){
  .interaction{bottom:max(132px,env(safe-area-inset-bottom));font-size:13px}
  .interaction kbd{display:none}
}
#meadow-tools {
  background:#15262399;
  color:#fffdf6;
  box-shadow:inset 0 0 0 1px #ffffff52,0 4px 16px #171c171a;
  backdrop-filter:blur(14px);
  border-radius:40px;
  text-shadow:0 1px 7px #13241e6e;
}
#meadow-tools {
  position:absolute;
  right:var(--pad);
  bottom:var(--pad);
  display:flex;
  align-items:center;
  font-size:14px;
  font-weight:500;
  gap:0;
}
#meadow-tools button {
  display:flex;
  align-items:center;
  gap:8px;
}
#meadow-tools button {
  height:46px;
  border-radius:32px;
  padding:0 16px;
  position:relative;
}
#meadow-tools button:hover {background:#17292cb0}
#map-button::after {content:"";height:18px;width:1px;right:0;position:absolute;background:#ffffff4d}
#meadow-tools svg {width:19px}
@media (min-width:721px) and (max-width:1050px) {
  #instructions {left:43%;gap:14px;font-size:13px}
  #instructions span:last-child {display:none}
}
@media (min-width:721px) and (max-width:810px) {
  #meadow-tools button {padding:0 11px}
  #instructions {left:44%;gap:11px}
}
@media (pointer:coarse),(max-width:720px) {
  #meadow-tools {top:79px;bottom:auto;font-size:13px}
  #meadow-tools button {padding:0 12px;height:42px;gap:6px}
  #meadow-tools svg {width:17px}
}
#valley-map {
  --chart: min(620px, 100dvh - 156px, 100vw - 306px);
  --gold: #ffe2a8;
  --line: #fff6dc30;
  width: max-content;
  max-width: calc(100vw - 20px);
  max-height: calc(100dvh - 20px);
  color: #fff9ec;
  background: linear-gradient(124deg, #2c3d35ef, #192924ed 70%);
  padding: 22px;
  overflow: auto;
  overscroll-behavior: contain;
}
#valley-map :is(.vm-heading, h2, h3, .vm-zoom, .vm-go, .vm-key div, .vm-roster button) {
  display: flex;
  align-items: center;
  gap: 10px;
}
#valley-map .vm-heading {
  justify-content: space-between;
  margin: 0 1px 18px;
}
#valley-map h2 svg {width: 26px; color: var(--gold); stroke-width: 1.5}
#valley-map .vm-close,
#valley-map .vm-zoom button {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
}
#valley-map .vm-close {box-shadow: inset 0 0 0 1px var(--line)}
#valley-map .vm-close svg, #valley-map .vm-zoom svg {width: 18px}
#valley-map button:enabled:hover {background-color: #ffffff19}
#valley-map .vm-content {
  display: grid;
  grid-template-columns: var(--chart) 196px;
  gap: 22px;
}
#valley-map .vm-chart {
  position: relative;
  width: var(--chart);
  height: var(--chart);
  overflow: hidden;
  border-radius: 15px;
  background: #d8cfa4;
  color: #1b312b;
  isolation: isolate;
}
#valley-map .vm-chart:after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  border-radius: inherit;
  box-shadow: inset 0 0 0 1px #fff4c845, inset 0 0 30px #3e311844;
}
#valley-map canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: grab;
  touch-action: none;
  user-select: none;
  border-radius: inherit;
}
#valley-map canvas:focus-visible {outline: 2px solid var(--gold); outline-offset: -3px}
#valley-map canvas:active {cursor: grabbing}
#valley-map .vm-north {
  position: absolute;
  top: 3%;
  right: 3%;
  width: clamp(31px, 9%, 50px);
  pointer-events: none;
  stroke-width: 1.1;
  filter: drop-shadow(0 0 2px #fff5dbdf);
}
#valley-map .vm-north text {font: bold 15px Georgia, serif; fill: currentColor; stroke: none}
#valley-map .vm-bar {
  position: absolute;
  bottom: 26px;
  left: 20px;
  font-weight: 600;
  font-size: 12px;
  text-align: center;
  white-space: nowrap;
  pointer-events: none;
  text-shadow: 0 0 3px #fff7da, 0 0 4px #fff7da;
}
#valley-map .vm-bar:after {
  display: block;
  content: "";
  height: 5px;
  border: 2px solid;
  border-top: none;
  filter: drop-shadow(0 0 1px #fff7da);
}
#valley-map .vm-zoom {
  position: absolute;
  bottom: 14px;
  right: 14px;
  gap: 1px;
  color: #fff9ec;
  background: #162922df;
  box-shadow: 0 3px 12px #1b190c30;
  border-radius: 30px;
  padding: 2px;
}
#valley-map .vm-zoom button:disabled {opacity: .45; cursor: default}
#valley-map .vm-side {
  display: flex;
  flex-direction: column;
  height: var(--chart);
  min-width: 0;
}
#valley-map h3 {
  font: normal 24px Georgia, serif;
  text-transform: none;
  padding: 0;
  border: 0;
  color: inherit;
  letter-spacing: -.5px;
  margin: 5px 0 16px;
}
#valley-map .vm-count {
  background: #fff7dc1a;
  border-radius: 20px;
  padding: 3px 9px;
  color: var(--gold);
  font: 600 12px "Segoe UI", Arial, sans-serif;
  letter-spacing: 0;
}
#valley-map .vm-roster {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: #fff4d84d transparent;
}
#valley-map .vm-roster button {
  flex: none;
  padding: 11px 10px;
  gap: 8px;
  border-radius: 13px;
  font-size: 14px;
  font-weight: 500;
  background: #ffffff09;
}
#valley-map .vm-roster button[aria-pressed=true] {
  box-shadow: inset 0 0 0 1px #ffe5af73;
  background: #fce1a813;
}
#valley-map .vm-roster button:focus-visible, #valley-map .vm-zoom button:focus-visible {outline-offset: -2px}
#valley-map .vm-roster span {overflow: hidden; white-space: nowrap; text-overflow: ellipsis}
#valley-map .vm-roster small {margin-left: auto; font-size: 12px; color: #fff9e8b8; white-space: nowrap}
#valley-map .vm-roster svg {
  width: 27px;
  padding: 3px;
  flex: none;
  border-radius: 50%;
  color: #172721;
  background: var(--pin);
  stroke-width: 1.8;
}
#valley-map .vm-go {
  justify-content: center;
  flex: none;
  margin: 12px 0;
  background: var(--gold);
  color: #24362c;
  border-radius: 24px;
  padding: 11px 12px;
  font-size: 14px;
  font-weight: 600;
}
#valley-map .vm-go:enabled:hover {background: #ffedc8}
#valley-map .vm-go svg {width: 18px}
#valley-map .vm-key {
  border-top: 1px solid var(--line);
  margin-top: auto;
  padding: 17px 0 4px 4px;
  display: grid;
  gap: 13px;
  font-size: 13px;
  color: #fff9ecd9;
}
#valley-map .vm-key h3 {margin: 0 0 3px; font-size: 21px; color: #fff9ec}
#valley-map .vm-key span {margin-left: auto; color: #fff9e8b8; font-size: 12px}
#valley-map .vm-key svg {width: 18px; color: var(--gold)}
@media (max-height: 558px), (max-width: 717px) {
  #valley-map .vm-key {display: none}
}
@media (max-height: 510px) {
  #valley-map {--chart: min(100dvh - 98px, 100vw - 265px); padding: 12px; border-radius: 18px}
  #valley-map .vm-heading {margin-bottom: 10px}
  #valley-map h2 {font-size: 24px}
  #valley-map .vm-content {gap: 14px}
  #valley-map h3 {margin: 0 0 8px; font-size: 21px}
}
@media (max-width: 629px) and (min-height: 511px), (max-width: 489px) {
  #valley-map {
    --chart: max(224px, min(100vw - 50px, 100dvh - 251px));
    padding: 14px;
    border-radius: 20px;
  }
  #valley-map .vm-heading {margin-bottom: 12px}
  #valley-map h2 {font-size: 25px}
  #valley-map .vm-content {grid-template-columns: var(--chart); gap: 12px}
  #valley-map .vm-side {height: auto}
  #valley-map h3 {margin: 0 0 8px; font-size: 20px}
  #valley-map .vm-roster {flex-direction: row; padding-bottom: 4px}
  #valley-map .vm-roster button {max-width: 100%; padding: 8px 11px}
  #valley-map .vm-go {margin: 7px 0 0}
}


#shop{
  --gold:#ffe0a5;
  width:min(628px,94vw);
  max-height:92dvh;
  padding:clamp(18px,3vw,32px);
  overflow-y:auto;
  overscroll-behavior:contain;
  background:linear-gradient(141deg,#334538df,#142a24e0 72%);
  border:1px solid #fff0bf55;
  box-shadow:inset 0 1px #fff7e719,0 24px 90px #0e1e1869;
  backdrop-filter:blur(17px);
  border-radius:28px;
  color:#fff9eb;
}
#shop::backdrop{background:#12271f32;backdrop-filter:none}
#shop[open]{animation:shop-arrive .21s ease-out}
@keyframes shop-arrive{from{opacity:0;transform:translateY(5px)}}
@media(prefers-reduced-motion:reduce){#shop[open]{animation:none}}
.shop-top,.shop-kicker,.shop-balance,.shop-filters{display:flex;align-items:center}
.shop-top{gap:14px}
.shop-brand{flex:1}
.shop-kicker{
  gap:6px;font-size:10px;text-transform:uppercase;letter-spacing:2px;
  color:var(--gold);font-weight:600;
}
.shop-kicker svg{width:16px}
#shop h2{font-size:clamp(27px,4.4vw,36px);margin-top:5px;line-height:1.1}
.shop-balance{
  gap:6px;color:#fff1d4;border-radius:24px;font-size:13px;padding:8px 13px;
  background:#121e184f;border:1px solid #ffdfaa33
}
.shop-balance svg{color:var(--gold);width:17px}
.shop-balance span{color:var(--gold);margin-left:3px}
.shop-close.circle{width:36px;height:36px;background:#ffffff11;border:1px solid #ffffff29}
.shop-close svg{width:17px}
.shop-filters{
  margin:23px 0 0;gap:5px;flex-wrap:wrap;
  padding-bottom:17px;border-bottom:1px solid #fff5d82b
}
.shop-filters button{
  flex:1 0 auto;
  padding:10px 13px;border-radius:24px;background:#ffffff0b;
  font-size:13px;color:#fff7e6db;transition:background .16s,color .16s;
}
.shop-filters button:hover,.shop-close.circle:hover{background:#fff2cd21}
.shop-filters button[aria-pressed=true]{background:var(--gold);color:#25352a}
.shop-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));list-style:none;gap:12px;padding:0}
.shop-grid li{display:grid;gap:8px}
.shop-grid img{width:100%}
.shop-empty{text-align:center;padding:19px 0 12px;background:radial-gradient(ellipse at center,#f2cd7911,transparent 68%)}
#shop .shop-art{width:min(288px,90%);margin:auto}
#shop .shop-empty h3{
  padding:0;border:0;
  font:normal clamp(23px,3.5vw,28px) Georgia,serif;
  letter-spacing:-.55px;color:#fffaeb;margin:12px 0 7px;text-transform:none
}
.shop-empty p{margin:0;color:#fff8e4bc;line-height:1.55;font-size:14px}
@media(max-width:590px){
  .shop-top{gap:8px;flex-wrap:wrap}
  .shop-filters{margin-top:17px;padding-bottom:14px;display:grid;grid-template-columns:repeat(6,minmax(0,1fr))}
  .shop-filters button{grid-column:span 2;font-size:12px;padding:11px 2px}
  .shop-filters button:nth-last-child(-n+2){grid-column:span 3}
  .shop-balance{font-size:12px;padding:8px 9px;gap:4px}
  #shop{border-radius:22px}
}
@media(max-width:370px){
  .shop-balance{order:3;flex-basis:100%;justify-content:center}
}
@media(max-height:510px){
  #shop{padding:16px 22px}
  #shop h2{font-size:26px}
  .shop-filters{margin-top:10px;padding-bottom:10px}
  .shop-empty{padding:4px 0}
  #shop .shop-art{width:156px}
  #shop .shop-empty h3{margin:4px 0}
}

:host{position:fixed;inset:0;z-index:20;background:transparent}
:host([hidden]){display:none!important}
dialog{margin:auto}
.brand{pointer-events:auto;color:inherit;text-decoration:none}
:host(.hide) .brand{pointer-events:none}
#gallery-button:disabled{opacity:.55;cursor:default}
#view{touch-action:none}
@media(max-width:420px){.brand{font-size:19px}#meadow-tools button{padding-inline:10px}}
#ridge-intro{
  position:absolute;left:6.2vw;top:46%;transform:translateY(-50%);max-width:34vw;
  opacity:0;visibility:hidden;transition:opacity .4s,visibility .4s;
  text-shadow:0 2px 20px #0b1b19a6;
}
#app.opening #ridge-intro{opacity:1;visibility:visible}
#app::before{
  content:"";position:absolute;inset:0;pointer-events:none;z-index:1;opacity:0;transition:opacity .65s;
  background:linear-gradient(90deg,#0c1c22a6,#0c1b2166 22%,transparent 47%);
}
#app.opening::before{opacity:1}
#hud{position:absolute;z-index:2}
:host(.hide) #app::before,:host(.crossing) #app::before,:host(.crossing) #hud{opacity:0}
:host(.crossing) #view{cursor:default}
#ridge-intro small{
  display:flex;gap:12px;align-items:center;font:500 clamp(10px,.8vw,13px)/1.4 var(--font-mono),monospace;
  letter-spacing:.19em;color:#ffdfaa;text-transform:uppercase
}
#ridge-intro small:before{content:"";display:block;height:1px;width:33px;background:currentColor}
#ridge-intro h1{font:400 min(5.8vw,10.8vh)/1 var(--font-display),Georgia,serif;letter-spacing:-.06em;margin:22px 0}
#ridge-intro h1 span{display:block;overflow:hidden;margin:-.12em;padding:.11em}
#ridge-intro h1 b,#ridge-intro h1 i{display:block;font-weight:400}
#ridge-intro h1 i{color:#ffe1aa;letter-spacing:-.066em}
#ridge-intro p{font:400 clamp(14px,1.15vw,19px)/1.55 var(--font-body),Georgia,serif;margin:0 0 24px}
#walk{display:flex;gap:13px;align-items:center;font-size:14px;font-weight:600;letter-spacing:.01em;text-shadow:inherit}
#walk span{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:#ffe3ac;color:#24322a;transition:transform .3s}
#walk:hover span{transform:translate(3px,-3px)}
#portal-label{
  position:absolute;left:0;top:0;white-space:nowrap;color:#fff3d7;min-height:42px;padding:0 4px;
}
#portal-label span{display:flex;align-items:center;gap:9px;background:linear-gradient(125deg,#212e28ed,#25372bd9);padding:10px 15px;
  border:1px solid #ffe4b08f;border-radius:32px;font:500 12px/1.3 "Segoe UI",Arial,sans-serif;letter-spacing:.02em;
  box-shadow:0 4px 20px #12231a55;transition:background .25s}
#portal-label:hover span{background:#18291f}
#portal-label span:before{content:"";height:7px;width:7px;transform:rotate(45deg);background:#ffe2a0;box-shadow:0 0 11px #ffd277}
#portal-label:after{content:"";position:absolute;top:calc(100% - 1px);left:50%;height:2vh;width:1px;background:linear-gradient(#ffebc9,#ffebc955)}
#enter-gallery{animation:notice .35s ease-out both}
#app:has(dialog[open]) :is(#portal-label,#ridge-intro),:host(.noHints) #portal-label{visibility:hidden}
@keyframes rise{from{transform:translateY(110%) rotate(3deg);opacity:0}to{transform:none;opacity:1}}
@keyframes notice{from{opacity:0;transform:translateY(10px) scale(.94)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:no-preference){
  .opening #ridge-intro small{animation:notice .65s .1s both}
  .opening #ridge-intro h1 b,.opening #ridge-intro h1 i{animation:rise 1s .16s cubic-bezier(.19,1,.22,1) both}
  .opening #ridge-intro h1 i{animation-delay:.32s}
  .opening #ridge-intro p{animation:notice .8s .63s both}
  .opening #ridge-intro #walk{animation:notice .8s .79s both}
  #portal-label span{animation:notice .5s .12s both}
  .opening #portal-label span{animation-delay:1.08s}
}
@media(prefers-reduced-motion:reduce){#enter-gallery{animation:none}}
@media(min-aspect-ratio:1/1) and (max-aspect-ratio:3/2) {
  #ridge-intro{left:4vw;max-width:27vw}
  #ridge-intro h1{font-size:5.25vw}
}
@media(max-aspect-ratio:1/1){
  #app::before{background:linear-gradient(#0c1e26a6 0%,#0c1e2673 27%,transparent 47%)}
  #ridge-intro{top:max(128px,14%);left:0;max-width:none;width:100%;transform:none;text-align:center}
  #ridge-intro small,#hud #walk{display:none}
  #ridge-intro h1{font-size:clamp(27px,8.7vw,5.3vh);margin:0 0 7px}
  #ridge-intro h1 span,#ridge-intro h1 b,#ridge-intro h1 i{display:inline-block}
  #ridge-intro p{font-size:clamp(12px,3.4vw,16px);margin:0}
  #portal-label span{padding:9px 12px;font-size:12px}
}
@media(max-height:650px) and (min-aspect-ratio:1/1){
  #ridge-intro{top:49%;max-width:34vw}
  #ridge-intro small,#hud #walk{display:none}
  #ridge-intro h1{font-size:min(5vw,10vh);margin:8px 0}
  #ridge-intro p{font-size:13px;max-width:23ch;margin:0}
  #portal-label span{font-size:11px;padding:7px 10px}
}
@media(max-height:790px) and (max-aspect-ratio:1/1){
  #north{width:42px;height:42px;top:64px}
  #meadow-tools{top:64px}
  #ridge-intro{top:max(112px,16.5%)}
  #ridge-intro p{display:none}
}
@media(min-aspect-ratio:2/3) and (max-aspect-ratio:1/1){
  #ridge-intro{top:max(120px,12%)}
  #ridge-intro h1{font-size:min(5.3vw,4.3vh)}
  #ridge-intro p{display:none}
}
@media(max-height:520px) and (min-aspect-ratio:1/1){#instructions{display:none}}
@media(max-height:900px) and (max-aspect-ratio:1/1){#ridge-intro p{display:none}}
@media(max-height:650px) and (max-aspect-ratio:1/1){.opening #portal-label{visibility:hidden}}
@media(max-height:540px) and (max-aspect-ratio:1/1){#ridge-intro{display:none}}
</style><div id="app"><div id="view"></div><div id="veil"></div>
      <div id="hud">
                <header>
          <a class="brand" href="/Nwisland" title="Open Island" aria-label="Asa Shijil · Open Island"><img src="/alpenglow/mark.svg" alt="">Asa Shijil ↗</a>
          <div class="tools">
            <button class="circle" id="audio" aria-label="Enable nature sounds" title="Enable nature sounds" aria-pressed="false">
              <svg viewBox="0 0 24 24"><path d="M11 4.8 5.8 9H3v6h2.8L11 19.2Z"/><path class="off" d="m16 10 5 5m0-5-5 5"/><path class="on" d="M15 9q3.2 3 0 6m3.2-9q6.4 6 0 12"/></svg>
            </button>
            <button class="circle" id="fullscreen" aria-label="Enter fullscreen" title="Fullscreen (F)">
              <svg viewBox="0 0 24 24"><path class="off" d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/><path class="on" d="M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4"/></svg>
            </button>
            <button class="circle" id="settings" aria-label="Controls and settings" title="Controls and settings (Esc)">
              <svg viewBox="0 0 24 24"><path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.3"/><circle cx="15" cy="17" r="2.3"/></svg>
            </button>
          </div>
        </header>
        <section id="ridge-intro" aria-labelledby="ridge-title">
          <small>Full-stack developer</small>
          <h1 id="ridge-title"><span><b>Beyond</b></span> <span><i>the meadow.</i></span></h1>
          <p>Follow the stones to explore my work.</p>
          <button id="walk"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14"/></svg></span>Walk the path</button>
        </section>
        <button id="portal-label" hidden><span>Project gallery</span></button>
        <div id="instructions">
          <span><b class="key-group"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></b>Move</span>
          <span><kbd>Shift</kbd>Sprint</span>
          <span><kbd>Space</kbd>Jump</span>
          <span><svg viewBox="0 0 24 24"><rect x="5.5" y="2" width="13" height="20" rx="6.5"/><path d="M12 6v4"/></svg>Drag to look</span>
        </div>
        <button id="north" title="Face north (N)" aria-label="Face north">
          <svg viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="46" stroke-width="1" opacity=".6"/>
            <circle cx="50" cy="50" r="41" stroke-dasharray="1 6.156" stroke-width="3.8" opacity=".68"/>
            <text x="50" y="25" text-anchor="middle">N</text>
            <path d="M50 30 57 57 50 53 43 57Z" fill="#ffe4a5" stroke="none"/>
            <path d="M50 74 57 57 50 60 43 57Z" fill="white" opacity=".64" stroke="none"/>
          </svg>
        </button>
        <button class="interaction" id="shop-open" aria-keyshortcuts="E" aria-haspopup="dialog" aria-controls="shop" hidden>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h16l1 12H3zM8 10V7a4 4 0 0 1 8 0v3"/></svg>
          <span>Open shop</span><kbd>E</kbd>
        </button>
        <section class="interaction" id="boating" aria-label="Lake launch" hidden>
          <div class="boat-heading">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 12 9-3 9 3-3 6H6zM7 10V5h10v5M12 9v8M2 21q2 1 5 0t5 0 5 0 5 0"/></svg>
            <span id="boat-status" role="status"></span>
          </div>
          <div class="boat-actions">
            <button id="boat-use" aria-keyshortcuts="E"><span>Board boat</span><kbd>E</kbd></button>
            <button id="boat-drive" aria-keyshortcuts="G">Drive boat<kbd>G</kbd></button>
          </div>
        </section>
        <button class="interaction" id="zipline" aria-keyshortcuts="E" hidden>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m2 3 20 6m-9-3-1 4m-6 5 3-5h6l3 5M5 15h14v4a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM9 15v-4m6 4v-4"/></svg>
          <span>Ride zipline</span><kbd>E</kbd>
        </button>
        <button class="interaction" id="door" aria-keyshortcuts="E" hidden>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V4l10-2v20L4 20h16V4h-6M10.5 12v1"/></svg>
          <span>Open doors</span><kbd>E</kbd>
        </button>
        <button class="interaction" id="enter-gallery" aria-keyshortcuts="E" hidden>Step through <kbd>E</kbd></button>
        <nav id="meadow-tools" aria-label="Explore the valley">
          <button id="map-button" title="Valley map (M)" aria-haspopup="dialog" aria-controls="valley-map">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m2.5 5.5 6-2.5 7 2.5 6-2.5v15.5l-6 2.5-7-2.5-6 2.5zM8.5 3v15.5m7-13V21"/></svg>Map
          </button>
          <button id="gallery-button">Projects ↗</button>
        </nav>
        <div id="touch"><div id="joystick"><i></i></div>
          <button class="circle" id="jump" aria-label="Jump"><svg viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button>
        </div>
      </div>
      <dialog id="panel">
        <form method="dialog">
          <div class="heading"><h2>Settings</h2><button class="circle" aria-label="Close settings"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M6 18 18 6"/></svg></button></div>
          <div class="row"><label for="quality">Graphics</label>
            <select id="quality"><option value="auto">Auto</option><option value="high">High</option><option value="balanced">Balanced</option><option value="low">Performance</option></select>
          </div>
          <div class="row"><label for="zoom">Camera distance</label><input type="range" min="1.8" max="9" step=".1" value="4" id="zoom"></div>
          <div class="row"><label for="hints">Control hints</label><input type="checkbox" checked id="hints"></div>
          <h3>Controls</h3>
          <dl id="bindings">
            <dt>Move</dt><dd>W A S D &nbsp; / &nbsp; Arrows</dd>
            <dt>Sprint</dt><dd>Hold Shift</dd>
            <dt>Jump</dt><dd>Space</dd>
            <dt>Look around</dt><dd>Drag</dd>
            <dt>Zoom</dt><dd>Scroll</dd>
            <dt>Valley map</dt><dd>M</dd>
            <dt>Portal, cabin doors, zipline or shop</dt><dd>E</dd>
            <dt>Board or leave boat</dt><dd>E</dd>
            <dt>Drive boat · steer</dt><dd>G · WASD</dd>
            <dt>Hide controls</dt><dd>H</dd>
            <dt>Return to start</dt><dd>R</dd>
          </dl>
          <p class="mobile">Use the left stick to move. Push it all the way to sprint. Drag the landscape to look around and tap the arrow to jump.</p>
          <div class="actions"><button id="reset">Return to start</button><button id="resume">Resume</button></div>
        </form>
      </dialog>
      <dialog id="shop" aria-labelledby="shop-title">
        <div class="shop-top">
          <div class="shop-brand">
            <div class="shop-kicker">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 12C-1 12 2 4 6 6 5 0 14 1 11 12Zm1 0C12 0 20 1 18 6c6-1 6 8-6 6Zm0 0c12 0 10 8 6 6 1 5-8 5-6-6Zm-1 0c-1 6-3 8-8 10"/></svg>
              Meadow shop
            </div>
            <h2 id="shop-title">Clover &amp; Pine</h2>
          </div>
          <span class="shop-balance" aria-label="Balance unavailable">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m12 6 3.6 6-3.6 6-3.6-6Z"/></svg>
            Balance <span>—</span>
          </span>
          <button class="shop-close circle" aria-label="Close shop" autofocus>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg>
          </button>
        </div>
        <div class="shop-filters" role="group" aria-label="Product categories"></div>
        <ul class="shop-grid" hidden></ul>
        <div class="shop-empty" role="status">
          <svg class="shop-art" viewBox="0 0 306 136" aria-hidden="true">
            <defs>
              <linearGradient id="shop-gold" x2="0" y2="1">
                <stop stop-color="#ffdf99" stop-opacity=".6"/><stop offset="1" stop-color="#ffdf99" stop-opacity=".02"/>
              </linearGradient>
              <path id="shop-fir" d="M0 0-6 14-3 13-10 24-6 23-14 37-8 35-17 48H17L8 35 14 37 6 23 10 24 3 13 6 14Z"/>
            </defs>
            <circle cx="163" cy="54" r="40" fill="url(#shop-gold)"/>
            <g stroke="#ffe4b0" stroke-width="1.1" opacity=".64">
              <path d="m23 94 52-39 14 8 26-26 30 28 13-10 26 18 28-25 13 14 10-4 45 35"/>
              <path d="m96 56 15-6 5 6 3-8 11 3m67 10 11-2 6 4 3-9M41 43h21m-12-5h31m144-8h15m-10 5h24"/>
            </g>
            <g fill="#77937a" stroke="none">
              <use href="#shop-fir" transform="translate(55 75) scale(.69)"/><use href="#shop-fir" transform="translate(80 55) scale(1.09)"/>
              <use href="#shop-fir" transform="translate(226 63) scale(.92)"/><use href="#shop-fir" transform="translate(248 79) scale(.62)"/>
            </g>
            <g stroke="#e3cc97" stroke-width="1.45">
              <path fill="#334a38" d="M15 111q48-12 96-6l72 3q49-14 105 2"/>
              <path d="M56 117h36m126-2h28M80 123h17m95 3h23M62 106l-4-7m4 7 1-7m180 5 5-7"/>
              <path fill="#344334" d="m109 73 32-13 57 6-27 17Z"/>
              <path fill="#72583a" d="m109 73 62 8 27-15-2 43-25 13-60-9Z"/>
              <path fill="#a17b46" d="m109 73 62 8v41l-60-9Z"/>
              <path d="m111 86 60 8 26-14m-85 20 59 8 26-14m-27-8 1 31m-55-38 1 31m48-24v29m27-39v31"/>
              <path fill="#594a32" d="m108 69 62 8 30-15v7l-29 15-63-8Z"/>
              <path fill="#c29858" d="m117 81 5-4 43 34-2 6Z"/>
              <path d="m108 69 33-12 59 5m-84 8 26-9 49 5"/>
            </g>
            <path fill="#ffdf9c" stroke="none" d="m150 20 3 11 9 3-9 3-3 11-3-11-9-3 9-3Zm24 18 2 6 5 2-5 2-2 6-2-6-5-2 5-2ZM128 9l1 5 5 1-5 2-1 5-2-5-4-2 4-1Z"/>
          </svg>
          <h3>Nothing in stock yet</h3>
          <p>New items are coming soon!</p>
        </div>
      </dialog>
      </div>`
