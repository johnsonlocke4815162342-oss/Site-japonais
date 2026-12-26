/* Validation des réponses françaises : aligner la clé sur le choix réellement proposé. */
(function(){
 const frame=document.querySelector('iframe[title="Cours et exercices de japonais"]');
 if(!frame)return;
 function applyClassAnswerFix(){
  const doc=frame.contentDocument;
  if(!doc||!doc.body)return;
  const patch=doc.createElement('script');
  patch.textContent=`(function(){
   if(window.__siteFrenchAnswerValidationV2||!Array.isArray(data))return;
   window.__siteFrenchAnswerValidationV2=true;
   let mainChanged=0,mainResultsReset=0,classChanged=0,classResultsReset=0;
   data.forEach((q,i)=>{
    if(!q||!Array.isArray(q.fOptions)||!q.fOptions.length)return;
    const canonical=q.fOptions[0];
    if(q.meaning!==canonical){
     q.meaning=canonical;
     mainChanged++;
    }
    const pick=picks&&picks[i];
    if(results&&results[i]===false&&pick&&pick.r===q.reading&&pick.f===canonical){
     delete results[i];
     mainResultsReset++;
    }
   });
   if(mainChanged&&typeof saveState==="function")saveState();
   if(mainChanged||mainResultsReset){
    if(typeof render==="function")render();
    if(typeof updateStats==="function")updateStats();
   }
   if(Array.isArray(CLASS_DATA)){
    CLASS_DATA.forEach((q,i)=>{
     if(!q||!Array.isArray(q.fOptions)||!q.fOptions.length)return;
     const canonical=q.fOptions[0];
     if(q.meaning!==canonical){q.meaning=canonical;classChanged++;}
     const pick=classPicks&&classPicks[i];
     if(classResults&&classResults[i]===false&&pick&&pick.r===q.reading&&pick.f===canonical){
      delete classResults[i];
      classResultsReset++;
     }
    });
    if((classChanged||classResultsReset)&&typeof saveClass==="function")saveClass();
    if((classChanged||classResultsReset)&&typeof renderClass==="function")renderClass();
   }
   console.info("Site japonais : clés françaises alignées sur les choix affichés.",{mainChanged,mainResultsReset,classChanged,classResultsReset});
  })();`;
  doc.body.appendChild(patch);
 }
 frame.addEventListener('load',()=>setTimeout(applyClassAnswerFix,0));
 if(frame.contentDocument&&frame.contentDocument.readyState==="complete")setTimeout(applyClassAnswerFix,0);
})();