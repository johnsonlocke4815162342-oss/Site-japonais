/* Isole les expressions familières du QCM standard sans perdre la progression. */
(function(){
 const frame=document.querySelector('iframe[title="Cours et exercices de japonais"]');
 if(!frame)return;
 function applyFixes(){
  const doc=frame.contentDocument;
  if(!doc||!doc.body||!frame.contentWindow)return;
  const patch=doc.createElement('script');
  patch.textContent=`
   (function(){
    if(window.__siteJapaneseSlangFixV1)return;
    window.__siteJapaneseSlangFixV1=true;
    const slangWords=["それな","ガチ","ガチ勢","ガチで"];
    const oldLength=CLASS_DATA.length,oldIndex=classIndex;
    const map={};let next=0;
    CLASS_DATA.forEach((q,i)=>{if(!slangWords.includes(q.word))map[i]=next++;});
    const marker="site_japanese_slang_migrated_v1";
    if(localStorage.getItem(marker)!=="1"){
     const remap=(source,orders)=>{const out={};Object.entries(source||{}).forEach(([key,value])=>{const m=orders?/^(\\d+)_(r|f)$/.exec(key):/^(\\d+)$/.exec(key);if(!m)return;const ni=map[Number(m[1])];if(ni!==undefined)out[orders?ni+"_"+m[2]:ni]=value;});return out;};
     let mappedIndex=map[oldIndex];
     if(mappedIndex===undefined){for(let i=oldIndex+1;i<oldLength;i++)if(map[i]!==undefined){mappedIndex=map[i];break;}}
     if(mappedIndex===undefined){for(let i=oldIndex-1;i>=0;i--)if(map[i]!==undefined){mappedIndex=map[i];break;}}
     classIndex=mappedIndex===undefined?0:mappedIndex;
     classPicks=remap(classPicks,false);
     classResults=remap(classResults,false);
     classOptionOrders=remap(classOptionOrders,true);
     localStorage.setItem(marker,"1");
    }
    for(const q of CLASS_DATA)if(q.word==="それな")q.word="其れな";
    const kept=CLASS_DATA.filter(q=>!slangWords.includes(q.word)&&q.word!=="其れな");
    CLASS_DATA.splice(0,CLASS_DATA.length,...kept);
    const tab=$("tabClass");
    if(tab)tab.textContent="クラス学校 ("+CLASS_DATA.length+")";
    document.querySelectorAll("p").forEach(p=>p.textContent=p.textContent.replace("クラス学校 (635)","クラス学校 ("+CLASS_DATA.length+")"));
    if(typeof saveClass==="function")saveClass();
    updateGlobalStats();
   })();
  `;
  doc.body.appendChild(patch);
 }
 frame.addEventListener('load',applyFixes);
 if(frame.contentDocument&&frame.contentDocument.readyState==="complete")applyFixes();
})();