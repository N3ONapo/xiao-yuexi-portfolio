"use strict";

const Study = (() => {
  const C = {blue:"#0641dd", navy:"#111a38", slate:"#455477", white:"#ffffff", light:"#dce9ff", rule:"#a8c4ff", green:"#09863c", leaf:"#c9edb6", coral:"#f1544c"};
  const lessons = [
    {title:"打招呼", mission:"和码头的邻居打个招呼", question:"How are you today?", translation:"你今天好吗？", answer:"I’m happy to be here.", chinese:"我很高兴来到这里。", word:"happy", beats:["HAP","py"], sounds:["hap","pee"]},
    {title:"餐厅点餐", mission:"用英语点一份午餐", question:"What would you like to eat?", translation:"您想吃点什么？", answer:"I’d like a sandwich, please.", chinese:"我想要一份三明治，谢谢。", word:"sandwich", beats:["SAND","wich"], sounds:["sand","witch"]},
    {title:"询问路线", mission:"向路人问车站怎么走", question:"Where are you going?", translation:"你要去哪儿？", answer:"I’m looking for the station.", chinese:"我在找车站。", word:"station", beats:["STA","tion"], sounds:["stay","shun"]},
    {title:"买票", mission:"开口买一张船票", question:"How many tickets?", translation:"您要几张票？", answer:"One ticket, please.", chinese:"请给我一张票。", word:"ticket", beats:["TICK","et"], sounds:["tick","it"]}
  ];
  const screenNames = ["学习地图","站点详情","课程听题","录音中","回听反馈","完成后地图","复习列表","词句详情","跟读练习","我的","学习进度","练习设置","麦克风与隐私","跟读回听","免麦克风演示","播放速度选择"];
  const assetSizes = {
    map:[384,293], station:[352,237], listen:[366,233], record:[301,199], feedback:[188,133],
    "map-done":[384,293], review:[220,130], phrase:[214,170], practice:[362,232], profile:[198,169],
    stamps:[371,170], ticket:[86,71], settings:[235,151], privacy:[201,157], replay:[183,145], demo:[180,128],
    "speed-normal":[42,36],"speed-slow":[42,34]
  };
  const paths = {
    back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
    next:'<path d="m9 5 7 7-7 7"/>',
    book:'<path d="M12 6v15M3 5q5-3 9 1 4-4 9-1v14q-5-2-9 2-4-4-9-2z"/>',
    review:'<path d="M4 11a8 8 0 0 1 14-5l2 2m0-5v5h-5M20 13a8 8 0 0 1-14 5l-2-2m0 5v-5h5"/>',
    profile:'<circle cx="12" cy="7" r="4"/><path d="M3 21q0-8 9-8t9 8z"/>',
    mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-4 0h8"/>',
    volume:'<path d="M3 9h4l5-4v14l-5-4H3zm12-1q4 4 0 8m3-11q7 7 0 14"/>',
    play:'<path fill="currentColor" d="m8 5 13 7-13 7z"/>',
    stop:'<rect fill="currentColor" x="5" y="5" width="14" height="14" rx="2"/>',
    check:'<path d="m5 12 4 4L19 6"/>',
    settings:'<path d="M2 5h20M2 12h20M2 19h20"/><circle fill="white" cx="7" cy="5" r="2"/><circle fill="white" cx="16" cy="12" r="2"/><circle fill="white" cx="9" cy="19" r="2"/>',
    wifi:'<path d="M2 9q10-8 20 0M5 13q7-6 14 0m-11 4q4-3 8 0"/><circle fill="currentColor" cx="12" cy="20" r="1"/>',
    signal:'<g fill="currentColor" stroke="none"><rect x="3" y="15" width="2" height="4" rx=".6"/><rect x="8" y="12" width="2" height="7" rx=".6"/><rect x="13" y="9" width="2" height="10" rx=".6"/><rect x="18" y="5" width="2" height="14" rx=".6"/></g>',
    battery:'<rect x="2" y="7" width="18" height="10" rx="2"/><rect fill="currentColor" stroke="none" x="4" y="9" width="14" height="6" rx="1"/><rect fill="currentColor" stroke="none" x="21" y="10" width="2" height="4" rx=".6"/>'
  };
  const iconSvg = (name,w=24,h=24) => '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 24 24" width="'+w+'" height="'+h+'" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+(paths[name]||"")+'</svg>';
  const phrase = (id) => {
    const [position,kind] = id.split("-");
    const l = lessons[Number(position)];
    return {id, lesson:Number(position), english:kind==="q"?l.question:l.answer, chinese:kind==="q"?l.translation:l.chinese};
  };
  const catalog = done => lessons.flatMap((_,i)=>!done.includes(i)?[]:i===0?[phrase("0-q"),phrase("0-a")]:[phrase(i+"-a")]);
  const samples = w => ({
    7: [phrase("0-q"),phrase("0-a"),phrase("1-a")],
    8: [phrase("1-a")],9:[phrase("1-a")],14:[phrase("1-a")]
  })[w];

  function layout(m) {
    const items=[];
    const add=(kind,x,y,w,h,fields)=>items.push({kind,x,y,w,h,...fields});
    const t=(text,x,y,w,h,size=19,opt={})=>add("text",x,y,w,h,{text,size,...opt});
    const box=(x,y,w,h,fill,radius=0,stroke=null)=>add("box",x,y,w,h,{fill,radius,stroke});
    const line=(x,y,w,color=C.rule,h=1)=>box(x,y,w,h,color);
    const art=(asset,x,y,w=assetSizes[asset][0],h=assetSizes[asset][1])=>add("art",x,y,w,h,{asset});
    const icon=(symbol,x,y,w=24,h=w,ink=C.blue)=>add("icon",x,y,w,h,{symbol,ink});
    const b=(text,action,x,y,w,h,variant="quiet",symbol=null,opt={})=>add("button",x,y,w,h,{text,action,variant,symbol,...opt});
    const primary=(label,action,y=706,symbol=null)=>b(label,action,16,y,358,56,"primary",symbol);
    const quiet=(label,action,y=770)=>b(label,action,45,y,300,44);
    const outline=(label,action,x,y,w,symbol)=>b(label,action,x,y,w,44,"outline",symbol);
    const head=(title,right="")=>{
      b("","back",10,46,50,44,"back","back",{label:"返回"});
      t(title,107,49,176,39,24,{align:"center",ink:C.blue,bold:true});
      if(right)t(right,283,50,91,38,16,{align:"right",ink:C.blue,bold:true});
    };
    const root=(title,progress="")=>{
      t(title,20,49,190,47,36,{ink:C.blue,bold:true});
      if(progress)t(progress,232,54,143,38,17,{align:"right",ink:C.blue,bold:true});
      line(18,105,356);
    };
    const tabs=tab=>{
      line(5,752,380);
      ["学习","复习","我的"].forEach((label,i)=>{
        if(i===tab)box(32+i*124,759,77,30,C.light,15);
        b(label,"tab:"+i,10+i*124,754,124,65,"tab",["book","review","profile"][i],{active:i===tab});
      });
    };
    const stepper=n=>{
      line(74,111,242,C.rule,2);
      line(74,111,121*(n-1),C.blue,2);
      [74,195,316].forEach((x,i)=>box(x-6,106,13,13,i<n?C.blue:C.white,7,i<n?C.blue:C.rule));
    };
    const menuRow=(label,symbol,k,y,action)=>{
      if(symbol)icon(symbol,26,y+19,25);
      t(label,symbol?82:24,y,215,61,19,{bold:true});
      if(k)t(k,214,y,122,61,17,{align:"right",ink:C.slate});
      if(action){icon("next",350,y+21,20);b("",action,15,y,360,60,"quiet",null,{label:label+(k?" "+k:"")});}
      line(16,y+62,358);
    };
    const rows=(done,x,y,compact=false,interactive=true)=>{
      const h=compact?43:60;
      const next=lessons.findIndex((_,i)=>!done.includes(i));
      lessons.forEach((l,i)=>{
        const top=y+i*h, complete=done.includes(i), current=!compact&&next===i;
        box(x,top,362,h-8,C.white,12,C.blue);
        box(x+16,top+(h-8)/2-14,28,28,current?C.blue:C.white,14,complete?C.green:C.blue);
        if(complete)icon("check",x+21,top+(h-8)/2-9,18,18,C.green);
        else t(String(i+1),x+16,top+(h-8)/2-14,28,28,16,{align:"center",bold:true,ink:current?C.white:C.blue});
        line(x+64,top+10,1,C.rule,h-28);
        t(l.title,x+80,top,150,h-8,compact?17:20,{bold:true});
        box(x+257,top+(h-8)/2-13,94,26,complete?C.leaf:current?C.blue:C.light,14);
        t(complete?"已完成":current?"继续练习":"待练",x+257,top,94,h-8,14,{align:"center",ink:complete?C.green:current?C.white:C.navy,bold:true});
        if(interactive) {
          b("","station:"+i,x,top,242,Math.max(44,h-8),"quiet",null,{label:l.title});
          b("",current?"start:"+i:"station:"+i,x+243,top,119,Math.max(44,h-8),"quiet",null,{label:(current?"继续练习 ":"查看 ")+l.title});
        }
      });
    };
    const wordExample=(english,word,x,y,w,h,size)=>{
      const display=english==="I’d like a sandwich, please."&&size>=30?"I’d like a sandwich,\nplease.":english;
      const fontSize=size>=30?(display.includes("\n")?34:Math.min(size,36)):Math.min(size,23);
      t(display,x,y,w,h,fontSize,{serif:true,bold:true,emphasis:word});
    };
    const l=lessons[m.station??1];
    const p=m.phrase??phrase("1-a");
    const done=m.done??[0];

    t("9:41",20,5,60,28,15,{bold:true});
    icon("signal",297,12,18,14,"#111111");icon("wifi",318,11,17,16,"#111111");icon("battery",339,10,30,18,"#111111");

    switch(m.page) {
      case 1:case 6:{
        root("学习","已完成 "+done.length+" / 4");
        t("滨水街区",20,122,220,43,32,{bold:true});
        art(m.page===6?"map-done":"map",3,154);
        t("渡轮票务",319,179,50,16,9,{align:"center",ink:C.blue,bold:true});
        const active=lessons.findIndex((_,i)=>!done.includes(i));
        [[64,351],[154,341],[284,307],[342,256]].forEach(([x,y],i)=>{
          const completed=done.includes(i);
          b(completed?"":String(i+1),"station:"+i,x-15,y-15,30,30,"pin "+(completed?"done":active===i?"current":""),completed?"check":null,{label:lessons[i].title});
        });
        t("路线站点",20,458,220,39,25,{bold:true});
        rows(done,13,504);tabs(0);break;
      }
      case 2:
        head("站点详情");
        t(l.title,26,110,338,57,42,{align:"center",bold:true});
        t("第 "+((m.station??1)+1)+" 站 · 滨水街区",26,171,338,29,17,{align:"center",ink:C.slate,bold:true});
        art(m.station===2||m.station===3?"stamps":"station",19,208,352,237);
        t(l.mission,25,446,340,45,25,{bold:true});
        [["听懂问句","volume"],["开口回答","mic"],["回听练习","review"]].forEach(([copy,symbol],i)=>{
          icon(symbol,38,514+i*48);t(copy,92,504+i*48,250,43,20,{bold:true});
        });
        primary("开始练习","listen",667);tabs(0);break;
      case 3:
        head(l.title,"听题 1 / 3");stepper(1);art("listen",12,129);
        wordExample(l.question==="What would you like to eat?"?"What would you\nlike to eat?":l.question,null,24,367,344,95,43);
        t(l.translation,26,465,337,34,20);
        outline("听问句","question",22,517,169,"volume");outline("0.65× 慢速","slow",199,517,169);
        t("回答示范",24,582,340,28,17,{bold:true});
        wordExample(l.answer,l.word,24,611,344,35,26);
        t(l.chinese,24,648,345,26,16,{ink:C.slate});
        if(m.pending)b("等待麦克风授权…","",16,711,358,56,"primary",null,{disabled:true});
        else primary("开始录音","record",711,"mic");
        quiet("试用演示 · 无需麦克风","demo",770);break;
      case 4:{
        const reviewing=m.flow==="review";
        head(reviewing?"跟读练习":l.title,reviewing?"正在录音":"录音 2 / 3");stepper(2);art("record",44,146);
        wordExample(reviewing?p.english:l.answer,null,25,350,344,96,40);
        t("● 正在录音",27,469,336,35,19,{align:"center",ink:C.coral,bold:true});
        add("timer",27,514,336,54,{text:m.time??"00:04"});
        add("wave",40,586,310,48,{});
        primary("结束录音","finish",686,"stop");quiet("取消","cancel",749);break;
      }
      case 5:case 15:{
        const demo=m.page===15;
        head(l.title,demo?"演示模式":"回听 3 / 3");
        if(!demo)stepper(3);
        art(demo?"demo":"feedback",demo?106:103,demo?107:126);
        t(demo?"示范回听":"听一听，再说一遍",23,demo?244:265,344,40,25,{ink:C.blue,bold:true});
        if(demo)t("本次演示未录音",23,285,344,29,16,{ink:C.slate});
        line(21,demo?321:314,348);
        wordExample(demo&&m.flow==="review"?p.english:l.answer,null,23,332,344,96,39);
        if(!demo)t("示范重音",23,452,340,27,17,{bold:true});
        const by=demo?469:486;
        l.beats.forEach((beat,i)=>{
          box(26+i*177,by,166,64,C.light,14);
          t(beat,26+i*177,by,166,64,43,{align:"center",serif:true,bold:true,ink:C.blue});
          box(68+i*177,by+72,83,26,i?C.leaf:C.coral,13);
          t(i?"轻读":"重读",68+i*177,by+72,83,26,15,{align:"center",ink:i?C.green:C.white});
          b("","beat:"+i,26+i*177,by,166,64,"quiet",null,{label:beat+(i?" 轻读":" 重读")});
        });
        if(demo){
          outline("听示范","sample",40,599,310,"play");
          primary(m.flow==="review"?"返回复习列表":"返回学习地图","demo-end",685);
          quiet("再听一遍","sample",744);
        } else{
          outline("听示范","sample",20,615,169,"play");outline("听我的录音","replay",201,615,169,"play");
          primary("完成并返回地图","complete",703);quiet("重说这句","record",754);
        }
        break;
      }
      case 7:{
        const queue=m.queue??samples(7);
        root("复习");art("review",153,116);
        t("待练词句",20,131,130,45,29,{bold:true});
        t(queue.length+" 项",20,179,130,34,19,{ink:C.slate});
        primary(queue.length?"开始复习":"回到学习",queue.length?"review-start":"tab:0",255);
        if(!queue.length)t("当前词句已练完",20,359,350,48,20,{align:"center",ink:C.slate});
        const visible=queue.slice(m.reviewOffset??0,(m.reviewOffset??0)+3);
        visible.forEach((entry,i)=>{
          const y=335+i*101;line(16,y,358);
          t(entry.english,16,y+11,300,51,entry.english.length>24?23:25,{serif:true,bold:true});
          t(entry.chinese,16,y+57,295,32,16,{ink:C.slate});
          b("","phrase:"+entry.id,12,y+7,295,83,"quiet",null,{label:entry.english+" 词句详情"});
          outline("","preview:"+entry.id,320,y+33,55,"volume");
          items.at(-1).label="试听 "+entry.english;
        });
        if(queue.length>3){
          b("上一组","review-prev",20,658,110,44,"outline",null,{disabled:!m.reviewOffset});
          t((m.reviewOffset??0)/3+1+" / "+Math.ceil(queue.length/3),137,658,116,44,16,{align:"center"});
          b("下一组","review-next",260,658,110,44,"outline",null,{disabled:(m.reviewOffset??0)+3>=queue.length});
        }
        tabs(1);break;
      }
      case 8:
        head("词句详情");art("phrase",84,109);
        wordExample(p.english,null,23,291,348,91,40);
        t(p.chinese,23,395,346,35,18,{ink:C.slate});
        outline("听示范","sample",83,461,224,"play");line(20,543,350);
        menuRow("来源课程",null,lessons[p.lesson].title,552,"source-course");
        primary("跟读这句","practice",646);tabs(1);break;
      case 9:
        head("跟读练习","1 / 1");line(56,111,278,C.rule,2);box(50,106,13,13,C.blue,7);
        art("practice",15,133);
        wordExample(p.english,null,25,381,341,89,40);
        t(p.chinese,25,478,340,33,18);
        outline("听示范","sample",23,544,344,"play");
        t("听完示范，试着说一遍。",23,623,344,42,17,{align:"center",ink:C.slate});
        primary(m.pending?"等待麦克风授权…":"开始录音",m.pending?"":"record",696,"mic");
        quiet("试用演示 · 无需麦克风","demo",757);break;
      case 10:
        root("我的");art("profile",13,124);
        t("滨水街区",220,164,158,48,32,{bold:true});t("已完成 "+done.length+" / 4",223,212,151,38,20,{ink:C.slate});
        for(let i=0;i<4;i++)box(27+i*86,306,79,10,i<done.length?C.blue:C.light,5);
        line(16,351,358);
        menuRow("学习进度","book","",359,"page:11");menuRow("练习设置","settings","",432,"page:12");menuRow("麦克风与隐私","mic","",505,"page:13");
        tabs(2);break;
      case 11:
        head("学习进度");line(18,89,355);
        t("滨水街区",24,98,280,47,30,{bold:true});t(done.length+" / 4 站完成",24,145,255,43,30,{bold:true});
        art("ticket",259,104);art("stamps",9,198);
        line(82,423,227,C.rule,2);
        [83,158,233,309].forEach((x,i)=>{
          box(x-12,411,24,24,done.includes(i)?C.blue:C.white,12,C.blue);
          t(String(i+1),x-12,411,24,24,15,{align:"center",ink:done.includes(i)?C.white:C.blue,bold:true});
        });
        t("站点记录",20,442,230,39,22,{bold:true});rows(done,13,487,true,false);line(18,672,354);
        t("复习记录",20,682,230,41,22,{bold:true});
        t(m.reviewed?.length?"已完成 "+m.reviewed.length+" 项复习":"暂无复习记录",20,716,350,28,16,{align:"center",ink:C.slate});
        tabs(2);break;
      case 12:case 16:
        head("练习设置");line(17,101,356);
        icon("volume",24,130,30);t("播放",74,121,200,44,23,{bold:true});line(17,171,356);
        menuRow("默认播放速度",null,m.speed===.65?"慢速":"正常速度",176,"page:16");
        icon("book",24,273,30);t("语言",74,264,210,44,23,{bold:true});line(17,318,356);
        menuRow("练习语言",null,"英语",320);menuRow("界面语言",null,"简体中文",382);
        art("settings",77,549);tabs(2);
        if(m.page===16){
          box(0,0,390,844,"#171d3f66");
          b("","back",0,34,390,522,"quiet",null,{label:"关闭速度选择"});
          box(0,560,390,284,C.white,22);box(175,569,40,5,"#d1d5dd",3);
          t("默认播放速度",20,588,350,38,20,{align:"center",bold:true});
          t("正常速度（1×）",26,640,245,50,17);t("慢速（0.65×）",26,694,245,50,17);
          art("speed-normal",288,650);art("speed-slow",288,701);
          icon("check",342,m.speed===.65?703:653,25);
          line(16,691,357);line(16,744,357);
          b("","speed:1",16,638,359,52,"quiet",null,{label:"正常速度（1×）"});
          b("","speed:.65",16,693,359,51,"quiet",null,{label:"慢速（0.65×）"});
          quiet("取消","back",754);
        }break;
      case 13:
        head("麦克风与隐私");art("privacy",95,108);
        t("麦克风权限",21,283,348,53,38,{align:"center",bold:true});
        t(m.permission??"未开启",22,341,346,38,22,{align:"center",ink:C.slate});
        primary("打开系统设置","permission",399);
        line(18,490,355);t("录音处理",20,511,350,38,23,{bold:true});
        t("录音仅在本机回听。\n离开练习后清除。",20,552,350,70,18,{ink:C.slate});
        outline("使用免麦克风演示","demo",16,646,358);tabs(2);break;
      case 14:
        head("跟读回听");art("replay",105,103);
        wordExample(p.english,null,23,272,346,93,40);
        t("对照示范和本机录音",23,386,344,38,17);
        outline("听示范","sample",20,445,169,"play");outline("听我的录音","replay",201,445,169,"play");
        primary("完成复习","complete",689);quiet("再说一遍","record",747);break;
      default: throw new Error("Unknown page: "+m.page);
    }
    box(126,831,139,5,"#111111",3);
    return items;
  }
  return {C,layout,lessons,phrase,catalog,iconSvg,screenNames};
})();
if(typeof module!=="undefined")module.exports=Study;
