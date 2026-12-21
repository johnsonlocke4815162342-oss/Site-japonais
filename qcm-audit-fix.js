/* Correctifs du QCM, séparation du slang et compteurs globaux. */
(function(){
 const frame=document.querySelector('iframe[title="Cours et exercices de japonais"]');
 if(!frame)return;
 function applyFixes(){
  const doc=frame.contentDocument;
  if(!doc||!doc.body||!frame.contentWindow)return;
  const patch=doc.createElement('script');
  patch.textContent=`
   (function(){
    if(window.__siteJapaneseAuditFixV3)return;
    window.__siteJapaneseAuditFixV3=true;

    data.forEach((q,i)=>{
     if(!Array.isArray(q.fOptions)||!q.fOptions.length)return;
     const previous=q.fOptions[0];
     const exact=q.fOptions.indexOf(q.meaning);
     if(exact>0){[q.fOptions[0],q.fOptions[exact]]=[q.fOptions[exact],q.fOptions[0]];}
     else if(exact<0){q.fOptions[0]=q.meaning;}
     const pick=picks[i];
     if(pick&&pick.f===previous)pick.f=q.meaning;
     if(results[i]===false&&pick&&pick.r===q.reading&&pick.f===q.meaning)results[i]=true;
    });

    const comedy=data.find(q=>q.word==="喜劇映画");
    if(comedy){
     const comedyIndex=data.indexOf(comedy),pick=picks[comedyIndex];
     comedy.meaning="film comique";
     comedy.fOptions[0]="film comique";
     comedy.exampleFr="Ce week-end, j'ai prévu d'aller voir un film comique au cinéma avec ma famille.";
     if(pick&&(pick.f==="comédie"||pick.f==="film comique, comédie"))pick.f="film comique";
     if(results[comedyIndex]===false&&pick&&pick.r===comedy.reading&&pick.f==="film comique")results[comedyIndex]=true;
    }

    const hand=CLASS_DATA.find(q=>q.word==="手に入れる");
    if(hand){hand.example="ずっと探していた本を、ようやく手に入れました。";hand.exampleRomaji="Zutto sagashite ita hon o, yōyaku te ni iremashita.";hand.exampleFr="J’ai enfin réussi à me procurer le livre que je cherchais depuis longtemps.";}
    const dispute=CLASS_DATA.find(q=>q.word==="争い");
    if(dispute){dispute.example="争いは、話し合いで解決したい。";dispute.exampleRomaji="Arasoi wa, hanashiai de kaiketsu shitai.";dispute.exampleFr="Je voudrais résoudre les conflits par le dialogue.";}

    const slangWords=["それな","ガチ","ガチ勢","ガチで"];
    const oldLength=CLASS_DATA.length;
    const oldIndex=classIndex;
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
    for(const q of CLASS_DATA){
     if(q.word==="それな"){
      q.word="其れな";
      q.example="友達が「この店のラーメンは本当においしい」と言ったので、「其れな」と答えた。";
      q.exampleRomaji="Tomodachi ga “kono mise no rāmen wa hontō ni oishii” to itta node, “sore na” to kotaeta.";
      q.exampleFr="Un ami a dit que les ramen de ce restaurant étaient vraiment délicieux. J’ai répondu : « Exactement ! »";
     }
     if(q.word==="ガチ"){q.meaning="pour de vrai, sérieux";q.example="その話はガチだよ。";q.exampleRomaji="Sono hanashi wa gachi da yo.";q.exampleFr="Cette histoire est vraie, je te le dis.";}
     if(q.word==="ガチ勢"){q.meaning="passionné très investi (notamment dans un jeu)";q.example="彼はゲームのガチ勢だ。";q.exampleRomaji="Kare wa gēmu no gachizei da.";q.exampleFr="C’est un joueur vraiment passionné et très investi.";}
     if(q.word==="ガチで"){q.meaning="vraiment, sérieusement (familier)";q.example="ガチで日本語が上手になりたい。";q.exampleRomaji="Gachi de Nihongo ga jōzu ni naritai.";q.exampleFr="Je veux vraiment progresser en japonais.";}
    }
    const kept=CLASS_DATA.filter(q=>!slangWords.includes(q.word)&&q.word!=="其れな");
    CLASS_DATA.splice(0,CLASS_DATA.length,...kept);

    const baseStats=updateGlobalStats;
    updateGlobalStats=function(){
     baseStats();
     const keys=Object.keys(classResults);
     const right=keys.filter(k=>classResults[k]).length;
     const wrong=keys.length-right;
     $("done").textContent=Number($("done").textContent)+keys.length;
     $("right").textContent=Number($("right").textContent)+right;
     $("wrong").textContent=Number($("wrong").textContent)+wrong;
     $("bar").style.width=(Number($("done").textContent)/Math.max(1,Number($("total").textContent))*100).toFixed(1)+"%";
    };
    updateStats=updateGlobalStats;
    const baseRenderClass=renderClass;
    renderClass=function(){baseRenderClass();updateGlobalStats();};
    const classTab=$("tabClass");
    if(classTab)classTab.textContent="クラス学校 ("+CLASS_DATA.length+")";
    document.querySelectorAll("p").forEach(p=>{p.textContent=p.textContent.replace("クラス学校 (635)","クラス学校 ("+CLASS_DATA.length+")").replace("QCM Kanji & Particules (1452)","QCM Kanji & Particules ("+data.length+")");});
    const quizTab=$("tabQuiz");
    if(quizTab)quizTab.textContent=quizTab.textContent.replace("1452",String(data.length));
    if(typeof saveState==="function")saveState();
    if(typeof saveClass==="function")saveClass();
    updateGlobalStats();
    render();
   })();
  `;
  doc.body.appendChild(patch);
 }
 frame.addEventListener('load',applyFixes);
 if(frame.contentDocument&&frame.contentDocument.readyState==="complete")applyFixes();
})();