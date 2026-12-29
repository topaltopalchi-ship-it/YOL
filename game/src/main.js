import * as THREE from "three";
import { PlayerController } from "./player/PlayerController.js";
import { InteractionSystem } from "./interaction/InteractionSystem.js";
import { SessionManager } from "./session/SessionManager.js";
import { AudioManager } from "./audio/AudioManager.js";
import { PsychGameConfig } from "./config/PsychGameConfig.js";
import { AssessmentRoom } from "./rooms/AssessmentRoom.js";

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
const player = new PlayerController(camera);
const interaction = new InteractionSystem(camera, tracker, scene, mainLight);
let activeRoom = null;
let gameFinished = false;
let assessmentFinished = false;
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

session.setConsent(false);

function beginAssessmentAfterConsent() {
  if (activeRoom || gameFinished) return;
  startAssessmentRoom(1, null);
  if (session.hasConsent()) tracker.log("GAME_START", { playerCode: session.getPlayerCode() });
}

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
targetPrompt.textContent = "برای تعامل، به یک شیء نگاه کنید";
targetPrompt.style.display = "none";
hud.append(crosshair, hint, title, targetPrompt);
Object.assign(hud.style, { position:"fixed", inset:"0", pointerEvents:"none", zIndex:"5000", direction:"rtl", fontFamily:"Tahoma,Arial,sans-serif", color:"#eee" });
document.body.appendChild(hud);

const style = document.createElement("style");
style.textContent = "#pg-crosshair{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:20px;color:rgba(255,255,255,.65);text-shadow:0 1px 5px #000}#pg-hint{position:absolute;bottom:22px;left:50%;transform:translateX(-50%);padding:9px 16px;border:1px solid rgba(255,255,255,.14);border-radius:20px;background:rgba(5,7,10,.58);backdrop-filter:blur(8px);font-size:13px;color:rgba(255,255,255,.78)}#pg-title{position:absolute;top:18px;right:20px;padding:8px 12px;border-right:2px solid #a74b3c;background:rgba(5,7,10,.42);font-size:14px;color:rgba(255,255,255,.8)}#pg-target{position:absolute;left:50%;top:54%;transform:translateX(-50%);padding:8px 14px;border-radius:18px;background:rgba(5,7,10,.78);border:1px solid rgba(255,255,255,.2);font-size:13px;color:#fff;white-space:nowrap}@media(max-width:700px){#pg-hint{font-size:10px;bottom:9px;max-width:76%;text-align:center;opacity:.72;padding:7px 12px}#pg-title{font-size:11px;top:9px;right:9px;padding:6px 9px;opacity:.82}#pg-target{top:55%;font-size:11px;padding:7px 11px;max-width:72vw;overflow:hidden;text-overflow:ellipsis;opacity:.9}#pg-crosshair{font-size:17px;opacity:.7}}";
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
        این بازی برخی رویدادهای مربوط به نحوه بازی و انتخاب‌های شما را برای بررسی تخصصی ثبت می‌کند. داده‌ها ابتدا در همین دستگاه ذخیره می‌شوند؛ اگر ارسال اینترنتی در نسخه‌ای که استفاده می‌کنید فعال باشد، ممکن است به سرور مشخص‌شده برای بررسی متخصص منتقل شوند. این داده‌ها به‌تنهایی نتیجه روان‌شناختی یا تشخیص پزشکی نیستند. با انتخاب «موافقم»، ثبت این رویدادها را می‌پذیرید.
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
    beginAssessmentAfterConsent();
    window.dispatchEvent(new CustomEvent("psychgame-consent-changed", { detail: { accepted } }));
  };
  overlay.querySelector("#pg-consent-accept")?.addEventListener("click", () => close(true));
  overlay.querySelector("#pg-consent-decline")?.addEventListener("click", () => close(false));
}

showConsentGate();
if (!PsychGameConfig.dataCollectionEnabled) beginAssessmentAfterConsent();

const targetLabels = {
  ASSESSMENT_OPTION_A: "گزینه سمت چپ — انتخاب کن",
  ASSESSMENT_OPTION_B: "گزینه میانی — انتخاب کن",
  ASSESSMENT_OPTION_C: "گزینه سمت راست — انتخاب کن",
  ASSESSMENT_OPTION_UNKNOWN: "نامشخص — انتخاب کن",
  ASSESSMENT_CONTINUE: "ادامه به بخش بعد",
  ASSESSMENT_RECHECK: "بازبینی اطلاعات"
};
const targetNames = {
  ASSESSMENT_OPTION_A: "گزینه چپ",
  ASSESSMENT_OPTION_B: "گزینه وسط",
  ASSESSMENT_OPTION_C: "گزینه راست",
  ASSESSMENT_OPTION_UNKNOWN: "نامشخص",
  ASSESSMENT_CONTINUE: "ادامه",
  ASSESSMENT_RECHECK: "بازبینی"
};

window.addEventListener("psychgame-target", (event) => {
  if (gameFinished) return;
  const objectId = event.detail?.objectId;
  const memoryNames = activeRoom?.roomNumber === 3 ? { ASSESSMENT_OPTION_A: "کره آبی", ASSESSMENT_OPTION_B: "کره نارنجی", ASSESSMENT_OPTION_C: "کره سبز" } : {};
  const socialNames = activeRoom?.roomNumber === 7 ? { ASSESSMENT_OPTION_A: "درخواست توضیح", ASSESSMENT_OPTION_B: "برداشت خنثی", ASSESSMENT_OPTION_C: "حدس درباره نیت" } : {};
  const selfReportNames = activeRoom?.roomNumber === 8
    ? (activeRoom.trialIndex === 2
      ? { ASSESSMENT_OPTION_A: "خیلی ضعیف", ASSESSMENT_OPTION_B: "ضعیف", ASSESSMENT_OPTION_C: "خوب", ASSESSMENT_OPTION_UNKNOWN: "خیلی خوب" }
      : { ASSESSMENT_OPTION_A: "کم", ASSESSMENT_OPTION_B: "متوسط", ASSESSMENT_OPTION_C: "زیاد", ASSESSMENT_OPTION_UNKNOWN: "خیلی زیاد" })
    : {};
  const attentionNames = activeRoom?.roomNumber === 9 ? { ASSESSMENT_OPTION_A: "آبی", ASSESSMENT_OPTION_B: "نارنجی", ASSESSMENT_OPTION_C: "سبز" } : {};
  const consistencyNames = activeRoom?.roomNumber === 10 ? { ASSESSMENT_OPTION_A: "نشان آبی", ASSESSMENT_OPTION_B: "نشان نارنجی", ASSESSMENT_OPTION_C: "نشان سبز" } : {};
  const radarNames = activeRoom?.roomNumber === 1 ? { ASSESSMENT_OPTION_A: "نشانگر آبی", ASSESSMENT_OPTION_B: "نشانگر نارنجی", ASSESSMENT_OPTION_C: "نشانگر سبز" } : {};
  const flankerNames = activeRoom?.roomNumber === 11 ? { ASSESSMENT_OPTION_A: "پیکان چپ", ASSESSMENT_OPTION_B: "پیکان بالا", ASSESSMENT_OPTION_C: "پیکان راست" } : {};
  const confidenceNames = activeRoom?.roomNumber === 12 ? (activeRoom.uncertaintyPhase === "confidence" ? { ASSESSMENT_OPTION_A: "اطمینان کم", ASSESSMENT_OPTION_B: "اطمینان متوسط", ASSESSMENT_OPTION_C: "اطمینان زیاد" } : { ASSESSMENT_OPTION_A: "گزینه چپ", ASSESSMENT_OPTION_B: "گزینه وسط", ASSESSMENT_OPTION_C: "گزینه راست", ASSESSMENT_OPTION_UNKNOWN: "اطلاعات ناکافی" }) : {};
  const contingencyNames = activeRoom?.roomNumber === 13 ? { ASSESSMENT_OPTION_A: "جایگاه آبی", ASSESSMENT_OPTION_B: "جایگاه نارنجی", ASSESSMENT_OPTION_C: "جایگاه سبز" } : {};
  const reactionNames = activeRoom?.roomNumber === 14 ? { ASSESSMENT_OPTION_A: "پاسخ آبی", ASSESSMENT_OPTION_B: "پاسخ وسط", ASSESSMENT_OPTION_C: "پاسخ سبز" } : {};
  const goNoGoNames = activeRoom?.roomNumber === 15 ? { ASSESSMENT_OPTION_B: "دکمه مرکزی — پاسخ به چراغ سبز" } : {};
  const routePreferenceNames = activeRoom?.roomNumber === 16 ? { ASSESSMENT_OPTION_A: "مسیر اول", ASSESSMENT_OPTION_B: "مسیر دوم", ASSESSMENT_OPTION_C: "مسیر سوم" } : {};
  const delayChoiceNames = activeRoom?.roomNumber === 17 ? { ASSESSMENT_OPTION_A: "پاداش کمتر و فوری", ASSESSMENT_OPTION_B: "پاداش متوسط با انتظار کوتاه", ASSESSMENT_OPTION_C: "پاداش بیشتر با انتظار طولانی" } : {};
  const dividedAttentionNames = activeRoom?.roomNumber === 18 ? (activeRoom.secondaryPhase === 1 ? { ASSESSMENT_OPTION_A: "یک چشمک", ASSESSMENT_OPTION_B: "دو چشمک", ASSESSMENT_OPTION_C: "سه چشمک" } : { ASSESSMENT_OPTION_A: "آبی", ASSESSMENT_OPTION_B: "نارنجی", ASSESSMENT_OPTION_C: "سبز" }) : {};
  const ruleSwitchNames = activeRoom?.roomNumber === 19 ? { ASSESSMENT_OPTION_A: "گزینه آبی", ASSESSMENT_OPTION_B: "گزینه نارنجی", ASSESSMENT_OPTION_C: "گزینه سبز" } : {};
  const integratedNames = activeRoom?.roomNumber === 20 ? { ASSESSMENT_OPTION_A: "ناحیه اول", ASSESSMENT_OPTION_B: "ناحیه دوم", ASSESSMENT_OPTION_C: "ناحیه سوم" } : {};
  const evidenceMatch = objectId?.match(/^ASSESSMENT_EVIDENCE_CARD_(\\d+)$/);
  const clueMatch = objectId?.match(/^ASSESSMENT_AMBIGUITY_CLUE_(\\d+)$/);
  const customIndexedName = evidenceMatch ? "کارت اطلاعات " + (Number(evidenceMatch[1]) + 1) : clueMatch ? "نشانه " + (Number(clueMatch[1]) + 1) : null;
  const customOptionName = memoryNames[objectId] || socialNames[objectId] || selfReportNames[objectId] || attentionNames[objectId] || consistencyNames[objectId] || radarNames[objectId] || flankerNames[objectId] || confidenceNames[objectId] || contingencyNames[objectId] || reactionNames[objectId] || goNoGoNames[objectId] || routePreferenceNames[objectId] || delayChoiceNames[objectId] || dividedAttentionNames[objectId] || ruleSwitchNames[objectId] || integratedNames[objectId];
  const label = customOptionName ? customOptionName + " — انتخاب کن" : targetLabels[objectId] || (customIndexedName ? customIndexedName + " — بررسی کن" : objectId?.startsWith("ASSESSMENT_SEARCH_ITEM_") ? "شکل دیداری — انتخاب کن" : objectId?.startsWith("ASSESSMENT_ROUTE_NODE_") ? "خانه مسیر — انتخاب کن" : null);
  targetPrompt.textContent = label || "برای تعامل، به یک گزینه نگاه کنید";
  targetPrompt.style.display = label ? "block" : "none";
  const interactButton = document.getElementById("pg-touch-interact");
  if (interactButton) {
    const customName = customOptionName || customIndexedName || (objectId?.startsWith("ASSESSMENT_SEARCH_ITEM_") ? "شکل دیداری" : objectId?.startsWith("ASSESSMENT_ROUTE_NODE_") ? "خانه مسیر" : "گزینه");
    const canInteract = Boolean(objectId);
    interactButton.disabled = !canInteract;
    interactButton.textContent = canInteract
      ? ("انتخاب: " + (customOptionName || targetNames[objectId] || customName))
      : "ابتدا یک گزینه را نشانه بگیرید";
    interactButton.setAttribute("aria-label", interactButton.textContent);
    interactButton.style.opacity = canInteract ? "1" : ".55";
    interactButton.style.cursor = canInteract ? "pointer" : "not-allowed";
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

window.psychGame = {
  unlockAudio: () => {
    audioUnlocked = false;
    unlockGameAudio();
  },
  interact: () => interaction.interact(),
  interactAt: (x, y) => interaction.interactAt(x, y),
  getPlayerCode: () => session.getPlayerCode(),
  ...(browserSmoke ? {
    getObjectScreenPosition: (objectId) => {
      const target = interaction.interactables.find((object) => object?.userData?.objectId === objectId)
        || scene.getObjectByName(objectId);
      if (!target) return null;
      const point = new THREE.Vector3();
      target.getWorldPosition(point);
      point.project(camera);
      if (point.z < -1 || point.z > 1) return null;
      return {
        x: Math.round((point.x + 1) * window.innerWidth / 2),
        y: Math.round((1 - point.y) * window.innerHeight / 2)
      };
    },
    interactObject: (objectId) => {
      const target = interaction.interactables.find((object) => object?.userData?.objectId === objectId);
      if (!target) return false;
      interaction.currentTarget = target;
      interaction.interact({ source: "BROWSER_SMOKE" });
      return true;
    },
    getAssessmentState: () => activeRoom instanceof AssessmentRoom ? {
      roomNumber: activeRoom.roomNumber,
      trialIndex: activeRoom.trialIndex,
      trialCount: activeRoom.trialCount,
      expectedOption: activeRoom.expectedOption,
      uncertaintyPhase: activeRoom.uncertaintyPhase,
      noGo: activeRoom.noGo,
      stimulusVisible: activeRoom.stimulusVisible,
      memoryPhase: activeRoom.memoryPhase,
      memorySequence: [...(activeRoom.memorySequence || [])],
      memoryResponseIndex: activeRoom.memoryResponseIndex,
      searchTargetIndex: activeRoom.searchTargetIndex,
      routeSolution: activeRoom.routeSolution?.map(([row, column]) => [row, column]) || [],
      secondaryPhase: activeRoom.secondaryPhase,
      dividedAttentionPhase: activeRoom.dividedAttentionPhase,
      secondaryFlashSequenceDone: activeRoom.secondaryFlashSequenceDone,
      secondaryFlashesShown: activeRoom.secondaryFlashesShown,
      secondaryExpectedCount: activeRoom.secondaryExpectedCount,
      completed: activeRoom.completed,
      responseTypes: activeRoom.responses.map(response => ({ trialIndex: response.trialIndex, responseType: response.responseType }))
    } : null
  } : {})
};

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  if (!gameFinished) {
    player.update(delta);
    activeRoom?.update?.(delta, player);
  }
  interaction.update();
  renderer.render(scene, camera);
}
animate();
window.addEventListener("resize", () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });

function startAssessmentRoom(roomNumber, previousRoom = null) {
  if (gameFinished || assessmentFinished || roomNumber < 1 || roomNumber > 20) return false;
  clearRoomGeometry();
  interaction.clearTargets?.();
  activeRoom = new AssessmentRoom(scene, tracker, roomNumber);
  activeRoom.start({ previousRoom });
  interaction.setRoom(activeRoom, roomNumber);
  audioManager.setRoom(roomNumber);
  camera.position.set(0, 1.7, 3.5);
  camera.fov = roomNumber === 1 ? 84 : 70;
  camera.updateProjectionMatrix();
  player.rotation.set(0, 0, 0);
  camera.rotation.copy(player.rotation);
  player.setBounds({ minX: -5.2, maxX: 5.2, minZ: -5.2, maxZ: 5.2 });
  mainLight.intensity = 44;
  document.getElementById("pg-title").textContent = `YOL · Assessment ${String(roomNumber).padStart(2, "0")} — ${activeRoom.spec.title}`;
  return true;
}

function showCompletionNotice() {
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
  heading.textContent = "ارزیابی به پایان رسید";
  const message = document.createElement("p");
  Object.assign(message.style, { fontSize:"14px", lineHeight:"2", color:"#cbd5df" });
  message.textContent = accepted ? "گزارش و تحلیل به بازیکن نمایش داده نمی‌شود. یک نسخه محلی از اطلاعات ثبت‌شده نگهداری می‌شود؛ ارسال به سرور فقط در صورت فعال بودن تنظیمات ارسال اینترنتی انجام می‌شود." : "ثبت رفتار پذیرفته نشد؛ بنابراین گزارشی از رفتار بازی ذخیره نشده است.";
  const actions = document.createElement("div");
  Object.assign(actions.style, { display:"flex", flexDirection:"column", gap:"10px", marginTop:"16px" });
  const close = document.createElement("button");
  close.type = "button"; close.textContent = "متوجه شدم";
  Object.assign(close.style, { padding:"11px 22px", border:"1px solid #526071", borderRadius:"10px", background:"#182330", color:"#fff", font:"inherit", cursor:"pointer" });
  close.addEventListener("click", () => overlay.remove());
  if (accepted && import.meta.env.VITE_YOL_EDITION !== "public") {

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

function finishAssessment() {
  if (gameFinished) return;
  gameFinished = true; session.saveSession({ completed: true }); session.uploadCompletedSession(); clearRoomTransitionTimers(); interaction.currentTarget = null; interaction.finishLook();
  const titleEl = document.getElementById("pg-title"); const hintEl = document.getElementById("pg-hint"); const targetEl = document.getElementById("pg-target"); const interactButton = document.getElementById("pg-touch-interact");
  if (titleEl) titleEl.textContent = "YOL · پایان"; if (hintEl) hintEl.textContent = "ارزیابی ۲۰ بخشی به پایان رسید."; if (targetEl) targetEl.style.display = "none"; if (interactButton) interactButton.style.display = "none"; audioManager.playPulse("dark");
  showCompletionNotice();
}

window.addEventListener("psychgame-assessment-room-complete", (event) => {
  const roomNumber = Number(String(event.detail?.roomId || "").replace("ROOM_", ""));
  if (roomNumber < 1 || roomNumber > 20 || interaction.roomNumber !== roomNumber ||
      interaction.room !== activeRoom || !activeRoom?.completed) return;
  if (roomNumber < 20) {
    scheduleRoomTransition(() => startAssessmentRoom(roomNumber + 1, event.detail.roomId), 500);
    return;
  }
  assessmentFinished = true;
  finishAssessment();
});

window.addEventListener("psychgame-audio-pulse",(event)=>{ audioManager.playPulse(event.detail?.type || "dark"); });
