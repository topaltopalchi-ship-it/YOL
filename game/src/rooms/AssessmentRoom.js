import * as THREE from "three";
import { BehavioralAssessmentConfig } from "../config/BehavioralAssessmentConfig.js";

/** Interactive, non-diagnostic task room shared by assessment scenarios 09–20. */
export class AssessmentRoom {
  constructor(scene, tracker, roomNumber, companion = null) {
    this.scene=scene; this.tracker=tracker; this.roomNumber=Number(roomNumber);
    this.roomId=`ROOM_${String(this.roomNumber).padStart(2,"0")}`;
    this.assessmentRoomId=`ASSESSMENT_${String(this.roomNumber).padStart(2,"0")}`;
    this.scenario=BehavioralAssessmentConfig.assessmentRooms.find(x=>x.id===this.assessmentRoomId);
    this.companion=companion; this.objects={}; this.completed=false;
    this.isBehavioralAssessment=true; this.startedAt=0; this.firstChoiceAt=null;
    this.choice=null; this.choiceSwitches=0; this.evidenceInspected=false;
  }
  start(context={}) {
    if(!this.scenario) throw new Error(`Unknown assessment room: ${this.assessmentRoomId}`);
    this.startedAt=performance.now(); this.createRoom();
    this.tracker.log("ROOM_ENTER",{roomId:this.roomId,assessmentRoomId:this.assessmentRoomId,roomName:this.scenario.title,previousRoom:context.previousRoom||null});
    this.tracker.log("ASSESSMENT_SCENARIO_PRESENTED",{roomId:this.roomId,assessmentRoomId:this.assessmentRoomId,prompt:this.scenario.prompt});
    this.companion?.say?.(this.scenario.prompt,0,"calm");
    const hint=globalThis.document?.getElementById?.("pg-hint");
    if(hint){hint.textContent=this.scenario.prompt+" — Review the clue and choose an option.";hint.style.display="block";}
  }
  material(color,roughness=.72){return new THREE.MeshStandardMaterial({color,roughness,metalness:.08});}
  add(id,object){object.userData.objectId=id;this.objects[id]=object;this.scene.add(object);return object;}
  createRoom(){
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(18,16),this.material(0x151b23,.92));floor.rotation.x=-Math.PI/2;this.scene.add(floor);
    const wallMat=this.material(0x0b1119,.9);
    for(const [x,y,z,w,h,d] of [[0,2,-7,18,4,.3],[0,2,7,18,4,.3],[-9,2,0,.3,4,14],[9,2,0,.3,4,14]]){const wall=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),wallMat);wall.position.set(x,y,z);this.scene.add(wall);}
    const evidence=new THREE.Mesh(new THREE.BoxGeometry(2.1,1.45,.18),this.material(0x9b835b,.48));evidence.position.set(0,1.15,-2.25);this.add("ASSESSMENT_EVIDENCE",evidence);
    this.scenario.choices.forEach((label,index)=>{const id=`ASSESSMENT_CHOICE_${String.fromCharCode(65+index)}`;const card=new THREE.Mesh(new THREE.BoxGeometry(1.85,2,.2),this.material([0x496078,0x5a526f,0x526b62][index],.58));card.position.set(-3.1+index*3.1,1.2,.45);this.add(id,card);});
    const exit=new THREE.Mesh(new THREE.BoxGeometry(2.6,2.8,.32),this.material(0x392b2c,.7));exit.position.set(0,1.5,6.7);this.add("ASSESSMENT_EXIT",exit);
    const light=new THREE.PointLight(0xb4c8e8,2.2,16);light.position.set(0,3.4,0);this.scene.add(light);this.objects.ASSESSMENT_LIGHT=light;
  }
  choose(id,reactionTimeMs=null){
    if(this.completed)return;
    if(id==="ASSESSMENT_EVIDENCE"){this.evidenceInspected=true;this.tracker.log("ASSESSMENT_EVIDENCE_INSPECTED",{roomId:this.roomId,assessmentRoomId:this.assessmentRoomId});this.companion?.say?.(this.scenario.evidencePrompt,0,"calm");
      const hint=globalThis.document?.getElementById?.("pg-hint");
      if(hint)hint.textContent=this.scenario.evidencePrompt+" — You can now make your decision.";
      return;}
    if(!/^ASSESSMENT_CHOICE_[ABC]$/.test(id))return;
    if(this.choice&&this.choice!==id)this.choiceSwitches++;
    if(!this.firstChoiceAt)this.firstChoiceAt=performance.now();
    this.choice=id;
    this.tracker.log("ASSESSMENT_CHOICE_SELECTED",{roomId:this.roomId,assessmentRoomId:this.assessmentRoomId,choice:id,choiceIndex:id.slice(-1),choiceSwitches:this.choiceSwitches,reactionTimeMs:Number.isFinite(reactionTimeMs)?reactionTimeMs:null});
    this.companion?.say?.("Your choice has been recorded. Exit the room when you are ready.",0,"calm");
    const hint=globalThis.document?.getElementById?.("pg-hint");
    if(hint)hint.textContent="Your choice is recorded. Select the exit to complete this room.";
  }
  finish(){
    if(this.completed||!this.choice)return false;
    this.completed=true;
    const durationMs=Math.max(0,Math.round(performance.now()-this.startedAt));
    // A procedural completion indicator only; it does not rate the chosen option.
    const taskCompletionScore=this.evidenceInspected?100:70;
    this.tracker.log(this.scenario.eventType,{roomId:this.roomId,assessmentRoomId:this.assessmentRoomId,assessmentScore:taskCompletionScore,scoreMeaning:"TASK_COMPLETION_ONLY",choice:this.choice,choiceIndex:this.choice.slice(-1),choiceSwitches:this.choiceSwitches,evidenceInspected:this.evidenceInspected,decisionLatencyMs:this.firstChoiceAt?Math.max(0,Math.round(this.firstChoiceAt-this.startedAt)):null,durationMs,observation:this.evidenceInspected?"Clue reviewed and decision recorded.":"Decision recorded; the optional clue was not reviewed."});
    this.tracker.log("ROOM_COMPLETED",{roomId:this.roomId,assessmentRoomId:this.assessmentRoomId,durationMs});
    window.dispatchEvent(new CustomEvent("psychgame-assessment-room-complete",{detail:{roomId:this.roomId,assessmentRoomId:this.assessmentRoomId}}));
    return true;
  }
  getInteractableObjects(){return Object.values(this.objects).filter(o=>o?.userData?.objectId);}
  destroy(){this.objects={};}
}
