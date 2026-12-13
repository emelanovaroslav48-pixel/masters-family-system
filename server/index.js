import "dotenv/config";
import express from "express";
import path from "node:path";
import crypto from "node:crypto";
import {fileURLToPath} from "node:url";
import {createClient} from "@supabase/supabase-js";

const app=express();
const port=Number(process.env.PORT||3000);
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const dbReady=Boolean(process.env.SUPABASE_URL&&process.env.SUPABASE_SERVICE_ROLE_KEY);
const db=dbReady?createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}}):null;

app.use(express.json({limit:"1mb"}));
app.use(express.static(path.join(root,"dist")));

function verifyTelegramInitData(initData){
  if(!process.env.BOT_TOKEN||!initData)return null;
  const params=new URLSearchParams(initData);
  const hash=params.get("hash");
  if(!hash)return null;
  params.delete("hash");
  const authDate=Number(params.get("auth_date")||0);
  if(!authDate||Date.now()/1000-authDate>86400||authDate>Date.now()/1000+60)return null;
  const check=[...params.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>k+"="+v).join("\n");
  const secret=crypto.createHmac("sha256","WebAppData").update(process.env.BOT_TOKEN).digest();
  const calculated=crypto.createHmac("sha256",secret).update(check).digest("hex");
  const a=Buffer.from(calculated,"hex"),b=Buffer.from(hash,"hex");
  if(a.length!==b.length||!crypto.timingSafeEqual(a,b))return null;
  try{return JSON.parse(params.get("user")||"null")}catch{return null}
}

async function requireTelegram(req,res,next){
  const user=verifyTelegramInitData(req.get("X-Telegram-Init-Data")||"");
  if(!user?.id)return res.status(401).json({error:"Откройте приложение через Telegram для подтверждения аккаунта."});
  req.telegramUser=user;
  next();
}

app.get("/api/health",(_req,res)=>res.json({ok:true,databaseConfigured:dbReady}));
app.get("/api/bootstrap",requireTelegram,async(req,res)=>{
  if(!db)return res.status(503).json({error:"База данных ещё не подключена."});
  try{
    const id=String(req.telegramUser.id);
    const {data:member,error:memberError}=await db.from("members").select("id,nickname,position,rank_label,system_role,status").eq("telegram_id",id).maybeSingle();
    if(memberError)throw memberError;
    if(!member||member.status!=="active")return res.status(403).json({error:"Ваш аккаунт ещё не внесён в состав семьи."});
    const [members,decrees,history]=await Promise.all([
      db.from("members").select("id,nickname,position,rank_label,status").eq("status","active").order("sort_order"),
      db.from("decrees").select("id,number,title,issued_at").eq("status","published").order("number",{ascending:false}),
      db.from("appointment_history").select("id,title,details,created_at").order("created_at",{ascending:false}).limit(30)
    ]);
    for(const result of [members,decrees,history])if(result.error)throw result.error;
    res.json({profile:{nickname:member.nickname,position:member.position,rank_label:member.rank_label,role:member.system_role},members:members.data,decrees:decrees.data,history:history.data});
  }catch(error){console.error("bootstrap:",error.message);res.status(500).json({error:"Не удалось загрузить данные семьи."})}
});

app.post("/telegram/webhook",async(req,res)=>{
  const message=req.body?.message;
  if(!message?.chat?.id||!process.env.BOT_TOKEN)return res.sendStatus(200);
  if((message.text||"").startsWith("/start")){
    const keyboard=process.env.APP_URL?{inline_keyboard:[[{text:"Открыть систему",web_app:{url:process.env.APP_URL}}]]}:undefined;
    await fetch("https://api.telegram.org/bot"+process.env.BOT_TOKEN+"/sendMessage",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({chat_id:message.chat.id,text:"Добро пожаловать в официальную систему семьи Мастера!",reply_markup:keyboard})});
  }
  res.sendStatus(200);
});
app.get("*",(_req,res)=>res.sendFile(path.join(root,"dist","index.html")));
app.listen(port,()=>console.log("Masters Family System listening on "+port));