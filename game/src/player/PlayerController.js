import * as THREE from "three";

export class PlayerController {
  constructor(camera) {
    this.camera = camera; this.speed = 3.1; this.lookSpeed = 0.002;
    this.keys = { forward:false, backward:false, left:false, right:false };
    this.touchMove = { x:0, y:0 }; this.rotation = new THREE.Euler(0,0,0,"YXZ");
    this.direction = new THREE.Vector3(); this.bounds = { minX:-4.2, maxX:4.2, minZ:-4.2, maxZ:4.2 };
    this.setupKeyboard(); this.setupMouse(); this.setupTouch();
  }
  setupKeyboard() {
    window.addEventListener("keydown", e => {
      if(e.code==="KeyW"||e.code==="ArrowUp") this.keys.forward=true;
      if(e.code==="KeyS"||e.code==="ArrowDown") this.keys.backward=true;
      if(e.code==="KeyA"||e.code==="ArrowLeft") this.keys.left=true;
      if(e.code==="KeyD"||e.code==="ArrowRight") this.keys.right=true;
    });
    window.addEventListener("keyup", e => {
      if(e.code==="KeyW"||e.code==="ArrowUp") this.keys.forward=false;
      if(e.code==="KeyS"||e.code==="ArrowDown") this.keys.backward=false;
      if(e.code==="KeyA"||e.code==="ArrowLeft") this.keys.left=false;
      if(e.code==="KeyD"||e.code==="ArrowRight") this.keys.right=false;
    });
  }
  setupMouse() {
    const browserSmoke = new URLSearchParams(window.location.search).has("browserSmoke");
    if (browserSmoke) return;
    window.addEventListener("click", (event) => {
      if (!window.matchMedia("(pointer:fine)").matches) return;
      // Ignore the title/start overlay and all UI controls.
      if (event.target?.closest?.("button, a, input, textarea, select, #pg-entry")) return;

      const canvas = document.querySelector("#game canvas");
      const clickedScene = event.target === canvas || canvas?.contains?.(event.target);
      if (clickedScene) {
        // Raycast the exact click first.
        const handled = window.psychGame?.interactAt?.(event.clientX, event.clientY);
        if (handled) return;

        // Fallback: when the player has a highlighted target under the
        // crosshair, a scene click should activate that target too. This
        // avoids dead clicks caused by tiny props / imperfect raycasts.
        const target = document.getElementById("pg-target");
        if (target && target.style.display !== "none" && window.psychGame?.interact) {
          window.psychGame.interact();
          return;
        }
      }

      try {
        const request = document.body.requestPointerLock?.();
        request?.catch?.(() => {});
      } catch (_) {
        // Pointer lock is optional; browsers may reject it.
      }
    });
    document.addEventListener("mousemove", e => { if(document.pointerLockElement !== document.body) return; this.look(e.movementX,e.movementY); });
  }
  setupTouch() {
    const pad=document.createElement("div"); pad.id="pg-joystick"; pad.innerHTML='<span class="pg-dir pg-up">▲</span><span class="pg-dir pg-right">▶</span><span class="pg-dir pg-down">▼</span><span class="pg-dir pg-left">◀</span><div id="pg-stick"></div>';
    Object.assign(pad.style,{position:"fixed",left:"20px",bottom:"20px",width:"120px",height:"120px",borderRadius:"28px",background:"linear-gradient(145deg,rgba(40,35,37,.97),rgba(10,12,17,.98))",border:"1px solid rgba(194,119,91,.82)",zIndex:"9000",touchAction:"none",display:"none",boxSizing:"border-box",backdropFilter:"blur(10px)",boxShadow:"0 10px 30px rgba(0,0,0,.52), inset 0 0 0 4px rgba(255,255,255,.035), inset 0 0 18px rgba(173,77,55,.16)"});
    const directionStyle=document.createElement("style"); directionStyle.textContent="#pg-joystick .pg-dir{position:absolute;color:rgba(229,185,160,.58);font:10px system-ui,sans-serif;pointer-events:none}#pg-joystick .pg-up{left:54px;top:9px}#pg-joystick .pg-right{right:9px;top:54px}#pg-joystick .pg-down{left:54px;bottom:8px}#pg-joystick .pg-left{left:9px;top:54px}"; document.head.appendChild(directionStyle);
    const stick=pad.querySelector("#pg-stick"); Object.assign(stick.style,{position:"absolute",left:"41px",top:"41px",width:"36px",height:"36px",borderRadius:"11px",transform:"rotate(45deg)",background:"linear-gradient(145deg,#f1c6a6 0%,#bd7357 48%,#733b32 100%)",border:"1px solid rgba(255,229,210,.88)",boxShadow:"0 4px 12px rgba(0,0,0,.48), 0 0 13px rgba(180,91,65,.3), inset 0 1px 3px rgba(255,255,255,.45)",transition:"box-shadow .12s ease"});
    document.body.appendChild(pad); let active=false;
    const move=e=>{if(!active)return;const r=pad.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy,len=Math.hypot(dx,dy),max=40;if(len>max){dx=dx/len*max;dy=dy/len*max;}stick.style.transform=`translate(${dx}px,${dy}px) rotate(45deg)`;this.touchMove.x=(dx/max)*.51;this.touchMove.y=(dy/max)*.51;};
    const end=()=>{active=false;this.touchMove.x=0;this.touchMove.y=0;stick.style.transform="rotate(45deg) translate(0,0)";stick.style.boxShadow="0 3px 12px rgba(0,0,0,.38), 0 0 16px rgba(57,169,232,.42), inset 0 1px 3px rgba(255,255,255,.6)";};
    pad.addEventListener("pointerdown",e=>{active=true;pad.setPointerCapture(e.pointerId);move(e);}); pad.addEventListener("pointermove",move); pad.addEventListener("pointerup",end); pad.addEventListener("pointercancel",end);
    const look=document.createElement("div"); look.id="pg-touch-look"; Object.assign(look.style,{position:"fixed",right:"0",top:"0",width:"100%",height:"100%",zIndex:"6500",touchAction:"none",display:"none"}); document.body.appendChild(look);
    let lastX=0,lastY=0,startX=0,startY=0,lookActive=false,moved=false;
    look.addEventListener("pointerdown",e=>{lookActive=true;moved=false;startX=lastX=e.clientX;startY=lastY=e.clientY;look.setPointerCapture(e.pointerId);e.preventDefault();},{passive:false});
    look.addEventListener("pointermove",e=>{if(!lookActive)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;if(Math.hypot(e.clientX-startX,e.clientY-startY)>10)moved=true;this.look(dx,dy);lastX=e.clientX;lastY=e.clientY;e.preventDefault();},{passive:false});
    const lookEnd=e=>{if(!lookActive)return;lookActive=false;if(!moved&&window.psychGame?.interactAt)window.psychGame.interactAt(e.clientX,e.clientY);};
    look.addEventListener("pointerup",lookEnd); look.addEventListener("pointercancel",()=>{lookActive=false;});
    const interact=document.createElement("button"); interact.id="pg-touch-interact"; interact.type="button"; interact.textContent="ابتدا یک گزینه را نشانه بگیرید"; interact.disabled=true; interact.setAttribute("aria-label",interact.textContent);
    Object.assign(interact.style,{position:"fixed",right:"max(22px, env(safe-area-inset-right, 0px))",bottom:"calc(22px + env(safe-area-inset-bottom, 0px))",minWidth:"108px",minHeight:"58px",maxWidth:"min(52vw, 220px)",padding:"10px 14px",borderRadius:"18px",border:"2px solid rgba(255,255,255,.35)",background:"rgba(120,30,25,.96)",color:"#fff",fontSize:"15px",fontWeight:"700",lineHeight:"1.45",zIndex:"10000",display:"none",boxShadow:"0 6px 22px rgba(0,0,0,.45)",touchAction:"manipulation",backdropFilter:"blur(6px)",userSelect:"none",WebkitTapHighlightColor:"transparent",whiteSpace:"normal"});
    interact.style.opacity=".55"; interact.style.cursor="not-allowed";
    interact.addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();window.psychGame?.interact?.();},{passive:false}); interact.addEventListener("touchend",e=>{e.preventDefault();e.stopPropagation();},{passive:false}); document.body.appendChild(interact);
    const syncTouchUI=()=>{const touch=window.matchMedia("(pointer:coarse)").matches||navigator.maxTouchPoints>0;pad.style.display=touch?"block":"none";look.style.display=touch?"block":"none";interact.style.display=touch?"block":"none";};
    syncTouchUI(); window.addEventListener("resize",syncTouchUI);
  }
  setBounds(bounds={}) {
    this.bounds={minX:Number.isFinite(bounds.minX)?bounds.minX:-4.2,maxX:Number.isFinite(bounds.maxX)?bounds.maxX:4.2,minZ:Number.isFinite(bounds.minZ)?bounds.minZ:-4.2,maxZ:Number.isFinite(bounds.maxZ)?bounds.maxZ:4.2};
    this.camera.position.x=THREE.MathUtils.clamp(this.camera.position.x,this.bounds.minX,this.bounds.maxX); this.camera.position.z=THREE.MathUtils.clamp(this.camera.position.z,this.bounds.minZ,this.bounds.maxZ);
  }
  look(dx,dy){this.rotation.y-=dx*this.lookSpeed;this.rotation.x-=dy*this.lookSpeed;const max=THREE.MathUtils.degToRad(75);this.rotation.x=Math.max(-max,Math.min(max,this.rotation.x));this.camera.rotation.copy(this.rotation);}
  update(delta) {
    this.direction.set(0,0,0); const keyboardX=(this.keys.right?1:0)-(this.keys.left?1:0); const keyboardZ=(this.keys.backward?1:0)-(this.keys.forward?1:0); const hasKeyboard=keyboardX!==0||keyboardZ!==0;
    this.direction.x=keyboardX+this.touchMove.x; this.direction.z=keyboardZ+this.touchMove.y; const length=this.direction.length(); if(length===0)return;
    if(hasKeyboard)this.direction.normalize(); else this.direction.multiplyScalar(Math.min(length,1)/length);
    const movement=this.direction.clone().applyEuler(new THREE.Euler(0,this.camera.rotation.y,0)); this.camera.position.add(movement.multiplyScalar(this.speed*delta));
    this.camera.position.x=THREE.MathUtils.clamp(this.camera.position.x,this.bounds.minX,this.bounds.maxX); this.camera.position.z=THREE.MathUtils.clamp(this.camera.position.z,this.bounds.minZ,this.bounds.maxZ); this.camera.position.y=1.7;
  }
}