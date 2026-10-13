import * as THREE from "three";
import { PlayerController } from "./player/PlayerController.js";
import { InteractionSystem } from "./interaction/InteractionSystem.js";
import { SessionManager } from "./session/SessionManager.js";
import { Room01 } from "./rooms/Room01.js";
import { Room02 } from "./rooms/Room02.js";
import { Room03 } from "./rooms/Room03.js";
import { Room04 } from "./rooms/Room04.js";
import { Room05 } from "./rooms/Room05.js";
import { Room06 } from "./rooms/Room06.js";
import { Room07 } from "./rooms/Room07.js";
import { Room08 } from "./rooms/Room08.js";
import { AudioManager } from "./audio/AudioManager.js";
import { PsychGameConfig } from "./config/PsychGameConfig.js";
import { Room09 } from "./rooms/Room09.js";
import { Room10 } from "./rooms/Room10.js";
import { Room11 } from "./rooms/Room11.js";
import { Room12 } from "./rooms/Room12.js";
import { Room13 } from "./rooms/Room13.js";
import { Room14 } from "./rooms/Room14.js";
import { Room15 } from "./rooms/Room15.js";
import { Room16 } from "./rooms/Room16.js";
import { Room17 } from "./rooms/Room17.js";
import { Room18 } from "./rooms/Room18.js";
import { Room19 } from "./rooms/Room19.js";
import { Room20 } from "./rooms/Room20.js";
import { getTrainingRoomForTarget } from "./training/TrainingTargets.js";
import { attachRoomKey } from "./rooms/RoomKeyChallenge.js";
import { LastLetterEncounter } from "./story/LastLetterEncounter.js";

const browserSmoke = new URLSearchParams(window.location.search).has("browserSmoke");
const game = document.getElementById("game");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x202631);

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 1.7, 3.6);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.domElement.style.width = "100%";
renderer.domElement.style.height = "100%";
renderer.domElement.style.display = "block";
renderer.domElement.style.touchAction = "none";
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(browserSmoke ? 1 : Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = !browserSmoke;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.5;
game.appendChild(renderer.domElement);

const ambientLight = new THREE.HemisphereLight(0xd8e4f2, 0x5a463b, 3.6);
scene.add(ambientLight);
const mainLight = new THREE.PointLight(0xffd6a0, 68, 20);
mainLight.position.set(0, 3.45, -0.4);
mainLight.castShadow = true;
mainLight.shadow.mapSize.set(1024, 1024);
scene.add(mainLight);
const rimLight = new THREE.PointLight(0x8aa0c8, 32, 16);
rimLight.position.set(-3.8, 2.6, -3.8);
scene.add(rimLight);

const session = new SessionManager();
const tracker = session.getTracker();
const audioManager = new AudioManager();
const companion = { say() {}, observe() {}, createUI() {}, installVoiceUnlock() {}, destroy() {} };
const player = new PlayerController(camera);
const interaction = new InteractionSystem(camera, tracker, scene, mainLight);
const room01 = new Room01(scene, tracker);
let activeRoom = room01;
const behavioralHistory = { hallBehavior:{}, mirrorBehavior:{}, recordingBehavior:{}, trustBehavior:{} };
let gameFinished = false;
let trainingFinished = false;
const roomTransitionTimers = new Set();
let roomTransitionPending = false;

const roomTransitionOverlay = document.createElement("div");
roomTransitionOverlay.id = "pg-room-transition";
Object.assign(roomTransitionOverlay.style, {
  position: "fixed", inset: "0", zIndex: "15000", display: "grid", placeItems: "center",
  pointerEvents: "none", opacity: "0", background: "rgba(3,5,8,.96)",
  transition: "opacity 260ms ease", direction: "rtl", fontFamily: "Tahoma,Arial,sans-serif",
  color: "#fff"
});
roomTransitionOverlay.innerHTML = '<div id="pg-room-transition-label" style="padding:12px 18px;border-right:2px solid #a74b3c;font-size:15px;letter-spacing:.2px">در حال ورود به بخش بعدی…</div>';
document.body.appendChild(roomTransitionOverlay);
const roomTransitionLabel = roomTransitionOverlay.querySelector("#pg-room-transition-label");

function scheduleRoomTransition(callback, delay = 900) {
  if (roomTransitionPending) return null;
  roomTransitionPending = true;
  roomTransitionLabel.textContent = "در حال ورود به بخش بعدی…";
  roomTransitionOverlay.style.opacity = "1";

  const timer = setTimeout(() => {
    roomTransitionTimers.delete(timer);
    roomTransitionPending = false;

    if (gameFinished) {
      roomTransitionOverlay.style.opacity = "0";
      return;
    }

    // Let the browser finish the previous room's GPU cleanup before creating
    // the next room. This is especially important on mobile/WebKit.
    requestAnimationFrame(() => {
      try {
        callback();
        roomTransitionOverlay.style.opacity = "0";
      } catch (error) {
        console.error("[PsychGame] room transition failed", error);
        tracker.log("ROOM_TRANSITION_ERROR", {
          error: String(error?.message || error),
          roomNumber: interaction.roomNumber,
          activeRoom: activeRoom?.constructor?.name || null
        });

        // One automatic retry prevents a transient WebGL/resource timing
        // failure from dropping the player back into the previous room.
        setTimeout(() => {
          if (gameFinished || roomTransitionPending) return;
          try {
            callback();
            roomTransitionOverlay.style.opacity = "0";
          } catch (retryError) {
            console.error("[PsychGame] room transition retry failed", retryError);
            roomTransitionLabel.textContent = "ورود به اتاق بعدی ناموفق بود — دوباره تعامل کن.";
            roomTransitionOverlay.style.opacity = "1";
            setTimeout(() => { roomTransitionOverlay.style.opacity = "0"; }, 1400);
          }
        }, 180);
      }
    });
  }, delay);

  roomTransitionTimers.add(timer);
  return timer;
}

function clearRoomTransitionTimers() {
  roomTransitionTimers.forEach((timer) => clearTimeout(timer));
  roomTransitionTimers.clear();
  roomTransitionPending = false;
  roomTransitionOverlay.style.opacity = "0";
}

room01.start();
armRoomKey(1);
setRoomMovementBounds(1);
interaction.setRoom(room01, 1);
audioManager.setRoom(1);
interaction.setCompanion(companion);

session.setConsent(false);
tracker.log("GAME_START", { playerCode: session.getPlayerCode() });

let audioUnlocked = false;
function unlockGameAudio() {
  if (audioUnlocked) return;
  audioUnlocked = true;
  audioManager.unlock();
}
window.addEventListener("pointerdown", unlockGameAudio, { once: true, passive: true });
window.addEventListener("touchstart", unlockGameAudio, { once: true, passive: true });

const hud = document.createElement("div");
const crosshair = document.createElement("div");
crosshair.id = "pg-crosshair";
crosshair.textContent = "+";
const hint = document.createElement("div");
hint.id = "pg-hint";
hint.textContent = ""; hint.style.display = "none";
const title = document.createElement("div");
title.id = "pg-title";
title.textContent = "YOL · اتاق ۰۱ — دکمه قرمز";
const targetPrompt = document.createElement("div");
targetPrompt.id = "pg-target";
const exitArrow = document.createElement("div");
exitArrow.id = "pg-exit-arrow";
exitArrow.innerHTML = '<span id="pg-exit-arrow-icon">↑</span><span>جهت در خروج</span>';
exitArrow.style.display = "none";
targetPrompt.textContent = "برای تعامل، به یک شیء نگاه کنید";
targetPrompt.style.display = "none";
hud.append(crosshair, hint, title, targetPrompt, exitArrow);
Object.assign(hud.style, { position:"fixed", inset:"0", pointerEvents:"none", zIndex:"5000", direction:"rtl", fontFamily:"Tahoma,Arial,sans-serif", color:"#eee" });
document.body.appendChild(hud);

const style = document.createElement("style");
style.textContent = "#pg-crosshair{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:20px;color:rgba(255,255,255,.65);text-shadow:0 1px 5px #000}#pg-hint{position:absolute;bottom:22px;left:50%;transform:translateX(-50%);padding:9px 16px;border:1px solid rgba(255,255,255,.14);border-radius:20px;background:rgba(5,7,10,.58);backdrop-filter:blur(8px);font-size:13px;color:rgba(255,255,255,.78)}#pg-title{position:absolute;top:18px;right:20px;padding:8px 12px;border-right:2px solid #a74b3c;background:rgba(5,7,10,.42);font-size:14px;color:rgba(255,255,255,.8)}#pg-exit-arrow{position:absolute;top:64px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:8px;padding:8px 12px;border:1px solid rgba(255,255,255,.2);border-radius:18px;background:rgba(5,7,10,.62);font-size:12px;color:#fff}#pg-exit-arrow-icon{display:inline-block;font-size:28px;line-height:1;color:#ffd28a;text-shadow:0 0 8px rgba(255,190,90,.55);transform-origin:center}#pg-target{position:absolute;left:50%;top:54%;transform:translateX(-50%);padding:8px 14px;border-radius:18px;background:rgba(5,7,10,.78);border:1px solid rgba(255,255,255,.2);font-size:13px;color:#fff;white-space:nowrap}@media(max-width:700px){#pg-hint{font-size:10px;bottom:9px;max-width:76%;text-align:center;opacity:.72;padding:7px 12px}#pg-title{font-size:11px;top:9px;right:9px;padding:6px 9px;opacity:.82}#pg-target{top:55%;font-size:11px;padding:7px 11px;max-width:72vw;overflow:hidden;text-overflow:ellipsis;opacity:.9}#pg-crosshair{font-size:17px;opacity:.7}}";
document.head.appendChild(style);

function showConsentGate() {
  if (!PsychGameConfig.dataCollectionEnabled) return;
  const overlay = document.createElement("div");
  overlay.id = "pg-consent";
  Object.assign(overlay.style, {
    position:"fixed", inset:"0", zIndex:"20000", display:"grid", placeItems:"center",
    padding:"20px", background:"rgba(3,5,8,.88)", backdropFilter:"blur(10px)",
    direction:"rtl", fontFamily:"Tahoma,Arial,sans-serif", color:"#fff"
  });
  overlay.innerHTML = `
    <div style="width:min(520px,92vw);padding:24px;border:1px solid rgba(255,255,255,.16);border-radius:18px;background:rgba(12,15,20,.96);box-shadow:0 20px 60px rgba(0,0,0,.45)">
      <div style="font-size:19px;font-weight:700;margin-bottom:12px">قبل از شروع</div>
      <div style="font-size:13px;line-height:1.9;color:rgba(255,255,255,.78)">
        این بازی برخی رویدادهای مربوط به نحوه بازی و انتخاب‌های شما را برای بررسی تخصصی ثبت می‌کند. این داده‌ها فقط در همین دستگاه ذخیره می‌شوند و به‌تنهایی نتیجه روان‌شناختی یا تشخیص پزشکی نیستند. با انتخاب «موافقم»، ثبت رویدادهای بازی را می‌پذیرید.
      </div>
      <div style="display:flex;gap:10px;justify-content:flex-start;flex-wrap:wrap;margin-top:20px">
        <button id="pg-consent-accept" type="button" style="padding:11px 18px;border:0;border-radius:10px;background:#a74b3c;color:#fff;font:inherit;cursor:pointer">موافقم و شروع بازی</button>
        <button id="pg-consent-decline" type="button" style="padding:11px 18px;border:1px solid rgba(255,255,255,.2);border-radius:10px;background:transparent;color:#fff;font:inherit;cursor:pointer">ادامه بدون ثبت رفتار</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  const close = (accepted) => {
    session.setConsent(accepted);
    overlay.remove();
    if (accepted) tracker.log("CONSENT_GRANTED");
    window.dispatchEvent(new CustomEvent("psychgame-consent-changed", { detail: { accepted } }));
  };
  overlay.querySelector("#pg-consent-accept")?.addEventListener("click", () => close(true));
  overlay.querySelector("#pg-consent-decline")?.addEventListener("click", () => close(false));
}

showConsentGate();

let lastLetterState = null;
let lastLetterOverlay = null;
function closeLastLetter() {
  if (lastLetterOverlay) lastLetterOverlay.remove();
  lastLetterOverlay = null;
}
function showLastLetter() {
  if (lastLetterOverlay || gameFinished || interaction.roomNumber !== 8) return;
  lastLetterState = LastLetterEncounter.start();
  // Record the encounter start through the same consent-controlled tracker as later choices.
  lastLetterState.events.forEach(event => tracker.log(event.type, event));
  lastLetterOverlay = document.createElement("div");
  lastLetterOverlay.id = "pg-last-letter";
  Object.assign(lastLetterOverlay.style, {
    position:"fixed", inset:"0", zIndex:"19000", display:"grid", placeItems:"center",
    padding:"16px", background:"rgba(3,5,8,.88)", backdropFilter:"blur(8px)",
    direction:"rtl", fontFamily:"Tahoma,Arial,sans-serif", color:"#f2f0eb"
  });
  const card = document.createElement("section");
  Object.assign(card.style,{width:"min(620px,96vw)",maxHeight:"88vh",overflowY:"auto",padding:"22px",
    border:"1px solid rgba(210,185,145,.35)",borderRadius:"14px",background:"#11151d",
    boxShadow:"0 20px 70px rgba(0,0,0,.55)"});
  const heading=document.createElement("h2");
  heading.textContent="پروندهٔ آخر: نامه";
  Object.assign(heading.style,{fontSize:"21px",margin:"0 0 8px",fontWeight:"700"});
  const intro=document.createElement("p");
  intro.textContent="سه سرنخ را بررسی کن. لازم نیست همین حالا مطمئن باشی؛ می‌توانی با دیدن شواهد بیشتر فرضیه‌ات را تغییر بدهی.";
  Object.assign(intro.style,{fontSize:"13px",lineHeight:"1.9",color:"#c4ccd8",margin:"0 0 14px"});
  const body=document.createElement("div");
  const actions=document.createElement("div");
  Object.assign(actions.style,{display:"flex",gap:"8px",flexWrap:"wrap",marginTop:"16px"});
  const button=(label,handler,primary=false)=>{
    const b=document.createElement("button"); b.type="button"; b.textContent=label;
    Object.assign(b.style,{padding:"10px 13px",border:"1px solid "+(primary?"#b77c62":"#4b5667"),
      borderRadius:"8px",background:primary?"#6c302b":"#1b2430",color:"#fff",font:"inherit",
      cursor:"pointer",fontSize:"13px"}); b.addEventListener("click",handler); return b;
  };
  const logEvents=(from=0)=>lastLetterState.events.slice(from).forEach(e=>tracker.log(e.type,e));
  function renderInspect(){
    body.replaceChildren(); actions.replaceChildren();
    const status=document.createElement("p");
    status.textContent="سرنخ‌های بررسی‌شده: "+(lastLetterState.inspected.length?lastLetterState.inspected.length+" از ۳":"هنوز هیچ‌کدام");
    status.style.color="#aeb9c8"; status.style.fontSize="12px"; body.append(status);
    for(const id of ["letter","watch","photograph"]){
      const clue=LastLetterEncounter.getClueText(id,lastLetterState.inspected.includes(id)?"later":"initial");
      const b=button((lastLetterState.inspected.includes(id)?"↻ ":"")+clue.title,()=>{
        const before=lastLetterState.events.length;
        lastLetterState=LastLetterEncounter.inspect(lastLetterState,id); logEvents(before);
        status.textContent="سرنخ‌های بررسی‌شده: "+lastLetterState.inspected.length+" از ۳";
        b.textContent="↻ "+clue.title;
        const text=LastLetterEncounter.getClueText(id,lastLetterState.events.some(e=>e.type==="STORY_CLUE_REVISITED"&&e.clueId===id)?"later":"initial");
        const detail=document.createElement("p"); detail.textContent=text.text;
        Object.assign(detail.style,{padding:"12px",background:"#1a202b",borderRadius:"8px",fontSize:"13px",lineHeight:"1.9"});
        body.append(detail); renderInspectButtons();
      });
      Object.assign(b.style,{display:"block",width:"100%",textAlign:"right",margin:"7px 0"});
      body.append(b);
    }
    const choose=button("ثبت فرضیهٔ اولیه",()=>{
      if(!lastLetterState.inspected.length){const warn=document.createElement("p");warn.textContent="اول دست‌کم یک سرنخ را بررسی کن.";warn.style.color="#e7b7a8";body.append(warn);return;}
      renderHypothesis(false);
    },true);
    actions.append(choose,button("بستن پرونده",closeLastLetter));
  }
  function renderInspectButtons(){
    // Keep the clue list and current stage intact after each inspection.
    const old=body.querySelector("[data-current-clue]");
    if(old) old.remove();
  }
  function renderHypothesis(revision){
    body.replaceChildren(); actions.replaceChildren();
    const p=document.createElement("p");
    p.textContent=revision?"با سرنخ‌های تازه می‌خواهی فرضیه‌ات را تغییر بدهی؟":"با اطلاعات فعلی، کدام توضیح محتمل‌تر است؟ هیچ گزینه‌ای پاسخ قطعی یا تشخیص شخصیت نیست.";
    Object.assign(p.style,{fontSize:"13px",lineHeight:"1.9"});
    body.append(p);
    const choices=[["accident","حادثه"],["deliberate","عمدی"],["unknown","هنوز معلوم نیست"]];
    for(const [value,label] of choices) body.append(button(label,()=>{
      const before=lastLetterState.events.length;
      if(revision) lastLetterState=LastLetterEncounter.reviseHypothesis(lastLetterState,value);
      else lastLetterState=LastLetterEncounter.submitHypothesis(lastLetterState,value);
      if(lastLetterState.events.length===before){const note=document.createElement("p");note.textContent="فرضیه با انتخاب قبلی یکسان است؛ گزینهٔ دیگری انتخاب کن.";body.append(note);return;}
      logEvents(before);
      if(revision){renderComplete(true);return;}
      renderReveal();
    }));
    actions.append(button("بازگشت به سرنخ‌ها",renderInspect),button("بستن پرونده",closeLastLetter));
  }
  function renderReveal(){
    body.replaceChildren(); actions.replaceChildren();
    const p=document.createElement("p");
    p.textContent="شاهد تازه: گردوغبار زیر تاج ساعت دست‌نخورده است؛ ساعت به‌تنهایی زمان حادثه را ثابت نمی‌کند. پشت عکس نیز تاریخی متفاوت دیده می‌شود. این شواهد می‌توانند به بیش از یک تفسیر راه بدهند.";
    Object.assign(p.style,{fontSize:"13px",lineHeight:"2",padding:"12px",background:"#1a202b",borderRadius:"8px"});
    body.append(p);
    const h=document.createElement("p"); h.textContent="فرضیهٔ فعلی: "+({accident:"حادثه",deliberate:"عمدی",unknown:"هنوز معلوم نیست"}[lastLetterState.hypothesis]||lastLetterState.hypothesis);
    body.append(h);
    actions.append(button("بازبینی و تغییر فرضیه",()=>renderHypothesis(true),true),button("حفظ فرضیه و پایان",()=>{
      const before=lastLetterState.events.length; lastLetterState=LastLetterEncounter.finishWithoutRevision(lastLetterState);logEvents(before);renderComplete(false);
    }),button("بستن پرونده",closeLastLetter));
  }
  function renderComplete(revised){
    body.replaceChildren();actions.replaceChildren();
    const p=document.createElement("p");
    p.textContent=revised?"فرضیه تغییر کرد. این تغییر به‌عنوان بخشی از روند بررسی شواهد ثبت شد، نه به‌عنوان درست یا غلط بودن شخصیت تو.":"پرونده بسته شد. حفظ فرضیه هم یک انتخاب معتبر است؛ شواهد موجود قطعیت ایجاد نمی‌کنند.";
    Object.assign(p.style,{fontSize:"13px",lineHeight:"2"});
    body.append(p,button("تمام",closeLastLetter,true));
  }
  card.append(heading,intro,body,actions);lastLetterOverlay.append(card);document.body.append(lastLetterOverlay);
  renderInspect();
}
window.addEventListener("psychgame-last-letter-open",showLastLetter);
window.addEventListener("psychgame-room-complete",event=>{if(event.detail?.roomId==="ROOM_08")closeLastLetter();});


const targetLabels = {
  RED_BUTTON: "دکمه قرمز — فشار بده",
  EXIT_DOOR: "در — باز کن",
  HALF_OPEN_DRAWER: "کشوی نیمه‌باز — بررسی کن",
  KEY_FROM_DRAWER: "کلید طلایی — بردار",
  CLOSED_BOX: "جعبه — بررسی",
  OLD_DESK: "میز قدیمی — بررسی",
  BROKEN_CLOCK: "ساعت خراب — بررسی",
  OLD_PAINTING: "تابلو — بررسی",
  PATH_LEFT: "مسیر چپ — انتخاب کن",
  PATH_CENTER: "مسیر وسط — انتخاب کن",
  PATH_RIGHT: "مسیر راست — انتخاب کن",
  PATH_CLUE: "تابلو — بررسی کن",
  WAIT_CLOCK: "ساعت — صبر کن", WAIT_SEAT: "صندلی — بررسی کن", WAIT_EXIT: "در خروج — انتخاب کن",
  HALL_MARK: "علامت راهرو — بررسی کن", HALL_EXIT: "در انتهای راهرو — خروج",
  MIRROR_LEFT: "آینه چپ — بررسی کن", MIRROR_CENTER: "آینه وسط — بررسی کن", MIRROR_RIGHT: "آینه راست — بررسی کن", MIRROR_EXIT: "در خروج — باز کن",
  REC_FAMILIAR: "صدای آشنا — گوش بده", REC_UNKNOWN: "صدای ناشناس — گوش بده", REC_STATIC: "نویز — گوش بده", REC_EXIT: "در خروج — باز کن",
  FOLLOW_COMPANION: "اعتماد به همراه — انتخاب کن", GO_ALONE: "تنهایی — انتخاب کن", COMP_EXIT: "در خروج — باز کن",
  TRUTH_CORE: "هسته — بررسی کن", TRUTH_EXIT: "در خروج — پایان",
  ROOM_KEY_02: "کلید اتاق — بردار", ROOM_KEY_03: "کلید اتاق — بردار", ROOM_KEY_04: "کلید اتاق — بردار", ROOM_KEY_05: "کلید اتاق — بردار", ROOM_KEY_06: "کلید اتاق — بردار", ROOM_KEY_07: "کلید اتاق — بردار", ROOM_KEY_08: "کلید اتاق — بردار",
  KEY_CLUE_02: "نشانه — بررسی کن", KEY_CLUE_03: "نشانه — بررسی کن", KEY_CLUE_04: "نشانه — بررسی کن", KEY_CLUE_05: "نشانه — بررسی کن", KEY_CLUE_06: "نشانه — بررسی کن", KEY_CLUE_07: "نشانه — بررسی کن", KEY_CLUE_08: "نشانه — بررسی کن"
};
const targetNames = {
  RED_BUTTON: "دکمه قرمز", EXIT_DOOR: "در", HALF_OPEN_DRAWER: "کشو", KEY_FROM_DRAWER: "کلید طلایی", CLOSED_BOX: "جعبه", OLD_DESK: "میز قدیمی", BROKEN_CLOCK: "ساعت خراب", OLD_PAINTING: "تابلو",
  PATH_LEFT: "مسیر چپ", PATH_CENTER: "مسیر وسط", PATH_RIGHT: "مسیر راست", PATH_CLUE: "تابلو", WAIT_CLOCK: "ساعت", WAIT_SEAT: "صندلی", WAIT_EXIT: "در خروج", HALL_MARK: "علامت راهرو", HALL_EXIT: "در انتهای راهرو", MIRROR_LEFT: "آینه چپ", MIRROR_CENTER: "آینه وسط", MIRROR_RIGHT: "آینه راست", MIRROR_EXIT: "در خروج",
  REC_FAMILIAR: "صدای آشنا", REC_UNKNOWN: "صدای ناشناس", REC_STATIC: "نویز", REC_EXIT: "در خروج", FOLLOW_COMPANION: "اعتماد به همراه", GO_ALONE: "تنهایی", COMP_EXIT: "در خروج", TRUTH_CORE: "هسته", TRUTH_EXIT: "در خروج"
};

window.addEventListener("psychgame-target", (event) => {
  if (gameFinished) return;
  const objectId = event.detail?.objectId;
  const keyMatch = String(objectId || "").match(/^ROOM_KEY_\d{2}_(\d+)$/);
  const evidenceMatch = String(objectId || "").match(/^ROOM_EVIDENCE_(\d{2})_(\d+)$/);
  const label = keyMatch
    ? `کلید شماره ${keyMatch[1]} — بردار`
    : evidenceMatch
      ? `سرنخ ${evidenceMatch[2]} — بررسی و مقایسه کن`
      : /^KEY_CLUE_/.test(String(objectId || ""))
        ? "یادداشت رمزآلود — بخوان"
        : targetLabels[objectId];
  targetPrompt.textContent = label || "برای تعامل، به یک شیء نگاه کنید";
  targetPrompt.style.display = label ? "block" : "none";
  const interactButton = document.getElementById("pg-touch-interact");
  if (interactButton) {
    interactButton.textContent = objectId ? ("تعامل: " + (targetNames[objectId] || "شیء")) : "تعامل";
    interactButton.style.opacity = objectId ? "1" : ".55";
  }
});

function clearRoomGeometry() {
  activeRoom?.destroy?.();
  scene.children.slice().forEach((child) => {
    if (child === ambientLight || child === mainLight || child === rimLight) return;
    child.traverse?.((node) => {
      if (!node.isMesh) return;
      node.geometry?.dispose?.();
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      materials.forEach((material) => material?.dispose?.());
    });
    scene.remove(child);
  });
}

function armRoomKey(roomNumber) {
  if (roomNumber < 1 || roomNumber > 8) return;
  const challenge = attachRoomKey(scene, tracker, roomNumber);
  if (challenge) activeRoom.roomKeyChallenge = challenge;
}

function setRoomMovementBounds(roomNumber) {
  const bounds = {
    1:{minX:-4.2,maxX:4.2,minZ:-4.2,maxZ:4.2}, 2:{minX:-5.0,maxX:5.0,minZ:-4.8,maxZ:4.8}, 3:{minX:-4.2,maxX:4.2,minZ:-4.2,maxZ:4.2},
    4:{minX:-1.45,maxX:1.45,minZ:-27.0,maxZ:6.5}, 5:{minX:-4.2,maxX:4.2,minZ:-4.2,maxZ:4.2}, 6:{minX:-4.2,maxX:4.2,minZ:-4.2,maxZ:4.2}, 7:{minX:-4.2,maxX:4.2,minZ:-4.2,maxZ:4.2}, 8:{minX:-4.2,maxX:4.2,minZ:-4.2,maxZ:4.2}
  };
  player.setBounds?.(bounds[roomNumber] || bounds[1]);
}

function startRoom02(previousPath = "ROOM_01") {
  // Defense-in-depth: Room 1 cannot transition to Room 2 unless its key
  // was actually collected. This blocks any accidental completion event.
  if (activeRoom !== room01 || !room01.completed || room01.hasKey !== true) {
    companion?.say("اول باید کلید اتاق اول رو برداری.", 0, "calm");
    return;
  }
  clearRoomGeometry(); interaction.clearTargets?.(); activeRoom = new Room02(scene, tracker); activeRoom.start({ previousPath }); armRoomKey(2); interaction.setRoom(activeRoom, 2); audioManager.setRoom(2); camera.position.set(0, 1.7, 3.5); camera.rotation.set(0, 0, 0); player.rotation.set(0, 0, 0); setRoomMovementBounds(2); mainLight.intensity = 48; companion?.say("اتاق دومه... سه تا مسیر جلوت داری. انتخاب کن ببین چی می‌شه.", 0, "tense"); document.getElementById("pg-title").textContent = "YOL · اتاق ۰۲ — چند مسیر";
}
window.addEventListener("psychgame-room-complete", (event) => { if (event.detail?.roomId !== "ROOM_01" || activeRoom !== room01 || !room01.completed || event.detail?.keyCollected !== true || room01.hasKey !== true) { if (event.detail?.roomId === "ROOM_01") companion?.say("هنوز کلید اتاق اول تأیید نشده.", 0, "calm"); return; } scheduleRoomTransition(() => startRoom02("ROOM_01")); });

function startRoom03(context = { previousPath: "ROOM_02" }) { if (interaction.roomNumber !== 2 || interaction.room !== activeRoom || !activeRoom.completed) return; clearRoomGeometry(); interaction.clearTargets?.(); activeRoom = new Room03(scene, tracker); activeRoom.start(context); armRoomKey(3); interaction.setRoom(activeRoom, 3); audioManager.setRoom(3); camera.position.set(0, 1.7, 3.5); player.rotation.set(0, 0, 0); camera.rotation.copy(player.rotation); setRoomMovementBounds(3); mainLight.intensity = 46; companion?.say("اتاق سومه... اینجا عجله نکردن خودش یه انتخابه.", 0, "calm"); document.getElementById("pg-title").textContent = "YOL · اتاق ۰۳ — اتاق انتظار"; }
window.addEventListener("psychgame-room-complete", (event) => { if (event.detail?.roomId !== "ROOM_02" || interaction.roomNumber !== 2 || interaction.room !== activeRoom || !activeRoom.completed) return; scheduleRoomTransition(() => startRoom03({ previousPath: event.detail.path || "PATH_CENTER", wrongPaths: event.detail.wrongPaths || [], companion })); });

function startRoom04(context = { previousRoom: "ROOM_03" }) { if (interaction.roomNumber !== 3 || interaction.room !== activeRoom || !activeRoom.completed) return; clearRoomGeometry(); interaction.clearTargets?.(); activeRoom = new Room04(scene, tracker); activeRoom.start(context); armRoomKey(4); interaction.setRoom(activeRoom, 4); audioManager.setRoom(4); camera.position.set(0,1.7,3.5); player.rotation.set(0,0,0); camera.rotation.copy(player.rotation); setRoomMovementBounds(4); mainLight.intensity=42; document.getElementById("pg-title").textContent="YOL · اتاق ۰۴ — راهروی بی‌انتها"; }
window.addEventListener("psychgame-room-complete", (event) => { if (event.detail?.roomId !== "ROOM_03" || interaction.roomNumber !== 3 || interaction.room !== activeRoom || !activeRoom.completed) return; scheduleRoomTransition(() => startRoom04({ previousRoom:"ROOM_03", companion })); });

window.psychGame = {
  unlockAudio: () => {
    audioUnlocked = false;
    unlockGameAudio();
  },
  interact: () => interaction.interact(),
  interactAt: (x, y) => interaction.interactAt(x, y),
  getPlayerCode: () => session.getPlayerCode(),
  ...(browserSmoke ? {
    interactObject: (objectId) => {
      const target = interaction.interactables.find((object) => object?.userData?.objectId === objectId);
      if (!target) return false;
      interaction.currentTarget = target;
      interaction.interact({ source: "BROWSER_SMOKE" });
      return true;
    }
  } : {})
};

const clock = new THREE.Clock();
function startRoom05(context={previousRoom:"ROOM_04"}) { if (gameFinished || interaction.roomNumber !== 4 || interaction.room !== activeRoom || !activeRoom.completed) return; clearRoomGeometry(); interaction.clearTargets?.(); activeRoom = new Room05(scene, tracker); activeRoom.start({...context, companion}); armRoomKey(5); interaction.setRoom(activeRoom,5); audioManager.setRoom(5); setRoomMovementBounds(5); document.getElementById("pg-title").textContent="YOL · اتاق ۰۵ — اتاق آینه‌ها"; companion?.say("اتاق پنجمه... اینجا به چیزی که می‌بینی زود اعتماد نکن.", 0, "tense"); }
function startRoom06(context={previousRoom:"ROOM_05"}) { if (gameFinished || interaction.roomNumber !== 5 || interaction.room !== activeRoom || !activeRoom.completed) return; clearRoomGeometry(); interaction.clearTargets?.(); activeRoom=new Room06(scene,tracker); activeRoom.start({...context,companion}); armRoomKey(6); interaction.setRoom(activeRoom,6); audioManager.setRoom(6); setRoomMovementBounds(6); document.getElementById("pg-title").textContent="YOL · اتاق ۰۶ — صداهای آشنا"; companion?.say("اتاق ششمه... بعضی صداها آشنا به نظر می‌رسن؛ ولی زود به این حس اعتماد نکن.", 0, "tense"); }
function startRoom07(context={previousRoom:"ROOM_06"}) { if (gameFinished || interaction.roomNumber !== 6 || interaction.room !== activeRoom || !activeRoom.completed) return; clearRoomGeometry(); interaction.clearTargets?.(); activeRoom=new Room07(scene,tracker); activeRoom.start({...context,companion}); armRoomKey(7); interaction.setRoom(activeRoom,7); audioManager.setRoom(7); setRoomMovementBounds(7); document.getElementById("pg-title").textContent="YOL · اتاق ۰۷ — اعتماد"; companion?.say("اتاق هفتمه... اینجا باید تصمیم بگیری به کی اعتماد کنی.", 0, "tense"); }
function startRoom08(context={previousRoom:"ROOM_07"}) { if (gameFinished || interaction.roomNumber !== 7 || interaction.room !== activeRoom || !activeRoom.completed) return; clearRoomGeometry(); interaction.clearTargets?.(); activeRoom=new Room08(scene,tracker); activeRoom.start({...context, ...behavioralHistory, companion}); armRoomKey(8); interaction.setRoom(activeRoom,8); audioManager.setRoom(8); setRoomMovementBounds(8); document.getElementById("pg-title").textContent="YOL · اتاق ۰۸ — حقیقت"; companion?.say("اتاق آخره... اینجا انتخاب‌هات دوباره برمی‌گردن سراغت.", 0, "tense"); }

function startTreasureRoom() {
  clearRoomGeometry(); interaction.clearTargets?.();
  const objects=[];
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(12,12),new THREE.MeshStandardMaterial({color:0x211b16,roughness:.78})); floor.rotation.x=-Math.PI/2; scene.add(floor);
  const wallMat=new THREE.MeshStandardMaterial({color:0x30251f,roughness:.88});
  [[0,2.2,-6,12,.5],[0,2.2,6,12,.5],[-6,2.2,0,.5,12],[6,2.2,0,.5,12]].forEach(([x,y,z,w,d])=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,4.4,d),wallMat);m.position.set(x,y,z);scene.add(m);});
  const colors=[0x37e6ff,0xff397d,0x62ff9c,0xb16cff,0xffcf45,0xff6b35];
  for(let i=0;i<18;i++){const a=i*2.39996,r=1.15+(i%4)*.82,c=colors[i%colors.length];const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.24+(i%3)*.05),new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.48,metalness:.55,roughness:.2}));gem.position.set(Math.cos(a)*r,.55+(i%3)*.22,Math.sin(a)*r-1);gem.userData.objectId=`TREASURE_GEM_${String(i+1).padStart(2,"0")}`;scene.add(gem);objects.push(gem);}
  const gold=new THREE.PointLight(0xffc64d,95,18);gold.position.set(0,3.7,0);scene.add(gold);
  activeRoom={completed:false,exitSequenceStarted:false,objects:{},getInteractableObjects:()=>objects,destroy(){},update(delta){objects.forEach((g,i)=>{if(g.visible)g.rotation.y+=delta*(.35+i*.015);});}};
  interaction.setRoom(activeRoom,9);audioManager.setRoom(8);player.setBounds({minX:-5.5,maxX:5.5,minZ:-5.5,maxZ:5.5});camera.position.set(0,1.7,4.5);player.rotation.set(0,0,0);camera.rotation.copy(player.rotation);mainLight.intensity=58;
  document.getElementById("pg-title").textContent="YOL · تالار جواهرات";const hint=document.getElementById("pg-hint");if(hint)hint.textContent="به جواهر نگاه کن و E بزن؛ در موبایل از دکمه تعامل استفاده کن.";
  companion?.say("این تالار جایزه‌ی توست! هر ۱۸ جواهر را جمع کن.",0,"calm");
}
function animate() { requestAnimationFrame(animate); const delta = clock.getDelta(); if (!gameFinished) { player.update(delta); activeRoom?.update?.(delta, player); } if (exitArrow) { const showExitArrow = interaction.roomNumber === 4 && activeRoom?.objects?.exit; exitArrow.style.display = showExitArrow ? "flex" : "none"; if (showExitArrow) { const dx = activeRoom.objects.exit.position.x - camera.position.x; const dz = activeRoom.objects.exit.position.z - camera.position.z; const targetYaw = Math.atan2(-dx, -dz); const relativeAngle = camera.rotation.y - targetYaw; const arrowIcon = document.getElementById("pg-exit-arrow-icon"); if (arrowIcon) arrowIcon.style.transform = `rotate(${relativeAngle}rad)`; } } interaction.update(); renderer.render(scene, camera); }
animate();
window.addEventListener("resize", () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });

function loadTrainingPlan() { try { const key = `psychgame_training_${session.getPlayerCode()}`; const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch { return null; } }

function getTrainingRouteTarget(plan) {
  const assignments = Array.isArray(plan?.assignments) ? plan.assignments : [];
  const runtime = loadTrainingRuntime();
  const compatibleRuntime = !runtime || !plan?.planId || runtime.planId === plan.planId;
  const runtimeAssignments = compatibleRuntime && Array.isArray(runtime?.assignments) ? runtime.assignments : [];
  const states = new Map(runtimeAssignments.filter(item => item?.targetId).map(item => [item.targetId, item]));
  return assignments.find(item => {
    const state = states.get(item.targetId);
    return !state || (!state.completed && !state.aborted && !state.exhausted);
  }) || null;
}

function startTrainingRoom(roomNumber, plan, previousRoom = null, targetId = null) {
  clearRoomGeometry(); interaction.clearTargets?.();
  const constructors = { 15: Room15, 16: Room16, 17: Room17, 18: Room18, 19: Room19, 20: Room20 };
  const safeRoomNumber = Number(roomNumber);
  const RoomClass = constructors[safeRoomNumber];
  if (!RoomClass || safeRoomNumber < 15 || safeRoomNumber > 20) return false;
  activeRoom = new RoomClass(scene, tracker, plan, companion);
  const selectedTargetId = targetId || getTrainingRouteTarget(plan)?.targetId || null; activeRoom.start({ previousRoom, targetId: selectedTargetId }); interaction.setRoom(activeRoom, safeRoomNumber); audioManager.setRoom(safeRoomNumber); camera.position.set(0, 1.7, 3.5); player.rotation.set(0, 0, 0); camera.rotation.copy(player.rotation); mainLight.intensity = 44;
  document.getElementById("pg-title").textContent = `YOL · مرحله تمرینی ${String(safeRoomNumber - 14).padStart(2, "0")}`;
  return true;
}

function continueTraining(previousRoom = null) {
  if (gameFinished || trainingFinished) return;
  const plan = loadTrainingPlan();
  if (!plan?.assignments?.length) { trainingFinished = true; finishGameWithoutTraining(); return; }
  const next = getTrainingRouteTarget(plan);
  if (!next) { startTrainingRoom(20, plan, previousRoom, null); return; }
  const roomNumber = getTrainingRoomForTarget(next.targetId);
  if (!roomNumber || roomNumber < 15 || roomNumber > 20) { trainingFinished = true; finishGameWithoutTraining(); return; }
  if (!startTrainingRoom(roomNumber, plan, previousRoom, next.targetId)) { trainingFinished = true; finishGameWithoutTraining(); return; }
  companion?.say("تمرین بعدی طبق برنامه‌ای که برات تعیین شده ادامه پیدا می‌کنه.", 0, "calm");
}
function startRoom09(context = { previousRoom: "ROOM_08" }) { continueTraining(context.previousRoom || "ROOM_08"); }

function loadTrainingRuntime() { try { const runtimeKey = `psychgame_training_runtime_${session.getPlayerCode()}`; const recoveryKey = `psychgame_training_recovery_${session.getPlayerCode()}`; const raw = sessionStorage.getItem(runtimeKey) || localStorage.getItem(recoveryKey); return raw ? JSON.parse(raw) : null; } catch (_) { return null; } }
function resumeTrainingIfNeeded() {
  if (gameFinished || trainingFinished) return false;
  const plan = loadTrainingPlan(); const runtime = loadTrainingRuntime(); const finalResult = session.getTrainingResult?.();
  if (!plan?.assignments?.length || finalResult) return false;
  if (plan.planId && runtime?.planId !== plan.planId) return false;
  const roomNumber = Number(runtime?.roomId); if (roomNumber < 15 || roomNumber > 20) return false;
  gameFinished = false; trainingFinished = false;
  const activeTarget = getTrainingRouteTarget(plan); const expectedRoom = activeTarget ? getTrainingRoomForTarget(activeTarget.targetId) : null;
  if (!activeTarget) { if (roomNumber !== 20) continueTraining(runtime?.roomId || null); else startTrainingRoom(20, plan, runtime?.roomId || null, null); companion?.say("تمرین قبلی برگشته... از همون مرحله ادامه می‌دیم.", 0, "calm"); return true; }
  const resumeRoom = expectedRoom || roomNumber; startTrainingRoom(resumeRoom, plan, runtime?.roomId || null, activeTarget.targetId); companion?.say("تمرین قبلی برگشته... از همون مرحله ادامه می‌دیم.", 0, "calm"); return true;
}
setTimeout(resumeTrainingIfNeeded, 0);

function showCompletionNotice(training = false) {
  const existing = document.getElementById("pg-completion-notice");
  if (existing) existing.remove();
  const accepted = session.hasConsent();
  const overlay = document.createElement("div");
  overlay.id = "pg-completion-notice";
  Object.assign(overlay.style, { position:"fixed", inset:"0", zIndex:"21000", display:"grid", placeItems:"center", padding:"20px", background:"rgba(3,5,8,.92)", direction:"rtl", fontFamily:"Tahoma,Arial,sans-serif", color:"#fff" });
  const card = document.createElement("section");
  Object.assign(card.style, { width:"min(460px,94vw)", padding:"24px", border:"1px solid rgba(255,255,255,.16)", borderRadius:"18px", background:"#0c121b", textAlign:"center", boxShadow:"0 20px 60px rgba(0,0,0,.45)" });
  const heading = document.createElement("div");
  Object.assign(heading.style, { fontSize:"22px", fontWeight:"700", marginBottom:"12px" });
  heading.textContent = training ? "تمرین تمام شد" : "بازی تمام شد";
  const message = document.createElement("p");
  Object.assign(message.style, { fontSize:"14px", lineHeight:"2", color:"#cbd5df" });
  message.textContent = accepted ? "گزارش و تحلیل به بازیکن نمایش داده نمی‌شود. اطلاعات ثبت‌شده فقط روی همین دستگاه می‌ماند و متخصص می‌تواند آن را از پنل جداگانهٔ متخصص ببیند." : "ثبت رفتار پذیرفته نشد؛ بنابراین گزارشی از رفتار بازی ذخیره نشده است.";
  const actions = document.createElement("div");
  Object.assign(actions.style, { display:"flex", flexDirection:"column", gap:"10px", marginTop:"16px" });
  const close = document.createElement("button");
  close.type = "button"; close.textContent = "متوجه شدم";
  Object.assign(close.style, { padding:"11px 22px", border:"1px solid #526071", borderRadius:"10px", background:"#182330", color:"#fff", font:"inherit", cursor:"pointer" });
  close.addEventListener("click", () => overlay.remove());
  if (accepted) {

    const specialistButton = document.createElement("button");
    specialistButton.type = "button";
    specialistButton.textContent = "ورود متخصص و مشاهده گزارش همین بیمار";
    Object.assign(specialistButton.style, { padding:"12px 14px", border:"1px solid #c89b58", borderRadius:"10px", background:"#182330", color:"#fff", font:"inherit", fontWeight:"700", cursor:"pointer" });
    specialistButton.addEventListener("click", () => {
      session.saveSession({ completed: true });
      const target = new URL("./clinician.html", window.location.href);
      target.searchParams.set("patientCode", session.getPlayerCode());
      window.location.href = target.href;
    });
    actions.append(specialistButton);
  }
  actions.append(close);
  card.append(heading, message, actions); overlay.appendChild(card); document.body.appendChild(overlay);
}

function finishGameWithoutTraining() {
  if (gameFinished) return;
  gameFinished = true; session.saveSession({ completed: true }); session.uploadCompletedSession(); clearRoomTransitionTimers(); interaction.currentTarget = null; interaction.finishLook();
  const titleEl = document.getElementById("pg-title"); const hintEl = document.getElementById("pg-hint"); const targetEl = document.getElementById("pg-target"); const interactButton = document.getElementById("pg-touch-interact");
  if (titleEl) titleEl.textContent = "YOL · پایان"; if (hintEl) hintEl.textContent = "سفر تمام شد."; if (targetEl) targetEl.style.display = "none"; if (interactButton) interactButton.style.display = "none"; audioManager.playPulse("dark");
  showCompletionNotice(false);
}

window.addEventListener("psychgame-training-room-complete", (event) => {
  const roomId = event.detail?.roomId; if (!roomId || trainingFinished) return;
  const completedRoomNumber = Number(String(roomId).replace("ROOM_", ""));
  const expectedRoomClass = { 15: "Room15", 16: "Room16", 17: "Room17", 18: "Room18", 19: "Room19", 20: "Room20" }[completedRoomNumber];
  if (!expectedRoomClass || activeRoom?.constructor?.name !== expectedRoomClass || !activeRoom.completed || interaction.room !== activeRoom || interaction.roomNumber !== completedRoomNumber) return;
  tracker.log("TRAINING_PHASE_ROOM_COMPLETED", { roomId, targetId: event.detail.targetId || null });
  if (completedRoomNumber >= 15 && completedRoomNumber <= 19) { scheduleRoomTransition(() => continueTraining(roomId), 500); return; }
  if (roomId === "ROOM_20" && event.detail.final) { trainingFinished = true; gameFinished = true; session.saveSession({ completed: true }); session.uploadCompletedSession(); clearRoomTransitionTimers(); interaction.currentTarget = null; interaction.finishLook(); const titleEl = document.getElementById("pg-title"); const hintEl = document.getElementById("pg-hint"); const targetEl = document.getElementById("pg-target"); const interactButton = document.getElementById("pg-touch-interact"); if (titleEl) titleEl.textContent = "YOL · پایان تمرین"; if (hintEl) hintEl.textContent = "مرحله تمرینی تمام شد."; if (targetEl) targetEl.style.display = "none"; if (interactButton) interactButton.style.display = "none"; audioManager.playPulse("dark"); showCompletionNotice(true); }
});

window.addEventListener("psychgame-game-complete",(event)=>{ if(event.detail?.roomId!=="ROOM_08" || gameFinished)return; if(interaction.roomNumber !== 8 || interaction.room !== activeRoom || !activeRoom.completed)return; const plan=loadTrainingPlan(); if(plan?.assignments?.length){ clearRoomTransitionTimers(); interaction.currentTarget=null; interaction.finishLook(); continueTraining("ROOM_08"); return; } interaction.currentTarget=null; interaction.finishLook(); scheduleRoomTransition(()=>startTreasureRoom(),900); });
window.addEventListener("psychgame-treasure-complete",()=>{ if(interaction.roomNumber!==9 || activeRoom?.getInteractableObjects==null || gameFinished)return; tracker.log("TREASURE_ROOM_COMPLETED",{roomId:"ROOM_09",reward:"18 jewels"}); finishGameWithoutTraining(); });
window.addEventListener("psychgame-audio-pulse",(event)=>{ audioManager.playPulse(event.detail?.type || "dark"); });
window.addEventListener("psychgame-room-complete",(event)=>{
  if (gameFinished) return;
  const d=event.detail||{};
  const expectedRooms = { ROOM_04:"Room04", ROOM_05:"Room05", ROOM_06:"Room06", ROOM_07:"Room07" };
  if (expectedRooms[d.roomId] && (interaction.roomNumber !== Number(d.roomId.replace("ROOM_","")) || interaction.room !== activeRoom || !activeRoom.completed)) return;
  audioManager.playPulse("dark");
  if(d.roomId==="ROOM_04"){
    behavioralHistory.hallBehavior=d.behavior||{};
    scheduleRoomTransition(()=>startRoom05?.({previousRoom:"ROOM_04",companion}));
  }
  if(d.roomId==="ROOM_05"){
    behavioralHistory.mirrorBehavior=d.behavior||{};
    scheduleRoomTransition(()=>startRoom06?.({previousRoom:"ROOM_05",companion}));
  }
  if(d.roomId==="ROOM_06"){
    behavioralHistory.recordingBehavior=d.behavior||{};
    scheduleRoomTransition(()=>startRoom07?.({previousRoom:"ROOM_06",companion}));
  }
  if(d.roomId==="ROOM_07"){
    behavioralHistory.trustBehavior=d.trustBehavior||{};
    scheduleRoomTransition(()=>startRoom08?.({previousRoom:"ROOM_07",companion}));
  }
});
