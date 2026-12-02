"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Activity, ArrowDownRight, ArrowLeft, ArrowRight, AudioLines, Bell, BookOpen,
  Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, CircleHelp,
  ClipboardCheck, Clock3, Download, FileAudio, FileCheck2, FileImage, FileText,
  Filter, FolderOpen, Headphones, ImagePlus, LayoutDashboard, LockKeyhole,
  Mic, MoreHorizontal, PanelLeft, Pause, Play, Plus, Search, Settings, Shield,
  ShieldCheck, SlidersHorizontal, Sparkles, Square, Stethoscope, Upload,
  UserRound, Users, Volume2, X, ZoomIn, ZoomOut, RotateCcw, ScanLine, Eye,
  MessageSquareText, ChevronUp, ExternalLink
} from "lucide-react";

type Section = "overview" | "patients" | "encounter" | "imaging" | "notes" | "patient-view" | "patient-brief" | "dataset" | "practice";
type FindingStatus = "Needs review" | "Confirmed by provider" | "Dismissed";
type Finding = {id:string; tooth:number; surface:string; title:string; description:string; confidence:number; status:FindingStatus; source:"Demo model"|"Connected model"; x:number; y:number; w:number; h:number; imageArea?:number};
type Patient = {id:string; name:string; age:number; lastVisit:string; nextStep:string; initials:string};

const seedPatients:Patient[]=[
 {id:"PT-1042",name:"Taylor Reed",age:42,lastVisit:"Today, 9:15 AM",nextStep:"Radiograph review",initials:"TR"},
 {id:"PT-1038",name:"Jordan Brooks",age:36,lastVisit:"Yesterday",nextStep:"Clinical note review",initials:"JB"},
 {id:"PT-1029",name:"Avery Parker",age:51,lastVisit:"Nov 28, 2026",nextStep:"Follow-up",initials:"AP"}
];
const seedTranscript=[
 {speaker:"PROVIDER",time:"00:00:18",text:"What brings you in today? Have you noticed anything different since your last visit?"},
 {speaker:"PATIENT",time:"00:00:34",text:"I've had some sensitivity on the lower left when I drink something cold. It comes and goes."},
 {speaker:"PROVIDER",time:"00:00:51",text:"Let's take a look at the lower left molars. I want to review the bitewing and examine the area."},
 {speaker:"PROVIDER",time:"00:01:14",text:"I'm looking closely at the distal surface of number nineteen. We'll correlate the image with the clinical examination."},
 {speaker:"PATIENT",time:"00:01:32",text:"That makes sense. I haven't had any sharp pain, mostly just the cold sensitivity."},
 {speaker:"PROVIDER",time:"00:01:49",text:"I'll document the sensitivity and the imaging observation, then we'll discuss what we find before deciding on next steps."}
];

export default function WorkspacePage(){
 const [section,setSection]=useState<Section>("overview");
 const [patients,setPatients]=useState<Patient[]>(seedPatients);
 const [activePatient,setActivePatient]=useState("PT-1042");
 const [patientSearch,setPatientSearch]=useState("");
 const [imageUrl,setImageUrl]=useState("");
 const [imageName,setImageName]=useState("BW_1042_2026-12-03.svg");
 const [isSampleImage,setIsSampleImage]=useState(true);
 const [uploadedImages,setUploadedImages]=useState<{id:string;name:string;url:string;size:number}[]>([]);
 const [findings,setFindings]=useState<Finding[]>([]);
 const [selectedTooth,setSelectedTooth]=useState(19);
 const [selectedSurface,setSelectedSurface]=useState("Distal");
 const [overlayVisible,setOverlayVisible]=useState(true);
 const [brightness,setBrightness]=useState(100);
 const [contrast,setContrast]=useState(100);
 const [zoom,setZoom]=useState(100);
 const [transcriptReady,setTranscriptReady]=useState(false);
 const [consent,setConsent]=useState(false);
 const [recording,setRecording]=useState(false);
 const [recorded,setRecorded]=useState(false);
 const [elapsed,setElapsed]=useState(0);
 const [audioUrl,setAudioUrl]=useState("");
 const [note,setNote]=useState("");
 const [noteGenerated,setNoteGenerated]=useState(false);
 const [noteApproved,setNoteApproved]=useState(false);
 const [patientExplainer,setPatientExplainer]=useState(false);
 const [demoAnalysisRun,setDemoAnalysisRun]=useState(false);
 const [modelConfigured,setModelConfigured]=useState(false);
 const [modelBusy,setModelBusy]=useState(false);
 const [modelError,setModelError]=useState("");
 const [notice,setNotice]=useState("");
 const [datasetFiles,setDatasetFiles]=useState<{id:string;name:string;size:number;status:string}[]>([]);
 const [filter,setFilter]=useState("All");
 const fileRef=useRef<HTMLInputElement>(null);
 const datasetRef=useRef<HTMLInputElement>(null);
 const recorderRef=useRef<MediaRecorder|null>(null);
 const streamRef=useRef<MediaStream|null>(null);
 const chunksRef=useRef<Blob[]>([]);
 const timerRef=useRef<ReturnType<typeof setInterval>|null>(null);

 useEffect(()=>{
   fetch("/api/analyze").then(r=>r.json()).then(d=>setModelConfigured(!!d.configured)).catch(()=>setModelConfigured(false));
   return ()=>{if(timerRef.current)clearInterval(timerRef.current);streamRef.current?.getTracks().forEach(t=>t.stop());};
 },[]);
 const currentPatient=patients.find(p=>p.id===activePatient)||patients[0];
 const filteredPatients=useMemo(()=>patients.filter(p=>(p.name+" "+p.id).toLowerCase().includes(patientSearch.toLowerCase())),[patients,patientSearch]);
 const timeLabel=String(Math.floor(elapsed/60)).padStart(2,"0")+":"+String(elapsed%60).padStart(2,"0");
 const shownFindings=findings.filter(f=>filter==="All"||f.status===filter);

 function notify(s:string){setNotice(s);window.setTimeout(()=>setNotice(""),5000);}
 function openPatient(id:string){setActivePatient(id);setSection("encounter");setTranscriptReady(false);setNote("");setNoteGenerated(false);setNoteApproved(false);setFindings([]);setDemoAnalysisRun(false);}
 function loadDemoTranscript(){setTranscriptReady(true);notify("Sample consultation loaded. This is synthetic demonstration content.");}
 function runDemoAnalysis(){
   if(!isSampleImage){notify("Demo findings are only available with the built-in synthetic radiograph. For your uploaded image, connect a validated model and use Run connected model.");return;}
   setFindings([
    {id:"F-001",tooth:19,surface:"Distal",title:"Possible interproximal radiolucency",description:"Illustrative region of interest for demonstrating the review workflow. This is not a model inference or a diagnosis.",confidence:.87,status:"Needs review",source:"Demo model",x:55,y:44,w:11,h:16},
    {id:"F-002",tooth:30,surface:"Occlusal",title:"Example occlusal region of interest",description:"Second synthetic finding to demonstrate multiple tooth-level review states.",confidence:.76,status:"Needs review",source:"Demo model",x:72,y:60,w:10,h:13}
   ]);
   setDemoAnalysisRun(true);setSection("imaging");notify("Illustrative demo findings generated. They are pre-authored sample data, not image analysis.");
 }
 async function runConnectedModel(){
   if(!modelConfigured){setModelError("No model is configured. Add ROBOFLOW_API_KEY and ROBOFLOW_MODEL_ID in Vercel Settings → Environment Variables.");return;}
   if(isSampleImage){setModelError("Import a permitted JPG, PNG or WebP radiograph to send to the connected model.");return;}
   const inputFile=uploadedImages.find(x=>x.url===imageUrl);
   if(!inputFile){setModelError("Please import the image again from this browser session.");return;}
   setModelBusy(true);setModelError("");
   try{
     const raw=(document.querySelector("#dentscope-original-file") as HTMLInputElement|null)?.files?.[0];
     if(!raw)throw new Error("Select the original image file again.");
     const form=new FormData();form.append("image",raw);
     const response=await fetch("/api/analyze",{method:"POST",body:form});
     const data=await response.json();if(!response.ok)throw new Error(data.error||"Inference failed.");
     const imageWidth=Number(data.image?.width||1),imageHeight=Number(data.image?.height||1);
     const mapped=(data.predictions||[]).map((p:any,i:number)=>({id:"MODEL-"+(i+1),tooth:Number(p.tooth_number)||0,surface:"Unmapped",title:String(p.class||"Model finding"),description:"Connected model output. Provider interpretation required.",confidence:Number(p.confidence||0),status:"Needs review",source:"Connected model",x:Number(p.x||0)/imageWidth*100,y:Number(p.y||0)/imageHeight*100,w:Number(p.width||0)/imageWidth*100,h:Number(p.height||0)/imageHeight*100,imageArea:typeof p.area_percent==="number"?p.area_percent:undefined} as Finding));
     setFindings(mapped);setDemoAnalysisRun(false);notify("Connected model response received. All predictions require provider review.");
   }catch(e){setModelError(e instanceof Error?e.message:"Unable to run inference.");}finally{setModelBusy(false);}
 }
 function updateFinding(id:string,status:FindingStatus){setFindings(old=>old.map(f=>f.id===id?{...f,status}:f));}
 async function startRecording(){
   if(!consent){notify("Confirm that the patient recording consent workflow has been completed before recording.");return;}
   try{
     const stream=await navigator.mediaDevices.getUserMedia({audio:true});streamRef.current=stream;chunksRef.current=[];
     const media=new MediaRecorder(stream);
     media.ondataavailable=e=>{if(e.data.size)chunksRef.current.push(e.data);};
     media.onstop=()=>{const blob=new Blob(chunksRef.current,{type:media.mimeType||"audio/webm"});setAudioUrl(URL.createObjectURL(blob));setRecorded(true);stream.getTracks().forEach(t=>t.stop());streamRef.current=null;};
     media.start();recorderRef.current=media;setRecording(true);setRecorded(false);setElapsed(0);
     timerRef.current=setInterval(()=>setElapsed(v=>v+1),1000);
   }catch{notify("Microphone access unavailable. Check browser permissions and use HTTPS or localhost.");}
 }
 function stopRecording(){recorderRef.current?.stop();setRecording(false);if(timerRef.current)clearInterval(timerRef.current);notify("Audio captured locally in this browser. Speech transcription is not connected in this demo.");}
 function addImage(file?:File){
   if(!file)return;if(!["image/jpeg","image/png","image/webp"].includes(file.type)){notify("For this demo, use JPG, PNG or WebP images. DICOM ingestion is a separate build milestone.");return;}
   if(file.size>20*1024*1024){notify("Image must be 20 MB or smaller.");return;}
   const url=URL.createObjectURL(file);setUploadedImages(old=>[...old,{id:crypto.randomUUID(),name:file.name,url,size:file.size}]);
   setImageUrl(url);setImageName(file.name);setIsSampleImage(false);setFindings([]);setDemoAnalysisRun(false);setModelError("");setSection("imaging");
 }
 function addDatasetFiles(files:FileList|null){if(!files)return;const valid=Array.from(files).filter(f=>["image/jpeg","image/png","image/webp"].includes(f.type));setDatasetFiles(old=>[...old,...valid.map(f=>({id:crypto.randomUUID(),name:f.name,size:f.size,status:"Imported — not analysed"}))]);notify(valid.length+" image(s) added to this local evaluation session.");}
 function generateNote(){
   const confirmed=findings.filter(f=>f.status==="Confirmed by provider");
   const suggested=findings.filter(f=>f.status==="Needs review");
   setNote([
    "ENCOUNTER SUMMARY",
    "Patient: "+currentPatient.name+" · "+currentPatient.id,
    "Provider: Morgan Lee, DDS · Demonstration encounter",
    "",
    "PATIENT-REPORTED CONCERNS",
    "Reports intermittent cold sensitivity in the lower-left posterior region. No sharp pain reported in the sample conversation.",
    "",
    "CLINICAL OBSERVATIONS",
    "Provider discussed examination of the lower-left molar region and correlation with the available bitewing radiograph.",
    "",
    "IMAGING REVIEW",
    confirmed.length?confirmed.map(f=>"Provider-confirmed demo finding: Tooth #"+(f.tooth||"not mapped")+" — "+f.title+" ("+f.surface+").").join("\n"):"No provider-confirmed imaging findings recorded in this demo encounter.",
    suggested.length?"Unresolved model suggestions: "+suggested.map(f=>"Tooth #"+(f.tooth||"unmapped")+" — "+f.title).join("; "):"",
    "",
    "ASSESSMENT",
    "Draft only. The treating dentist must enter and verify any clinical diagnosis after reviewing the original image and completing the examination.",
    "",
    "PLAN / DISCUSSION",
    "Review the original radiograph, complete the clinical examination, discuss findings and alternatives with the patient, and document the dentist-approved plan.",
    "",
    "SOURCE AND REVIEW",
    "This is a synthetic product demonstration. Sample transcript and any demo model suggestions are not patient data, diagnoses or validated model outputs."
   ].filter(Boolean).join("\n"));
   setNoteGenerated(true);setNoteApproved(false);setSection("notes");notify("Encounter note draft generated from the synthetic demonstration scenario.");
 }
 function exportNote(){const blob=new Blob([note||"No note content."],{type:"text/plain;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="dentscope-encounter-draft.txt";a.click();URL.revokeObjectURL(url);}
 function addPatient(){const id="PT-"+(1100+patients.length);const p={id,name:"New Demo Patient",age:0,lastVisit:"New",nextStep:"Profile setup",initials:"NP"};setPatients(old=>[p,...old]);setActivePatient(id);setSection("encounter");notify("Synthetic demo patient created in this browser session.");}
 function loadSampleCase(){setActivePatient("PT-1042");setImageUrl("");setImageName("BW_1042_2026-12-03.svg");setIsSampleImage(true);setFindings([]);setDemoAnalysisRun(false);setTranscriptReady(true);setNoteGenerated(false);setNoteApproved(false);setPatientExplainer(false);setSection("encounter");notify("Sample case loaded. All patient details and clinical content are synthetic.");}
 const nav=(s:Section,label:string,Icon:any)=><button className={"navItem "+(section===s?"active":"")} onClick={()=>setSection(s)}><Icon size={16}/><span>{label}</span>{s==="notes"&&noteGenerated&&<i className="navPing"/>}</button>;

 return <main className="workspaceShell">
  <aside className="sideNav">
   <a href="/" className="brand"><span className="brandMark">D</span><span className="brandText">DENTSCOPE<small>CLINICAL INTELLIGENCE</small></span></a>
   <button className="practiceSwitch"><span className="practiceLogo">N</span><span><b>Northline Dental</b><small>Practice workspace</small></span><ChevronDown size={14}/></button>
   <div className="navGroup">WORKSPACE</div>
   {nav("overview","Overview",LayoutDashboard)}
   {nav("patients","Patients",Users)}
   {nav("encounter","Encounter room",AudioLines)}
   {nav("imaging","Imaging review",ScanLine)}
   {nav("notes","Clinical notes",FileText)}
   {nav("patient-brief","Patient explanation",MessageSquareText)}
   <div className="navGroup navGap">EVALUATION</div>
   {nav("dataset","Dataset lab",FolderOpen)}
   <div className="navGroup navGap">ADMINISTRATION</div>
   {nav("practice","Practice & team",Settings)}
   <div className="sideBottom"><ShieldCheck size={15}/><span><b>Demo workspace</b><small>Synthetic data only · Not for care</small></span></div>
   <div className="userBox"><span className="userAvatar">ML</span><span><b>Morgan Lee, DDS</b><small>Provider · Demo account</small></span><MoreHorizontal size={16}/></div>
  </aside>
  <section className="workMain">
   <header className="workTopbar"><div className="breadcrumbs">Northline Dental <ChevronRight size={13}/><b>{({overview:"Overview",patients:"Patients",encounter:"Encounter room",imaging:"Imaging review",notes:"Clinical notes","patient-view":"Patient profile","patient-brief":"Patient explanation",dataset:"Dataset lab",practice:"Practice & team"} as Record<Section,string>)[section]}</b></div><div className="topbarRight"><span className="demoBadge"><i/> INTERACTIVE DEMO</span><button className="topIcon" onClick={()=>notify("Help centre is not connected in this demo.")}><CircleHelp size={16}/></button><button className="topIcon" onClick={()=>notify("No notifications in this demo workspace.")}><Bell size={16}/></button><span className="userMini">ML</span></div></header>
   {notice&&<div className="toast"><span>{notice}</span><button onClick={()=>setNotice("")}><X size={14}/></button></div>}

   {section==="overview"&&<div className="screen">
    <div className="screenHeader"><div><div className="overline">CLINICAL OPERATIONS</div><h1>Good morning, Morgan.</h1><p>Your practice workspace, with the work that needs attention.</p></div><button className="buttonPrimary" onClick={loadSampleCase}><Plus size={15}/> Open demo encounter</button></div>
    <div className="kpiRow"><Metric label="Active encounters" value="06" foot="Across today's schedule"/><Metric label="Notes to review" value={String(noteGenerated?1:3).padStart(2,"0")} foot="Provider sign-off needed"/><Metric label="Images awaiting review" value={String(Math.max(4-findings.length,0)).padStart(2,"0")} foot="Imaging queue"/><Metric label="Audio sessions" value={recorded?"01":"02"} foot="Local demo sessions"/></div>
    <div className="contentSplit">
     <section className="surfaceCard"><div className="surfaceHead"><div><h2>Encounter worklist</h2><p>Today's patient encounters</p></div><button className="buttonSubtle" onClick={()=>setSection("patients")}>View patients <ArrowRight size={13}/></button></div>
      <div className="encounterList">{queueRows(currentPatient.id,patients).map((row:any)=><button className="encounterRow" key={row.id} onClick={()=>openPatient(row.id)}><span className="patientAvatar">{row.initials}</span><span className="encounterIdentity"><b>{row.name}</b><small>{row.id} · {row.type}</small></span><span className="encounterProvider">{row.provider}</span><span className={"statePill "+row.tone}>{row.status}</span><ChevronRight size={15}/></button>)}</div>
     </section>
     <section className="surfaceCard focusCard"><div className="overline">FEATURED DEMO</div><h2>From conversation to clinical context.</h2><p>Walk through one synthetic patient encounter, review the radiograph workflow, and generate a dentist-reviewed note draft.</p><div className="focusVisual"><DemoToothGraphic/></div><button className="buttonPrimary fullWidth" onClick={loadSampleCase}>Launch the complete demo <ArrowRight size={14}/></button><span className="quietNote">Synthetic case · No real patient information</span></section>
    </div>
    <div className="threeFeatures"><Feature icon={<AudioLines/>} title="Conversation intelligence" text="Capture audio locally, inspect a sample transcript, and organize spoken context."/><Feature icon={<ScanLine/>} title="Imaging review" text="Import radiographs, review illustrative findings, and record provider decisions."/><Feature icon={<FileCheck2/>} title="Clinical documentation" text="Generate a structured encounter draft with its sources and review status." /></div>
   </div>}

   {section==="patients"&&<div className="screen"><div className="screenHeader"><div><div className="overline">PRACTICE RECORDS</div><h1>Patients</h1><p>Find a patient and open their clinical timeline.</p></div><button className="buttonPrimary" onClick={addPatient}><Plus size={15}/> New demo patient</button></div>
    <div className="surfaceCard"><div className="listToolbar"><div className="searchField"><Search size={15}/><input value={patientSearch} onChange={e=>setPatientSearch(e.target.value)} placeholder="Search by patient name or ID"/></div><button className="buttonSecondary" onClick={()=>setPatientSearch("")}><Filter size={14}/> Clear filters</button></div>
     <div className="patientTable"><div className="tableHead"><span>Patient</span><span>Age</span><span>Last encounter</span><span>Next action</span><span/></div>{filteredPatients.map(p=><button className="patientRow" key={p.id} onClick={()=>{setActivePatient(p.id);setSection("patient-view")}}><span className="patientCell"><i>{p.initials}</i><span><b>{p.name}</b><small>{p.id}</small></span></span><span>{p.age||"—"}</span><span>{p.lastVisit}</span><span>{p.nextStep}</span><ChevronRight size={15}/></button>)}</div>
    </div>
    <div className="safetyBanner"><Shield size={15}/> Demo patient records are stored only in the current browser session. This is not a patient record system.</div>
   </div>}

   {section==="patient-view"&&<div className="screen"><div className="backLine"><button onClick={()=>setSection("patients")}><ArrowLeft size={14}/> All patients</button></div><div className="screenHeader"><div><div className="overline">PATIENT PROFILE · {currentPatient.id}</div><h1>{currentPatient.name}</h1><p>Age {currentPatient.age||"Not entered"} · Synthetic demo profile · Created for product walkthrough</p></div><button className="buttonPrimary" onClick={()=>setSection("encounter")}><Plus size={15}/> New encounter</button></div>
    <div className="patientSummary"><div><span className="summaryIcon"><UserRound/></span><small>Patient ID</small><b>{currentPatient.id}</b></div><div><span className="summaryIcon"><Clock3/></span><small>Last encounter</small><b>{currentPatient.lastVisit}</b></div><div><span className="summaryIcon"><ClipboardCheck/></span><small>Record status</small><b>Demo record</b></div></div>
    <div className="contentSplit"><section className="surfaceCard"><div className="surfaceHead"><div><h2>Clinical timeline</h2><p>Sample encounter history</p></div></div><Timeline/></section><section className="surfaceCard"><div className="surfaceHead"><div><h2>Patient context</h2><p>Information to review during the encounter</p></div></div><div className="contextLine"><span>Medical history</span><b>Not populated in demo</b></div><div className="contextLine"><span>Medications</span><b>Not populated in demo</b></div><div className="contextLine"><span>Allergies</span><b>Not populated in demo</b></div><div className="contextLine"><span>Dental history</span><b>Sample case only</b></div></section></div>
   </div>}

   {section==="encounter"&&<div className="screen encounterScreen">
    <div className="screenHeader"><div><div className="overline">ENCOUNTER · EN-24031 · {currentPatient.id}</div><h1>{currentPatient.name}</h1><p>Comprehensive examination · Morgan Lee, DDS · December 3, 2026</p></div><div className="headerActions"><span className="draftState"><i/> Draft encounter</span><button className="buttonSecondary" onClick={()=>setSection("notes")}><FileText size={14}/> Open note</button></div></div>
    <div className="encounterMeta"><div><small>Encounter type</small><b>Comprehensive exam</b></div><div><small>Provider</small><b>Morgan Lee, DDS</b></div><div><small>Tooth notation</small><b>Universal (#1–#32)</b></div><div><small>Encounter status</small><b><i className="greenDot"/> In progress</b></div></div>
    <div className="encounterLayout">
     <section className="surfaceCard conversationCard"><div className="surfaceHead"><div><div className="overline">01 · CONSULTATION</div><h2>Conversation capture</h2><p>Capture the discussion and keep the clinical context connected.</p></div><span className={recording?"recordingState":"quietState"}>{recording?"● Recording":"Not recording"}</span></div>
      <div className="recordControl"><span className="audioOrb"><AudioLines size={21}/></span><span className="recordCopy"><b>{recording?"Recording in progress":recorded?"Audio captured":"Ready to capture"}</b><small>{recording?"Browser microphone is active.":recorded?"Audio is available locally in this browser.":"Consent is required before audio capture."}</small></span><strong>{timeLabel}</strong></div>
      <label className="consentRow"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> Patient consent for recording has been obtained and documented.</label>
      <div className="buttonLine">{!recording?<button className="buttonPrimary" disabled={recorded} onClick={startRecording}><Mic size={14}/>{recorded?"Audio captured":"Start recording"}</button>:<button className="buttonStop" onClick={stopRecording}><Square size={12} fill="currentColor"/> Stop recording</button>}<button className="buttonSecondary" onClick={loadDemoTranscript}><BookOpen size={14}/>{transcriptReady?"Reload sample conversation":"Load sample conversation"}</button>{recorded&&audioUrl&&<audio controls src={audioUrl}/>}</div>
      <div className="transcriptHead"><div><h3>Consultation transcript</h3><small>{transcriptReady?"Synthetic sample transcript · 6 segments":"No transcript loaded"}</small></div><span className="pillDemo">DEMO CONTENT</span></div>
      {transcriptReady?<div className="transcriptItems">{seedTranscript.map((t,i)=><div className="transcriptItem" key={i}><div className="transcriptMeta"><span className={t.speaker==="PATIENT"?"speaker patientSpeaker":"speaker providerSpeaker"}>{t.speaker==="PATIENT"?"PATIENT":"PROVIDER"}</span><time>{t.time}</time><button onClick={()=>notify("Source audio playback requires a transcription/audio processing service.")}><Play size={11}/> Source</button></div><p>{t.text}</p></div>)}</div>:<div className="transcriptEmpty"><AudioLines size={24}/><b>Bring the conversation into the encounter</b><span>Record with consent or load the synthetic sample to see the workflow.</span></div>}
     </section>
     <div className="encounterRight">
      <section className="surfaceCard"><div className="surfaceHead"><div><div className="overline">02 · CLINICAL CONTEXT</div><h2>Extracted concepts</h2></div><Sparkles size={16} color="#7560d6"/></div>
       {transcriptReady?<><ConceptRow title="Cold sensitivity" detail="Patient-reported · lower-left region" tag="Symptom"/><ConceptRow title="Tooth #19" detail="Provider referenced in discussion" tag="Tooth"/><ConceptRow title="Distal surface" detail="Location referenced by provider" tag="Surface"/><div className="reviewHint"><ShieldCheck size={14}/> Extracted from sample speech. Provider verification required.</div></>:<div className="smallEmpty">Load the sample conversation to see structured clinical concepts.</div>}
      </section>
      <section className="surfaceCard"><div className="surfaceHead"><div><div className="overline">03 · TOOTH CHART</div><h2>Odontogram</h2></div><span className="toothNotation">Universal</span></div><Odontogram selected={selectedTooth} onSelect={setSelectedTooth}/><div className="selectedTooth"><b>Tooth #{selectedTooth}</b><span>{selectedTooth===19?"Lower left first molar":selectedTooth===30?"Lower right first molar":"Select a tooth to inspect"}</span></div><div className="surfacePicker">{["Mesial","Distal","Occlusal","Buccal","Lingual"].map(x=><button className={selectedSurface===x?"selected":""} onClick={()=>setSelectedSurface(x)} key={x}>{x}</button>)}</div><button className="textAction" onClick={()=>notify("Clinical chart changes are demo-only and are not saved to a patient record.")}>＋ Add clinical chart entry</button></section>
      <section className="surfaceCard"><div className="surfaceHead"><div><div className="overline">04 · IMAGING</div><h2>Study attached</h2></div><button className="miniIcon" onClick={()=>setSection("imaging")}><ArrowRight size={14}/></button></div><div className="studyMini" onClick={()=>setSection("imaging")}><span className="miniXray"><DemoRadiograph compact/></span><span><b>Bitewing · Study 01</b><small>Illustrative synthetic image</small></span><ChevronRight size={14}/></div><button className="textAction" onClick={()=>setSection("imaging")}>Open imaging review <ArrowRight size={12}/></button></section>
     </div>
    </div>
   </div>}

   {section==="imaging"&&<div className="screen"><div className="screenHeader"><div><div className="overline">CLINICAL IMAGING WORKSPACE</div><h1>Imaging review</h1><p>Inspect the original image, review model suggestions and record provider decisions.</p></div><div className="headerActions"><span className="pillDemo">SYNTHETIC CASE</span><button className="buttonPrimary" onClick={()=>fileRef.current?.click()}><Upload size={14}/> Import radiograph</button></div></div>
    <div className="imagingLayout"><section className="surfaceCard viewerSurface"><div className="viewerTop"><div><b>{imageName}</b><small>{isSampleImage?"Illustrative synthetic bitewing · Demo case": "Uploaded image · Browser session"}</small></div><div className="viewerToolGroup"><button onClick={()=>setZoom(v=>Math.min(180,v+10))}><ZoomIn size={15}/></button><span>{zoom}%</span><button onClick={()=>setZoom(v=>Math.max(50,v-10))}><ZoomOut size={15}/></button><button onClick={()=>{setZoom(100);setBrightness(100);setContrast(100)}}><RotateCcw size={14}/></button></div></div>
      <div className="xrayStage"><div className="xrayImage" style={{transform:"scale("+zoom/100+")",filter:"brightness("+brightness+"%) contrast("+contrast+"%)"}}>{isSampleImage?<DemoRadiograph overlay={overlayVisible&&demoAnalysisRun} findings={findings}/>:imageUrl?<><img src={imageUrl} alt="Uploaded dental radiograph"/>{overlayVisible&&findings.filter(f=>f.source==="Connected model"&&f.w>0&&f.h>0).map(f=><div className="modelBox" key={f.id} style={{left:f.x+"%",top:f.y+"%",width:f.w+"%",height:f.h+"%"}}><span>{f.title}</span></div>)}</>:<DemoRadiograph/>}</div>{isSampleImage&&<span className="imageLabel">ILLUSTRATIVE · NOT A PATIENT IMAGE</span>}</div>
      <div className="viewerFooter"><span><Eye size={13}/> Original image {demoAnalysisRun&&"· Demo overlays "+(overlayVisible?"on":"off")}</span><button onClick={()=>setOverlayVisible(v=>!v)}>{overlayVisible?"Hide overlays":"Show overlays"}</button></div>
      <div className="imageAdjust"><label>Brightness <input type="range" min="70" max="140" value={brightness} onChange={e=>setBrightness(Number(e.target.value))}/><b>{brightness}%</b></label><label>Contrast <input type="range" min="70" max="150" value={contrast} onChange={e=>setContrast(Number(e.target.value))}/><b>{contrast}%</b></label></div>
     </section>
     <aside className="imagingAside"><section className="surfaceCard"><div className="surfaceHead"><div><div className="overline">MODEL REVIEW</div><h2>Findings</h2></div><span className="counterPill">{findings.length}</span></div>
       {isSampleImage?<button className="buttonPrimary fullWidth" onClick={runDemoAnalysis}><Sparkles size={14}/> Run sample analysis</button>:<button className="buttonPrimary fullWidth" onClick={runConnectedModel} disabled={modelBusy}><Activity size={14}/>{modelBusy?"Running model…":"Run connected model"}</button>}
       {!isSampleImage&&<p className="microcopy">This sends the selected image to the configured inference provider. Do not submit identifiable patient data until vendor and privacy review is complete.</p>}
       {modelError&&<div className="inlineError">{modelError}</div>}
       {isSampleImage&&<p className="microcopy">Sample findings are pre-authored demo data, not predictions from this image or a trained model.</p>}
       <div className="findingList">{findings.length?findings.map(f=><FindingCard key={f.id} finding={f} onStatus={updateFinding} onSelect={()=>{setSelectedTooth(f.tooth||19);setSelectedSurface(f.surface)}}/>):<div className="smallEmpty">No findings loaded. Run the sample workflow to see how review works.</div>}</div>
      </section>
      <section className="surfaceCard"><div className="overline">IMAGE CONTEXT</div><h3>Study details</h3><Detail label="Study type" value="Bitewing · Synthetic demo"/><Detail label="Patient" value={currentPatient.id}/><Detail label="View" value="Posterior bitewing"/><Detail label="Source image" value={isSampleImage?"Illustrative SVG":"Local upload"}/></section>
     </aside></div><div className="patientBriefCallout"><div><div className="overline">PATIENT COMMUNICATION</div><b>Turn the review into a clear conversation.</b><small>Prepare a plain-language, provider-reviewed explanation without making an automated diagnosis.</small></div><button className="buttonSecondary" onClick={()=>{setPatientExplainer(true);setSection("patient-brief")}}>Prepare patient explanation <ArrowRight size={13}/></button></div>
    </div>}

   {section==="patient-brief"&&<div className="screen"><div className="screenHeader"><div><div className="overline">PATIENT COMMUNICATION · {currentPatient.id}</div><h1>A clearer conversation.</h1><p>A simple explanation to review with the patient before sharing.</p></div><div className="headerActions"><span className="pillDemo">DRAFT · PROVIDER REVIEW</span><button className="buttonSecondary" onClick={()=>window.print()}>Print preview</button></div></div>
    <div className="patientBriefGrid"><section className="patientHandout"><div className="handoutBrand"><span>D</span> DENTSCOPE <small>YOUR VISIT SUMMARY</small></div><div className="handoutEyebrow">TODAY'S DISCUSSION</div><h2>What we looked at today</h2><p>During your visit, you mentioned sensitivity when drinking something cold. Your dentist reviewed the area around a lower-left tooth and looked at the available bitewing image.</p>
      <div className="handoutTooth"><div className="handoutToothGraphic"><DemoToothGraphic/></div><div><small>AREA DISCUSSED</small><b>Lower-left molar · Tooth #19</b><span>This tooth was mentioned in the sample consultation. Your dentist will confirm the exact location and findings.</span></div></div>
      <h3>What happens next?</h3><ul><li>Your dentist reviews the original X-ray and completes the clinical examination.</li><li>They explain what they see and answer your questions.</li><li>You and your dentist discuss appropriate options before any treatment decision.</li></ul>
      {findings.some(f=>f.status==="Confirmed by provider")?<div className="handoutConfirmed">Provider-confirmed demo items: {findings.filter(f=>f.status==="Confirmed by provider").map(f=>"Tooth #"+f.tooth+" — "+f.title).join("; ")}.</div>:<div className="handoutPending">No sample model suggestion has been confirmed by a provider in this demo.</div>}
      <div className="handoutFooter"><ShieldCheck size={14}/> This explanation is a discussion aid, not a diagnosis. Your dentist's examination and judgment guide your care.</div>
    </section><aside className="surfaceCard"><div className="overline">PROVIDER CONTROLS</div><h2>Review before sharing</h2><p className="muted">This patient explanation is generated from the synthetic sample scenario, not a real patient record.</p><div className="detailRow"><span>Patient</span><b>{currentPatient.name}</b></div><div className="detailRow"><span>Tooth discussed</span><b>#19 · Universal</b></div><div className="detailRow"><span>Model findings confirmed</span><b>{findings.filter(f=>f.status==="Confirmed by provider").length}</b></div><div className="reviewHint"><ShieldCheck size={14}/> Only include findings the treating provider has reviewed and approved.</div><button className="buttonPrimary fullWidth" onClick={()=>notify("Patient explanation marked reviewed in this demo only. Nothing has been sent or stored.")}>Mark explanation reviewed (demo)</button><button className="buttonSecondary fullWidth" style={{marginTop:8}} onClick={()=>setSection("imaging")}>Return to imaging review</button></aside></div>
   </div>}

   {section==="notes"&&<div className="screen"><div className="screenHeader"><div><div className="overline">CLINICAL DOCUMENTATION</div><h1>Encounter note</h1><p>Structured draft, source-aware review and provider sign-off workflow.</p></div><div className="headerActions"><span className={noteApproved?"signedState":"draftState"}>{noteApproved?"● Demo approved":"● Unsigned draft"}</span><button className="buttonSecondary" onClick={exportNote}><Download size={14}/> Export draft</button></div></div>
    <div className="noteWorkspace"><section className="surfaceCard noteEditor"><div className="surfaceHead"><div><div className="overline">ENCOUNTER · EN-24031</div><h2>{currentPatient.name}</h2></div><span className="pillDemo">SYNTHETIC DEMO</span></div>
      {!noteGenerated?<div className="noteEmpty"><FileText size={27}/><b>No note draft generated yet</b><span>Use the sample encounter to create a structured draft from the demo discussion and reviewed findings.</span><button className="buttonPrimary" onClick={generateNote}><Sparkles size={14}/> Generate note draft</button></div>:<><div className="noteSections"><div className="noteSectionHead"><b>Provider review draft</b><span>Editable · Not signed</span></div><textarea value={note} onChange={e=>{setNote(e.target.value);setNoteApproved(false)}} rows={22}/><div className="noteActions"><span><ShieldCheck size={13}/> AI-assisted content requires provider review.</span><button className="buttonPrimary" onClick={()=>{setNoteApproved(true);notify("Marked as provider-reviewed in the local demo. No legal record was signed or stored.")}}><Check size={14}/> Mark reviewed (demo)</button></div></div></>}
     </section><aside className="surfaceCard noteSide"><div className="overline">SOURCE TRACEABILITY</div><h2>Note sources</h2><SourceRow icon={<AudioLines/>} title="Consultation transcript" desc={transcriptReady?"6 synthetic segments loaded":"Not loaded"}/><SourceRow icon={<ScanLine/>} title="Imaging review" desc={findings.length?findings.length+" sample/model finding(s)":"No findings loaded"}/><SourceRow icon={<Stethoscope/>} title="Provider chart review" desc="Tooth #"+selectedTooth+" · "+selectedSurface}/><div className="reviewHint"><ShieldCheck size={14}/> This demo note does not enter a patient record. Provider signature and audit history are not implemented.</div><button className="buttonSecondary fullWidth" onClick={()=>setSection("encounter")}>Return to encounter</button></aside></div>
   </div>}

   {section==="patient-view"&&null}

   {section==="patient-view"&&<div className="screen"><h1>Patient</h1></div>}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="patient-view"&&null}

   {section==="dataset"&&<div className="screen"><div className="screenHeader"><div><div className="overline">MODEL EVALUATION</div><h1>Dataset lab</h1><p>Import a test batch, track annotation coverage and prepare model evaluation.</p></div><button className="buttonPrimary" onClick={()=>datasetRef.current?.click()}><Upload size={14}/> Import image batch</button></div>
    <div className="safetyBanner"><Shield size={15}/> Local demo session only. Use synthetic or appropriately de-identified images. This is not secure clinical storage.</div>
    <div className="kpiRow"><Metric label="Images imported" value={String(datasetFiles.length)} foot="Current browser session"/><Metric label="Model runs" value="0" foot="No batch inference connected"/><Metric label="Reference labels" value="0" foot="No reviewer annotations"/><Metric label="Evaluation" value="Not started" foot="Ground truth required"/></div>
    <section className="surfaceCard"><div className="surfaceHead"><div><h2>Evaluation dataset</h2><p>Image files are held only in this browser session.</p></div><button className="buttonSubtle" onClick={()=>setDatasetFiles([])}>Clear batch</button></div>
     {datasetFiles.length?<div className="datasetTable">{datasetFiles.map(f=><div className="datasetRow" key={f.id}><FileImage size={16}/><span><b>{f.name}</b><small>{(f.size/1024).toFixed(0)} KB</small></span><em>{f.status}</em></div>)}</div>:<div className="emptyState"><FolderOpen size={26}/><b>No images in this test batch</b><span>Import up to 100 de-identified images for the initial evaluation workflow.</span><button className="buttonSecondary" onClick={()=>datasetRef.current?.click()}>Choose images</button></div>}
    </section>
    <div className="threeFeatures"><Feature icon={<CheckCircle2/>} title="Reference labels" text="Dentist-reviewed annotations are required before accuracy metrics can be calculated."/><Feature icon={<Activity/>} title="Model evaluation" text="Track sensitivity, specificity, precision, recall and performance by image type."/><Feature icon={<ShieldCheck/>} title="Data separation" text="Keep training, tuning and held-out patient-level test sets separate."/></div>
    <input ref={datasetRef} type="file" accept="image/png,image/jpeg,image/webp" multiple hidden onChange={e=>addDatasetFiles(e.target.files)}/>
   </div>}

   {section==="practice"&&<div className="screen"><div className="screenHeader"><div><div className="overline">ADMINISTRATION</div><h1>Practice & team</h1><p>Practice identity, roles and integration readiness.</p></div><span className="pillDemo">DEMO WORKSPACE</span></div>
    <div className="contentSplit"><section className="surfaceCard"><div className="surfaceHead"><div><h2>Practice profile</h2><p>Sample US dental practice</p></div></div><Detail label="Practice name" value="Northline Dental"/><Detail label="Location" value="Austin, Texas · Demo data"/><Detail label="Practice type" value="General dentistry"/><Detail label="Workspace ID" value="DEMO-NORTHLINE-01"/><div className="reviewHint"><ShieldCheck size={14}/> This is sample workspace metadata, not a registered practice.</div></section>
     <section className="surfaceCard"><div className="surfaceHead"><div><h2>Team members</h2><p>Example roles and access</p></div><button className="buttonSubtle" onClick={()=>notify("Team invitations require authentication and a backend.")}><Plus size={13}/> Invite</button></div><TeamRow initials="ML" name="Morgan Lee, DDS" role="Owner / Provider"/><TeamRow initials="AC" name="Alex Carter, DDS" role="Provider"/><TeamRow initials="JP" name="Jamie Park, RDH" role="Hygienist"/><TeamRow initials="SC" name="Sam Chen" role="Front office"/></section></div>
    <div className="integrationGrid"><Integration title="Practice management" detail="Dentrix / Open Dental / Eaglesoft" status="Not connected"/><Integration title="Imaging system" detail="DICOM and sensor integrations" status="Not connected"/><Integration title="Speech processing" detail="WhisperX / managed transcription" status="Not connected"/><Integration title="Dental AI model" detail="Roboflow inference endpoint" status={modelConfigured?"Configured":"Not configured"}/></div>
    <div className="safetyBanner"><LockKeyhole size={15}/> Demo environment is not HIPAA-ready. Do not store or process real patient records here.</div>
   </div>}
  </section>
  <input id="dentscope-original-file" ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={e=>addImage(e.target.files?.[0])}/>
 </main>
}

function queueRows(currentId:string,patients:Patient[]){return patients.slice(0,4).map((p,i)=>({id:p.id,name:p.name,initials:p.initials,type:["Comprehensive exam","Periodic examination","Limited exam","New patient visit"][i%4],provider:["Morgan Lee, DDS","Alex Carter, DDS","Morgan Lee, DDS","Jamie Park, DDS"][i%4],status:i===0?"Ready for review":i===1?"Imaging review":i===2?"Note in progress":"Upcoming",tone:i===0?"violet":i===1?"amber":i===2?"blue":"gray"}));}
function Metric({label,value,foot}:{label:string;value:string;foot:string}){return <div className="metricCard"><span>{label}</span><b>{value}</b><small>{foot}</small></div>}
function Feature({icon,title,text}:{icon:ReactNode;title:string;text:string}){return <div className="featureCard"><span>{icon}</span><b>{title}</b><p>{text}</p></div>}
function ConceptRow({title,detail,tag}:{title:string;detail:string;tag:string}){return <div className="conceptRow"><span><b>{title}</b><small>{detail}</small></span><em>{tag}</em></div>}
function Detail({label,value}:{label:string;value:string}){return <div className="detailRow"><span>{label}</span><b>{value}</b></div>}
function SourceRow({icon,title,desc}:{icon:ReactNode;title:string;desc:string}){return <div className="sourceRow"><span>{icon}</span><div><b>{title}</b><small>{desc}</small></div></div>}
function TeamRow({initials,name,role}:{initials:string;name:string;role:string}){return <div className="teamRow"><span>{initials}</span><div><b>{name}</b><small>{role}</small></div></div>}
function Integration({title,detail,status}:{title:string;detail:string;status:string}){return <div className="integrationCard"><b>{title}</b><small>{detail}</small><em>{status}</em></div>}
function FindingCard({finding,onStatus,onSelect}:{finding:Finding;onStatus:(id:string,s:FindingStatus)=>void;onSelect:()=>void}){
 return <div className="findingCard"><div className="findingTitle"><span><b>{finding.title}</b><small>Tooth {finding.tooth||"unmapped"} · {finding.surface}</small></span><em className={finding.status==="Confirmed by provider"?"confirmed":finding.status==="Dismissed"?"dismissed":"needsReview"}>{finding.status}</em></div><p>{finding.description}</p><div className="findingMeta"><span>{finding.source} · {(finding.confidence*100).toFixed(0)}% confidence{finding.imageArea!==undefined?" · "+finding.imageArea.toFixed(2)+"% full-image area":""}</span><button onClick={onSelect}>View tooth <ArrowRight size={11}/></button></div><div className="findingActions"><button onClick={()=>onStatus(finding.id,"Confirmed by provider")}><Check size={12}/> Confirm</button><button onClick={()=>onStatus(finding.id,"Dismissed")}><X size={12}/> Dismiss</button></div></div>
}
function Timeline(){return <div className="timeline"><div><i/><span><b>Comprehensive exam</b><small>Today · Encounter EN-24031</small><p>Consultation and radiograph review in progress.</p></span></div><div><i/><span><b>Previous visit</b><small>August 2026</small><p>Routine examination · Synthetic sample timeline.</p></span></div><div><i/><span><b>Patient record created</b><small>March 2024</small><p>Sample profile created for the product demo.</p></span></div></div>}
function Odontogram({selected,onSelect}:{selected:number;onSelect:(n:number)=>void}){
 const top=Array.from({length:16},(_,i)=>i+1),bottom=Array.from({length:16},(_,i)=>32-i);
 return <div className="odontogramWidget"><div className="archLabel">UPPER ARCH</div><div className="toothRow">{top.map(n=><button className={selected===n?"tooth active":"tooth"} onClick={()=>onSelect(n)} key={n}><ToothShape/><small>{n}</small></button>)}</div><div className="archDivider">OCCLUSAL VIEW · UNIVERSAL NUMBERING</div><div className="toothRow">{bottom.map(n=><button className={selected===n?"tooth active":"tooth"} onClick={()=>onSelect(n)} key={n}><ToothShape/><small>{n}</small></button>)}</div><div className="archLabel lowerLabel">LOWER ARCH</div></div>
}
function ToothShape(){return <svg viewBox="0 0 28 32" aria-hidden="true"><path d="M4 5 Q2 1 8 2 L20 2 Q26 2 24 9 L22 14 Q20 16 20 23 L18 30 Q15 31 14 24 L13 18 L10 29 Q7 31 7 23 L7 15 Q5 12 4 5Z" fill="currentColor" stroke="currentColor" strokeWidth="1.2" opacity=".9"/><path d="M8 6 Q14 3 20 6" fill="none" stroke="#fff" strokeWidth="1.2" opacity=".7"/></svg>}
function DemoToothGraphic(){return <svg viewBox="0 0 360 190" role="img" aria-label="Illustrative 3D dental tooth and clinical interface graphic"><defs><radialGradient id="orbGlow"><stop stopColor="#d7c9ff" stopOpacity=".95"/><stop offset="1" stopColor="#8b71df" stopOpacity="0"/></radialGradient><linearGradient id="toothFill" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff"/><stop offset=".5" stopColor="#ded5ff"/><stop offset="1" stopColor="#9881d9"/></linearGradient></defs><ellipse cx="192" cy="157" rx="125" ry="20" fill="#6e58cf" opacity=".13"/><ellipse cx="192" cy="157" rx="105" ry="12" fill="none" stroke="#b9a8f2" strokeWidth="2"/><circle cx="192" cy="90" r="93" fill="url(#orbGlow)"/><ellipse cx="192" cy="101" rx="85" ry="48" fill="none" stroke="#c2b1ff" strokeWidth="2" strokeDasharray="6 5"/><path d="M137 57 Q127 23 156 28 Q176 8 194 31 Q223 7 240 35 Q261 33 253 67 Q249 90 232 100 L222 151 Q213 169 201 145 L191 104 L181 149 Q170 167 162 147 L155 101 Q137 89 137 57Z" fill="url(#toothFill)" stroke="#9e8ce2" strokeWidth="2"/><path d="M157 51 Q190 36 231 52" fill="none" stroke="#fff" strokeWidth="5" opacity=".8"/><path d="M177 96 Q191 79 208 96 L200 119 L186 119Z" fill="#9a7ce7" opacity=".32"/><path d="M64 65 H108 M64 77 H98 M273 55 H311 M273 67 H300 M74 126 H118 M263 128 H304" stroke="#9c89e5" strokeWidth="2" strokeLinecap="round"/><circle cx="64" cy="65" r="3" fill="#7158d4"/><circle cx="311" cy="55" r="3" fill="#7158d4"/><circle cx="304" cy="128" r="3" fill="#7158d4"/></svg>}
function DemoRadiograph({overlay=false,findings=[] as Finding[],compact=false}:{overlay?:boolean;findings?:Finding[];compact?:boolean}){
 const teeth=[0,1,2,3,4,5,6];
 return <svg className={compact?"bitewing compact":"bitewing"} viewBox="0 0 760 470" role="img" aria-label="Synthetic illustrative dental bitewing radiograph for product demonstration"><defs><radialGradient id="filmBg"><stop stopColor="#747880"/><stop offset=".55" stopColor="#343840"/><stop offset="1" stopColor="#090c12"/></radialGradient><linearGradient id="enamel" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#f1f2ef"/><stop offset=".45" stopColor="#aeb2b5"/><stop offset="1" stopColor="#555b63"/></linearGradient><filter id="filmNoise"><feTurbulence type="fractalNoise" baseFrequency=".72" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 .16 0"/></filter></defs><rect width="760" height="470" rx="12" fill="url(#filmBg)"/><path d="M0 226 Q170 202 380 222 T760 218" stroke="#151920" strokeWidth="18" opacity=".8" fill="none"/>{teeth.map((n)=>{const x=42+n*101;return <g key={"u"+n} transform={"translate("+x+",20)"}><path d="M8 30 Q3 9 29 7 Q56 0 72 15 Q91 10 91 37 L83 108 Q80 135 66 153 L55 188 Q43 200 39 169 L34 143 L22 179 Q10 190 8 161 L9 113Z" fill="url(#enamel)" stroke="#d7dad7" strokeWidth="2" opacity=".87"/><path d="M18 32 Q44 12 79 34 L69 76 Q43 93 20 72Z" fill="#d9dcda" opacity=".42"/><path d="M31 88 Q42 102 57 85" fill="none" stroke="#555b61" strokeWidth="5" opacity=".7"/></g>})}{teeth.map((n)=>{const x=42+n*101;return <g key={"l"+n} transform={"translate("+x+",248) scale(1,-1) translate(0,-195)"}><path d="M8 30 Q3 9 29 7 Q56 0 72 15 Q91 10 91 37 L83 108 Q80 135 66 153 L55 188 Q43 200 39 169 L34 143 L22 179 Q10 190 8 161 L9 113Z" fill="url(#enamel)" stroke="#d7dad7" strokeWidth="2" opacity=".79"/><path d="M18 32 Q44 12 79 34 L69 76 Q43 93 20 72Z" fill="#d9dcda" opacity=".38"/></g>})}<rect width="760" height="470" rx="12" filter="url(#filmNoise)" opacity=".14"/><path d="M15 234 H745" stroke="#d4d6d8" strokeWidth="2" opacity=".17"/>{overlay&&findings.map(f=><g key={f.id}><rect x={f.x/100*760} y={f.y/100*470} width={f.w/100*760} height={f.h/100*470} rx="7" fill="#9c83f1" fillOpacity=".2" stroke="#d7c5ff" strokeWidth="3"/><rect x={f.x/100*760} y={f.y/100*470-24} width="122" height="22" rx="5" fill="#7660d3"/><text x={f.x/100*760+7} y={f.y/100*470-9} fontSize="11" fill="#fff">Tooth #{f.tooth} · Demo</text></g>)}</svg>
}
