/* Validation du mini-QCM de classe : la première option française affichée est la clé canonique. */
(function(){
 const frame=document.querySelector('iframe[title="Cours et exercices de japonais"]');
 if(!frame)return;
 function applyClassAnswerFix(){
  const doc=frame.contentDocument;
  if(!doc||!doc.body)return;
  const patch=doc.createElement('script');
  patch.textContent=`(function(){
   if(window.__siteClassFrenchAnswerFixV1)return;
   if(!Array.isArray(CLASS_DATA))return;
   window.__siteClassFrenchAnswerFixV1=true;
   let changed=0,cleared=0;
   CLASS_DATA.forEach((q,i)=>{
    if(!q||!Array.isArray(q.fOptions)||!q.fOptions.length)return;
    const displayedCorrect=q.fOptions[0];
    if(q.meaning!==displayedCorrect){
     q.meaning=displayedCorrect;
     changed++;
     const pick=classPicks[i]||{};
     if(classResults[i]===false&&pick.r===q.reading&&pick.f===displayedCorrect){
      delete classPicks[i];delete classResults[i];cleared++;
     }
    }
   });
   if(changed&&typeof saveClass==="function")saveClass();
   if(typeof renderClass==="function")renderClass();
   console.info("Site japonais : validation française du mini-QCM alignée.",{changed,cleared});
  })();`;
  doc.body.appendChild(patch);
 }
 frame.addEventListener('load',()=>setTimeout(applyClassAnswerFix,0));
 if(frame.contentDocument&&frame.contentDocument.readyState==="complete")setTimeout(applyClassAnswerFix,0);
})();