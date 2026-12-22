/* Correctifs des réponses françaises, exemples et compteurs QCM. */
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



    // Lot 1 : remplacement contextuel des distracteurs génériques (indices du QCM source).
    const contextualOptions={
     0:["dormir suffisamment","dormir trop peu","faire une sieste","rester éveillé"],
     2:["film comique","film dramatique","documentaire","film d’aventure"],
     3:["comique, burlesque","tragique, dramatique","sérieux, solennel","réaliste, fidèle"],
     4:["comédie","tragédie","drame","satire"],
     5:["mauvais état de santé, indisposition","bonne santé","fatigue passagère","blessure physique"],
     7:["se rendre à l’hôpital","quitter l’hôpital","consulter un médecin","être hospitalisé"],
     12:["feuilles mortes qui tombent","feuilles qui bourgeonnent","branches cassées","fleurs fanées"],
     13:["prendre une photo, filmer","dessiner un paysage","regarder une photo","imprimer un document"],
     14:["guérir, être réparé","tomber malade","s’aggraver","se blesser"],
     16:["peu importe, je m’en fiche pas mal","cela m’intéresse beaucoup","je suis absolument contre","je n’en ai aucune idée"],
     19:["méchant, malveillant, mesquin","gentil et attentionné","honnête et franc","timide et réservé"],
     23:["affection, amour","colère, irritation","jalousie, envie","mépris, dédain"],
     24:["aimer profondément","détester profondément","éviter quelqu’un","respecter une règle"],
     25:["aimer (forme littéraire)","haïr, détester","craindre, redouter","oublier, négliger"],
     26:["chance, destin, fortune","effort, persévérance","habitude, coutume","talent, compétence"],
     28:["magasin","école","hôpital","gare"],
     29:["urgent, soudain, brusque","lent, progressif","calme, paisible","habituel, régulier"],
     30:["sûrement, certainement","peut-être, éventuellement","rarement, parfois","immédiatement, sur-le-champ"],
     32:["indemne, sain et sauf","blessé, atteint","absent, introuvable","en retard, tardif"],
     33:["hier","demain","avant-hier","après-demain"],
     34:["bilan médical","ordonnance médicale","traitement médical","hospitalisation"],
     36:["assumer, prendre en charge","abandonner, renoncer","éviter, esquiver","confier à quelqu’un"],
     37:["akébie (plante grimpante et fruit)","érable japonais","bambou nain","fougère sauvage"],
     38:["autre, différent, distinct","identique, semblable","commun, partagé","principal, essentiel"],
     39:["policier, agent de police","pompier","facteur","conducteur de train"],
     40:["commissariat","tribunal","mairie","prison"],
     41:["solution, méthode de résolution","cause du problème","conséquence du problème","question sans réponse"],
     42:["immédiatement, sans attendre","progressivement, peu à peu","à l’avance, auparavant","finalement, en dernier lieu"],
     44:["usure","réparation","fabrication","nettoyage"],
     45:["douleur","guérison","démangeaison","fatigue"],
     47:["horizon","profondeur","orbite","surface"],
     49:["possession, détention","emprunt, prêt","vente, échange","perte, abandon"],
     50:["nature innée, don naturel, tempérament","compétence acquise par l’étude","habitude prise avec le temps","objectif fixé à l’avance"],
     51:["lame, tranchant","manche, poignée","fourreau, étui","garde, protection"],
     52:["certainement, à coup sûr","rarement, de temps en temps","peut-être, sans certitude","accidentellement, par hasard"]
    };
    Object.entries(contextualOptions).forEach(([rawIndex,options])=>{
     const i=Number(rawIndex),q=data[i];
     if(!q)return;
     q.fOptions=options.slice();
     q.fOptions[0]=q.meaning;
     delete optionOrders[i+"_f"];
     const pick=picks[i];
     if(pick&&pick.f!==q.meaning&&options.slice(1).includes(pick.f))delete pick.f;
    });

    // Corrections lexicales ciblées validées pendant l'audit.
    const setFrench=(word,meaning,options)=>{
     data.filter(q=>q.word===word).forEach(q=>{
      const i=data.indexOf(q),old=q.meaning,pick=picks[i];
      q.meaning=meaning;q.fOptions=options.slice();
      if(pick&&pick.f===old)pick.f=meaning;
      delete optionOrders[i+"_f"];
      if(results[i]===false&&pick&&pick.r===q.reading&&pick.f===meaning)results[i]=true;
     });
    };
    setFrench("文章","phrase, texte",["phrase, texte","paragraphe, section","conversation, dialogue","lettre, courrier"]);
    setFrench("運","chance, destin, fortune",["chance, destin, fortune","malchance, infortune","habitude, coutume","occasion, opportunité"]);
    setFrench("割と","plutôt, assez, relativement",["plutôt, assez, relativement","rarement","presque jamais","extrêmement"]);
    setFrench("意地悪","méchanceté ; méchant(e)",["méchanceté","gentillesse","politesse","honnêteté"]);
    setFrench("意地悪い","méchant(e), malveillant(e)",["méchant(e), malveillant(e)","bienveillant(e)","poli(e)","indifférent(e)"]);
    setFrench("日本人","personne japonaise ; Japonais(e)",["personne japonaise / Japonais(e)","personne chinoise / Chinois(e)","personne coréenne / Coréen(ne)","personne vietnamienne / Vietnamien(ne)"]);
    setFrench("日本語","langue japonaise",["langue japonaise","langue chinoise","langue coréenne","langue vietnamienne"]);
    setFrench("愛する","aimer profondément",["aimer profondément","détester","ignorer","craindre"]);
    data.filter(q=>q.word==="急").forEach(q=>{
     const i=data.indexOf(q);
     if((q.example||"").includes("急な坂道")){q.meaning="raide, abrupt";q.fOptions=["raide, abrupt","plat, horizontal","étroit, resserré","lisse, régulier"];}
     else if((q.example||"").includes("急な用事")){q.meaning="urgent, pressant";q.fOptions=["urgent, pressant","facultatif","habituel, ordinaire","lointain, éloigné"];}
     else {q.meaning="urgent, soudain, brusque";q.fOptions=["urgent, soudain, brusque","progressif, graduel","calme, tranquille","habituel, ordinaire"];}
     delete optionOrders[i+"_f"];
    });
    setFrench("喜劇映画","film comique",["film comique","film dramatique","documentaire","film d’horreur"]);
    data.filter(q=>q.word==="意味がある").forEach(q=>{
     const i=data.indexOf(q),old=q.meaning,pick=picks[i];
     q.meaning="avoir du sens, avoir une signification";
     q.fOptions=[q.meaning,"être inutile","être sans importance","être ordinaire"];
     if(pick&&pick.f===old)pick.f=q.meaning;
     delete optionOrders[i+"_f"];
    });
    // Exemples complétés/corrigés : phrase, romaji et français restent alignés.
    const examples={
     "病院を訪れる":["医者に診てもらうために、朝早く病院を訪れた。","Isha ni mite morau tame ni, asa hayaku byōin o otozureta.","Je me suis rendu à l’hôpital tôt le matin pour consulter un médecin."],
     "後輩":["先輩として、後輩に仕事の進め方を教えた。","Senpai to shite, kōhai ni shigoto no susumekata o oshieta.","En tant que senior, j’ai expliqué à mon junior comment organiser son travail."],
     "尊敬":["私は日本語の先生を心から尊敬しています。","Watashi wa Nihongo no sensei o kokoro kara sonkei shite imasu.","J’ai un profond respect pour mon professeur de japonais."],
     "確かめる":["出かける前に、窓を閉めたかどうか確かめた。","Dekakeru mae ni, mado o shimeta ka dō ka tashikameta.","Avant de sortir, j’ai vérifié si j’avais bien fermé la fenêtre."]
    };
    Object.entries(examples).forEach(([word,ex])=>data.filter(q=>q.word===word&&(!q.example||!q.exampleRomaji||!q.exampleFr)).forEach(q=>{[q.example,q.exampleRomaji,q.exampleFr]=ex;}));

    const meaningItem=data.find(q=>q.word==="意味がある");
    if(meaningItem){
     const meaningIndex=data.indexOf(meaningItem),oldMeaning=meaningItem.meaning,pick=picks[meaningIndex];
     meaningItem.meaning="avoir du sens";
     meaningItem.fOptions=["avoir du sens","être sans importance","être ordinaire","être inutile"];
     if(pick&&pick.f===oldMeaning)pick.f=meaningItem.meaning;
     if(results[meaningIndex]===false&&pick&&pick.r===meaningItem.reading&&pick.f===meaningItem.meaning)results[meaningIndex]=true;
    }

    const comedy=data.find(q=>q.word==="喜劇映画");
    if(comedy){
     const comedyIndex=data.indexOf(comedy),pick=picks[comedyIndex];
     comedy.meaning="film comique";
     comedy.fOptions[0]="film comique";
     comedy.exampleFr="Ce week-end, j'ai prévu d'aller voir un film comique au cinéma avec ma famille.";
     if(pick&&(pick.f==="comédie"||pick.f==="film comique, comédie"))pick.f="film comique";
     if(results[comedyIndex]===false){
      if(pick&&pick.r===comedy.reading&&pick.f==="film comique")results[comedyIndex]=true;
      else{
       delete results[comedyIndex];
       if(pick){
        if(pick.r!==comedy.reading)delete pick.r;
        if(pick.f!==comedy.meaning)delete pick.f;
       }
      }
     }
    }

    const hospital=data.find(q=>q.word==="病院を訪れる");
    if(hospital){hospital.meaning="se rendre à l’hôpital";hospital.fOptions[0]=hospital.meaning;hospital.example="医者に診てもらうために、朝早く病院を訪れた。";hospital.exampleRomaji="Isha ni mite morau tame ni, asa hayaku byōin o otozureta.";hospital.exampleFr="Je me suis rendu à l'hôpital tôt le matin pour consulter un médecin.";}
    const juniors=data.filter(q=>q.word==="後輩");
    if(juniors[0]){juniors[0].example="先輩として、後輩に仕事の進め方を教えた。";juniors[0].exampleRomaji="Senpai to shite, kōhai ni shigoto no susumekata o oshieta.";juniors[0].exampleFr="En tant que senior, j'ai expliqué à mon junior comment organiser son travail.";}
    if(juniors[1]){juniors[1].example="後輩が困っていたので、手伝ってあげた。";juniors[1].exampleRomaji="Kōhai ga komatte ita node, tetsudatte ageta.";juniors[1].exampleFr="Mon cadet était en difficulté, alors je l'ai aidé.";}
    const respect=data.find(q=>q.word==="尊敬");
    if(respect){respect.example="私は日本語の先生を心から尊敬しています。";respect.exampleRomaji="Watashi wa Nihongo no sensei o kokoro kara sonkei shite imasu.";respect.exampleFr="J'ai un profond respect pour mon professeur de japonais.";}
    const verify=data.find(q=>q.word==="確かめる");
    if(verify){verify.example="出かける前に、窓を閉めたかどうか確かめた。";verify.exampleRomaji="Dekakeru mae ni, mado o shimeta ka dō ka tashikameta.";verify.exampleFr="Avant de sortir, j'ai vérifié si j'avais bien fermé la fenêtre.";}

    const hand=CLASS_DATA.find(q=>q.word==="手に入れる");
    if(hand){hand.example="ずっと探していた本を、ようやく手に入れました。";hand.exampleRomaji="Zutto sagashite ita hon o, yōyaku te ni iremashita.";hand.exampleFr="J’ai enfin réussi à me procurer le livre que je cherchais depuis longtemps.";}
    const dispute=CLASS_DATA.find(q=>q.word==="争い");
    if(dispute){dispute.example="争いは、話し合いで解決したい。";dispute.exampleRomaji="Arasoi wa, hanashiai de kaiketsu shitai.";dispute.exampleFr="Je voudrais résoudre les conflits par le dialogue.";}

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
    CLASS_DATA.splice(0,CLASS_DATA.length,...CLASS_DATA.filter(q=>!slangWords.includes(q.word)&&q.word!=="其れな"));

    // Delegation de clic robuste pour les choix japonais/francais du QCM principal.
    ["readings","meanings"].forEach(id=>{
     const host=$(id);if(!host||host.__reliableChoiceClick)return;
     host.__reliableChoiceClick=true;
     host.addEventListener("click",event=>{
      const button=event.target.closest("button.choice");
      if(!button||button.disabled)return;
      event.preventDefault();event.stopImmediatePropagation();
      const type=id==="readings"?"r":"f",value=button.textContent.replace(/^\\d+\\.\\s*/,"");
      picks[index]=picks[index]||{};
      picks[index][type]=value;
      saveState();render();
     },true);
    });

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
    document.querySelectorAll("p").forEach(p=>p.textContent=p.textContent.replace("クラス学校 (635)","クラス学校 ("+CLASS_DATA.length+")").replace("QCM Kanji & Particules (1452)","QCM Kanji & Particules ("+data.length+")"));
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