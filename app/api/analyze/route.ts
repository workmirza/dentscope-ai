import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";
export const maxDuration = 30;
type Point={x:number;y:number};
type Prediction={class?:string;confidence?:number;x?:number;y?:number;width?:number;height?:number;points?:Point[];tooth_number?:string|number};
function polygonArea(points:Point[]){let a=0;for(let i=0,j=points.length-1;i<points.length;j=i++)a+=points[j].x*points[i].y-points[i].x*points[j].y;return Math.abs(a/2);}
export async function GET(){const configured=Boolean(process.env.ROBOFLOW_API_KEY&&process.env.ROBOFLOW_MODEL_ID);return NextResponse.json({configured,provider:"Roboflow",mode:"research",message:configured?"A model is configured. Outputs remain experimental.":"Add ROBOFLOW_API_KEY and ROBOFLOW_MODEL_ID to enable inference."});}
export async function POST(req:NextRequest){
 try{
  const key=process.env.ROBOFLOW_API_KEY,model=process.env.ROBOFLOW_MODEL_ID;
  if(!key||!model)return NextResponse.json({error:"AI model is not configured. Add ROBOFLOW_API_KEY and ROBOFLOW_MODEL_ID in Vercel project environment variables."},{status:503});
  const form=await req.formData(),image=form.get("image");
  if(!(image instanceof File)||!["image/jpeg","image/png","image/webp"].includes(image.type))return NextResponse.json({error:"Upload a JPG, PNG or WebP image."},{status:400});
  if(image.size>12*1024*1024)return NextResponse.json({error:"Image exceeds the 12 MB limit."},{status:413});
  const base64=Buffer.from(await image.arrayBuffer()).toString("base64");
  const confidence=process.env.ROBOFLOW_CONFIDENCE||"25",overlap=process.env.ROBOFLOW_OVERLAP||"30";
  const url=`https://detect.roboflow.com/${encodeURIComponent(model)}?api_key=${encodeURIComponent(key)}&confidence=${confidence}&overlap=${overlap}`;
  const upstream=await fetch(url,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:base64,cache:"no-store",signal:AbortSignal.timeout(25000)});
  const raw=await upstream.json().catch(()=>({}));
  if(!upstream.ok)return NextResponse.json({error:raw?.message||"The inference provider rejected the request. Check the model ID and API key."},{status:502});
  const width=Number(raw.image?.width||0),height=Number(raw.image?.height||0);
  const predictions=((raw.predictions||[]) as Prediction[]).map((p:Prediction)=>{const area=p.points?.length&&width&&height?polygonArea(p.points)/(width*height)*100:p.width&&p.height&&width&&height?p.width*p.height/(width*height)*100:null;return {...p,class:p.class||"unclassified",confidence:Number(p.confidence||0),area_percent:area};});
  return NextResponse.json({image:{width,height},predictions,model,provider:"Roboflow",mode:"research",note:"Experimental model output only. Area percentages are relative to the full image, not tooth-level affected area. Not a diagnosis."});
 }catch(e){console.error("DentScope inference error",e);return NextResponse.json({error:"Image analysis timed out or failed. Try a smaller image or check provider availability."},{status:500});}
}