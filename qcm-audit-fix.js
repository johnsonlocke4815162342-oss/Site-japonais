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
    if(window.__siteJapaneseAuditFixV5)return;
    window.__siteJapaneseAuditFixV5=true;
    // Ajouter le bouton dès le début : une erreur dans un autre correctif ne doit pas le masquer.
    const questionHead=document.getElementById("quizHead");
    if(questionHead){
     let resetButton=document.getElementById("resetCurrentQuestion");
     if(!resetButton){
      resetButton=document.createElement("button");
      resetButton.type="button";
      resetButton.id="resetCurrentQuestion";
      resetButton.textContent="↺ Réinitialiser";
      resetButton.title="Effacer uniquement les réponses de la question affichée";
      resetButton.setAttribute("aria-label","Réinitialiser uniquement la question affichée");
     }
     resetButton.style.cssText="display:inline-flex!important;visibility:visible!important;opacity:1!important;position:relative!important;z-index:5;align-items:center;justify-content:center;min-height:38px;margin:0;padding:7px 10px;border:1px solid #8b9ab8;border-radius:9px;background:#26344d;color:#fff;font-size:12px;font-weight:700;white-space:nowrap;cursor:pointer";
     const mainFoot=document.querySelector("#quiz .foot");
     const status=document.getElementById("status");
     if(mainFoot&&status){
      mainFoot.insertBefore(resetButton,status.nextSibling);
      mainFoot.style.display="flex";
      mainFoot.style.flexWrap="wrap";
      mainFoot.style.alignItems="center";
      mainFoot.style.justifyContent="space-between";
      mainFoot.style.gap="8px";
     }else if(mainFoot&&!mainFoot.contains(resetButton))mainFoot.appendChild(resetButton);
     else if(!mainFoot&&!questionHead.contains(resetButton))questionHead.insertAdjacentElement("afterend",resetButton);
     if(!resetButton.dataset.resetHandlerBound){
      resetButton.dataset.resetHandlerBound="true";
      resetButton.addEventListener("click",()=>{
       if(!window.confirm("Recommencer cette question ? Ta réponse et son résultat seront effacés. Ta progression sur les autres questions sera conservée."))return;
       const current=Number(index);
       Reflect.deleteProperty(picks,current); Reflect.deleteProperty(results,current);
       Reflect.deleteProperty(reversePicks,current); Reflect.deleteProperty(reverseResults,current);
       Reflect.deleteProperty(optionOrders,current+"_r"); Reflect.deleteProperty(optionOrders,current+"_f");
       Reflect.deleteProperty(reverseOrders,current);
       saveState(); render();
       if(typeof syncDropdownLabels==="function")syncDropdownLabels();
       if(typeof updateStats==="function")updateStats();
      });
     }
    }


    // Réinitialisation dédiée au mini-QCM de particules : elle fonctionne même après validation.
    const particleActions=document.querySelector("#particlesBlock .p-mini-quiz .actions");
    if(particleActions&&!document.getElementById("pqResetCurrent")){
     const resetParticle=document.createElement("button");
     resetParticle.type="button";
     resetParticle.id="pqResetCurrent";
     resetParticle.className="btn secondary";
     resetParticle.textContent="↺ Réinitialiser";
     resetParticle.title="Effacer uniquement la réponse et le résultat de la particule affichée";
     particleActions.insertBefore(resetParticle,document.getElementById("pqPrev"));
     const resetCurrentParticle=()=>{
      const list=typeof getFilteredPQ==="function"?getFilteredPQ():[];
      const item=list[pqIdx];
      if(!item)return;
      if(!window.confirm("Recommencer cette question de particules ? Ta réponse et son résultat seront effacés."))return;
      if(pqLocked){
       const wasCorrect=pqUserAns.join("、")===item.answers.join("、")||(item.alt&&pqUserAns.join("、")===item.alt);
       pqTotalCount=Math.max(0,pqTotalCount-1);
       if(wasCorrect)pqOkCount=Math.max(0,pqOkCount-1);
      }
      const mainIdx=PARTICLE_INDEX_MAP[item.id];
      if(typeof mainIdx==="number"){
       Reflect.deleteProperty(picks,mainIdx);
       Reflect.deleteProperty(results,mainIdx);
       Reflect.deleteProperty(optionOrders,mainIdx+"_r");
       Reflect.deleteProperty(optionOrders,mainIdx+"_f");
       if(typeof saveState==="function")saveState();
       if(typeof updateStats==="function")updateStats();
      }
      pqLocked=false;
      pqUserAns=new Array(item.answers.length).fill("");
      pqActiveSlot=0;
      const score=document.getElementById("pqScore");
      if(score)score.textContent="Score : "+pqOkCount+" / "+pqTotalCount;
      if(typeof renderParticleQuiz==="function")renderParticleQuiz();
     };
     resetParticle.addEventListener("click",resetCurrentParticle);
     const clearButton=document.getElementById("pqClear");
     if(clearButton)clearButton.onclick=resetCurrentParticle;
    }

    // Placer le bouton de remise à zéro du quiz JLPT sous la question et ses choix.
    const jlptResetButton=document.getElementById("jlptReset");
    const jlptFoot=document.querySelector("#jlptExBlock .foot");
    if(jlptResetButton&&jlptFoot)jlptFoot.insertAdjacentElement("afterend",jlptResetButton);

    // Couleur distincte des furigana : fonctionne sur tous les ruby/rt présents dans les blocs.
    if(!document.getElementById("siteFuriganaColor")){
     const style=document.createElement("style");style.id="siteFuriganaColor";
     style.textContent="ruby rt, rt{color:#ff9800!important;font-weight:600!important;font-size:.68em!important;}";
     document.head.appendChild(style);
    }

    // Mélanger la palette de particules à chaque affichage, sans modifier la réponse attendue.
    if(typeof renderParticleQuiz==="function"&&!window.__siteParticleShuffleWrapped){
     const originalParticleRender=renderParticleQuiz;
     renderParticleQuiz=function(){
      for(let i=PARTICLE_KEYS.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[PARTICLE_KEYS[i],PARTICLE_KEYS[j]]=[PARTICLE_KEYS[j],PARTICLE_KEYS[i]];}
      return originalParticleRender();
     };
     window.__siteParticleShuffleWrapped=true;
    }

    // Le mini-QCM de classe utilise aussi une nouvelle disposition après réinitialisation.
    const classActions=document.querySelector("#classBlock .actions");
    if(classActions&&!document.getElementById("classResetCurrent")){
     const classReset=document.createElement("button");classReset.type="button";classReset.id="classResetCurrent";
     classReset.className="btn secondary";classReset.textContent="↺ Réinitialiser";
     classActions.insertBefore(classReset,classActions.firstChild);
     classReset.addEventListener("click",()=>{
      if(!window.confirm("Recommencer cette question ? Ta réponse sera effacée, sans toucher aux autres questions."))return;
      Reflect.deleteProperty(classPicks,classIndex);Reflect.deleteProperty(classResults,classIndex);
      Reflect.deleteProperty(classOptionOrders,classIndex+"_r");Reflect.deleteProperty(classOptionOrders,classIndex+"_f");
      saveClass();renderClass();
     });
    }

    // Photographier l'ancien état avant toute correction des données.
    // Cela permet de migrer proprement les réponses enregistrées devenues obsolètes.
    const __siteJapanesePreviousState=data.map((q,i)=>({
     reading:q.reading,
     meaning:q.meaning,
     pick:picks[i]?{...picks[i]}:null,
     result:Object.prototype.hasOwnProperty.call(results,i)?results[i]:undefined
    }));

    data.forEach((q,i)=>{
     if(!Array.isArray(q.fOptions)||!q.fOptions.length)return;
     const exact=q.fOptions.indexOf(q.meaning);
     if(exact>0){[q.fOptions[0],q.fOptions[exact]]=[q.fOptions[exact],q.fOptions[0]];}
     else if(exact<0){q.fOptions[0]=q.meaning;}
     // Ne jamais réécrire les réponses déjà enregistrées ni leurs résultats.
    });



    // Corrections des questions de particules : nombre de blancs et particules cohérents.
    const particleQuestionFixes={"60":{"q":"試験 [......] 合格すること [......] できませんでした。","romaji":"Shiken [___] gōkaku suru koto [___] dekimasen deshita.","fr":"Je n’ai pas réussi à l’examen.","answers":["に","が"],"explain":"に marque l’examen visé par 合格する ; が marque la proposition nominalisée 合格すること avec できる."},"80":{"q":"わたし [......] 試験 [......] 合格すること [......] できませんでした。","romaji":"Watashi [___] shiken [___] gōkaku suru koto [___] dekimasen deshita.","fr":"Je n’ai pas réussi à l’examen.","answers":["は","に","が"],"explain":"は marque le thème ; に accompagne 合格する pour l’examen ; が marque 合格すること dans la construction できる."},"136":{"q":"時計の修理 [......] いつできますか。","romaji":"Tokei no shūri [___] itsu dekimasu ka?","fr":"Quand la réparation de la montre sera-t-elle prête ?","answers":["は"],"explain":"は marque le thème. いつ est ici une expression interrogative de temps et ne demande pas de particule après lui."},"140":{"q":"スキー [......] 行って、足 [......] けがしてしまいました。","romaji":"Sukī [___] itte, ashi [___] kega shite shimaimashita.","fr":"Je suis allé skier et je me suis blessé à la jambe.","answers":["に","を"],"explain":"に entre dans l’expression スキーに行く ; を marque la partie du corps touchée dans 足をけがする."},"161":{"q":"わたしは昨日、友達 [......] 会いました。","romaji":"Watashi wa kinō, tomodachi [___] aimashita.","fr":"J’ai rencontré un ami hier.","answers":["に"],"explain":"に marque la personne rencontrée avec 会う. 昨日 est une expression de temps qui ne prend pas に dans cette phrase."}};
    if(Array.isArray(PARTICLE_QUIZ)){
     Object.entries(particleQuestionFixes).forEach(([raw,fix])=>{
      const item=PARTICLE_QUIZ.find(q=>q.id===Number(raw));
      if(item)Object.assign(item,fix);
     });
    }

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
     /* Réponse historique conservée. */
    });


    // Lot 2 : distracteurs contextuels pour les entrées suivantes du QCM.
    const contextualOptions2={
     54:["être enveloppé de brouillard","être baigné de soleil","être couvert de neige","être plongé dans l’obscurité"],
     56:["pupille, prunelle, yeux","paupière","sourcil","cils"],
     61:["excusez-moi, pardon","merci beaucoup","bienvenue","à bientôt"],
     66:["lâche, poltron, peureux","courageux, audacieux","prudent, prévoyant","patient, persévérant"],
     67:["Bouclier d’or (système de censure internet en Chine)","réseau ferroviaire chinois","monnaie ancienne chinoise","muraille historique de Chine"],
     68:["attaque, assaut","défense, protection","retraite, repli","négociation, dialogue"],
     74:["termite","fourmi","abeille","papillon"],
     75:["chaud, doux (temps, ambiance)","froid et glacial","humide et pluvieux","sec et venteux"],
     76:["repas chaud, riz chaud","repas froid","riz cru","plat sucré"],
     78:["découverte","disparition","invention fictive","confirmation"],
     81:["heureux, de bon augure","malheureux, regrettable","ordinaire, banal","inquiétant, préoccupant"],
     82:["rétablissement, guérison, reprise","aggravation","diagnostic","prévention"],
     84:["craindre, redouter, avoir peur de","espérer, souhaiter","admirer, apprécier","oser, tenter"],
     85:["vide","plein","surface","matière"],
     86:["fiction, invention, chose imaginaire","témoignage réel","document historique","preuve scientifique"],
     88:["néant, nihilisme, vacuité","abondance, richesse","optimisme, espoir","activité, mouvement"],
     89:["protection (divine)","punition","prophétie","jugement"],
     90:["avoir, exister, se trouver (choses)","disparaître","manquer de","appartenir à quelqu’un"],
     92:["être contagieux, s’attraper (maladie)","être immunisé","se rétablir","être allergique"],
     93:["laid","élégant","agréable","harmonieux"],
     95:["soi-même, par soi-même","ensemble, en groupe","à l’étranger","par hasard"],
     96:["soi-même, moi-même","quelqu’un d’autre","tout le monde","personne en particulier"],
     97:["soi-même, soi personnellement","les autres","la société","la famille"],
     99:["persévérer, faire de son mieux, tenir bon","abandonner rapidement","se reposer longuement","hésiter sans agir"],
     100:["peu importe, cela m’est bien égal","cela me passionne","je suis très inquiet","je suis entièrement d’accord"],
     102:["être absent, prendre un jour de congé, se reposer","travailler sans pause","se dépêcher","se présenter à un rendez-vous"],
     103:["tous deux","l’un seulement","aucun des deux","plusieurs autres"],
     106:["commercial, représentant de commerce","enseignant","infirmier","comptable"],
     109:["méchant, cruel, mesquin","gentil, attentionné","honnête, sincère","calme, réservé"],
     113:["s’enivrer, être ivre, avoir le mal des transports","avoir faim","être enrhumé","s’endormir profondément"],
     114:["s’animer, devenir plus vivant, monter (ambiance)","se calmer","se terminer","se disperser"],
     115:["arriver à, atteindre","partir de","traverser","s’éloigner de"],
     116:["particularité, originalité, caractère unique","banalité","ressemblance","uniformité"],
     118:["magasin, boutique","bureau","entrepôt","atelier"],
     119:["transformation, -isation (suffixe)","diminution","réparation","suppression"],
     120:["bagages, cargaison, charge","outil, instrument","vêtement","récompense"],
     122:["étage, niveau","entrée, sortie","couloir","escalier"],
     123:["grand froid, période la plus froide de l’hiver","forte chaleur estivale","saison des pluies","vent printanier"],
     124:["Chine (dynastie Han), homme","Japon ancien","Corée médiévale","empire romain"],
     126:["origine, cause, début","résultat final","solution proposée","conséquence lointaine"],
     128:["sûrement, certainement, sans doute","rarement","à peine","en vain"],
     130:["rendre","emprunter","acheter","jeter"],
     131:["nombreux, beaucoup, en grande quantité","rare, peu nombreux","identique","insuffisant"],
     132:["ranger, régler (un problème), terminer","salir, désordonner","commencer","reporter"],
     135:["tôt, rapide, prompt","tardif, lent","lourd, pesant","faible, fragile"],
     137:["bilan médical","opération chirurgicale","ordonnance","urgence médicale"],
     138:["assumer, prendre en charge","refuser toute responsabilité","se retirer","déléguer entièrement"],
     139:["akébie (liane et fruit sauvage)","cerisier japonais","pin noir","fleur de prunier"],
     143:["policier, agent de police","pompier","juge","ambulancier"],
     144:["commissariat","caserne de pompiers","tribunal","bureau municipal"],
     145:["solution, issue","problème initial","cause inconnue","obstacle supplémentaire"],
     149:["usure","nettoyage","assemblage","polissage neuf"],
     150:["douleur","soulagement","guérison","engourdissement"],
     153:["occasion, opportunité, chance","obligation","interdiction","retard"],
     154:["disposition innée, tempérament naturel","compétence apprise","habitude récente","objectif personnel"],
     155:["lame, épée","manche","fourreau","bouclier"],
     156:["certainement, toujours (selon contexte)","rarement","accidentellement","de temps en temps"],
     158:["être enveloppé dans le brouillard","être éclairé par le soleil","être couvert de fleurs","être balayé par le vent"],
     160:["pointe (d’une arme ou d’une critique)","poignée","manche","fourreau"]
    };
    Object.entries(contextualOptions2).forEach(([rawIndex,options])=>{
     const i=Number(rawIndex),q=data[i];
     if(!q)return;
     q.fOptions=options.slice();
     q.fOptions[0]=q.meaning;
     delete optionOrders[i+"_f"];
     const pick=picks[i];
     /* Réponse historique conservée. */
    });


    // Lot 3 : propositions contextualisées (suite de l’audit).
    const contextualOptions3={
     161:["hallebarde, lance","bouclier","arc","armure"],
     164:["réflexe pupillaire","vision nocturne","acuité visuelle","pression oculaire"],
     165:["dilatation pupillaire","contraction musculaire","baisse de vision","irritation des yeux"],
     167:["ne pas être en forme, mal fonctionner","fonctionner normalement","être parfaitement réglé","être neuf"],
     168:["se faire appeler, prétendre être, porter le nom de","renoncer à un titre","changer officiellement de métier","être choisi par quelqu’un"],
     169:["nouilles, pâtes","bouillon","riz cuit","farine"],
     171:["excusez-moi, pardon","merci beaucoup","bienvenue","au revoir"],
     172:["durcir, se solidifier, se figer","fondre, se liquéfier","se disperser","s’évaporer"],
     173:["enchevêtrement, embrouillement","alignement régulier","séparation nette","déroulement fluide"],
     175:["douloureux, pénible, dur","agréable, confortable","facile, sans effort","amusant, divertissant"],
     177:["continuer, se poursuivre, durer","s’arrêter brusquement","commencer à peine","disparaître rapidement"],
     181:["cuirassé","voilier","navire marchand","sous-marin de recherche"],
     182:["par hasard","exprès, volontairement","à l’avance","régulièrement"],
     185:["se perdre, perdre son chemin","trouver un raccourci","suivre un itinéraire","indiquer le chemin"],
     191:["ennemi, adversaire, rival","allié, partenaire","spectateur, témoin","médiateur"],
     192:["ne pas être de taille, ne pas arriver à la cheville de","être supérieur à","être égal à","être préféré à"],
     193:["envers, dos, arrière, dessous","face avant","centre, milieu","sommet, dessus"],
     194:["résultat contraire à celui espéré, revers","succès inattendu","résultat prévu","amélioration progressive"],
     196:["parvenir à, arriver (courrier, colis), atteindre","envoyer, expédier","retourner à l’expéditeur","rester en attente"],
     197:["signal vidéo","signal audio","courant électrique","connexion sans fil"],
     199:["confiance, foi, sincérité","méfiance, doute","mensonge, tromperie","indifférence"],
     201:["sembler, paraître","être certain","être démontré","être décidé"],
     203:["profond","superficiel","étroit","mince"],
     205:["amour romantique","amitié","admiration professionnelle","rivalité"],
     206:["vacances, congé","travail supplémentaire","rendez-vous","déménagement"],
     207:["être différent, se tromper","être identique","être d’accord","être certain"],
     209:["faire effet, être efficace","provoquer un effet contraire","être sans danger","être inefficace"],
     210:["bizarre, étrange ; changement","normal, habituel","identique, inchangé","ordinaire, banal"],
     211:["préparatifs","rangement après usage","annulation","retard"],
     212:["danger, dangereux","sécurité, sans risque","confort, aisance","prudence excessive"],
     214:["explication","question","réponse","traduction"],
     217:["rendre visite à, interroger","éviter quelqu’un","attendre quelqu’un","accompagner quelqu’un"],
     218:["fantastique, féerique","réaliste, quotidien","effrayant, sinistre","scientifique, précis"],
     219:["art, talent artistique, numéro","science exacte","travail administratif","sport collectif"],
     220:["art, beaux-arts","artisanat industriel","littérature classique","architecture uniquement"],
     221:["art abstrait","peinture de paysage","portrait réaliste","photographie documentaire"],
     226:["science","légende","croyance populaire","fiction"],
     228:["phrase d’exemple","titre de chapitre","règle grammaticale","liste de vocabulaire"],
     229:["surface, extérieur","profondeur","intérieur","volume"],
     230:["volume (mesure)","poids","longueur","température"],
     232:["rétrécir, se contracter","s’étirer","s’élargir","se déplier"]
    };
    Object.entries(contextualOptions3).forEach(([rawIndex,options])=>{
     const i=Number(rawIndex),q=data[i];
     if(!q)return;
     q.fOptions=options.slice();
     q.fOptions[0]=q.meaning;
     delete optionOrders[i+"_f"];
     const pick=picks[i];
     /* Réponse historique conservée. */
    });


    // Lot 4A : propositions contextuelles supplémentaires.
    const contextualOptions4={
     235:["région, zone, quartier","pays, État souverain","continent","frontière"],
     237:["rester, subsister","disparaître","être détruit","être remplacé"],
     239:["ébullition","congélation","évaporation lente","condensation"],
     240:["cuisson mijotée","cuisson au gril","friture","cuisson à la vapeur"],
     242:["laver","sécher","repasser","plier"],
     243:["quatre saisons","douze mois","jours de la semaine","phases de la lune"],
     244:["demander, commander, confier","refuser catégoriquement","promettre spontanément","répondre à une question"],
     247:["gaspillage","économie","investissement","épargne"],
     250:["courbé, en forme d’arc","droit, rectiligne","vertical","parallèle"],
     251:["mâle","femelle","petit","adulte"],
     252:["faire tomber","ramasser","soulever","rattraper"],
     253:["neige","pluie","grêle","brouillard"],
     255:["courage","peur","hésitation","prudence"],
     256:["courage","faiblesse","jalousie","impatience"],
     257:["peu, faible quantité","beaucoup, grande quantité","ensemble, totalité","excès"],
     261:["vêtements","chaussures uniquement","accessoires","uniforme scolaire uniquement"],
     262:["dieu, divinité","humain","esprit malveillant","ancêtre humain"],
     263:["instrument de musique","appareil ménager","outil de jardinage","instrument de mesure"],
     264:["chanson populaire, chant","discours politique","poème épique","musique instrumentale"],
     269:["brusquement, sans prévenir","progressivement","à l’avance","régulièrement"],
     270:["naturellement, évidemment","exceptionnellement","peut-être","à contrecœur"],
     272:["liquide","solide","gaz","poudre"],
     273:["fuselage","aile","train d’atterrissage","cabine passagers"],
     274:["anticorps","globule rouge","plaquette sanguine","hormone"],
     275:["uniforme","vêtement de cérémonie","vêtement de sport","vêtement de nuit"],
     276:["extérieur, dehors","intérieur","centre","sous-sol"],
     281:["enviable, qui fait envie","décevant","inquiétant","indifférent"],
     285:["amélioration","détérioration","suppression","remplacement"]
    };
    Object.entries(contextualOptions4).forEach(([rawIndex,options])=>{
     const i=Number(rawIndex),q=data[i];
     if(!q)return;
     q.fOptions=options.slice();q.fOptions[0]=q.meaning;
     delete optionOrders[i+"_f"];
     const pick=picks[i];/* Réponse historique conservée. */
    });


    // Lot 5 : propositions contextuelles vérifiées à partir des exemples.
    const contextualOptions5={
     285:["amélioration","détérioration","suppression","retour à l’état initial"],
     287:["croissance, développement d’un être vivant","vieillissement","reproduction artificielle","maladie"],
     288:["seulement, rien que","presque, environ","déjà, auparavant","encore, toujours"],
     295:["effort","repos","chance","résultat"],
     297:["sagesse, ingéniosité","ignorance","maladresse","hasard"],
     301:["Okinawa","Hokkaidō","Kyoto","Osaka"],
     302:["dialecte d’Okinawa","dialecte du Kansai","japonais standard","dialecte de Tōhoku"],
     305:["patronne d’auberge traditionnelle","cliente d’auberge","serveuse débutante","propriétaire d’un magasin"],
     308:["petit coq dans sa basse-cour","personne très humble","chef respecté partout","personne sans ambition"],
     309:["achèvement, finalisation","commencement","suspension temporaire","annulation"],
     315:["préparation","rangement final","improvisation","annulation"],
     317:["ignorance","connaissance approfondie","expérience pratique","sagesse"],
     318:["domaine, secteur","frontière","région administrative uniquement","résultat"],
     320:["livrer, remettre, déclarer","recevoir, accepter","emprunter","récupérer soi-même"],
     322:["remplir un rôle, jouer son rôle","abandonner ses fonctions","changer de poste","prendre le contrôle"],
     323:["rôle, fonction","objectif","résultat","règle"],
     327:["dinosaure","mammifère préhistorique","reptile actuel","fossile végétal"],
     328:["solution, réponse ; compréhension","question","erreur","hypothèse non vérifiée"],
     329:["sophora du Japon (arbre)","cerisier","érable","pin"],
     330:["fois, tour","jour","personne","lieu"],
     331:["arbre, bois","herbe","fleur","graine"],
     332:["pistachier de Chine","sophora du Japon","cerisier japonais","bambou"],
     333:["confucianisme, lettré","bouddhisme","shintoïsme","taoïsme"],
     335:["éducation et formation","punition","divertissement","évaluation"],
     336:["établissement, fondation d’un système ou d’une théorie","destruction","révision temporaire","abandon"],
     337:["cactus","orchidée","fougère","mousse"],
     338:["forêt de feuillus caducs","forêt de conifères","prairie alpine","forêt tropicale"],
     339:["accident","prévention","assurance","règlement"],
     341:["médecine","biologie végétale","chimie industrielle","géographie"],
     343:["acculer, pousser dans une situation difficile","accueillir chaleureusement","libérer d’une obligation","récompenser"],
     344:["point de vue, perspective","conclusion","preuve","sujet de conversation"]
    };
    Object.entries(contextualOptions5).forEach(([rawIndex,options])=>{
     const i=Number(rawIndex),q=data[i];if(!q)return;
     q.fOptions=options.slice();q.fOptions[0]=q.meaning;
     delete optionOrders[i+"_f"];
     const pick=picks[i];/* Réponse historique conservée. */
    });


    // Lot 6 : distracteurs contextualisés et corrections de japonais vérifiées.
    const contextualOptions6={
     345:["région, province","ville, centre urbain","préfecture uniquement","pays étranger"],
     347:["adaptation, conformité","opposition, résistance","improvisation","isolement"],
     350:["résonner, retentir","se taire","s’éteindre","se rapprocher"],
     351:["feuille (d’arbre ou de plante)","racine","branche","fleur"],
     352:["plusieurs mois","quelques jours","plusieurs années","une semaine"],
     355:["inverse, contraire","identique","similaire","simultané"],
     358:["moyen, dans la moyenne","exceptionnel","extrême","insuffisant"],
     359:["griller, torréfier (graines, feuilles)","bouillir","faire mijoter","cuire à la vapeur"],
     360:["court","long","large","haut"],
     362:["sommeil","éveil","rêve","fatigue"],
     364:["campagne, région rurale","centre-ville","zone industrielle","quartier commercial"],
     366:["multiple, pluriel","unique, singulier","vide","individuel"],
     368:["de premier plan mondial, parmi les meilleurs au monde","local, peu connu","en déclin","ordinaire"],
     369:["nombre de caractères","nombre de mots","nombre de pages","nombre de paragraphes"],
     370:["de premier plan mondial, parmi les meilleurs au monde","de niveau débutant","sans importance","de portée locale"],
     371:["érable","cerisier","pin","bambou"],
     373:["dire la vérité","cacher la vérité","poser une question","raconter une fiction"],
     374:["fruit, chair, contenu","écorce","graine","feuille"],
     375:["porter des fruits, mûrir","fleurir","se faner","être récolté"],
     376:["prétexte, excuse","raison véritable","preuve","promesse"],
     377:["maison familiale, chez ses parents","maison de vacances","logement étudiant","auberge"],
     381:["tourner, faire passer, faire circuler","couper, séparer","fixer, immobiliser","ranger, empiler"],
     382:["bénédiction divine","punition divine","prière","offrande"],
     383:["battement de cœur, bruit du cœur","bénédiction divine","respiration","pouls du poignet"],
     384:["fondamentalement, en principe","exceptionnellement","accidentellement","sans règle"],
     385:["esquiver, éviter","affronter directement","attraper","poursuivre"],
     387:["centre de l’écran","coin supérieur de l’écran","bord inférieur de l’écran","arrière de l’appareil"],
     388:["partage d’écran","capture d’écran","enregistrement audio","connexion réseau"],
     389:["meurtre, homicide","vol","accident","disparition"],
     391:["affaire de meurtre","affaire de vol","accident de la route","procès civil"],
     392:["différence entre termes consécutifs","somme des termes","produit des termes","moyenne des termes"],
     399:["montrer, présenter (poli)","cacher","emprunter","expliquer familièrement"],
     403:["consommation","production","économie","distribution"],
     405:["secret de la réussite, clé","obstacle","échec","résultat garanti"],
     406:["intention meurtrière","intention de protéger","peur","regret"],
     407:["avis, opinion","ordre","question","rumeur"],
     408:["roi adverse (échecs/shōgi)","roi allié","pion","cavalier"],
     410:["survivant","victime décédée","secouriste","témoin"],
     411:["fuir, s’échapper","s’approcher","rester sur place","revenir"],
     415:["lire l’ambiance, saisir la situation","ignorer les réactions","parler sans écouter","changer de sujet"],
     416:["demande, commande, requête","réponse, confirmation","refus catégorique","remerciement"]
    };
    Object.entries(contextualOptions6).forEach(([rawIndex,options])=>{
     const i=Number(rawIndex),q=data[i];if(!q)return;
     q.fOptions=options.slice();q.fOptions[0]=q.meaning;
     delete optionOrders[i+"_f"];
     const pick=picks[i];/* Réponse historique conservée. */
    });
    // Rectifie deux graphies japonaises incompatibles avec leur lecture et leur exemple.
    if(data[383]){data[383].word="心音";data[383].reading="しんおん";data[383].meaning="battement de cœur";data[383].fOptions=["battement de cœur","bénédiction divine","respiration","pouls du poignet"];data[383].example="赤ちゃんの心音を聴診器で聞いた。";data[383].exampleRomaji="Akachan no shin'on o chōshinki de kiita.";data[383].exampleFr="J’ai écouté les battements de cœur du bébé avec un stéthoscope.";delete optionOrders["383_f"];/* Réponse historique conservée. */}
    if(data[386]){data[386].word="交わす";data[386].reading="かわす";data[386].meaning="échanger (des mots, des regards, des promesses)";data[386].fOptions=[data[386].meaning,"esquiver","ignorer","interrompre"];data[386].example="駅で友人と挨拶を交わした。";data[386].exampleRomaji="Eki de yūjin to aisatsu o kawashita.";data[386].exampleFr="J’ai échangé des salutations avec un ami à la gare.";delete optionOrders["386_f"];/* Réponse historique conservée. */}
    if(data[411]){data[411].example="犬が公園から逃げ出した。";data[411].exampleRomaji="Inu ga kōen kara nigedashita.";data[411].exampleFr="Le chien s’est échappé du parc.";}


    // Lot 7 : retrait des derniers distracteurs génériques des entrées ciblées.
    const contextualOptions7={
     53:["oiseau","feuille","poisson","insecte"],
     55:["hallebarde, lance","épée","bouclier","arc"],
     57:["faible nombre d’enfants, baisse de la natalité","hausse du nombre de naissances","vieillissement de la population","migration vers les villes"],
     64:["gentillesse","cruauté","colère","jalousie"],
     73:["fourmi","abeille","guêpe","papillon"],
     195:["respect, estime","mépris","ignorance","indifférence"],
     378:["participation","absence","refus","annulation"],
     397:["lever la main, se porter volontaire","baisser la main","s’asseoir","prendre des notes"],
     398:["à la base, avant tout, en premier lieu","finalement, en conclusion","par hasard","progressivement"],
     417:["dans ce cas-là","en revanche","à l’avance","pour cette raison"],
     418:["exécution, mise en pratique","planification","annulation","observation"],
     420:["mise en œuvre, application","préparation","suspension","évaluation"],
     421:["porter ses fruits, aboutir","échouer","être interrompu","être reporté"],
     422:["irréaliste, détaché de la réalité","réaliste","pratique","concret"],
     426:["innocence, absence de culpabilité","culpabilité","preuve","soupçon"],
     429:["principe pratique, logique concrète","théorie abstraite","intuition","opinion personnelle"],
     437:["faire l’aumône, donner de l’argent","emprunter de l’argent","rembourser une dette","gagner de l’argent"],
     438:["les grands gaillards manquent parfois de finesse d’esprit","les personnes modestes sont toujours riches","l’argent résout tous les problèmes","la force physique garantit le succès"],
     439:["bienfait du ciel, manne céleste","catastrophe naturelle","travail humain","cadeau commercial"],
     442:["pendaison (peine capitale)","emprisonnement","amende","exil"],
     443:["étrangler à mort","sauver quelqu’un","serrer un objet","retenir son souffle"],
     446:["familier, bien connu","inconnu","exceptionnellement rare","nouveau et inédit"],
     448:["symptôme","traitement","diagnostic","prévention"],
     450:["hallucination","amnésie","insomnie","fièvre"]
    };
    Object.entries(contextualOptions7).forEach(([rawIndex,options])=>{
     const i=Number(rawIndex),q=data[i];if(!q)return;
     q.fOptions=options.slice();q.fOptions[0]=q.meaning;
     delete optionOrders[i+"_f"];
     /* Réponse historique conservée. */
    });


    // Lot 8 : distracteurs contextualisés (entrées 419–466).
    const contextualOptions8={
     419:["réalité","fiction","illusion","hypothèse"],
     427:["parent biologique","parent adoptif","tuteur légal","frère ou sœur"],
     430:["idéal","réalité","défaut","compromis"],
     431:["vérité profonde, universelle","mensonge","opinion personnelle","apparence trompeuse"],
     432:["physique (science)","chimie","biologie","géologie"],
     434:["cuisine, plat","musique","peinture","danse"],
     454:["mariage précoce","mariage tardif","mariage arrangé","divorce"],
     457:["ici, cette région","à l’étranger","dans le passé","ailleurs"],
     458:["métro","tramway","train à grande vitesse","bus"],
     459:["horizon","profondeur","sommet","littoral"],
     460:["cimetière","hôpital","temple","mairie"],
     464:["déplacement, transfert","immobilité","retour à l’origine","attente"],
     465:["déplacement, transfert","immobilité","stationnement","retard"],
     466:["annexe, rattaché, inclus","indépendant, séparé","supprimé","facultatif"]
    };
    Object.entries(contextualOptions8).forEach(([rawIndex,options])=>{
     const i=Number(rawIndex),q=data[i];if(!q)return;
     q.fOptions=options.slice();q.fOptions[0]=q.meaning;
     delete optionOrders[i+"_f"];/* Réponse historique conservée. */
    });

    // Corrections lexicales ciblées validées pendant l'audit.
    const setFrench=(word,meaning,options)=>{
     data.filter(q=>q.word===word).forEach(q=>{
      const i=data.indexOf(q),old=q.meaning,pick=picks[i];
      q.meaning=meaning;q.fOptions=options.slice();
      // Conserver les réponses et résultats historiques sans les réécrire.
      delete optionOrders[i+"_f"];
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


    // Lot 9 : distracteurs français contextualisés, indices 467 à 510.
    const contextualOptions9={
     467:["manque de sommeil","sommeil réparateur","excès de sommeil","rythme de sommeil régulier"],
     468:["trémolo (musique)","vibrato","glissando","staccato"],
     469:["ingratitude","reconnaissance","gratitude","bienveillance"],
     471:["recherche de faveur, flagornerie","accueil chaleureux","hospitalité sincère","remerciement"],
     474:["historique, dans l'histoire","géographique","préhistorique","contemporain"],
     480:["vendre","acheter","emprunter","louer"],
     483:["benjamin, dernier-né","aîné","enfant unique","enfant du milieu"],
     488:["frères et sœurs","parents et enfants","cousins et cousines","grands-parents"],
     489:["plus jeune sœur","sœur aînée","frère cadet","frère aîné"],
     493:["nom et prénom","adresse postale","date de naissance","numéro de téléphone"],
     495:["se vanter de, tirer orgueil de","avoir honte de","se méfier de","se souvenir de"],
     496:["pirate","marin","pêcheur","explorateur"],
     498:["roi des pirates","capitaine de navire","chef de port","chasseur de trésor"],
     500:["passer par, transiter par","quitter, partir de","arriver à, atteindre","faire demi-tour"],
     501:["banlieue, environs","centre-ville","zone industrielle","campagne éloignée"],
     502:["campagne proche, champs périurbains","centre-ville animé","zone portuaire","quartier résidentiel dense"],
     503:["à pied","en voiture","en train","à vélo"],
     504:["marcher sur la pointe des pieds","marcher à grands pas","marcher pieds nus","marcher en arrière"],
     507:["moyen de transport","itinéraire détaillé","titre de transport","horaire de départ"],
     508:["agriculture périurbaine","agriculture de montagne","agriculture tropicale","agriculture itinérante"],
     510:["étang, mare","rivière","cascade","source thermale"]
    };
    Object.entries(contextualOptions9).forEach(([key,options])=>{
     const q=data[Number(key)];
     if(q){q.fOptions=options.slice();q.fOptions[0]=q.meaning;delete optionOrders[Number(key)+"_f"];/* Réponse historique conservée. */}
    });


    // Lot 10 : distracteurs contextualisés et correction d'une traduction erronée.
    const contextualOptions10={
     511:["bibliothèque","librairie","salle de classe","médiathèque"],
     513:["intention, objectif","carte géographique","présage, signe","épreuve, examen"],
     516:["vue de côté, profil","vue de face","vue de dessus","plan en coupe"],
     517:["diagramme du yin et du yang","carte du monde","schéma électrique","arbre généalogique"],
     518:["commencer à pleuvoir ou neiger","cesser de pleuvoir","continuer à pleuvoir","se mettre à souffler (vent)"],
     521:["faire en sorte que, amener à (forme littéraire)","sembler, paraître","être contraint de","avoir l'intention de"],
     522:["détaillé, bien renseigné","vague, imprécis","mal informé","compliqué à comprendre"],
     528:["sérieusement, pour de vrai","par hasard","sans réfléchir","à contrecœur"],
     531:["mettre des vêtements, s'habiller","enlever ses vêtements","changer de vêtements","laver ses vêtements"],
     532:["vêtement traditionnel japonais (kimono)","uniforme scolaire","vêtement de sport","manteau d'hiver"],
     535:["ne pas arranger, être malcommode","être pratique, arranger","être disponible","être sans importance"],
     536:["la persévérance finit par payer","il faut agir sans attendre","l'union fait la force","mieux vaut prévenir que guérir"],
     538:["être reflété, apparaître à l'image","refléter volontairement quelque chose","se déplacer","se retourner"],
     540:["image, visuel","son, enregistrement audio","texte, document écrit","vidéo, séquence animée"],
     541:["phénomène","hypothèse","cause","conséquence"],
     542:["éléphant","rhinocéros","hippopotame","girafe"],
     543:["symbole, emblème","exemple, modèle","signe de ponctuation","illustration réaliste"],
     544:["agence de rupture (service spécialisé)","agence matrimoniale","agence de voyages","service de conseil scolaire"],
     545:["séparer, faire rompre","réunir, réconcilier","présenter l'un à l'autre","laisser se rencontrer"],
     546:["mystère, secret","explication scientifique","certitude","évidence"],
     547:["compagnon de voyage","guide touristique","organisateur du voyage","voyageur solitaire"],
     548:["cheveux","cuir chevelu","coiffure","perruque"],
     549:["abandonner, se résigner","persévérer, continuer","se préparer","se dépêcher"],
     550:["d'un seul coup, d'un seul impact","peu à peu","à plusieurs reprises","sans aucun effort"],
     551:["choc, impact","soulagement","satisfaction","déception légère"],
     553:["foudroyant, soudain, comme l'éclair","lent et progressif","prévu de longue date","régulier et habituel"],
     554:["fusillade, échange de tirs","négociation","course-poursuite","exercice de tir sportif"],
     556:["tir de couverture, appui-feu","aide médicale","renfort logistique","mission de reconnaissance"],
     557:["commencer à tirer / lancer, projeter","cesser de lancer","récupérer un objet","viser sans lancer"],
     558:["rapidement, à la hâte","lentement, sans se presser","prudemment, avec soin","régulièrement, chaque jour"],
     560:["arrière, derrière","devant, en face","à côté, latéralement","au-dessus, en haut"]
    };
    Object.entries(contextualOptions10).forEach(([rawIndex,options])=>{
     const i=Number(rawIndex),q=data[i];if(!q)return;
     q.fOptions=options.slice();q.fOptions[0]=q.meaning;
     delete optionOrders[i+"_f"];
     const pick=picks[i];/* Réponse historique conservée. */
    });
    const intention=data[513];
    if(intention&&intention.word==="意図"){intention.meaning="intention, objectif";intention.fOptions[0]=intention.meaning;}


    // Lot 11 : distracteurs contextuels et incohérences mot/lecture détectées.
    const contextualOptions11={
     562:["être à fond dedans, être accro en ce moment","avoir un accident","être prudent","être en retard"],
     566:["dur, ferme, rigide","mou, souple","fragile, cassant","léger, peu dense"],
     568:["existence, présence","absence, disparition","apparence extérieure","souvenir du passé"],
     570:["résidu frit de graisse (spécialité culinaire)","huile végétale pure","pâte de haricots","poisson séché"],
     573:["porter sur la tête / se superposer","retirer de la tête","poser à côté","tenir à la main"],
     574:["en vain, inutilement","avec soin, attentivement","intentionnellement, exprès","rapidement, à la hâte"],
     577:["aphrodisiaque","remède contre la fièvre","somnifère","produit désinfectant"],
     578:["nord","sud","est","ouest"],
     579:["qui ne le cède en rien à, tout aussi remarquable","nettement inférieur à","sans aucun rapport avec","plus ancien que"],
     584:["début du travail, début des cours","fin de la journée","pause de midi","jour de congé"],
     585:["premier train (du matin)","dernier train (du soir)","train express","train de marchandises"],
     586:["ouvrir, tenir (un événement), fonder","fermer à clé","démolir","annuler"],
     587:["s'ouvrir, se développer, s'éclaircir","fermer complètement","se rétrécir","se cacher"],
     589:["détester, avoir en aversion","apprécier","pardonner","envier"],
     590:["humanité, genre humain","animalité","société moderne","population locale"],
     593:["héros, grand homme","personnage secondaire","adversaire","spectateur"],
     594:["battement, pulsation","respiration","mouvement musculaire","circulation sanguine"],
     601:["bâcler, faire à la légère (argot)","réviser soigneusement","terminer à temps","reporter un travail"],
     602:["raccourcissement, réduction de durée","prolongement","augmentation","interruption définitive"],
     603:["nouvel employé, recrue","employé expérimenté","directeur général","collègue retraité"],
     606:["sécurité, sûreté","danger","incertitude","urgence"],
     609:["rapide, vitesse","lent, lenteur","distance","direction"],
     610:["réponse, réplique","question","message initial","pièce jointe"],
     611:["document, dossier","enveloppe","formulaire oral","signature"],
     612:["demande de service, faveur","ordre officiel","remerciement","plainte"],
     614:["détails, précisions","résumé général","introduction","conclusion"],
     615:["entretien, dialogue, discussion","monologue","discours officiel","annonce publicitaire"],
     616:["histoire de fantômes, récit surnaturel","conte pour enfants","récit historique","article scientifique"],
     618:["taches de rousseur","rides","grains de beauté","cicatrices"],
     620:["cumuler / avoir du mal à, ne pas pouvoir","réussir facilement","être obligé de","avoir l'habitude de"],
     621:["cumul de fonctions","changement de poste","démission","promotion"],
     622:["guerre","paix","trêve","alliance"],
     623:["copieusement, à fond, solidement","avec parcimonie","sans appétit","à contrecœur"],
     627:["nombreux, parmi beaucoup","un seul, unique","très peu nombreux","exactement deux"],
     628:["impression","intention","mémoire","prévision"],
     629:["sœurs","frères","parents","cousins"],
     632:["bois, petit bosquet","forêt dense","prairie","jardin potager"],
     636:["plante","animal","minéral","champignon"],
     637:["eau chaude","eau froide","eau gazeuse","eau salée"],
     639:["changement, modification","confirmation","annulation","conservation"],
     640:["complexe","simple","évident","identique"],
     641:["conquête, domination","retrait","coopération","protection"],
     644:["jugement, décision","hésitation","intuition","souvenir"]
    };
    Object.entries(contextualOptions11).forEach(([rawIndex,options])=>{
     const i=Number(rawIndex),q=data[i];if(!q)return;
     q.fOptions=options.slice();q.fOptions[0]=q.meaning;
     delete optionOrders[i+"_f"];
     const pick=picks[i];/* Réponse historique conservée. */
    });
    if(data[562]&&data[562].reading==="はまりちゅう"){data[562].word="ハマり中";data[562].meaning="être à fond dedans, être accro en ce moment";data[562].fOptions[0]=data[562].meaning;}
    if(data[623]&&data[623].reading==="がっつり"){data[623].word="がっつり";data[623].meaning="copieusement, à fond, solidement";data[623].fOptions[0]=data[623].meaning;}
    if(data[601]&&data[601].reading==="さくる"){data[601].word="サクる";data[601].meaning="bâcler, faire à la légère (argot)";data[601].fOptions[0]=data[601].meaning;}
    if(data[647]&&data[647].reading==="あめとら"){data[647].word="アメトラ";data[647].meaning="style traditionnel américain (Ametora)";data[647].fOptions[0]=data[647].meaning;}


    // Lot 12 : choix français contextualisés et incohérences mot/lecture/exemple (indices 645-730).
    const contextualOptions12={
     645:["résultat, conséquence","cause, origine","objectif, intention","méthode, procédure"],
     646:["résolution, règlement","problème, difficulté","discussion, débat","prévention, précaution"],
     648:["être attrapé, être arrêté / s'accrocher","attraper quelqu'un, arrêter","laisser partir, libérer","éviter, esquiver"],
     649:["déclaration, prononcé (jugement ou diagnostic)","demande, requête","excuse, justification","promesse, engagement"],
     650:["regret","soulagement","fierté","satisfaction"],
     651:["vif, éclatant, brillant","terne, pâle","sombre, obscur","flou, indistinct"],
     652:["refuser, décliner","accepter, consentir","proposer, inviter","hésiter, réfléchir"],
     653:["partenaire, interlocuteur, adversaire","spectateur, observateur","professeur, enseignant","collègue, employé"],
     654:["touriste","guide touristique","habitant local","employé d'hôtel"],
     656:["quelques jours","plusieurs semaines","toute la journée","un instant"],
     657:["amoureux, partenaire amoureux","ami d'enfance","collègue de travail","membre de la famille"],
     658:["beaucoup de monde, foule","petit groupe","personne seule","couple"],
     660:["atmosphère, air","océan, mer","sol, terrain","espace, univers"],
     661:["continent","île","péninsule","archipel"],
     662:["grande quantité","petite quantité","quantité exacte","absence de stock"],
     663:["très, terrible, difficile","facile, simple","calme, tranquille","inutile, superflu"],
     664:["mont Fuji","montagne en général","lac","volcan en activité"],
     667:["école primaire","collège","lycée","université"],
     668:["étudier l'histoire","enseigner les sciences","apprendre une langue","faire des recherches médicales"],
     670:["employé de magasin, vendeur","client","directeur d'entreprise","livreur"],
     671:["roman","poème","article de journal","manuel scolaire"],
     672:["important, précieux","inutile, sans valeur","ordinaire, banal","dangereux, risqué"],
     673:["ramasser, recueillir","jeter, abandonner","cacher, dissimuler","emprunter, louer"],
     674:["promenade, balade","voyage d'affaires","déménagement","course à pied"],
     675:["attendre","se dépêcher","partir immédiatement","accompagner"],
     676:["attirer, séduire","repousser, éloigner","ignorer, négliger","effrayer"],
     677:["nettoyage, ménage","cuisine","lessive","réparation"],
     678:["lettre","journal","livre","carte géographique"],
     679:["salle de classe","bibliothèque","bureau du professeur","gymnase"],
     680:["cours, leçon","examen","vacances scolaires","réunion de parents"],
     681:["chérir, prendre soin de, respecter","négliger, abandonner","critiquer sévèrement","oublier rapidement"],
     682:["déménagement","voyage","rénovation","achat immobilier"],
     684:["bon à rien, inutile","indispensable","compétent, efficace","expérimenté"],
     687:["période, saison, moment","accident","lieu, endroit","personne concernée"],
     688:["homicide volontaire, meurtre","accident de la route","vol, cambriolage","disparition"],
     689:["ambulance","camion de pompiers","voiture de police","taxi"],
     691:["j'ai tout mangé / j'ai fini mon assiette","j'ai été surpris","j'ai goûté un plat","j'ai ressenti quelque chose"],
     693:["attraper, arrêter, saisir","relâcher, libérer","rater, manquer","s'échapper"],
     694:["bonne fortune, chance","malchance","effort personnel","obligation"],
     695:["nécessaire, indispensable","facultatif","inutile","interdit"],
     697:["grande bataille de monstres","course de monstres","film documentaire","histoire d'amour"],
     698:["aider, prêter main-forte","refuser d'aider","demander de l'argent","donner un ordre"],
     700:["sens, signification","prononciation","orthographe","origine géographique"],
     702:["relâcher, libérer, lâcher","attraper, saisir","attacher, retenir","cacher, enfermer"],
     703:["rebrousser chemin, revenir sur ses pas","continuer tout droit","prendre un raccourci","s'arrêter pour se reposer"],
     704:["trimestre, semestre scolaire","année civile","vacances d'été","jour férié"],
     705:["lancer, jeter / baisser les bras","attraper, recevoir","porter, transporter","ramasser, recueillir"],
     707:["urgent, soudain, escarpé","lent, progressif, doux","ordinaire, habituel","stable, régulier"],
     709:["maladroit, peu habile, embarrassant","excellent, remarquable","rapide, efficace","précis, soigneux"],
     710:["heurter, entrer en collision","éviter un obstacle","dépasser quelqu'un","se réconcilier"],
     711:["sens de la vue, perception visuelle","sens de l'ouïe","sens du toucher","sens de l'odorat"],
     712:["art","science","artisanat industriel","sport"],
     713:["crime, délit","protection","prévention","jugement"],
     716:["attendre","construire","se tenir debout","partir"],
     717:["être construit, s'élever","démolir","être détruit","être déplacé"],
     718:["fort, puissant, résistant","faible, fragile","léger, doux","instable"],
     719:["après-midi","matin","soirée","minuit"],
     720:["usine","magasin","bureau","entrepôt"],
     721:["pupille (de l'œil)","paupière","iris uniquement","cornée"],
     722:["est apparu, s'est montré","a disparu","a été caché","a été oublié"],
     723:["anguille","saumon","thon","carpe"],
     724:["pression, extraction, teinture shibori","cuisson à la vapeur","fermentation","congélation"],
     725:["farce, mascarade","aventure","vérité","promesse"],
     727:["congé payé","congé maladie","jour férié","heure supplémentaire"],
     728:["courtiser, séduire, insister longuement","saluer poliment","se disputer","se réconcilier"],
     730:["sous-titre (d'une œuvre)","titre principal","résumé","préface"]
    };
    Object.entries(contextualOptions12).forEach(([rawIndex,options])=>{
     const i=Number(rawIndex),q=data[i];if(!q)return;
     q.fOptions=options.slice();q.fOptions[0]=q.meaning;
     delete optionOrders[i+"_f"];
     /* Réponse historique conservée. */
    });
    // Corrections certaines déduites conjointement de la lecture, du sens et de l'exemple.
    const entryFixes12={
     596:{word:"網羅",reading:"もうら",meaning:"couvrir ou recenser exhaustivement"},
     597:{word:"征服する",reading:"せいふくする",meaning:"conquérir, soumettre"},
     655:{word:"平日",reading:"へいじつ",meaning:"jour de semaine (ouvré)"},
     659:{word:"大晦日",reading:"おおみそか",meaning:"réveillon du Nouvel An (31 décembre)"},
     665:{word:"山の麓",reading:"やまのふもと",meaning:"au pied de la montagne"},
     669:{word:"流水",reading:"りゅうすい",meaning:"eau courante"},
     683:{word:"家族",reading:"かぞく",meaning:"famille"},
     685:{word:"法医学者",reading:"ほういがくしゃ",meaning:"médecin légiste"},
     686:{word:"研究者",reading:"けんきゅうしゃ",meaning:"chercheur"},
     690:{word:"愚か",reading:"おろか",meaning:"insensé, sot, stupide"},
     696:{word:"我慢",reading:"がまん",meaning:"patience, retenue, supporter"},
     701:{word:"尻目",reading:"しりめ",meaning:"du coin de l'œil, avec dédain"},
     708:{word:"押す",reading:"おす",meaning:"pousser, appuyer"},
     714:{word:"兼務",reading:"けんむ",meaning:"cumuler des fonctions"},
     715:{word:"小さい町",reading:"ちいさいまち",meaning:"petite ville, petit bourg"},
     719:{word:"午後",reading:"ごご",meaning:"après-midi"},
     726:{word:"冒険",reading:"ぼうけん",meaning:"aventure"},
     730:{word:"副題",reading:"ふくだい",meaning:"sous-titre (d'une œuvre)"}
    };
    Object.entries(entryFixes12).forEach(([rawIndex,fix])=>{
     const i=Number(rawIndex),q=data[i];if(!q)return;
     q.word=fix.word;q.reading=fix.reading;q.meaning=fix.meaning;
     if(Array.isArray(q.fOptions))q.fOptions[0]=fix.meaning;
     delete optionOrders[i+"_r"];delete optionOrders[i+"_f"];
     /* Réponse historique conservée. */
    });
    if(data[596])data[596].example="この報告書は、関連資料を幅広く網羅している。";
    if(data[596])data[596].exampleRomaji="Kono hōkokusho wa, kanren shiryō o habahiroku mōra shite iru.";
    if(data[596])data[596].exampleFr="Ce rapport couvre un large éventail de documents pertinents.";
    if(data[597])data[597].example="彼は長い戦いの末、その国を征服した。";
    if(data[597])data[597].exampleRomaji="Kare wa nagai tatakai no sue, sono kuni o seifuku shita.";
    if(data[597])data[597].exampleFr="Après une longue bataille, il a conquis ce pays.";
    if(data[655]){data[655].example="平日は仕事で忙しいので、週末に買い物に行く。";data[655].exampleRomaji="Heijitsu wa shigoto de isogashii node, shūmatsu ni kaimono ni iku.";data[655].exampleFr="En semaine, je suis occupé par le travail, alors je fais les courses le week-end.";}
    if(data[659]){data[659].example="大晦日は家族と一緒にそばを食べる。";data[659].exampleRomaji="Ōmisoka wa kazoku to issho ni soba o taberu.";data[659].exampleFr="Le soir du 31 décembre, je mange des soba avec ma famille.";}
    if(data[665]){data[665].example="山の麓に小さな温泉宿がある。";data[665].exampleRomaji="Yama no fumoto ni chiisana onsen-yado ga aru.";data[665].exampleFr="Il y a une petite auberge thermale au pied de la montagne.";}
    if(data[669]){data[669].example="冷たい流水で野菜をさっと洗った。";data[669].exampleRomaji="Tsumetai ryūsui de yasai o satto aratta.";data[669].exampleFr="J'ai rapidement lavé les légumes à l'eau courante froide.";}
    if(data[683]){data[683].example="休日は家族と過ごすことが多い。";data[683].exampleRomaji="Kyūjitsu wa kazoku to sugosu koto ga ōi.";data[683].exampleFr="Je passe souvent mes jours de repos avec ma famille.";}
    if(data[685]){data[685].example="法医学者が事件の原因を詳しく調べた。";data[685].exampleRomaji="Hōigakusha ga jiken no gen'in o kuwashiku shirabeta.";data[685].exampleFr="Le médecin légiste a examiné en détail les causes de l'affaire.";}
    if(data[686]){data[686].example="多くの研究者が新しい方法を探っている。";data[686].exampleRomaji="Ōku no kenkyūsha ga atarashii hōhō o sagutte iru.";data[686].exampleFr="De nombreux chercheurs explorent de nouvelles méthodes.";}
    if(data[690]){data[690].example="今思えば、とても愚かな判断だった。";data[690].exampleRomaji="Ima omoeba, totemo oroka na handan datta.";data[690].exampleFr="Avec le recul, c'était une décision vraiment stupide.";}
    if(data[696]){data[696].example="もう少しだけ我慢すれば終わります。";data[696].exampleRomaji="Mō sukoshi dake gaman sureba owarimasu.";data[696].exampleFr="Si vous patientez encore un peu, ce sera terminé.";}
    if(data[701]){data[701].example="彼は彼女を尻目にかけて通り過ぎた。";data[701].exampleRomaji="Kare wa kanojo o shirime ni kakete tōrisugita.";data[701].exampleFr="Il est passé devant elle sans lui accorder d'attention.";}
    if(data[708]){data[708].example="ドアを押して中に入ってください。";data[708].exampleRomaji="Doa o oshite naka ni haitte kudasai.";data[708].exampleFr="Poussez la porte pour entrer.";}
    if(data[714]){data[714].example="彼は営業と広報を兼務している。";data[714].exampleRomaji="Kare wa eigyō to kōhō o kenmu shite iru.";data[714].exampleFr="Il cumule les fonctions commerciales et de relations publiques.";}
    if(data[715]){data[715].example="山あいの小さい町に静かな駅がある。";data[715].exampleRomaji="Yamaai no chiisai machi ni shizuka na eki ga aru.";data[715].exampleFr="Il y a une gare calme dans une petite ville de montagne.";}
    if(data[726]){data[726].example="未知の世界へ飛び出すような冒険に憧れる。";data[726].exampleRomaji="Michi no sekai e tobidasu yō na bōken ni akogareru.";data[726].exampleFr="Je rêve d'une aventure qui me ferait partir vers un monde inconnu.";}
    if(data[730]){data[730].example="その映画には長い副題がついている。";data[730].exampleRomaji="Sono eiga ni wa nagai fukudai ga tsuite iru.";data[730].exampleFr="Ce film possède un long sous-titre.";}

    const contextualOptions13={
     452:["tôt le matin, à l’aube","fin de soirée","milieu de journée","après-midi"],
     647:["style traditionnel américain (Ametora)","style vestimentaire japonais traditionnel","tenue de cérémonie formelle","mode sportive contemporaine"],
     655:["jour de semaine (ouvré)","week-end","jour férié","vacances scolaires"],
     659:["réveillon du Nouvel An (31 décembre)","jour de l’An (1er janvier)","veille de Noël","fête du printemps"],
     690:["insensé, sot, stupide","sage, raisonnable","prudent, réfléchi","intelligent, perspicace"],
     701:["du coin de l’œil, avec dédain","droit dans les yeux","avec admiration","avec inquiétude"],
     706:["dimanche","lundi","mardi","samedi"],
     708:["pousser, appuyer","tirer","soulever","tourner"],
     726:["aventure","routine quotidienne","précaution","planification"],
     732:["chauffeur, conducteur","passager","mécanicien","contrôleur"],
     733:["transport, acheminement","stockage","emballage","tri"],
     738:["unité principale (téléphone)","combiné secondaire","chargeur","antenne extérieure"],
     743:["organiser, tenir (un événement)","annuler un événement","reporter un événement","participer à un événement"],
     746:["avoir l’esprit vif, comprendre rapidement","avoir une excellente mémoire","être très bavard","être distrait"],
     747:["position, statut social","revenu","profession","réputation"],
     748:["du berceau à la tombe","du matin au soir","d’une année à l’autre","d’un endroit à l’autre"],
     750:["lieu de rendez-vous","lieu de départ","point d’arrivée","lieu de repos"],
     751:["rendre la faveur, rendre la pareille","remercier simplement","offrir un cadeau sans raison","oublier un service reçu"],
     752:["passez une bonne année","joyeux anniversaire","bon voyage","bonne soirée"],
     753:["banquet de bienvenue","repas d’adieu","réunion de travail","cérémonie de remise de prix"],
     755:["information, renseignements","opinion personnelle","rumeur","conseil"],
     758:["réflexion approfondie, prudence","décision impulsive","réflexion superficielle","intuition immédiate"],
     759:["rassasié, avoir le ventre plein","affamé","assoiffé","fatigué"],
     767:["poser, mettre, publier (un contenu)","retirer, enlever","cacher, dissimuler","effacer, supprimer"],
     769:["cachet, rémunération d’un artiste","prix du billet","frais de déplacement","salaire mensuel"],
     771:["fiabilité, crédibilité","popularité","notoriété","utilité"],
     772:["accueil, souhaiter la bienvenue","refuser","ignorer","chasser"],
     773:["acclamations, cris de joie","silence","murmures","sifflets de désapprobation"],
     781:["inciter, encourager, pousser à","décourager","retarder","interdire"],
     782:["être fondé sur, se baser sur","s’écarter de","contredire","ignorer"]
    };
    Object.entries(contextualOptions13).forEach(([rawIndex,options])=>{
     const i=Number(rawIndex),q=data[i];if(!q)return;
     q.fOptions=options.slice();q.fOptions[0]=q.meaning;
     delete optionOrders[i+"_f"];
    });

    const contextualOptions14={
     812:["Je bois du jus tous les jours.","Je bois du café chaque matin.","Je mange des fruits tous les jours.","Je prépare du jus pour mes amis."],
     813:["J’écris un rapport.","Je lis un rapport.","Je corrige un rapport.","Je remets un rapport."],
     814:["J’ai besoin d’un dictionnaire.","J’ai acheté un dictionnaire.","J’ai emprunté un dictionnaire.","J’ai perdu un dictionnaire."],
     815:["J’ai fermé la fenêtre.","J’ai ouvert la fenêtre.","J’ai nettoyé la fenêtre.","J’ai regardé par la fenêtre."],
     816:["Veuillez apposer votre sceau.","Veuillez signer le document.","Veuillez remplir ce formulaire.","Veuillez remettre ce dossier."],
     817:["J’appuie sur le bouton.","Je tourne le bouton.","Je retire le bouton.","Je répare le bouton."],
     818:["Veuillez éteindre la lumière.","Veuillez allumer la lumière.","Veuillez ouvrir la porte.","Veuillez fermer la fenêtre."],
     819:["J’ai passé un examen.","J’ai préparé un examen.","J’ai corrigé un examen.","J’ai annulé un examen."],
     820:["Je veux un ordinateur.","J’utilise un ordinateur.","J’ai acheté un ordinateur.","Je répare un ordinateur."],
     821:["La clé a été retrouvée.","La clé a été perdue.","La clé a été cassée.","La clé a été cachée."],
     822:["On voit la montagne.","La montagne est cachée par les nuages.","Je monte à la montagne.","La montagne est très proche."],
     823:["Des fleurs sont écloses.","Les fleurs sont tombées.","Les fleurs sont fanées.","Les fleurs ont été plantées."],
     824:["Un bébé est né.","Un bébé dort.","Un bébé sourit.","Un bébé grandit."],
     825:["La cérémonie de mariage commence.","La cérémonie de mariage est terminée.","La cérémonie de mariage est reportée.","La cérémonie de mariage est annulée."],
     826:["Le train s’est arrêté.","Le train est parti.","Le train est arrivé.","Le train est en retard."],
     827:["L’immeuble a été construit.","L’immeuble a été démoli.","L’immeuble a été rénové.","L’immeuble est en vente."],
     828:["J’étudie le japonais.","J’enseigne le japonais.","Je parle japonais.","Je traduis le japonais."],
     829:["Je comprends les kanji.","J’écris les kanji.","Je lis les kanji.","J’apprends les kanji par cœur."],
     830:["Je m’absente du travail.","Je commence le travail.","Je quitte mon emploi.","Je travaille à domicile."]
    };
    Object.entries(contextualOptions14).forEach(([rawIndex,options])=>{
     const i=Number(rawIndex),q=data[i];if(!q)return;
     q.fOptions=options.slice();q.fOptions[0]=q.meaning;
     delete optionOrders[i+"_f"];
    });

    // Entrée 741 : retirer la note parasite et rétablir le lemme 満ちる.
    if (data[740]) Object.assign(data[740], {
      word: "満ちる",
      reading: "みちる",
      meaning: "être plein, se remplir ; atteindre son comble",
      rOptions: ["みちる", "みたす", "みちた", "みつる"],
      example: "会場は期待と喜びに満ちていた。",
      exampleRomaji: "Kaijō wa kitai to yorokobi ni michite ita.",
      exampleFr: "La salle était remplie d’attente et de joie."
    });
    // 木の本（きのもと） : sens confirmé « au pied / à la racine de l’arbre ».
    if (data[1114]) Object.assign(data[1114], {
      meaning: "au pied de l’arbre, à la racine de l’arbre",
      example: "木の本に小さな花が咲いている。",
      exampleRomaji: "Ki no moto ni chiisana hana ga saite iru.",
      exampleFr: "De petites fleurs poussent au pied de l’arbre."
    });
    const contextualOptions15 = {
      70: ["étonnamment, merveilleusement, à un point incroyable", "progressivement", "rarement", "à peine"],
      110: ["proche, intime, en bons termes", "en conflit", "éloigné", "indifférent"],
      120: ["bagages, cargaison, charge", "conteneur", "emballage", "livraison"],
      125: ["prière, vœu, souhait", "plainte", "réponse", "interdiction"],
      133: ["indemne", "blessé", "malade", "absent"],
      159: ["contradiction", "accord", "cohérence", "concordance"],
      215: ["remplacer, succéder à", "accompagner", "imiter", "rester à sa place"],
      265: ["interprétation", "composition", "répétition", "partition"],
      289: ["société savante, congrès académique", "association sportive", "entreprise commerciale", "établissement scolaire"],
      292: ["allié, partisan, ami", "adversaire", "rival", "opposant"],
      361: ["puissance, impact, force expressive", "faiblesse", "monotonie", "insignifiance"],
      390: ["meurtrier", "victime", "témoin", "enquêteur"],
      413: ["être inférieur à, le céder à", "être supérieur à", "être égal à", "dépasser"],
      423: ["stade expérimental", "phase de préparation", "phase de validation", "phase de commercialisation"],
      428: ["bananier (à fruits)", "palmier", "bambou", "érable"],
      461: ["agitation, trouble, émotion", "calme", "stabilité", "sérénité"],
      470: ["faveur, bienfait, gratitude", "reproche", "rancune", "ingratitude"],
      526: ["examen, test", "cours", "diplôme", "bulletin scolaire"],
      533: ["attacher, fixer, allumer", "détacher", "éteindre", "enlever"],
      597: ["conquérir, soumettre", "protéger", "libérer", "négocier"],
      599: ["déficit, manque, trou financier", "excédent", "bénéfice", "réserve"],
      626: ["observation (astronomique/météo)", "observation biologique", "étude géologique", "analyse historique"],
      740: ["être plein, se remplir ; atteindre son comble", "se vider", "se refroidir", "diminuer progressivement"],
      741: ["précieux, de grande valeur", "ordinaire", "sans importance", "facile à remplacer"],
      749: ["division (unité militaire)", "service administratif", "équipe sportive", "association civile"],
      764: ["champ de bataille", "terrain de jeu", "lieu de travail", "zone de rassemblement"],
      778: ["pitoyable, honteux, lamentable", "admirable", "courageux", "impressionnant"],
      783: ["mariage, se marier", "divorce", "célibat", "séparation"],
      784: ["assez, plutôt ; très (selon le contexte)", "à peine", "rarement", "presque pas"],
      785: ["finalement, au bout du compte", "au départ", "entre-temps", "provisoirement"],
      786: ["jeunes, jeunesse", "personnes âgées", "adultes", "parents"],
      787: ["publication, publier (en ligne)", "consulter", "supprimer", "enregistrer"],
      788: ["habitué, client régulier", "nouveau client", "client occasionnel", "visiteur de passage"],
      789: ["service à la clientèle, accueil des clients", "gestion des stocks", "comptabilité", "livraison"],
      791: ["prendre du temps, coûter", "être gratuit", "être disponible", "être terminé"],
      792: ["apparition, jouer dans un film ou une émission", "réalisation", "montage", "production"],
      794: ["anonyme, anonymat", "identifié", "officiel", "public"],
      796: ["système de valeurs, vision des choses", "habitudes", "emploi du temps", "mémoire"],
      797: ["acuité visuelle, vue", "ouïe", "odorat", "goût"],
      799: ["déclaration officielle, communiqué", "rumeur", "conversation privée", "question"],
      800: ["du même âge (familier)", "plus âgé", "plus jeune", "supérieur hiérarchique"],
      801: ["administration de médicaments, traitement médicamenteux", "diagnostic", "examen", "prévention"],
      802: ["administrer (un médicament, un vaccin, etc.)", "retirer", "interrompre", "refuser"],
      803: ["grave, sérieux, critique", "superficiel", "léger", "anodin"],
      805: ["quotidien, vie de tous les jours", "exceptionnel", "occasionnel", "inhabituel"],
      1114: ["au pied de l’arbre, à la racine de l’arbre", "tronc", "branche", "écorce"],
      1259: ["pas appétissant, désagréable", "délicieux", "savoureux", "appétissant"]
    };
    Object.entries(contextualOptions15).forEach(([rawIndex, options]) => {
      const i = Number(rawIndex), q = data[i];
      if (!q) return;
      q.fOptions = options.slice();
      q.fOptions[0] = q.meaning;
      delete optionOrders[i + "_f"];
    });

    const lexicalCorrections = {
      479: { word: "船医", reading: "せんい", meaning: "médecin de bord (sur un navire)", rOptions: ["せんい", "しかい", "ふない", "せんじ"] },
      563: { word: "決める", reading: "きめる", meaning: "décider, fixer", rOptions: ["きめる", "きまる", "きめた", "きめよう"] },
      619: { word: "兼任", reading: "けんにん", meaning: "cumuler plusieurs fonctions", rOptions: ["けんにん", "けんむ", "けんじん", "けんに"] },
      665: { word: "山の麓", reading: "やまのふもと", meaning: "pied de la montagne", rOptions: ["やまのふもと", "やまのもと", "やまのすそ", "やまのふち"] },
      666: { word: "家元", reading: "いえもと", meaning: "chef d’une école traditionnelle, maître d’une lignée artistique", rOptions: ["いえもと", "いえのもと", "いえも", "かもと"], example: "茶道の家元が伝統を守っている。", exampleRomaji: "Sadō no iemoto ga dentō o mamotte iru.", exampleFr: "Le maître de l’école de thé préserve la tradition." },
      666: { word: "家元", reading: "いえもと", meaning: "chef d’une école traditionnelle, maître d’une lignée artistique", rOptions: ["いえもと", "いえのもと", "いえも", "かもと"], example: "茶道の家元が伝統を守っている。", exampleRomaji: "Sadō no iemoto ga dentō o mamotte iru.", exampleFr: "Le maître de l’école de thé préserve la tradition." },
      692: { word: "完食しました", reading: "かんしょくしました", meaning: "finir entièrement son repas", rOptions: ["かんしょくしました", "かんしょくした", "かんしょくします", "かんしょくする"] },
      699: { word: "大盛り", reading: "おおもり", meaning: "grande portion (supplément de riz ou de nouilles)", rOptions: ["おおもり", "おおもる", "おおもりい", "おおもりょう"] },
      714: { word: "兼務", reading: "けんむ", meaning: "cumuler plusieurs fonctions", rOptions: ["けんむ", "けんにん", "けんぶ", "けんめい"] },
      735: { word: "開始", reading: "かいし", meaning: "début, commencement", rOptions: ["かいし", "かいじ", "かいさい", "かいしょ"] },
      740: { word: "満ちる", reading: "みちる", meaning: "être plein, se remplir ; atteindre son comble", rOptions: ["みちる", "みたす", "みちた", "みつる"] },
      741: { meaning: "précieux, de grande valeur" }
    };
    Object.entries(lexicalCorrections).forEach(([rawIndex, correction]) => {
      const q = data[Number(rawIndex)];
      if (q) Object.assign(q, correction);
    });
    const contextualOptions16 = {
      6: ["avoir du sens", "être sans importance", "être ordinaire", "être inutile"],
      479: ["médecin de bord (sur un navire)", "dentiste", "médecin militaire", "médecin de famille"],
      563: ["décider, fixer", "hésiter", "annuler", "reporter"],
      619: ["cumuler plusieurs fonctions", "se spécialiser dans une fonction", "transférer un service", "démissionner"],
      665: ["pied de la montagne", "sommet de la montagne", "versant de la montagne", "sentier de montagne"],
      666: ["chef d’une école traditionnelle, maître d’une lignée artistique", "membre d’une famille ordinaire", "propriétaire d’une maison", "responsable d’une entreprise"],
      666: ["chef d’une école traditionnelle, maître d’une lignée artistique", "membre d’une famille ordinaire", "propriétaire d’une maison", "responsable d’une entreprise"],
      692: ["finir entièrement son repas", "laisser des restes", "commencer à manger", "commander un plat"],
      699: ["grande portion (supplément de riz ou de nouilles)", "petite portion", "portion normale", "plat à emporter"],
      714: ["cumuler plusieurs fonctions", "remplacer temporairement un collègue", "partager les bénéfices", "changer de service"],
      734: ["sensation agréable en avalant (boisson ou nouilles)", "arrière-goût", "texture croquante", "odeur appétissante"],
      735: ["début, commencement", "conclusion", "interruption", "report"],
      740: ["être plein, se remplir ; atteindre son comble", "se vider", "se refroidir", "diminuer progressivement"],
      743: ["organiser, tenir un événement", "assister à un événement", "annuler un événement", "reporter un événement"],
      744: ["traitement médical, soins", "diagnostic médical", "examen médical", "prévention médicale"],
      1404: ["intelligemment, avec sagesse", "imprudemment", "négligemment", "maladroitement"]
    };
    Object.entries(contextualOptions16).forEach(([rawIndex, options]) => {
      const i = Number(rawIndex), q = data[i];
      if (!q) return;
      q.fOptions = options.slice();
      q.fOptions[0] = q.meaning;
      delete optionOrders[i + "_f"];
    });
    // Deux entrées ont un contenu adulte ou une source lexicale trop incertaine.
    [482, 596, 745].forEach(i => {
      if (data[i]) data[i].excludedForStudents = true;
    });

    const lexicalCorrections17 = {
      596: { word: "網羅する", reading: "もうらする", meaning: "couvrir exhaustivement, englober", rOptions: ["もうらする", "もうら", "ら", "もうらした"] },
      959: { word: "合う", reading: "あう", meaning: "correspondre, s’accorder, aller ensemble ; convenir", rOptions: ["あう", "あえる", "あった", "あわない"], example: "二人の意見が合った。", exampleRomaji: "Futari no iken ga atta.", exampleFr: "Les opinions des deux personnes concordaient." },
      978: { word: "結果", reading: "けっか", meaning: "résultat, conséquence", rOptions: ["けっか", "けつか", "けっが", "けっきょく"], example: "調査の結果、新しい事実が分かった。", exampleRomaji: "Chōsa no kekka, atarashii jijitsu ga wakatta.", exampleFr: "À la suite de l’enquête, un nouveau fait a été découvert." },
      985: { word: "盗む", reading: "ぬすむ", meaning: "voler, dérober", rOptions: ["ぬすむ", "ぬく", "ぬすめる", "ぬすんだ"], example: "人の物を盗んではいけません。", exampleRomaji: "Hito no mono o nusunde wa ikemasen.", exampleFr: "Il ne faut pas voler les affaires d’autrui." },
      993: { word: "割と", reading: "わりと", meaning: "relativement, plutôt, assez", rOptions: ["わりと", "わりに", "わりとい", "わると"], example: "この店は割と安いです。", exampleRomaji: "Kono mise wa warito yasui desu.", exampleFr: "Ce magasin est plutôt bon marché." },
      666: { word: "家元", reading: "いえもと", meaning: "chef d’une école traditionnelle, maître d’une lignée artistique", rOptions: ["いえもと", "いえのもと", "いえも", "かもと"], example: "茶道の家元が伝統を守っている。", exampleRomaji: "Sadō no iemoto ga dentō o mamotte iru.", exampleFr: "Le maître de l’école de thé préserve la tradition." },
      1014: { word: "温", reading: "ぬく", meaning: "idiot, imbécile (terme archaïque et péjoratif, à reconnaître plutôt qu’à employer)", rOptions: ["ぬく", "ぬくい", "ぬくみ", "ぬける"], example: "古い辞書には「温（ぬく）」という語が載っている。", exampleRomaji: "Furui jisho ni wa “nuku” to iu go ga notte iru.", exampleFr: "Un ancien dictionnaire répertorie le mot 温 (nuku)." },
      954: { word: "世界", meaning: "monde, société, univers ; mondial" },
      956: { word: "家", meaning: "maison, foyer ; famille, lignée" },
      957: { word: "寝足りる", meaning: "dormir suffisamment" },
      960: { word: "画質", meaning: "qualité d’image (photo, vidéo, film)" },
      962: { word: "見える", meaning: "être visible, être vu ; sembler, paraître" },
      964: { word: "困る", meaning: "être en difficulté, être embarrassé, ne pas savoir quoi faire" },
      965: { word: "色々", meaning: "divers, varié, de toutes sortes" },
      967: { word: "俺", meaning: "je, moi (registre familier, généralement masculin)" },
      968: { word: "気分", meaning: "humeur, état d’esprit, sensation" },
      971: { word: "怒った顔", meaning: "visage en colère, expression fâchée" },
      972: { word: "怒る", meaning: "se mettre en colère, se fâcher ; gronder" },
      973: { word: "喜劇映画", meaning: "film comique" },
      974: { word: "喜劇的", meaning: "comique, digne d’une comédie" },
      975: { word: "喜劇", meaning: "comédie, œuvre comique" },
      977: { word: "意味がある", meaning: "avoir du sens, être significatif" },
      979: { word: "桜", meaning: "cerisier ; fleurs de cerisier" },
      980: { word: "魔法使い", meaning: "magicien, sorcier" },
      981: { word: "写真", meaning: "photographie, photo" },
      982: { word: "取る", meaning: "prendre, saisir, obtenir (selon le contexte)" },
      983: { word: "終わる", meaning: "finir, se terminer, prendre fin" },
      984: { word: "散る", meaning: "tomber (pour les fleurs ou les feuilles), se disperser" },
      986: { word: "話す", meaning: "parler, converser" },
      987: { word: "咲く", meaning: "fleurir, s’épanouir" },
      988: { word: "撮る", meaning: "photographier, filmer, enregistrer" },
      989: { word: "大丈夫", meaning: "tout va bien ; être en sécurité, aller bien" },
      990: { word: "勝るとも劣らぬ", reading: "まさるともおとらぬ", meaning: "ne pas être inférieur à, égaler en qualité", rOptions: ["まさるともおとらぬ", "まさるともおとらない", "まさる", "おとらぬ"] },
      991: { word: "仕事", meaning: "travail, emploi, tâche" },
      992: { word: "一人", meaning: "une personne ; seul, tout seul" },
      994: { word: "休み中", meaning: "pendant la pause, en congé, temporairement fermé" },
      995: { word: "忘れる", meaning: "oublier, laisser derrière soi" },
      997: { word: "告知板", meaning: "panneau d’affichage, tableau d’annonces" },
      999: { word: "時間", meaning: "temps, durée, intervalle" },
      1000: { word: "時", meaning: "moment, temps, occasion" },
      1001: { word: "お酒", meaning: "alcool, saké" },
      1002: { word: "鱈", meaning: "morue, cabillaud (poisson)" },
      1003: { word: "話", meaning: "conversation, histoire, propos" },
      1005: { word: "愛情", meaning: "affection, amour" },
      1006: { word: "愛する", meaning: "aimer, chérir" },
      1007: { word: "愛す", meaning: "aimer" },
      1008: { word: "運ぶ", meaning: "transporter, porter, déplacer" },
      1009: { word: "運", meaning: "chance, fortune, destin" },
      1010: { word: "駅に着く", meaning: "arriver à la gare" },
      1011: { word: "園芸", meaning: "jardinage, horticulture" },
      1012: { word: "遠く", meaning: "loin, au loin, endroit éloigné" },
      1013: { word: "横", meaning: "côté, horizontal, latéral" },
      1015: { word: "館", meaning: "bâtiment public, hall, établissement" },
      1016: { word: "深夜", meaning: "tard dans la nuit, milieu de la nuit" },
      1017: { word: "無意識", meaning: "inconscient, inconscience" },
      1018: { word: "君", meaning: "toi, tu (registre familier, selon le contexte)" },
      1019: { word: "脳", meaning: "cerveau" },
      1020: { word: "夜", meaning: "nuit, soirée" },
      1021: { word: "昨日", meaning: "hier" },
      1022: { word: "出かける", meaning: "sortir, partir quelque part" },
      1024: { word: "朝", meaning: "matin" },
      1025: { word: "店長", meaning: "gérant de magasin, responsable du magasin" },
      1027: { word: "上げる", meaning: "lever, augmenter, élever" },
      1028: { word: "眉", meaning: "sourcil" },
      1029: { word: "事象の地平面", meaning: "horizon des événements (physique)" },
      1030: { word: "謙遜語", reading: "けんそんご", meaning: "langage humble (terme de grammaire, voir aussi 謙譲語)", example: "謙遜語は、自分をへりくだって表現するときに使われる言葉です。", exampleRomaji: "Kensongo wa, jibun o herikudatte hyōgen suru toki ni tsukawareru kotoba desu.", exampleFr: "Les termes d’humilité servent à parler de soi avec modestie." },
      1031: { word: "所持", meaning: "possession, détention, fait d’avoir sur soi" },
      1032: { word: "人生", meaning: "vie, existence humaine" },
      1033: { word: "鳥", meaning: "oiseau, volaille" },
      1034: { word: "馬", meaning: "cheval" },
      1036: { word: "調子", meaning: "état, condition, forme ; rythme, ton" },
      1037: { word: "目標", meaning: "objectif, but, cible" },
      1038: { word: "気にしないで", meaning: "ne t’en fais pas, n’y prête pas attention" },
      1039: { word: "ごめん", meaning: "désolé, pardon" }
    };
    Object.entries(lexicalCorrections17).forEach(([rawIndex, correction]) => {
      const q = data[Number(rawIndex)];
      if (q) Object.assign(q, correction);
    });
    const contextualOptions17 = {
      596: ["couvrir exhaustivement, englober", "rassembler des documents", "étaler, disperser", "sélectionner quelques éléments"],
      959: ["correspondre, s’accorder, aller ensemble ; convenir", "se rencontrer en personne", "subir un accident", "se séparer, se quitter"],
      978: ["résultat, conséquence", "cause, origine", "objectif, intention", "méthode, procédure"],
      985: ["voler, dérober", "emprunter, prendre à prêt", "rendre, restituer", "protéger, garder"],
      993: ["relativement, plutôt, assez", "absolument, certainement", "rarement, à peine", "immédiatement, tout de suite"],
      666: ["chef d’une école traditionnelle, maître d’une lignée artistique", "membre d’une famille ordinaire", "propriétaire d’une maison", "responsable d’une entreprise"],
      1014: ["idiot, imbécile (terme archaïque et péjoratif)", "personne très intelligente", "personne timide", "personne généreuse"],
      954: ["monde, société, univers ; mondial", "époque, siècle", "région, quartier", "nature, environnement"],
      956: ["maison, foyer ; famille, lignée", "bureau, entreprise", "école, classe", "magasin, commerce"],
      957: ["dormir suffisamment", "faire une sieste", "manquer de sommeil", "rester éveillé"],
      960: ["qualité d’image (photo, vidéo, film)", "résolution sonore", "format de fichier", "vitesse de lecture"],
      962: ["être visible, être vu ; sembler, paraître", "regarder attentivement", "montrer, présenter", "surveiller, observer"],
      964: ["être en difficulté, être embarrassé, ne pas savoir quoi faire", "être soulagé", "être enthousiaste", "être convaincu"],
      965: ["divers, varié, de toutes sortes", "identique, uniforme", "rare, exceptionnel", "simple, unique"],
      967: ["je, moi (registre familier masculin)", "je, moi (registre formel)", "nous, notre groupe", "vous, votre groupe"],
      968: ["humeur, état d’esprit, sensation", "température corporelle", "apparence extérieure", "souvenir ancien"],
      971: ["visage en colère, expression fâchée", "visage souriant", "expression surprise", "visage fatigué"],
      972: ["se mettre en colère, se fâcher ; gronder", "se calmer, s’apaiser", "rire, plaisanter", "s’excuser, remercier"],
      973: ["film comique", "film dramatique", "film documentaire", "film d’aventure"],
      974: ["comique, digne d’une comédie", "tragique, dramatique", "sérieux, solennel", "réaliste, documentaire"],
      975: ["comédie, œuvre comique", "tragédie, œuvre dramatique", "documentaire, reportage", "mélodrame, drame sentimental"],
      977: ["avoir du sens, être significatif", "être inutile, ne rien signifier", "être ambigu, prêter à confusion", "être hors sujet"],
      979: ["cerisier ; fleurs de cerisier", "prunier ; fleurs de prunier", "érable ; feuilles d’érable", "ginkgo ; feuilles de ginkgo"],
      980: ["magicien, sorcier", "médecin, guérisseur", "explorateur, aventurier", "astronome, scientifique"],
      981: ["photographie, photo", "peinture, tableau", "dessin, croquis", "vidéo, film"],
      982: ["prendre, saisir, obtenir (selon le contexte)", "rendre, restituer", "jeter, abandonner", "cacher, dissimuler"],
      983: ["finir, se terminer, prendre fin", "commencer, débuter", "continuer, poursuivre", "reprendre, recommencer"],
      984: ["tomber (pour les fleurs ou les feuilles), se disperser", "pousser, germer", "fleurir, s’épanouir", "s’enraciner, se fixer"],
      986: ["parler, converser", "écouter, entendre", "écrire, rédiger", "lire, parcourir"],
      987: ["fleurir, s’épanouir", "se faner, se flétrir", "tomber, se disperser", "germer, pousser"],
      988: ["photographier, filmer, enregistrer", "imprimer, publier", "dessiner, peindre", "écouter, enregistrer un son"],
      989: ["tout va bien ; être en sécurité, aller bien", "être dangereux", "être impossible", "être malade"],
      990: ["ne pas être inférieur à, égaler en qualité", "être largement dépassé par", "être sans rapport avec", "être impossible à comparer"],
      991: ["travail, emploi, tâche", "loisir, passe-temps", "vacances, congé", "repos, détente"],
      992: ["une personne ; seul, tout seul", "deux personnes, un couple", "un groupe, une équipe", "une famille, un foyer"],
      994: ["pendant la pause, en congé, temporairement fermé", "ouvert en permanence", "en pleine activité", "en période de forte affluence"],
      995: ["oublier, laisser derrière soi", "se souvenir, se rappeler", "apprendre, mémoriser", "rappeler, faire penser à"],
      997: ["panneau d’affichage, tableau d’annonces", "boîte aux lettres", "panneau de signalisation routière", "annuaire téléphonique"],
      999: ["temps, durée, intervalle", "lieu, emplacement", "date, calendrier", "distance, longueur"],
      1000: ["moment, temps, occasion", "durée totale", "date précise", "distance parcourue"],
      1001: ["alcool, saké", "boisson gazeuse", "eau minérale", "jus de fruits"],
      1002: ["morue, cabillaud (poisson)", "saumon", "thon", "maquereau"],
      1003: ["conversation, histoire, propos", "silence, absence de parole", "question, interrogation", "réponse, explication"],
      1005: ["affection, amour", "haine, hostilité", "indifférence", "jalousie, envie"],
      1006: ["aimer, chérir", "détester, haïr", "éviter, fuir", "craindre, redouter"],
      1007: ["aimer", "détester", "ignorer", "craindre"],
      1008: ["transporter, porter, déplacer", "abandonner, laisser", "retenir, immobiliser", "détruire, casser"],
      1009: ["chance, fortune, destin", "effort, travail", "talent, compétence", "habitude, coutume"],
      1010: ["arriver à la gare", "quitter la gare", "changer de train", "acheter un billet"],
      1011: ["jardinage, horticulture", "agriculture céréalière", "élevage, zootechnie", "pêche, aquaculture"],
      1012: ["loin, au loin, endroit éloigné", "près, à proximité", "au centre, au milieu", "à côté, tout près"],
      1013: ["côté, horizontal, latéral", "dessus, partie supérieure", "dessous, partie inférieure", "vertical, debout"],
      1015: ["bâtiment public, hall, établissement", "maison individuelle", "gare ferroviaire", "usine industrielle"],
      1016: ["tard dans la nuit, milieu de la nuit", "tôt le matin", "en plein midi", "en début de soirée"],
      1017: ["inconscient, inconscience", "conscient, lucide", "volontaire, délibéré", "attentif, vigilant"],
      1018: ["toi, tu (registre familier, selon le contexte)", "je, moi", "nous, notre groupe", "vous, votre groupe"],
      1019: ["cerveau", "cœur", "poumon", "foie"],
      1020: ["nuit, soirée", "matin, aube", "midi, milieu de journée", "après-midi"],
      1021: ["hier", "aujourd’hui", "demain", "avant-hier"],
      1022: ["sortir, partir quelque part", "rentrer, revenir", "rester chez soi", "arriver, parvenir"],
      1024: ["matin", "soir", "nuit", "midi"],
      1025: ["gérant de magasin, responsable du magasin", "vendeur, employé", "client, acheteur", "livreur, coursier"],
      1027: ["lever, augmenter, élever", "baisser, diminuer", "cacher, dissimuler", "réduire, raccourcir"],
      1028: ["sourcil", "cil", "paupière", "front"],
      1029: ["horizon des événements (physique)", "orbite d’une planète", "champ gravitationnel", "espace interstellaire"],
      1030: ["langage humble (terme de grammaire)", "langage honorifique", "langage familier", "langage technique"],
      1031: ["possession, détention, fait d’avoir sur soi", "prêt, emprunt", "vente, commerce", "location, bail"],
      1032: ["vie, existence humaine", "vie quotidienne", "durée d’un séjour", "mode de vie"],
      1033: ["oiseau, volaille", "mammifère", "reptile", "poisson"],
      1034: ["cheval", "âne", "vache", "mouton"],
      1036: ["état, condition, forme ; rythme, ton", "température, chaleur", "apparence, aspect", "taille, dimension"],
      1037: ["objectif, but, cible", "méthode, procédé", "résultat, bilan", "obstacle, difficulté"],
      1038: ["ne t’en fais pas, n’y prête pas attention", "fais attention, sois prudent", "n’oublie pas, souviens-toi", "excuse-moi, pardonne-moi"],
      1039: ["désolé, pardon", "merci, je te remercie", "bravo, félicitations", "bienvenue, enchanté"]
    };
    Object.entries(contextualOptions17).forEach(([rawIndex, options]) => {
      const i = Number(rawIndex), q = data[i];
      if (!q) return;
      q.fOptions = options.slice();
      q.fOptions[0] = q.meaning;
      delete optionOrders[i + "_f"];
    });
    const meaningItem=data.find(q=>q.word==="意味がある");
    if(meaningItem){
     const meaningIndex=data.indexOf(meaningItem);
     meaningItem.meaning="avoir du sens";
     meaningItem.fOptions=["avoir du sens","être sans importance","être ordinaire","être inutile"];
     // Conserver les réponses et résultats historiques sans les réécrire.
    }

    const comedy=data.find(q=>q.word==="喜劇映画");
    if(comedy){
     const comedyIndex=data.indexOf(comedy);
     comedy.meaning="film comique";
     comedy.fOptions[0]="film comique";
     comedy.exampleFr="Ce week-end, j'ai prévu d'aller voir un film comique au cinéma avec ma famille.";
     // Conserver les réponses et résultats historiques sans les réécrire.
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


    // Progression persistante du QCM de particules : 100 questions sont déjà
    // présentes dans data[] ; seules les 63 questions non mappées sont ajoutées
    // au total global pour éviter de compter deux fois les mêmes exercices.

    // Corriger trois anomalies repérées dans le quiz de particules.
    const particleFix58=PARTICLE_QUIZ.find(item=>item.id===58);
    if(particleFix58){
     particleFix58.q="先生 [......] 宿題 [......] 提出します。";
     particleFix58.romaji="Sensei [___] shukudai [___] teishutsu shimasu.";
     particleFix58.fr="Je remets le devoir au professeur.";
     particleFix58.answers=["に","を"];
     particleFix58.explain="に marque le destinataire ; を marque le devoir remis.";
    }
    const mappedParticle58Index=PARTICLE_INDEX_MAP[58];
    if(typeof mappedParticle58Index==="number"){
     const q=data[mappedParticle58Index];
     q.word="先生 [......] 宿題 [......] 提出します。";
     q.reading="に、を";
     q.meaning="Je remets le devoir au professeur.";
     q.rOptions=["に、を","を、に","が、を","へ、を"];
     q.fOptions=["Je remets le devoir au professeur.","Le professeur remet le devoir à l’élève.","Je reçois un devoir du professeur.","Je rends un livre à la bibliothèque."];
     q.example="先生 に 宿題 を 提出します。";
     q.exampleRomaji="Sensei ni shukudai o teishutsu shimasu.";
     q.exampleFr="Je remets le devoir au professeur.";
     q.isParticle=true;q.particleLevel=2;q.particleId=58;
     delete optionOrders[mappedParticle58Index+"_r"];delete optionOrders[mappedParticle58Index+"_f"];
    }
    const particleFix157=PARTICLE_QUIZ.find(item=>item.id===157);
    if(particleFix157){
     particleFix157.alt="は、に";
     particleFix157.explain="は marque le thème ; へ indique la direction. に est également correct pour indiquer la destination avec 行く.";
    }
    const particleFix161=PARTICLE_QUIZ.find(item=>item.id===161);
    if(particleFix161){
     particleFix161.level=1;
     particleFix161.q="わたしは昨日、友達 [......] 会いました。";
     particleFix161.romaji="Watashi wa kinō, tomodachi [___] aimashita.";
     particleFix161.answers=["に"];
     particleFix161.explain="に marque la personne rencontrée avec 会う. 昨日 (hier) est ici un repère temporel sans particule.";
     delete particleFix161.alt;
    }
    const particleFix162=PARTICLE_QUIZ.find(item=>item.id===162);
    if(particleFix162){
     particleFix162.alt="は、を";
     particleFix162.explain="は marque le thème ; が est possible avec 運転できる pour exprimer la capacité. La construction は + を est également correcte avec 運転する.";
    }

    // Le filtre 1/2/3 particules doit suivre le nombre réel de blancs/réponses.
    PARTICLE_QUIZ.forEach(item=>{item.level=item.answers.length;});
    // Réparer les 100 questions de particules déjà présentes dans le QCM principal.
    PARTICLE_QUIZ.forEach(item=>{
     const dataIndex=PARTICLE_INDEX_MAP[item.id];
     if(typeof dataIndex!=="number")return;
     const q=data[dataIndex],answers=item.answers.slice(),correct=answers.join("、");
     q.word=item.q;q.reading=correct;q.meaning=item.fr;
     let answerIndex=0;
     q.example=item.q.replace(/\[\.\.\.\.\.\.\]/g,()=>answers[answerIndex++]||"");
     answerIndex=0;
     q.exampleRomaji=item.romaji.replace(/\[___\]/g,()=>answers[answerIndex++]||"");
     q.exampleFr=item.fr;
     const oldReadings=Array.isArray(q.rOptions)?q.rOptions:[];
     q.rOptions=[correct,...oldReadings.filter(value=>value!==correct)].slice(0,4);
     const oldFrench=Array.isArray(q.fOptions)?q.fOptions:[];
     q.fOptions=[item.fr,...oldFrench.filter(value=>value!==item.fr)].slice(0,4);
     q.isParticle=true;q.particleId=item.id;q.particleLevel=answers.length;
     delete optionOrders[dataIndex+"_r"];delete optionOrders[dataIndex+"_f"];
    });
    const particleProgressKey="site_japanese_particle_progress_v1";
    let particleProgress={};
    try{
     const savedParticleProgress=JSON.parse(localStorage.getItem(particleProgressKey)||"{}");
     if(savedParticleProgress&&typeof savedParticleProgress==="object")particleProgress=savedParticleProgress;
    }catch(e){}
    pqTotalCount=Object.keys(particleProgress).length;
    pqOkCount=Object.values(particleProgress).filter(Boolean).length;
    if($("pqScore"))$("pqScore").textContent="Score : "+pqOkCount+" / "+pqTotalCount;
    const baseParticleCheck=checkParticleAnswer;
    checkParticleAnswer=function(){
     const list=getFilteredPQ(),item=list[pqIdx];
     if(!item||pqLocked)return;
     const wasLocked=pqLocked;
     baseParticleCheck();
     if(!wasLocked&&pqLocked){
      const userStr=pqUserAns.join("、");
      const expectedStr=item.answers.join("、");
      particleProgress[item.id]=(userStr===expectedStr)||(!!item.alt&&userStr===item.alt);
      try{localStorage.setItem(particleProgressKey,JSON.stringify(particleProgress));}catch(e){}
      pqTotalCount=Object.keys(particleProgress).length;
      pqOkCount=Object.values(particleProgress).filter(Boolean).length;
      if($("pqScore"))$("pqScore").textContent="Score : "+pqOkCount+" / "+pqTotalCount;
      if(typeof updateGlobalStats==="function")updateGlobalStats();
     }
    };

    const baseStats=updateGlobalStats;
    updateGlobalStats=function(){
     baseStats();
     // Synchroniser les particules mappées avec les réponses déjà sauvegardées.
     Object.entries(PARTICLE_INDEX_MAP).forEach(([id,mainIdx])=>{
      if(Object.prototype.hasOwnProperty.call(results,mainIdx))particleProgress[id]=!!results[mainIdx];
     });
     try{localStorage.setItem(particleProgressKey,JSON.stringify(particleProgress));}catch(e){}
     pqTotalCount=Object.keys(particleProgress).length;
     pqOkCount=Object.values(particleProgress).filter(Boolean).length;
     if($("pqScore"))$("pqScore").textContent="Score : "+pqOkCount+" / "+pqTotalCount;
     const mappedParticleCount=Object.keys(PARTICLE_INDEX_MAP).length;
     const extraParticleIds=Object.keys(particleProgress).filter(id=>!Object.prototype.hasOwnProperty.call(PARTICLE_INDEX_MAP,id));
     const extraParticleRight=extraParticleIds.filter(id=>particleProgress[id]).length;
     const extraParticleWrong=extraParticleIds.length-extraParticleRight;
     // Le total source inclut les 163 particules ; on retire les 100 déjà dans data[].
     $("total").textContent=Number($("total").textContent)-mappedParticleCount;
     $("done").textContent=Number($("done").textContent)+extraParticleIds.length;
     $("right").textContent=Number($("right").textContent)+extraParticleRight;
     $("wrong").textContent=Number($("wrong").textContent)+extraParticleWrong;
     const keys=Object.keys(classResults);
     const right=keys.filter(k=>classResults[k]).length;
     const wrong=keys.length-right;
     $("done").textContent=Number($("done").textContent)+keys.length;
     $("right").textContent=Number($("right").textContent)+right;
     $("wrong").textContent=Number($("wrong").textContent)+wrong;
     $("bar").style.width=(Number($("done").textContent)/Math.max(1,Number($("total").textContent))*100).toFixed(1)+"%";
    };
    updateStats=updateGlobalStats;
    // Pour les questions de particules, les quatre choix portent sur les particules.
    // La traduction française est affichée après validation, pas comme une seconde question.
    const baseParticleAwareRender=render;
    render=function(){
     const currentQuestion=data[index];
     const locked=Object.prototype.hasOwnProperty.call(results,index);
     if(!reverseMode&&currentQuestion&&currentQuestion.isParticle&&!locked){
      picks[index]=picks[index]||{};
      picks[index].f=currentQuestion.meaning;
     }
     baseParticleAwareRender();
     if(reverseMode||!currentQuestion)return;
     const isParticle=!!currentQuestion.isParticle;
     const columns=document.querySelectorAll("#quiz .columns .col");
     const grid=document.querySelector("#quiz .columns");
     if(columns[1])columns[1].style.display=isParticle?"none":"";
     if(grid)grid.style.gridTemplateColumns=isParticle?"1fr":"";
     if(isParticle){
      const sub=document.querySelector("#quiz .sub");
      if(sub)sub.textContent="Choisis la ou les particules qui complètent la phrase.";
      const check=$("check");
      if(check)check.textContent=locked?"Réponse enregistrée":"Valider la réponse";
      const status=$("status"),pick=picks[index]||{};
      if(status&&!locked)status.textContent=pick.r?"Prêt à valider":"Choisis la ou les particules.";
     }
    };
    const baseRenderClass=renderClass;
    renderClass=function(){baseRenderClass();updateGlobalStats();};

    const classTab=$("tabClass");
    if(classTab)classTab.textContent="クラス学校 ("+CLASS_DATA.length+")";
    document.querySelectorAll("p").forEach(p=>p.textContent=p.textContent.replace("クラス学校 (635)","クラス学校 ("+CLASS_DATA.length+")").replace("QCM Kanji & Particules (1452)","QCM Kanji & Particules ("+data.length+")"));
    const quizTab=$("tabQuiz");
    if(quizTab)quizTab.textContent=quizTab.textContent.replace("1452",String(data.length));
    
     // Lot lexical vérifié : entrées dont lecture, sens et contexte concordent.
     const verifiedEntries13={
      954:{word:"世界",meaning:"monde, société, univers",options:["monde, société, univers","pays, région, territoire","population, habitants","planète, astre"],example:"世界のニュースを毎朝確認します。",romaji:"Sekai no nyūsu o maiasa kakunin shimasu.",fr:"Je consulte les actualités du monde chaque matin."},
      957:{word:"寝足りる",meaning:"avoir suffisamment dormi",options:["avoir suffisamment dormi","manquer de sommeil","faire une sieste","s’endormir tard"],example:"休日はゆっくり寝て、寝足りた気がする。",romaji:"Kyūjitsu wa yukkuri nete, netarita ki ga suru.",fr:"Pendant mon jour de repos, j’ai dormi tranquillement et j’ai l’impression d’avoir assez dormi."},
      960:{word:"画質",meaning:"qualité d’image",options:["qualité d’image","résolution sonore","taille de l’écran","vitesse de lecture"],example:"このカメラは画質がとてもいい。",romaji:"Kono kamera wa gashitsu ga totemo ii.",fr:"La qualité d’image de cet appareil photo est très bonne."},
      962:{word:"見える",meaning:"être visible, pouvoir voir ; sembler",options:["être visible, pouvoir voir ; sembler","cacher, dissimuler","regarder fixement","montrer, faire voir"],example:"窓から海が見える。",romaji:"Mado kara umi ga mieru.",fr:"On voit la mer depuis la fenêtre."},
      964:{word:"困る",meaning:"être embarrassé, être dans l’embarras",options:["être embarrassé, être dans l’embarras","être soulagé","être satisfait","être impressionné"],example:"財布を忘れて困った。",romaji:"Saifu o wasurete komatta.",fr:"J’étais dans l’embarras parce que j’avais oublié mon portefeuille."},
      965:{word:"色々",meaning:"divers, varié, de toutes sortes",options:["divers, varié, de toutes sortes","identique, uniforme","simple, unique","limité, restreint"],example:"旅行で色々な町を訪れた。",romaji:"Ryokō de iroiro na machi o otozureta.",fr:"J’ai visité différentes villes pendant mon voyage."},
      967:{word:"俺",meaning:"je, moi (familier, généralement masculin)",options:["je, moi (familier, généralement masculin)","vous (poli)","nous (collectif)","lui, cet homme"],example:"俺は自分で決める。",romaji:"Ore wa jibun de kimeru.",fr:"Je déciderai moi-même."},
      968:{word:"気分",meaning:"humeur, état d’esprit, sensation",options:["humeur, état d’esprit, sensation","souvenir, mémoire","opinion, jugement","habitude, coutume"],example:"今日は気分がいい。",romaji:"Kyō wa kibun ga ii.",fr:"Aujourd’hui, je suis de bonne humeur."},
      971:{word:"怒った顔",meaning:"visage en colère, air fâché",options:["visage en colère, air fâché","visage souriant","air surpris","visage fatigué"],example:"彼は怒った顔でこちらを見た。",romaji:"Kare wa okotta kao de kochira o mita.",fr:"Il nous a regardés d’un air fâché."},
      972:{word:"怒る",meaning:"se mettre en colère, gronder",options:["se mettre en colère, gronder","se réjouir, célébrer","s’excuser, regretter","se calmer, se détendre"],example:"先生は、遅刻した学生に怒る前に理由を聞いた。",romaji:"Sensei wa, chikoku shita gakusei ni okoru mae ni riyū o kiita.",fr:"Avant de gronder l’élève en retard, le professeur lui a demandé la raison."},
      973:{word:"喜劇映画",meaning:"film comique",options:["film comique","film dramatique","documentaire","film d’aventure"],example:"家族と喜劇映画を見た。",romaji:"Kazoku to kigeki eiga o mita.",fr:"J’ai regardé un film comique avec ma famille."},
      974:{word:"喜劇的",meaning:"comique, burlesque",options:["comique, burlesque","tragique, dramatique","sérieux, solennel","réaliste, fidèle"],example:"その場面は少し喜劇的だった。",romaji:"Sono bamen wa sukoshi kigekiteki datta.",fr:"Cette scène était assez comique."},
      975:{word:"喜劇",meaning:"comédie, genre comique",options:["comédie, genre comique","tragédie","drame historique","documentaire"],example:"喜劇は人を笑わせる演劇の一種だ。",romaji:"Kigeki wa hito o warawaseru engeki no isshu da.",fr:"La comédie est un genre théâtral destiné à faire rire."},
      977:{word:"意味がある",meaning:"avoir du sens, avoir une signification",options:["avoir du sens, avoir une signification","être inutile","être sans importance","être ordinaire"],example:"毎日練習することには意味がある。",romaji:"Mainichi renshū suru koto ni wa imi ga aru.",fr:"S’entraîner chaque jour a du sens."},
      980:{word:"魔法使い",meaning:"magicien, sorcier, magicienne",options:["magicien, sorcier, magicienne","médecin","aventurier","enseignant"],example:"物語に魔法使いが登場する。",romaji:"Monogatari ni mahōtsukai ga tōjō suru.",fr:"Un magicien apparaît dans l’histoire."},
      981:{word:"写真",meaning:"photographie, photo",options:["photographie, photo","dessin, illustration","vidéo, enregistrement","peinture, tableau"],example:"旅行先で家族の写真を撮った。",romaji:"Ryokōsaki de kazoku no shashin o totta.",fr:"J’ai pris une photo de ma famille pendant le voyage."},
      983:{word:"終わる",meaning:"finir, se terminer, prendre fin",options:["finir, se terminer, prendre fin","commencer, débuter","continuer, se poursuivre","reprendre, recommencer"],example:"授業は午後三時に終わる。",romaji:"Jugyō wa gogo sanji ni owaru.",fr:"Les cours se terminent à quinze heures."},
      984:{word:"散る",meaning:"tomber, se disperser (fleurs, feuilles)",options:["tomber, se disperser (fleurs, feuilles)","fleurir, s’épanouir","pousser, germer","se faner sur place"],example:"春になると桜の花が散る。",romaji:"Haru ni naru to sakura no hana ga chiru.",fr:"Au printemps, les fleurs de cerisier tombent."},
      986:{word:"話す",meaning:"parler, discuter",options:["parler, discuter","écouter attentivement","écrire, rédiger","lire à voix haute"],example:"友達と日本語で話す。",romaji:"Tomodachi to Nihongo de hanasu.",fr:"Je parle japonais avec mes amis."},
      987:{word:"咲く",meaning:"fleurir, s’épanouir",options:["fleurir, s’épanouir","se faner","tomber, se disperser","se flétrir"],example:"庭に赤い花が咲いた。",romaji:"Niwa ni akai hana ga saita.",fr:"Des fleurs rouges ont éclos dans le jardin."},
      988:{word:"撮る",meaning:"prendre (une photo), filmer, enregistrer",options:["prendre (une photo), filmer, enregistrer","dessiner, peindre","regarder, observer","imprimer, publier"],example:"旅行中に動画を撮った。",romaji:"Ryokōchū ni dōga o totta.",fr:"J’ai filmé une vidéo pendant le voyage."},
      989:{word:"大丈夫",meaning:"aller bien, ne pas avoir de problème ; ça va",options:["aller bien, ne pas avoir de problème ; ça va","être dangereux","être impossible","être incertain"],example:"もう大丈夫です。",romaji:"Mō daijōbu desu.",fr:"Tout va bien maintenant."}
     };
     Object.entries(verifiedEntries13).forEach(([rawIndex,fix])=>{
      const i=Number(rawIndex),q=data[i];if(!q)return;
      q.word=fix.word;if(fix.reading)q.reading=fix.reading;if(fix.rOptions)q.rOptions=fix.rOptions.slice();q.meaning=fix.meaning;q.fOptions=fix.options.slice();
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
      delete optionOrders[i+"_r"];delete optionOrders[i+"_f"];
     });
     
     // Lot lexical vérifié suivant : vocabulaire courant et définitions françaises.
     const verifiedEntries14={
      999:{word:"時間",meaning:"temps, durée, heures",options:["temps, durée, heures","époque historique","moment précis","horaire de train"],example:"日本語を勉強する時間を毎日作っています。",romaji:"Nihongo o benkyō suru jikan o mainichi tsukutte imasu.",fr:"Je réserve chaque jour du temps pour étudier le japonais."},
      1000:{word:"時",meaning:"moment, temps, époque ; lorsque",options:["moment, temps, époque ; lorsque","durée totale","date limite","heure de départ"],example:"困った時は、先生に相談してください。",romaji:"Komatta toki wa, sensei ni sōdan shite kudasai.",fr:"Lorsque vous êtes dans l’embarras, consultez votre professeur."},
      1001:{word:"お酒",meaning:"alcool, saké",options:["alcool, saké","boisson gazeuse","jus de fruits","eau minérale"],example:"この店ではお酒を売っていません。",romaji:"Kono mise de wa osake o utte imasen.",fr:"Ce magasin ne vend pas d’alcool."},
      1002:{word:"鱈",meaning:"morue, cabillaud",options:["morue, cabillaud","saumon","maquereau","sardine"],example:"夕食に鱈の料理を作りました。",romaji:"Yūshoku ni tara no ryōri o tsukurimashita.",fr:"J’ai préparé un plat de cabillaud pour le dîner."},
      1003:{word:"話",meaning:"conversation, récit, histoire",options:["conversation, récit, histoire","lettre, courrier","annonce, publicité","règle, règlement"],example:"昨日、先生から面白い話を聞きました。",romaji:"Kinō, sensei kara omoshiroi hanashi o kikimashita.",fr:"Hier, j’ai entendu une histoire intéressante de la part du professeur."},
      1005:{word:"愛情",meaning:"affection, amour",options:["affection, amour","colère, irritation","jalousie, envie","mépris, dédain"],example:"家族への愛情を大切にしています。",romaji:"Kazoku e no aijō o taisetsu ni shite imasu.",fr:"J’accorde beaucoup d’importance à l’affection que je porte à ma famille."},
      1006:{word:"愛する",meaning:"aimer, chérir profondément",options:["aimer, chérir profondément","détester profondément","éviter quelqu’un","respecter une règle"],example:"彼女は自然を愛している。",romaji:"Kanojo wa shizen o aishite iru.",fr:"Elle aime profondément la nature."},
      1007:{word:"愛す",meaning:"aimer (forme littéraire ou concise)",options:["aimer (forme littéraire ou concise)","haïr, détester","craindre, redouter","oublier, négliger"],example:"人を愛す気持ちを大切にしたい。",romaji:"Hito o aisu kimochi o taisetsu ni shitai.",fr:"Je veux préserver le sentiment d’aimer les autres."},
      1008:{word:"運ぶ",meaning:"porter, transporter, déplacer",options:["porter, transporter, déplacer","emprunter, prêter","jeter, abandonner","réparer, entretenir"],example:"重い荷物を二階まで運びました。",romaji:"Omoi nimotsu o nikai made hakobimashita.",fr:"J’ai porté les bagages lourds jusqu’au deuxième étage."},
      1009:{word:"運",meaning:"chance, destin, fortune",options:["chance, destin, fortune","effort, persévérance","habitude, coutume","talent, compétence"],example:"運がよければ、試合に勝てるかもしれない。",romaji:"Un ga yokereba, shiai ni kateru kamo shirenai.",fr:"Si j’ai de la chance, je gagnerai peut-être le match."},
      1010:{word:"駅に着く",meaning:"arriver à la gare",options:["arriver à la gare","quitter la gare","changer de train","entrer dans la station"],example:"駅に着くと、友達が改札口で待っていた。",romaji:"Eki ni tsuku to, tomodachi ga kaisatsuguchi de matte ita.",fr:"Quand je suis arrivé à la gare, mon ami m’attendait près des portiques."},
      1011:{word:"園芸",meaning:"horticulture, jardinage",options:["horticulture, jardinage","architecture","cuisine japonaise","peinture traditionnelle"],example:"祖母は園芸が好きで、庭に花を育てています。",romaji:"Sobo wa engei ga suki de, niwa ni hana o sodatete imasu.",fr:"Ma grand-mère aime le jardinage et cultive des fleurs dans son jardin."},
      1012:{word:"遠く",meaning:"loin, à distance, endroit éloigné",options:["loin, à distance, endroit éloigné","près, à proximité","juste à côté","au centre, au milieu"],example:"遠くに山が見えます。",romaji:"Tōku ni yama ga miemasu.",fr:"On voit une montagne au loin."},
      1013:{word:"横",meaning:"côté, largeur ; horizontal",options:["côté, largeur ; horizontal","hauteur, verticalité","profondeur","surface, dessus"],example:"駅の横に小さな公園があります。",romaji:"Eki no yoko ni chiisana kōen ga arimasu.",fr:"Il y a un petit parc à côté de la gare."},
      1015:{word:"館",meaning:"bâtiment, établissement, grand édifice",options:["bâtiment, établissement, grand édifice","maison individuelle","pont, passerelle","route, chaussée"],example:"この館は百年以上前に建てられた。",romaji:"Kono kan wa hyaku nen ijō mae ni taterareta.",fr:"Ce bâtiment a été construit il y a plus de cent ans."},
      1016:{word:"深夜",meaning:"tard dans la nuit, au milieu de la nuit",options:["tard dans la nuit, au milieu de la nuit","tôt le matin","en plein après-midi","au coucher du soleil"],example:"深夜に大きな音を出さないでください。",romaji:"Shinya ni ōkina oto o dasanaide kudasai.",fr:"Ne faites pas de bruit tard dans la nuit."},
      1017:{word:"無意識",meaning:"inconscience, état inconscient",options:["inconscience, état inconscient","concentration","mémoire consciente","volonté, intention"],example:"彼は無意識に同じ言葉を繰り返した。",romaji:"Kare wa muishiki ni onaji kotoba o kurikaeshita.",fr:"Il a répété les mêmes mots inconsciemment."},
      1018:{word:"君",meaning:"tu, toi (registre familier)",options:["tu, toi (registre familier)","vous (registre poli)","nous, notre groupe","eux, les autres"],example:"君の意見を聞かせてください。",romaji:"Kimi no iken o kikasete kudasai.",fr:"Dis-moi ce que tu en penses."},
      1019:{word:"脳",meaning:"cerveau",options:["cerveau","cœur","poumon","estomac"],example:"脳は体の働きを調整する重要な器官です。",romaji:"Nō wa karada no hataraki o chōsei suru jūyō na kikan desu.",fr:"Le cerveau est un organe important qui régule le fonctionnement du corps."},
      1020:{word:"夜",meaning:"nuit, soir",options:["nuit, soir","matin","midi","après-midi"],example:"夜は静かな音楽を聞きます。",romaji:"Yoru wa shizuka na ongaku o kikimasu.",fr:"Le soir, j’écoute de la musique calme."},
      1021:{word:"昨日",meaning:"hier",options:["hier","aujourd’hui","demain","avant-hier"],example:"昨日、友達と映画を見ました。",romaji:"Kinō, tomodachi to eiga o mimashita.",fr:"Hier, j’ai regardé un film avec un ami."},
      1022:{word:"出かける",meaning:"sortir, partir, se rendre quelque part",options:["sortir, partir, se rendre quelque part","rentrer chez soi","rester à la maison","s’asseoir, s’installer"],example:"日曜日は家族と買い物に出かけます。",romaji:"Nichiyōbi wa kazoku to kaimono ni dekakemasu.",fr:"Le dimanche, je sors faire des achats avec ma famille."},
      1024:{word:"朝",meaning:"matin",options:["matin","soir","nuit","après-midi"],example:"朝はコーヒーを飲んでから勉強します。",romaji:"Asa wa kōhī o nonde kara benkyō shimasu.",fr:"Le matin, j’étudie après avoir bu un café."},
      1025:{word:"店長",meaning:"gérant, responsable de magasin",options:["gérant, responsable de magasin","client régulier","vendeur débutant","propriétaire du bâtiment"],example:"店長に営業時間を確認しました。",romaji:"Tenchō ni eigyō jikan o kakunin shimashita.",fr:"J’ai vérifié les horaires d’ouverture auprès du responsable du magasin."},
      1027:{word:"上げる",meaning:"lever, élever, augmenter",options:["lever, élever, augmenter","baisser, diminuer","cacher, dissimuler","arrêter, interrompre"],example:"質問がある人は手を上げてください。",romaji:"Shitsumon ga aru hito wa te o agete kudasai.",fr:"Ceux qui ont une question, levez la main."},
      1028:{word:"眉",meaning:"sourcil",options:["sourcil","paupière","cils","pupille"],example:"彼は驚いて眉を上げた。",romaji:"Kare wa odoroite mayu o ageta.",fr:"Il a levé les sourcils de surprise."},
      1029:{word:"事象の地平面",meaning:"horizon des événements",options:["horizon des événements","orbite terrestre","voie lactée","surface d’une planète"],example:"事象の地平面の内側からは光も外へ出られない。",romaji:"Jishō no chiheimen no uchigawa kara wa hikari mo soto e derarenai.",fr:"Même la lumière ne peut pas sortir de l’intérieur de l’horizon des événements."},
      1031:{word:"所持",meaning:"possession, détention",options:["possession, détention","emprunt, prêt","vente, échange","perte, abandon"],example:"入場前に所持品を確認してください。",romaji:"Nyūjō mae ni shojihin o kakunin shite kudasai.",fr:"Veuillez vérifier vos effets personnels avant d’entrer."},
      1032:{word:"人生",meaning:"vie humaine, existence",options:["vie humaine, existence","durée d’une journée","carrière professionnelle","histoire d’un pays"],example:"人生には色々な出会いがあります。",romaji:"Jinsei ni wa iroiro na deai ga arimasu.",fr:"La vie est faite de rencontres très diverses."},
      1033:{word:"鳥",meaning:"oiseau",options:["oiseau","poisson","mammifère","insecte"],example:"朝、鳥の声で目が覚めました。",romaji:"Asa, tori no koe de me ga samemashita.",fr:"Le matin, je me suis réveillé au chant des oiseaux."},
      1036:{word:"調子",meaning:"état, condition ; ton, rythme",options:["état, condition ; ton, rythme","taille, dimension","couleur, nuance","lieu, emplacement"],example:"今日は体の調子がいいです。",romaji:"Kyō wa karada no chōshi ga ii desu.",fr:"Aujourd’hui, je me sens en forme."},
      1037:{word:"目標",meaning:"objectif, but, cible",options:["objectif, but, cible","résultat obtenu","cause, origine","méthode, procédure"],example:"今年の目標は日本語能力試験に合格することです。",romaji:"Kotoshi no mokuhyō wa Nihongo Nōryoku Shiken ni gōkaku suru koto desu.",fr:"Mon objectif cette année est de réussir le JLPT."},
      1038:{word:"気にしないで",meaning:"ne t’en fais pas, ne t’inquiète pas",options:["ne t’en fais pas, ne t’inquiète pas","fais très attention","n’oublie surtout pas","ne te dépêche pas"],example:"小さな間違いだから、気にしないで。",romaji:"Chiisana machigai dakara, ki ni shinaide.",fr:"Ce n’est qu’une petite erreur, ne t’en fais pas."},
      1039:{word:"ごめん",meaning:"désolé, pardon (familier)",options:["désolé, pardon (familier)","merci beaucoup (poli)","bienvenue","à bientôt"],example:"遅れてごめん。",romaji:"Okurete gomen.",fr:"Désolé d’être en retard."}
     };
     Object.entries(verifiedEntries14).forEach(([rawIndex,fix])=>{
      const i=Number(rawIndex),q=data[i];if(!q)return;
      q.word=fix.word;q.meaning=fix.meaning;q.fOptions=fix.options.slice();
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
      delete optionOrders[i+"_r"];delete optionOrders[i+"_f"];
     });
     
     // Lot lexical ciblé : corrections dont la lecture et le sens sont concordants.
     const verifiedEntries15={
      956:{word:"家",meaning:"maison, foyer ; famille",options:["maison, foyer ; famille","immeuble de bureaux","magasin, boutique","gare, station"],example:"この家には大きな庭があります。",romaji:"Kono ie ni wa ōkina niwa ga arimasu.",fr:"Cette maison possède un grand jardin."},
      979:{word:"桜",meaning:"cerisier, fleur de cerisier",options:["cerisier, fleur de cerisier","prunier, fleur de prunier","érable japonais","bambou"],example:"公園の桜が満開です。",romaji:"Kōen no sakura ga mankai desu.",fr:"Les cerisiers du parc sont en pleine floraison."},
      982:{word:"取る",meaning:"prendre, saisir, obtenir ; retirer",options:["prendre, saisir, obtenir ; retirer","donner, remettre","jeter, abandonner","cacher, dissimuler"],example:"会議中に大切なメモを取りました。",romaji:"Kaigi-chū ni taisetsu na memo o torimashita.",fr:"J’ai pris des notes importantes pendant la réunion."},
      990:{word:"勝るとも劣らぬ",meaning:"ne pas être inférieur à, être tout aussi bon que",options:["ne pas être inférieur à, être tout aussi bon que","être nettement moins bon que","être sans rapport avec","être impossible à comparer"],example:"彼の実力は兄に勝るとも劣らぬ。",romaji:"Kare no jitsuryoku wa ani ni masaru tomo otoranu.",fr:"Son niveau n’est en rien inférieur à celui de son grand frère."},
      991:{word:"仕事",meaning:"travail, emploi, tâche",options:["travail, emploi, tâche","loisir, passe-temps","vacances, congé","récompense, salaire"],example:"今日は仕事がたくさんあります。",romaji:"Kyō wa shigoto ga takusan arimasu.",fr:"J’ai beaucoup de travail aujourd’hui."},
      992:{word:"一人",meaning:"une personne ; seul, tout seul",options:["une personne ; seul, tout seul","deux personnes, tous les deux","un groupe de personnes","plusieurs personnes"],example:"今日は一人で映画を見に行きます。",romaji:"Kyō wa hitori de eiga o mi ni ikimasu.",fr:"Aujourd’hui, je vais voir un film tout seul."},
      994:{word:"休み中",meaning:"en congé, en pause ; temporairement fermé",options:["en congé, en pause ; temporairement fermé","ouvert toute la journée","en pleine activité","réservé à l’avance"],example:"店は改装のため休み中です。",romaji:"Mise wa kaisō no tame yasumichū desu.",fr:"Le magasin est temporairement fermé pour rénovation."},
      995:{word:"忘れる",meaning:"oublier, laisser par oubli",options:["oublier, laisser par oubli","se souvenir, se rappeler","apprendre par cœur","se concentrer"],example:"傘を電車に忘れました。",romaji:"Kasa o densha ni wasuremashita.",fr:"J’ai oublié mon parapluie dans le train."},
      997:{word:"告知板",meaning:"panneau d’affichage, panneau d’information",options:["panneau d’affichage, panneau d’information","tableau noir, tableau scolaire","panneau de signalisation routière","carte géographique"],example:"入口の横に告知板があります。",romaji:"Iriguchi no yoko ni kokuchiban ga arimasu.",fr:"Il y a un panneau d’information à côté de l’entrée."},
      1034:{word:"馬",meaning:"cheval",options:["cheval","âne","vache","mouton"],example:"牧場で馬を見ました。",romaji:"Bokujō de uma o mimashita.",fr:"J’ai vu un cheval dans une ferme d’élevage."},
      1035:{word:"猫",meaning:"chat",options:["chat","chien","lapin","renard"],example:"隣の家で猫を飼っています。",romaji:"Tonari no ie de neko o katte imasu.",fr:"La famille voisine a un chat."}
     };
     // Exemples contextualisés supplémentaires — lot 14.
     const exampleBatch14={
      933:{example:"友達が遅れても、「気にしないで」と伝えました。",romaji:"Tomodachi ga okurete mo, “ki ni shinaide” to tsutaemashita.",fr:"Même si mon ami était en retard, je lui ai dit : « Ne t’en fais pas. »"},
      934:{example:"駅まで少し遠いので、チャリで行きました。",romaji:"Eki made sukoshi tōi node, chari de ikimashita.",fr:"La gare étant un peu loin, j’y suis allé à vélo."},
      938:{example:"彼の説明は、まるで本当の出来事のようでした。",romaji:"Kare no setsumei wa, marude hontō no dekigoto no yō deshita.",fr:"Son explication était comme si c’était un événement réel."},
      943:{example:"彼は初なところがあって、すぐに人を信じてしまう。",romaji:"Kare wa ubu na tokoro ga atte, sugu ni hito o shinjite shimau.",fr:"Il a un côté naïf et fait facilement confiance aux gens."},
      1040:{example:"天気がいい日は、チャリで川沿いを走ります。",romaji:"Tenki ga ii hi wa, chari de kawazoi o hashirimasu.",fr:"Quand il fait beau, je fais du vélo le long de la rivière."},
      1046:{example:"混む前に、早めに駅へ向かいましょう。",romaji:"Komu mae ni, hayame ni eki e mukaimashō.",fr:"Allons à la gare un peu en avance, avant qu’il y ait trop de monde."},
      1059:{example:"逃げた犬を追って、公園の出口まで走りました。",romaji:"Nigeta inu o otte, kōen no deguchi made hashirimashita.",fr:"J’ai poursuivi le chien qui s’était enfui jusqu’à la sortie du parc."},
      1060:{example:"早よ準備して、もう出発するで。",romaji:"Hayo junbi shite, mō shuppatsu suru de.",fr:"Dépêche-toi de te préparer, on part maintenant !"},
      1144:{example:"このアプリは操作が簡単で、とても便利です。",romaji:"Kono apuri wa sōsa ga kantan de, totemo benri desu.",fr:"Cette application est très pratique et facile à utiliser."},
      1147:{example:"彼女は日本語の勉強に熱心に取り組んでいます。",romaji:"Kanojo wa Nihongo no benkyō ni nesshin ni torikunde imasu.",fr:"Elle s’investit avec beaucoup d’enthousiasme dans l’étude du japonais."},
      1149:{example:"旅行中は、スマートフォンの地図アプリをよく利用します。",romaji:"Ryokōchū wa, sumātofon no chizu apuri o yoku riyō shimasu.",fr:"Pendant mes voyages, j’utilise souvent l’application de cartes de mon téléphone."},
      1151:{example:"この図書館では、好きな席で自由に勉強できます。",romaji:"Kono toshokan de wa, suki na seki de jiyū ni benkyō dekimasu.",fr:"Dans cette bibliothèque, on peut étudier librement à la place de son choix."},
      1157:{example:"鉛筆で下書きをしてから、ペンで清書しました。",romaji:"Enpitsu de shitagaki o shite kara, pen de seisho shimashita.",fr:"J’ai d’abord fait un brouillon au crayon, puis j’ai recopié proprement au stylo."},
      1158:{example:"毎朝、朝食を食べながら新聞を読みます。",romaji:"Maiasa, chōshoku o tabenagara shinbun o yomimasu.",fr:"Chaque matin, je lis le journal en prenant mon petit-déjeuner."},
      1164:{example:"明日は曇りの予報なので、傘を持っていきます。",romaji:"Ashita wa kumori no yohō na node, kasa o motte ikimasu.",fr:"Comme le ciel sera nuageux demain, je vais emporter un parapluie."},
      1166:{example:"駅の横に、新しいパン屋ができました。",romaji:"Eki no yoko ni, atarashii pan-ya ga dekimashita.",fr:"Une nouvelle boulangerie a ouvert à côté de la gare."},
      1167:{example:"図書館の側に静かな公園があります。",romaji:"Toshokan no soba ni shizuka na kōen ga arimasu.",fr:"Il y a un parc tranquille près de la bibliothèque."},
      1173:{example:"子どもたちは遠足にお菓子を持っていきました。",romaji:"Kodomotachi wa ensoku ni okashi o motte ikimashita.",fr:"Les enfants ont emporté des friandises pour l’excursion."},
      1179:{example:"急いで水を飲んだら、少し噎せてしまいました。",romaji:"Isoide mizu o nondara, sukoshi muserete shimaimashita.",fr:"J’ai bu de l’eau trop vite et je me suis un peu étranglé."},
      1180:{example:"小さな魚が大きな魚の餌食になりました。",romaji:"Chiisana sakana ga ōkina sakana no ejiki ni narimashita.",fr:"Le petit poisson est devenu la proie d’un gros poisson."},
      1199:{example:"古い箱をぶっ壊して、中身を取り出しました。",romaji:"Furui hako o bukkowashite, nakami o toridashimashita.",fr:"J’ai complètement cassé la vieille boîte pour en sortir le contenu."},
      1219:{example:"雨が続いたので、川の水位が少し減りました。",romaji:"Ame ga tsuzuita node, kawa no suii ga sukoshi herimashita.",fr:"Comme la pluie a persisté, le niveau de l’eau de la rivière a un peu baissé."},
      1230:{example:"日本の食べ物の中で、特に味噌汁が好きです。",romaji:"Nihon no tabemono no naka de, toku ni misoshiru ga suki desu.",fr:"Parmi les plats japonais, j’aime particulièrement la soupe miso."}
     };
     Object.entries(exampleBatch14).forEach(([rawIndex,example])=>{
      const q=data[Number(rawIndex)];if(!q)return;
      q.example=example.example;q.exampleRomaji=example.romaji;q.exampleFr=example.fr;
     });
     // Exemples contextualisés supplémentaires — lot 15.
     const exampleBatch15={
      1246:{example:"熱の兆候が見られたので、早めに休みました。",romaji:"Netsu no chōkō ga mirareta node, hayame ni yasumimashita.",fr:"Comme des signes de fièvre apparaissaient, je me suis reposé sans tarder."},
      1257:{example:"野菜を細かく切って、スープに入れました。",romaji:"Yasai o komakaku kitte, sūpu ni iremashita.",fr:"J’ai coupé finement les légumes avant de les mettre dans la soupe."},
      1260:{example:"花蕊を観察するために、花を拡大して撮影しました。",romaji:"Kazui o kansatsu suru tame ni, hana o kakudai shite satsuei shimashita.",fr:"J’ai photographié la fleur en gros plan pour observer ses étamines et son pistil."},
      1261:{example:"日本語を勉強するのが楽しいです。",romaji:"Nihongo o benkyō suru no ga tanoshii desu.",fr:"J’aime étudier le japonais."},
      1262:{example:"朝、窓を開けて新鮮な空気を入れました。",romaji:"Asa, mado o akete shinsen na kūki o iremashita.",fr:"Le matin, j’ai ouvert la fenêtre pour faire entrer de l’air frais."},
      1266:{example:"忘れないように、ハンカチをかばんに入れました。",romaji:"Wasurenai yō ni, hankachi o kaban ni iremashita.",fr:"J’ai mis mon mouchoir dans mon sac pour ne pas l’oublier."},
      1267:{example:"子どもは絵などを使って、自分の考えを説明しました。",romaji:"Kodomo wa e nado o tsukatte, jibun no kangae o setsumei shimashita.",fr:"L’enfant a expliqué son idée à l’aide de dessins et d’autres supports."},
      1268:{example:"駅の近くに広い駐車場があります。",romaji:"Eki no chikaku ni hiroi chūshajō ga arimasu.",fr:"Il y a un grand parking près de la gare."},
      1269:{example:"この道路は工事中なので、別の道を通ってください。",romaji:"Kono dōro wa kōji-chū na node, betsu no michi o tōtte kudasai.",fr:"Cette route est en travaux ; veuillez passer par un autre chemin."},
      1270:{example:"道路に急に飛び出さないでください。",romaji:"Dōro ni kyū ni tobidasanaide kudasai.",fr:"Ne débouchez pas brusquement sur la route."},
      1271:{example:"来年、日本へ留学する予定です。",romaji:"Rainen, Nihon e ryūgaku suru yotei desu.",fr:"J’ai prévu d’étudier au Japon l’année prochaine."},
      1272:{example:"旅行先で素敵な景色に出会いました。",romaji:"Ryokōsaki de suteki na keshiki ni deaimashita.",fr:"Pendant mon voyage, j’ai découvert un paysage magnifique."},
      1273:{example:"私たちは子どもの頃から仲良い友達です。",romaji:"Watashitachi wa kodomo no koro kara nakayoi tomodachi desu.",fr:"Nous sommes amis depuis l’enfance et nous nous entendons bien."},
      1274:{example:"風邪をひいて、今日は声が枯れてるよ。",romaji:"Kaze o hiite, kyō wa koe ga kareteru yo.",fr:"J’ai attrapé un rhume et aujourd’hui, j’ai la voix enrouée."},
      1275:{example:"先生が参考書をくださいました。",romaji:"Sensei ga sankōsho o kudasaimashita.",fr:"Le professeur a eu la gentillesse de me donner un livre de référence."},
      1276:{example:"友達の卒業を祝って、お祝いのカードを送りました。",romaji:"Tomodachi no sotsugyō o iwatte, oiwai no kādo o okurimashita.",fr:"Pour célébrer la remise de diplôme de mon ami, je lui ai envoyé une carte de félicitations."},
      1277:{example:"大学を卒業してから、日本で働きたいです。",romaji:"Daigaku o sotsugyō shite kara, Nihon de hatarakitai desu.",fr:"Après avoir obtenu mon diplôme universitaire, j’aimerais travailler au Japon."},
      1278:{example:"彼は自分から進んで片付けを手伝ってくれました。",romaji:"Kare wa jibun kara susunde katazuke o tetsudatte kuremashita.",fr:"Il a spontanément proposé de m’aider à ranger."},
      1279:{example:"危ないので、もう少し後ろに下がってください。",romaji:"Abunai node, mō sukoshi ushiro ni sagatte kudasai.",fr:"C’est dangereux, veuillez reculer encore un peu."},
      1280:{example:"遅れようとしないで、時間に余裕を持って出発しましょう。",romaji:"Okureyō to shinaide, jikan ni yoyū o motte shuppatsu shimashō.",fr:"Ne prenez pas le risque d’être en retard ; partons avec de la marge."},
      1281:{example:"遅れないようにして、いつもより早く家を出ました。",romaji:"Okurenai yō ni shite, itsumo yori hayaku ie o demashita.",fr:"Pour ne pas être en retard, je suis parti de chez moi plus tôt que d’habitude."}
     };
     Object.entries(exampleBatch15).forEach(([rawIndex,example])=>{
      const q=data[Number(rawIndex)];if(!q)return;
      q.example=example.example;q.exampleRomaji=example.romaji;q.exampleFr=example.fr;
     });
     Object.entries(verifiedEntries15).forEach(([rawIndex,fix])=>{
      const i=Number(rawIndex),q=data[i];if(!q)return;
      q.word=fix.word;q.meaning=fix.meaning;q.fOptions=fix.options.slice();
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
      delete optionOrders[i+"_r"];delete optionOrders[i+"_f"];
     });
     
     // Lot lexical ciblé : quatre lectures et sens confirmés.
     const verifiedEntries16={
      807:{word:"に",meaning:"particule marquant le véhicule sur lequel on monte avec 乗る",options:["particule marquant le véhicule sur lequel on monte avec 乗る","particule marquant le sujet de la phrase","particule marquant le complément d’objet direct","particule indiquant le lieu où une action se déroule"],example:"電車に乗ります。",romaji:"Densha ni norimasu.",fr:"Je monte dans le train."},
      985:{word:"盗む",meaning:"voler, dérober",options:["voler, dérober","prêter, emprunter","rendre, restituer","cacher, dissimuler"],example:"他人の物を盗んではいけません。",romaji:"Tanin no mono o nusunde wa ikemasen.",fr:"Il ne faut pas voler les affaires d’autrui."},
      993:{word:"喉越し",meaning:"sensation au passage dans la gorge (aliment ou boisson)",options:["sensation au passage dans la gorge (aliment ou boisson)","douleur à la gorge","goût sucré","odeur d’un aliment"],example:"このそばは喉越しがいい。",romaji:"Kono soba wa nodogoshi ga ii.",fr:"Ces nouilles soba sont agréables à avaler."},
      1014:{word:"温",meaning:"idiot, personne stupide (terme archaïque et péjoratif ; à reconnaître, pas à employer)",options:["idiot, personne stupide (terme archaïque et péjoratif ; à reconnaître, pas à employer)","personne courageuse","personne prudente","personne bienveillante"],example:"古い文献では、愚かな人を「温（ぬく）」と表現することがあります。",romaji:"Furui bunken de wa, oroka na hito o \"nuku\" to hyōgen suru koto ga arimasu.",fr:"Dans des textes anciens, le terme « nuku » pouvait désigner une personne stupide."}
     };
     Object.entries(verifiedEntries16).forEach(([rawIndex,fix])=>{
      const i=Number(rawIndex),q=data[i];if(!q)return;
      q.word=fix.word;q.meaning=fix.meaning;q.fOptions=fix.options.slice();
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
      delete optionOrders[i+"_r"];delete optionOrders[i+"_f"];
     });
     
     // Exemples contextualisés supplémentaires — lot 16.
     const exampleBatch16={
      1290:{example:"雨が降った後は、道が滑りやすくなります。",romaji:"Ame ga futta ato wa, michi ga suberiyasuku narimasu.",fr:"Après la pluie, la route devient glissante."},
      1291:{example:"必要なら、喜んで手伝います。",romaji:"Hitsuyō nara, yorokonde tetsudaimasu.",fr:"Si nécessaire, je vous aiderai volontiers."},
      1292:{example:"毎日少しずつ日本語を読むようにしています。",romaji:"Mainichi sukoshi zutsu Nihongo o yomu yō ni shite imasu.",fr:"Je fais en sorte de lire un peu de japonais chaque jour."},
      1293:{example:"家を出ようとしたとき、電話が鳴りました。",romaji:"Ie o deyō to shita toki, denwa ga narimashita.",fr:"Au moment où j’allais sortir, le téléphone a sonné."},
      1294:{example:"財布を机の上に置き忘れました。",romaji:"Saifu o tsukue no ue ni okiwasuremashita.",fr:"J’ai oublié mon portefeuille sur le bureau."},
      1296:{example:"リュックを背中に背負いました。",romaji:"Ryukku o senaka ni seoi mashita.",fr:"J’ai porté mon sac à dos sur le dos."},
      1297:{example:"台風が近づいているので、学校は休みになりました。",romaji:"Taifū ga chikazuite iru node, gakkō wa yasumi ni narimashita.",fr:"L’école a été fermée parce qu’un typhon approchait."},
      1298:{example:"よく考えてから答えを選びましょう。",romaji:"Yoku kangaete kara kotae o erabimashō.",fr:"Réfléchissons bien avant de choisir la réponse."},
      1299:{example:"三日以内に返事をします。",romaji:"Mikka inai ni henji o shimasu.",fr:"Je vous répondrai dans les trois jours."},
      1301:{example:"この店の売りは新鮮な野菜です。",romaji:"Kono mise no uri wa shinsen na yasai desu.",fr:"Le point fort de ce magasin, ce sont ses légumes frais."},
      1302:{example:"病の原因を調べる研究が進んでいます。",romaji:"Yamai no gen'in o shiraberu kenkyū ga susunde imasu.",fr:"Les recherches visant à comprendre les causes de la maladie progressent."},
      1303:{example:"この製品は質が高いです。",romaji:"Kono seihin wa shitsu ga takai desu.",fr:"Ce produit est de bonne qualité."},
      1304:{example:"机の上に新しいパソコンが一台あります。",romaji:"Tsukue no ue ni atarashii pasokon ga ichidai arimasu.",fr:"Il y a un nouvel ordinateur sur le bureau."},
      1305:{example:"大学院で研究を続けています。",romaji:"Daigakuin de kenkyū o tsuzukete imasu.",fr:"Je poursuis mes recherches à l’université."},
      1306:{example:"答えをノートに書きました。",romaji:"Kotae o nōto ni kakimashita.",fr:"J’ai écrit la réponse dans mon cahier."},
      1307:{example:"彼は静かに部屋を去りました。",romaji:"Kare wa shizuka ni heya o sarimashita.",fr:"Il a quitté la pièce calmement."},
      1308:{example:"カップにお茶を注ぎました。",romaji:"Kappu ni ocha o sosogimashita.",fr:"J’ai versé du thé dans la tasse."},
      1309:{example:"電車が線路の上を走っています。",romaji:"Densha ga senro no ue o hashitte imasu.",fr:"Le train roule sur les rails."},
      1310:{example:"先生から日本語を習っています。",romaji:"Sensei kara Nihongo o naratte imasu.",fr:"J’apprends le japonais avec un professeur."},
      1311:{example:"兄は毎朝早く起きます。",romaji:"Ani wa maiasa hayaku okimasu.",fr:"Mon grand frère se lève tôt chaque matin."},
      1312:{example:"新しい服を買いました。",romaji:"Atarashii fuku o kaimashita.",fr:"J’ai acheté de nouveaux vêtements."},
      1313:{example:"春になると桜が咲きます。",romaji:"Haru ni naru to sakura ga sakimasu.",fr:"Les cerisiers fleurissent au printemps."},
      1314:{example:"旅の思い出を写真に残しました。",romaji:"Tabi no omoide o shashin ni nokoshimashita.",fr:"J’ai gardé des souvenirs de voyage en photo."},
      1315:{example:"友達に本を貸しました。",romaji:"Tomodachi ni hon o kashimashita.",fr:"J’ai prêté un livre à un ami."},
      1316:{example:"講堂で卒業式が行われました。",romaji:"Kōdō de sotsugyōshiki ga okonawaremashita.",fr:"La cérémonie de remise des diplômes a eu lieu dans l’auditorium."},
      1317:{example:"夏休みに家族と旅行しました。",romaji:"Natsuyasumi ni kazoku to ryokō shimashita.",fr:"J’ai voyagé avec ma famille pendant les vacances d’été."},
      1318:{example:"庭に花の種をまきました。",romaji:"Niwa ni hana no tane o makimashita.",fr:"J’ai semé des graines de fleurs dans le jardin."},
      1320:{example:"電車が遅れて、授業に遅刻してしまいました。",romaji:"Densha ga okurete, jugyō ni chikoku shite shimaimashita.",fr:"Le train a eu du retard et je suis arrivé en retard en cours."},
      1321:{example:"図書館を利用して資料を調べました。",romaji:"Toshokan o riyō shite shiryō o shirabemashita.",fr:"J’ai utilisé la bibliothèque pour consulter des documents."},
      1323:{example:"この店は海外から果物を輸入しています。",romaji:"Kono mise wa kaigai kara kudamono o yunyū shite imasu.",fr:"Ce magasin importe des fruits de l’étranger."},
      1324:{example:"祖母は庭で花を育てています。",romaji:"Sobo wa niwa de hana o sodatete imasu.",fr:"Ma grand-mère fait pousser des fleurs dans son jardin."},
      1326:{example:"子どもたちは公園でボールを追いかけています。",romaji:"Kodomotachi wa kōen de bōru o oikakete imasu.",fr:"Les enfants courent après un ballon dans le parc."},
      1328:{example:"物語の主人公は多くの災厄に遭いました。",romaji:"Monogatari no shujinkō wa ōku no saiyaku ni aimashita.",fr:"Le personnage principal de l’histoire a subi de nombreux malheurs."},
      1329:{example:"朝の散歩は私の日課です。",romaji:"Asa no sanpo wa watashi no nikka desu.",fr:"Ma promenade matinale fait partie de ma routine quotidienne."},
      1331:{example:"この時計は偽物だと分かりました。",romaji:"Kono tokei wa nisemono da to wakarimashita.",fr:"J’ai découvert que cette montre était une contrefaçon."},
      1332:{example:"その言い方だと誤解されるかもしれないね。",romaji:"Sono iikata da to gokai sareru kamo shirenai ne.",fr:"Présenté de cette façon, cela pourrait être mal compris."},
      1334:{example:"旅行の日程はまだ未定です。",romaji:"Ryokō no nittei wa mada mitei desu.",fr:"Les dates du voyage ne sont pas encore fixées."}
     };
     Object.entries(exampleBatch16).forEach(([rawIndex,example])=>{
      const q=data[Number(rawIndex)];if(!q)return;
      q.example=example.example;q.exampleRomaji=example.romaji;q.exampleFr=example.fr;
     });

     // Lectures et définitions grammaticales vérifiées — lot 17.
     const verifiedEntries17={
      1261:{meaning:"le fait de… ; nominalise une action ou met le sujet en relief",options:["le fait de… ; nominalise une action ou met le sujet en relief","bien que, même si","parce que, puisque","dans le but de"],example:"日本語を勉強するのが楽しいです。",romaji:"Nihongo o benkyō suru no ga tanoshii desu.",fr:"Le fait d’étudier le japonais est amusant."},
      1262:{meaning:"fenêtre",options:["fenêtre","porte","mur","plafond"],example:"窓を開けると、涼しい風が入ってきました。",romaji:"Mado o akeru to, suzushii kaze ga haitte kimashita.",fr:"Quand j’ai ouvert la fenêtre, une brise fraîche est entrée."},
      1263:{word:"なので・ので",reading:"なので・ので",meaning:"parce que, puisque ; exprime la cause ou la raison",rOptions:["なので・ので","のに・なのに","のが・のは","から・けれど"],options:["parce que, puisque ; exprime la cause ou la raison","bien que, même si","le fait de…","afin de, dans le but de"],example:"雨が降っているので、家にいます。",romaji:"Ame ga futte iru node, ie ni imasu.",fr:"Comme il pleut, je reste à la maison."},
      1264:{word:"のに・なのに",reading:"のに・なのに",meaning:"bien que, même si ; exprime la concession ou le contraste",rOptions:["のに・なのに","ので・なので","のが・のは","から・ので"],options:["bien que, même si ; exprime la concession ou le contraste","parce que, puisque","le fait de…","afin de, dans le but de"],example:"雨が降っているのに、彼は傘を持っていません。",romaji:"Ame ga futte iru noni, kare wa kasa o motte imasen.",fr:"Bien qu’il pleuve, il n’a pas de parapluie."},
      1265:{word:"ことに〜なった／ことにした",reading:"ことになった・ことにした",meaning:"il a été décidé que… ; décider de faire…",rOptions:["ことになった・ことにした","ことがある・ことができる","ことにする・ことになる","ことはない・ことではない"],options:["il a été décidé que… ; décider de faire…","avoir déjà fait quelque chose","être capable de faire quelque chose","ne pas avoir besoin de faire quelque chose"],example:"来月から日本語の授業を受けることにしました。",romaji:"Raigetsu kara Nihongo no jugyō o ukeru koto ni shimashita.",fr:"J’ai décidé de suivre des cours de japonais à partir du mois prochain."},
      1267:{meaning:"dessins, illustrations, etc.",options:["dessins, illustrations, etc.","photos, portraits, etc.","lettres, documents, etc.","sons, voix, etc."],example:"壁に絵などを飾りました。",romaji:"Kabe ni e nado o kazarimashita.",fr:"J’ai décoré le mur avec des dessins et d’autres illustrations."},
      1268:{reading:"ちゅうしゃじょう",rOptions:["ちゅうしゃじょう","ちゅしゃじょう","ちゅうしゃじょ","ちゅうじょう"],example:"駅の近くに大きな駐車場があります。",romaji:"Eki no chikaku ni ōkina chūshajō ga arimasu.",fr:"Il y a un grand parking près de la gare."},
      1269:{meaning:"route, chaussée, voie de circulation",options:["route, chaussée, voie de circulation","chemin de fer","trottoir","passage piéton"],example:"この道路は工事中です。",romaji:"Kono dōro wa kōji-chū desu.",fr:"Cette route est en travaux."},
      1273:{meaning:"bien s’entendre, être proche (forme courante : 仲が良い)",options:["bien s’entendre, être proche (forme courante : 仲が良い)","être en désaccord","être éloigné","être indifférent"]},
      1277:{meaning:"fin d’études, diplôme ; obtenir son diplôme, terminer ses études",options:["fin d’études, diplôme ; obtenir son diplôme, terminer ses études","inscription, admission","redoublement, échec scolaire","rentrée des classes"]},
      1284:{meaning:"à une jeune fille ; に marque le destinataire",options:["à une jeune fille ; に marque le destinataire","par une jeune fille","avec une jeune fille","depuis une jeune fille"]},
      1285:{meaning:"être censé, devoir probablement ; exprime une attente fondée",options:["être censé, devoir probablement ; exprime une attente fondée","être interdit de","avoir déjà fini","ne pas pouvoir"]},
      1288:{word:"〜てしまう",reading:"てしまう",meaning:"faire complètement ; finir par faire ; faire par inadvertance ou avec regret",rOptions:["てしまう","ておく","てみる","てある"],options:["faire complètement ; finir par faire ; faire par inadvertance ou avec regret","faire à l’avance et laisser tel quel","essayer de faire","être dans un état résultant d’une action"],example:"財布を家に忘れてしまいました。",romaji:"Saifu o ie ni wasurete shimaimashita.",fr:"J’ai malheureusement oublié mon portefeuille à la maison."},
      1289:{word:"〜ておく",reading:"ておく",meaning:"faire à l’avance ; faire et laisser tel quel pour plus tard",rOptions:["ておく","てしまう","てみる","てある"],options:["faire à l’avance ; faire et laisser tel quel pour plus tard","faire complètement ou avec regret","essayer de faire","être dans un état résultant d’une action"],example:"明日のために、宿題をしておきます。",romaji:"Ashita no tame ni, shukudai o shite okimasu.",fr:"Je fais mes devoirs à l’avance pour demain."}
     };
     // Exemples contextualisés supplémentaires — lot 17.
     const exampleBatch17={
      1282:{example:"明日から遅れないことにして、毎朝早く出ます。",romaji:"Ashita kara okurenai koto ni shite, maiasa hayaku demasu.",fr:"J’ai décidé de ne plus être en retard et de partir tôt chaque matin."},
      1283:{example:"物語の主人公は、勇敢な乙女でした。",romaji:"Monogatari no shujinkō wa, yūkan na otome deshita.",fr:"L’héroïne de cette histoire était une jeune fille courageuse."},
      1284:{example:"彼は乙女に花を贈りました。",romaji:"Kare wa otome ni hana o okurimashita.",fr:"Il a offert des fleurs à la jeune fille."},
      1285:{example:"電車はもう駅に着いているはずです。",romaji:"Densha wa mō eki ni tsuite iru hazu desu.",fr:"Le train devrait déjà être arrivé à la gare."},
      1287:{example:"朝ご飯を食べずに学校へ行きました。",romaji:"Asagohan o tabezu ni gakkō e ikimashita.",fr:"Je suis allé à l’école sans prendre de petit-déjeuner."},
      1290:{example:"雨で道が濡れていて、滑って転びそうになりました。",romaji:"Ame de michi ga nurete ite, subette korobisō ni narimashita.",fr:"La route était mouillée par la pluie et j’ai failli glisser."},
      1291:{example:"手伝ってくれるなら、喜んで参加します。",romaji:"Tetsudatte kureru nara, yorokonde sanka shimasu.",fr:"Si vous m’aidez, je participerai avec plaisir."},
      1292:{example:"毎日少しずつ日本語を読むようにしています。",romaji:"Mainichi sukoshi zutsu Nihongo o yomu yō ni shite imasu.",fr:"Je fais en sorte de lire un peu de japonais chaque jour."},
      1293:{example:"出かけようとしたとき、電話が鳴りました。",romaji:"Dekakeyō to shita toki, denwa ga narimashita.",fr:"Au moment où j’allais sortir, le téléphone a sonné."},
      1294:{example:"財布を忘れたことに気づいて、家に戻りました。",romaji:"Saifu o wasureta koto ni kizuite, ie ni modorimashita.",fr:"Je me suis rendu compte que j’avais oublié mon portefeuille et je suis rentré chez moi."},
      1295:{example:"兄は背が高いので、バスケットボールが得意です。",romaji:"Ani wa se ga takai node, basukettobōru ga tokui desu.",fr:"Mon grand frère est grand, donc il est doué au basket-ball."},
      1296:{example:"長時間座った後、背中をゆっくり伸ばしました。",romaji:"Chōjikan suwatta ato, senaka o yukkuri nobashimashita.",fr:"Après être resté assis longtemps, j’ai étiré doucement mon dos."},
      1297:{example:"台風が近づいているので、外出を控えます。",romaji:"Taifū ga chikazuite iru node, gaishutsu o hikaemasu.",fr:"Comme un typhon approche, je vais éviter de sortir."},
      1299:{example:"駅から徒歩十分以内の場所に住んでいます。",romaji:"Eki kara toho jippun inai no basho ni sunde imasu.",fr:"J’habite à moins de dix minutes à pied de la gare."},
      1300:{example:"この漢字は一画足りません。",romaji:"Kono kanji wa ikkaku tarimasen.",fr:"Il manque un trait à ce kanji."},
      1301:{example:"この店の売りは、焼きたてのパンです。",romaji:"Kono mise no uri wa, yakitate no pan desu.",fr:"Le point fort de ce magasin, c’est son pain tout juste sorti du four."},
      1302:{example:"長い病のあと、彼は少しずつ元気を取り戻しました。",romaji:"Nagai yamai no ato, kare wa sukoshi zutsu genki o torimodoshimashita.",fr:"Après une longue maladie, il a peu à peu retrouvé la forme."},
      1303:{example:"この製品は、値段より質を重視しています。",romaji:"Kono seihin wa, nedan yori shitsu o jūshi shite imasu.",fr:"Pour ce produit, la qualité prime sur le prix."},
      1304:{example:"花瓶を置くために、小さな台を用意しました。",romaji:"Kabin o oku tame ni, chiisana dai o yōi shimashita.",fr:"J’ai préparé un petit support pour y poser le vase."},
      1305:{example:"大学院で日本文学を研究しています。",romaji:"Daigakuin de Nihon bungaku o kenkyū shite imasu.",fr:"J’étudie la littérature japonaise à l’université de troisième cycle."},
      1306:{example:"答えが分からないときは、もう一度問題を読みます。",romaji:"Kotae ga wakaranai toki wa, mō ichido mondai o yomimasu.",fr:"Quand je ne connais pas la réponse, je relis la question."},
      1307:{example:"夏が去り、涼しい秋がやってきました。",romaji:"Natsu ga sari, suzushii aki ga yatte kimashita.",fr:"L’été est passé et l’automne frais est arrivé."},
      1310:{example:"子どもの頃、祖母から料理を習いました。",romaji:"Kodomo no koro, sobo kara ryōri o naraimashita.",fr:"Quand j’étais enfant, j’ai appris à cuisiner avec ma grand-mère."},
      1311:{example:"兄は毎週末、友達とサッカーをしています。",romaji:"Ani wa maishūmatsu, tomodachi to sakkā o shite imasu.",fr:"Mon grand frère joue au football avec ses amis chaque week-end."},
      1312:{example:"明日の面接のために、きれいな服を選びました。",romaji:"Ashita no mensetsu no tame ni, kirei na fuku o erabimashita.",fr:"J’ai choisi une tenue soignée pour l’entretien de demain."},
      1314:{example:"初めての一人旅は、とても思い出に残っています。",romaji:"Hajimete no hitoritabi wa, totemo omoide ni nokotte imasu.",fr:"Mon premier voyage en solitaire reste un très beau souvenir."},
      1316:{example:"寺の本堂で静かに手を合わせました。",romaji:"Tera no hondō de shizuka ni te o awasemashita.",fr:"J’ai joint les mains en silence dans le bâtiment principal du temple."},
      1317:{example:"夏になると、海で泳ぎたくなります。",romaji:"Natsu ni naru to, umi de oyogitaku narimasu.",fr:"Quand l’été arrive, j’ai envie de nager dans la mer."},
      1320:{example:"電車が遅れて、学校に遅刻してしまいました。",romaji:"Densha ga okurete, gakkō ni chikoku shite shimaimashita.",fr:"Le train a eu du retard et je suis arrivé en retard à l’école."},
      1321:{example:"図書館を利用して、レポートを書きました。",romaji:"Toshokan o riyō shite, repōto o kakimashita.",fr:"J’ai utilisé la bibliothèque pour rédiger mon rapport."},
      1322:{example:"やかんの水が沸いたので、お茶を入れました。",romaji:"Yakan no mizu ga waita node, ocha o iremashita.",fr:"L’eau de la bouilloire a bouilli, alors j’ai préparé du thé."},
      1323:{example:"この会社は海外から食品を輸入しています。",romaji:"Kono kaisha wa kaigai kara shokuhin o yunyū shite imasu.",fr:"Cette entreprise importe des produits alimentaires de l’étranger."},
      1324:{example:"祖母は庭で花を育てています。",romaji:"Sobo wa niwa de hana o sodatete imasu.",fr:"Ma grand-mère fait pousser des fleurs dans le jardin."},
      1325:{example:"けがをしたので、今日は練習を休みます。",romaji:"Kega o shita node, kyō wa renshū o yasumimasu.",fr:"Comme je me suis blessé, je ne m’entraînerai pas aujourd’hui."},
      1326:{example:"子どもが公園でボールを追いかけています。",romaji:"Kodomo ga kōen de bōru o oikakete imasu.",fr:"Un enfant court après un ballon dans le parc."},
      1328:{example:"災厄に備えて、地域で避難訓練を行いました。",romaji:"Saiyaku ni sonaete, chiiki de hinan kunren o okonaimashita.",fr:"Pour se préparer aux catastrophes, le quartier a organisé un exercice d’évacuation."},
      1329:{example:"朝の散歩は、私の日課です。",romaji:"Asa no sanpo wa, watashi no nikka desu.",fr:"Ma promenade du matin fait partie de ma routine quotidienne."},
      1331:{example:"この店では偽物を売っていません。",romaji:"Kono mise de wa nisemono o utte imasen.",fr:"Ce magasin ne vend pas de contrefaçons."}
     };
     Object.entries(exampleBatch17).forEach(([rawIndex,example])=>{
      const q=data[Number(rawIndex)];if(!q)return;
      q.example=example.example;q.exampleRomaji=example.romaji;q.exampleFr=example.fr;
     });
     // Exemples contextualisés et corrections lexicales — lot 18.
     const exampleBatch18={
      729:{example:"歴史の資料には、売春婦の生活や社会的な立場が記録されています。",romaji:"Rekishi no shiryō ni wa, baishunfu no seikatsu ya shakaiteki na tachiba ga kiroku sarete imasu.",fr:"Les documents historiques décrivent la vie et la situation sociale des prostituées."},
      922:{word:"遠い",reading:"とおい",rOptions:["とおい","とお","とおく","とおし"],meaning:"loin, éloigné, distant",options:["loin, éloigné, distant","proche, à proximité","large, spacieux","profond, en profondeur"],example:"駅はここから遠いので、バスで行きます。",romaji:"Eki wa koko kara tōi node, basu de ikimasu.",fr:"La gare est loin d’ici, alors j’y vais en bus."},
      936:{word:"それじゃあ",reading:"それじゃあ",rOptions:["それじゃあ","それじゃ","それなら","それでは"],meaning:"alors, dans ce cas, eh bien",options:["alors, dans ce cas, eh bien","malgré cela, pourtant","en même temps","à cause de cela"],example:"それじゃあ、また明日会いましょう。",romaji:"Sore jā, mata ashita aimashō.",fr:"Alors, retrouvons-nous demain."},
      1041:{meaning:"sentiment, état d’esprit, ressenti",options:["sentiment, état d’esprit, ressenti","apparence, aspect extérieur","souvenir, mémoire","raison, motif"],example:"相手の気持ちを考えてから、話してください。",romaji:"Aite no kimochi o kangaete kara, hanashite kudasai.",fr:"Réfléchissez aux sentiments de l’autre avant de parler."},
      1084:{meaning:"tuer, faire mourir",options:["tuer, faire mourir","sauver, protéger","soigner, guérir","laisser partir, libérer"],example:"庭の虫を殺さずに、外へ逃がしました。",romaji:"Niwa no mushi o korosazu ni, soto e nigashimashita.",fr:"Je n’ai pas tué l’insecte du jardin ; je l’ai laissé partir dehors."},
      1105:{meaning:"important, précieux, essentiel",options:["important, précieux, essentiel","inutile, sans importance","ordinaire, banal","incertain, douteux"],example:"健康は何よりも大事です。",romaji:"Kenkō wa nani yori mo daiji desu.",fr:"La santé est plus importante que tout."},
      1110:{reading:"ちゅうがっこう",rOptions:["ちゅうがっこう","ちゅうがっこ","ちゅうがくこう","ちゅうがっこく"],meaning:"collège, établissement d’enseignement secondaire",options:["collège, établissement d’enseignement secondaire","école primaire","lycée","université"],example:"弟は来年、中学校に入学します。",romaji:"Otōto wa rainen, chūgakkō ni nyūgaku shimasu.",fr:"Mon petit frère entrera au collège l’année prochaine."},
      1112:{reading:"ほんや",rOptions:["ほんや","ほにや","ほんにゃ","ほんやあ"],meaning:"librairie, magasin de livres",options:["librairie, magasin de livres","bibliothèque","papeterie","maison d’édition"],example:"駅前の本屋で日本語の辞書を買いました。",romaji:"Ekimae no honya de Nihongo no jisho o kaimashita.",fr:"J’ai acheté un dictionnaire de japonais dans la librairie devant la gare."},
      1140:{reading:"みなと",rOptions:["みなと","いなか","みなみ","みなとお"],meaning:"port, havre",options:["port, havre","gare, station","aéroport","entrepôt"],example:"港には大きな船が何隻も停泊しています。",romaji:"Minato ni wa ōkina fune ga nansēki mo teihaku shite imasu.",fr:"Plusieurs grands navires sont amarrés dans le port."},
      1172:{meaning:"dictionnaire",options:["dictionnaire","lettre de démission","cahier de notes","journal quotidien"],example:"分からない言葉を辞書で調べました。",romaji:"Wakaranai kotoba o jisho de shirabemashita.",fr:"J’ai cherché dans le dictionnaire un mot que je ne connaissais pas."},
      1204:{meaning:"avoir de la chance (familier, ついている)",options:["avoir de la chance (familier, ついている)","être attaché, être fixé","être en retard","être de mauvaise humeur"],example:"今日はついているね。電車にすぐ乗れたよ。",romaji:"Kyō wa tsuite iru ne. Densha ni sugu noreta yo.",fr:"Tu as de la chance aujourd’hui : tu as pu prendre le train tout de suite."},
      1330:{meaning:"encore moins comprendre, être encore plus perdu (familier)",options:["encore moins comprendre, être encore plus perdu (familier)","comprendre parfaitement","expliquer clairement","se souvenir facilement"],example:"説明を聞いたら、余計わからんかった。",romaji:"Setsumei o kiitara, yokei wakarankatta.",fr:"Après avoir entendu l’explication, j’ai compris encore moins."}
     };
     Object.entries(exampleBatch18).forEach(([rawIndex,fix])=>{
      const q=data[Number(rawIndex)];if(!q)return;
      if(fix.word)q.word=fix.word;
      if(fix.reading)q.reading=fix.reading;
      if(fix.meaning){q.meaning=fix.meaning;q.fOptions=fix.options.slice();delete optionOrders[rawIndex+"_f"];}
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
      if(fix.reading)delete optionOrders[rawIndex+"_r"];
     });
     Object.entries(verifiedEntries17).forEach(([rawIndex,fix])=>{
      const i=Number(rawIndex),q=data[i];if(!q)return;
      if(fix.word)q.word=fix.word;
      if(fix.reading)q.reading=fix.reading;
      if(fix.meaning)q.meaning=fix.meaning;
      if(fix.rOptions)q.rOptions=fix.rOptions.slice();
      if(fix.options)q.fOptions=fix.options.slice();
      if(fix.example)q.example=fix.example;
      if(fix.romaji)q.exampleRomaji=fix.romaji;
      if(fix.fr)q.exampleFr=fix.fr;
      delete optionOrders[i+"_r"];delete optionOrders[i+"_f"];
     });

     // Forme classique confirmée par la lecture わする.
     const classicalForget=data[996];
     if(classicalForget){
      classicalForget.word="忘る";
      classicalForget.meaning="oublier (forme classique et littéraire de 忘れる)";
      classicalForget.fOptions=[classicalForget.meaning,"se souvenir, se rappeler","apprendre par cœur","se concentrer"];
      classicalForget.example="人の恩を忘るべからず。";
      classicalForget.exampleRomaji="Hito no on o wasuru bekarazu.";
      classicalForget.exampleFr="Il ne faut pas oublier la bonté des autres.";
      delete optionOrders["996_r"];delete optionOrders["996_f"];
     }
     
     // Trois entrées lexicales confirmées par leur lecture et leur définition.
     const verifiedEntries18={
      959:{word:"合う",meaning:"se rejoindre, s’unir, fusionner ; correspondre",options:["se rejoindre, s’unir, fusionner ; correspondre","se séparer, se diviser","se perdre, s’égarer","se cacher, disparaître"],example:"二つの川がここで合う。",romaji:"Futatsu no kawa ga koko de au.",fr:"Deux rivières se rejoignent ici."},
      978:{word:"結果",meaning:"résultat, conséquence",options:["résultat, conséquence","cause, origine","méthode, procédure","objectif, but"],example:"結果が出るまで、もう少し待ちましょう。",romaji:"Kekka ga deru made, mō sukoshi machimashō.",fr:"Attendons encore un peu jusqu’à ce que les résultats soient disponibles."},
      1030:{word:"謙遜語",reading:"けんそんご",rOptions:["けんそんご","けんじょうご","けいご","そんけいご"],meaning:"langage humble, expression de modestie (synonyme de 謙譲語)",options:["langage humble, expression de modestie (synonyme de 謙譲語)","langage honorifique qui valorise l’interlocuteur","langage poli neutre","langage familier"],example:"日本語では、謙遜語を使って自分の行動を控えめに表現する。",romaji:"Nihongo de wa, kenson-go o tsukatte jibun no kōdō o hikaeme ni hyōgen suru.",fr:"En japonais, on utilise des expressions modestes pour parler humblement de ses propres actions."}
     };
     // Exemples contextualisés supplémentaires — lot 16.
     const exampleBatch20={
      932:{example:"彼は自分をその分野の専門家と称しています。",romaji:"Kare wa jibun o sono bunya no senmonka to shō shite imasu.",fr:"Il se présente comme un spécialiste de ce domaine."},
      1072:{example:"生物の授業で、精子の役割について学びました。",romaji:"Seibutsu no jugyō de, seishi no yakuwari ni tsuite manabimashita.",fr:"En cours de biologie, nous avons étudié le rôle des spermatozoïdes."},
      1081:{example:"古い物語には、骸が見つかったという話が出てきます。",romaji:"Furui monogatari ni wa, mukuro ga mitsukatta to iu hanashi ga dete kimasu.",fr:"Dans les vieux récits, on trouve des histoires où une dépouille est découverte."},
      1087:{example:"この紙は薄いので、丁寧に扱ってください。",romaji:"Kono kami wa usui node, teinei ni atsukatte kudasai.",fr:"Ce papier est fin, veuillez le manipuler avec précaution."},
      1099:{example:"日本には三日間滞在する予定です。",romaji:"Nihon ni mikkakan taizai suru yotei desu.",fr:"Je prévois de séjourner trois jours au Japon."},
      1120:{example:"古い電気コードは、発火の原因になることがあります。",romaji:"Furui denki kōdo wa, hakka no gen'in ni naru koto ga arimasu.",fr:"Un vieux câble électrique peut parfois provoquer un départ de feu."},
      1159:{example:"「氵」は、漢字の偏としてよく使われます。",romaji:"“Sanzui” wa, kanji no hen to shite yoku tsukawaremasu.",fr:"Le radical 氵 est souvent utilisé comme élément placé à gauche dans les kanji."},
      1192:{example:"彼は「ろくでなしが」と言われて、ひどく傷つきました。",romaji:"Kare wa “rokudenashi ga” to iwarete, hidoku kizutsukimashita.",fr:"Il a été profondément blessé quand on l’a traité de vaurien."},
      1198:{example:"会議で自分の立ち位置を説明するのは難しい。",romaji:"Kaigi de jibun no tachīchi o setsumei suru no wa muzukashii.",fr:"Il est difficile d’expliquer sa position lors d’une réunion."},
      1223:{example:"「くたばれ」は非常に乱暴な言葉なので、使わないほうがいいです。",romaji:"“Kutabare” wa hijō ni ranbō na kotoba na node, tsukawanai hō ga ii desu.",fr:"« Crève » est une expression extrêmement grossière ; mieux vaut ne pas l’utiliser."}
     };
     Object.entries(exampleBatch20).forEach(([rawIndex,example])=>{
      const q=data[Number(rawIndex)];if(!q)return;
      q.example=example.example;q.exampleRomaji=example.romaji;q.exampleFr=example.fr;
     });
     // Exemples contextualisés supplémentaires — lot 19.
     const exampleBatch19={
      1333:{example:"未成年の学生は、保護者の同意が必要な場合があります。",romaji:"Miseinen no gakusei wa, hogosha no dōi ga hitsuyō na baai ga arimasu.",fr:"Les élèves mineurs peuvent avoir besoin de l’accord de leurs responsables légaux."},
      1335:{meaning:"frais, récent, nouveau",options:["frais, récent, nouveau","ancien, périmé","habituel, ordinaire","artificiel, fabriqué"],example:"市場で新鮮な野菜を買いました。",romaji:"Ichiba de shinsen na yasai o kaimashita.",fr:"J’ai acheté des légumes frais au marché."},
      1336:{reading:"ゆううつ",rOptions:["ゆううつ","ゆうつ","ゆういつ","ゆううち"],meaning:"mélancolique, morose, déprimé",options:["mélancolique, morose, déprimé","joyeux, enthousiaste","calme, détendu","surpris, étonné"],example:"雨の日が続くと、少し憂鬱になります。",romaji:"Ame no hi ga tsuzuku to, sukoshi yūutsu ni narimasu.",fr:"Quand les jours de pluie se succèdent, je deviens un peu mélancolique."},
      1337:{meaning:"éloge, louange, admiration",options:["éloge, louange, admiration","critique, reproche","plainte, accusation","moquerie, ironie"],example:"彼の努力は、多くの人から称賛されました。",romaji:"Kare no doryoku wa, ōku no hito kara shōsan saremashita.",fr:"Ses efforts ont été salués par de nombreuses personnes."},
      1338:{example:"彼女はいつもお洒落な服を着ています。",romaji:"Kanojo wa itsumo oshare na fuku o kite imasu.",fr:"Elle porte toujours des vêtements élégants."},
      1339:{example:"山道を歩くときは、落石に注意してください。",romaji:"Yamamichi o aruku toki wa, rakuseki ni chūi shite kudasai.",fr:"Soyez attentif aux chutes de pierres lorsque vous marchez sur un sentier de montagne."},
      1340:{example:"使い終わった道具を、棚に仕舞いました。",romaji:"Tsukai owatta dōgu o, tana ni shimaimashita.",fr:"J’ai rangé les outils sur l’étagère après les avoir utilisés."},
      1341:{example:"そういえば、明日は日本語のテストでしたね。",romaji:"Sō ieba, ashita wa Nihongo no tesuto deshita ne.",fr:"Au fait, demain, nous avons bien un test de japonais."},
      1342:{example:"この時計は古いですが、まだ正しく動きます。",romaji:"Kono tokei wa furui desu ga, mada tadashiku ugokimasu.",fr:"Cette montre est ancienne, mais elle fonctionne encore correctement."},
      1344:{example:"来月、駅の近くに引っ越しします。",romaji:"Raigetsu, eki no chikaku ni hikkoshi shimasu.",fr:"Le mois prochain, je déménage près de la gare."},
      1345:{example:"この映画の主役は、若い俳優です。",romaji:"Kono eiga no shuyaku wa, wakai haiyū desu.",fr:"Le rôle principal de ce film est joué par un jeune acteur."},
      1347:{example:"「学校」は二つの漢字からできた熟語です。",romaji:"“Gakkō” wa futatsu no kanji kara dekita jukugo desu.",fr:"« 学校 » est un mot composé de deux kanji."},
      1348:{example:"彼女の表情から、うれしい気持ちが伝わりました。",romaji:"Kanojo no hyōjō kara, ureshii kimochi ga tsutawarimashita.",fr:"Son expression du visage laissait voir sa joie."},
      1350:{reading:"ふんいきづくり",rOptions:["ふんいきづくり","ふいんきづくり","ふんきづくり","ふんいきつくり"],example:"照明を工夫して、落ち着いた雰囲気づくりをしました。",romaji:"Shōmei o kufū shite, ochitsuita fun'iki-zukuri o shimashita.",fr:"J’ai travaillé l’éclairage pour créer une atmosphère apaisante."},
      1351:{example:"旅行のために、毎月少しずつ貯金しています。",romaji:"Ryokō no tame ni, maitsuki sukoshi zutsu chokin shite imasu.",fr:"J’économise un peu chaque mois pour mon voyage."},
      1352:{reading:"りゅうこう",rOptions:["りゅうこう","りゅこう","りゅうごう","りゅうこ"],meaning:"mode, tendance, phénomène en vogue ; épidémie",options:["mode, tendance, phénomène en vogue ; épidémie","tradition, coutume ancienne","souvenir, mémoire","prévision, estimation"],example:"今年は、ゆったりした服が流行しています。",romaji:"Kotoshi wa, yuttari shita fuku ga ryūkō shite imasu.",fr:"Cette année, les vêtements amples sont à la mode."},
      1353:{example:"根拠のない噂を広めないでください。",romaji:"Konkyo no nai uwasa o hiromenaide kudasai.",fr:"Veuillez ne pas répandre de rumeurs sans fondement."},
      1354:{example:"彼は重い箱を軽々と持ち上げました。",romaji:"Kare wa omoi hako o karugaru to mochiagemashita.",fr:"Il a soulevé le lourd carton sans effort."},
      1355:{example:"来週、会社の面接を受ける予定です。",romaji:"Raishū, kaisha no mensetsu o ukeru yotei desu.",fr:"Je dois passer un entretien d’embauche la semaine prochaine."},
      1357:{example:"彼女の小さな仕草が、ずっと印象に残っています。",romaji:"Kanojo no chiisana shigusa ga, zutto inshō ni nokotte imasu.",fr:"Ses petits gestes m’ont laissé un souvenir durable."},
      1358:{example:"彼女は上品な言葉遣いをします。",romaji:"Kanojo wa jōhin na kotobazukai o shimasu.",fr:"Elle s’exprime avec élégance."},
      1359:{example:"快速に乗れば、次の駅まで早く着きます。",romaji:"Kaisoku ni noreba, tsugi no eki made hayaku tsukimasu.",fr:"En prenant le train rapide, on arrive plus vite à la prochaine gare."},
      1360:{example:"京都では、伝統的な旅館に泊まりました。",romaji:"Kyōto de wa, dentōteki na ryokan ni tomarimashita.",fr:"À Kyoto, j’ai séjourné dans une auberge japonaise traditionnelle."},
      1361:{example:"急ぎの書類を速達で送りました。",romaji:"Isogi no shorui o sokutatsu de okurimashita.",fr:"J’ai envoyé les documents urgents en courrier express."},
      1362:{example:"この会社は自動車を海外へ輸出しています。",romaji:"Kono kaisha wa jidōsha o kaigai e yushutsu shite imasu.",fr:"Cette entreprise exporte des voitures à l’étranger."},
      1363:{example:"日本はさまざまな食品を海外から輸入しています。",romaji:"Nihon wa samazama na shokuhin o kaigai kara yunyū shite imasu.",fr:"Le Japon importe différents produits alimentaires depuis l’étranger."},
      1364:{example:"内容を確認してから、メールを送信してください。",romaji:"Naiyō o kakunin shite kara, mēru o sōshin shite kudasai.",fr:"Veuillez vérifier le contenu avant d’envoyer le courriel."},
      1365:{example:"この店は一定額以上の注文なら送料が無料です。",romaji:"Kono mise wa ittei-gaku ijō no chūmon nara sōryō ga muryō desu.",fr:"Dans ce magasin, la livraison est gratuite pour les commandes dépassant un certain montant."},
      1366:{example:"文法の基礎をしっかり勉強しましょう。",romaji:"Bunpō no kiso o shikkari benkyō shimashō.",fr:"Étudions sérieusement les bases de la grammaire."},
      1367:{reading:"ぼんおどり",rOptions:["ぼんおどり","ぼのどり","ぼんどおり","ぼんおど"],example:"夏祭りで盆踊りに参加しました。",romaji:"Natsu-matsuri de bon-odori ni sanka shimashita.",fr:"J’ai participé à la danse Bon pendant le festival d’été."},
      1368:{example:"昔話には、魑魅魍魎が登場することがあります。",romaji:"Mukashibanashi ni wa, chimimōryō ga tōjō suru koto ga arimasu.",fr:"Des esprits monstrueux apparaissent parfois dans les contes anciens."},
      1369:{example:"週末は普通、家でゆっくり過ごします。",romaji:"Shūmatsu wa futsū, ie de yukkuri sugoshimasu.",fr:"Le week-end, je me repose généralement tranquillement à la maison."},
      1370:{reading:"ころ",rOptions:["ころ","ごろ","こる","ころう"],example:"子どもの頃、よく公園で遊びました。",romaji:"Kodomo no koro, yoku kōen de asobimashita.",fr:"Quand j’étais enfant, je jouais souvent au parc."},
      1371:{example:"そろそろ出発する頃合いです。",romaji:"Sorosoro shuppatsu suru koroai desu.",fr:"C’est bientôt le bon moment pour partir."},
      1372:{example:"近頃、朝晩は涼しくなりました。",romaji:"Chikagoro, asaban wa suzushiku narimashita.",fr:"Ces derniers temps, les matinées et les soirées sont devenues fraîches."},
      1373:{example:"この店には、手頃な値段の商品がたくさんあります。",romaji:"Kono mise ni wa, tegoro na nedan no shōhin ga takusan arimasu.",fr:"Ce magasin propose de nombreux articles à des prix abordables."},
      1374:{example:"毎朝同じ時間に基礎体温を記録しています。",romaji:"Maiasa onaji jikan ni kiso taion o kiroku shite imasu.",fr:"Je note ma température basale à la même heure chaque matin."},
      1375:{example:"統計では、基礎率を考慮することが大切です。",romaji:"Tōkei de wa, kisoritsu o kōryo suru koto ga taisetsu desu.",fr:"En statistique, il est important de prendre en compte le taux de base."},
      1376:{example:"信頼は、良い人間関係の礎です。",romaji:"Shinrai wa, yoi ningen kankei no ishizue desu.",fr:"La confiance est le fondement de bonnes relations humaines."},
      1377:{example:"数学基礎論では、数学の前提や論理を研究します。",romaji:"Sūgaku kisoron de wa, sūgaku no zentei ya ronri o kenkyū shimasu.",fr:"Les fondements des mathématiques étudient les prémisses et la logique des mathématiques."},
      1378:{example:"物事を一つずつ整理して考えましょう。",romaji:"Monogoto o hitotsu zutsu seiri shite kangaemashō.",fr:"Organisons les choses et réfléchissons-y une par une."},
      1379:{example:"問題の本質を見極める必要があります。",romaji:"Mondai no honshitsu o mikiwameru hitsuyō ga arimasu.",fr:"Il faut cerner la nature profonde du problème."},
      1380:{example:"両国は対話によって紛争の解決を目指しています。",romaji:"Ryōkoku wa taiwa ni yotte funsō no kaiketsu o mezashite imasu.",fr:"Les deux pays cherchent à résoudre le conflit par le dialogue."},
      1386:{example:"申請書には、通称名も記入できます。",romaji:"Shinseisho ni wa, tsūshōmei mo kinyū dekimasu.",fr:"Il est également possible d’inscrire son nom d’usage sur le formulaire."},
      1388:{example:"長年の努力が認められて、彼は昇進しました。",romaji:"Naganen no doryoku ga mitomerarete, kare wa shōshin shimashita.",fr:"Ses efforts de longue date ont été reconnus et il a été promu."},
      1389:{example:"この動画サイトの登録者が増えています。",romaji:"Kono dōga saito no tōrokusha ga fuete imasu.",fr:"Le nombre d’abonnés de ce site vidéo augmente."}
     };
     Object.entries(exampleBatch19).forEach(([rawIndex,fix])=>{
      const q=data[Number(rawIndex)];if(!q)return;
      if(fix.reading)q.reading=fix.reading;
      if(fix.rOptions)q.rOptions=fix.rOptions.slice();
      if(fix.meaning){q.meaning=fix.meaning;q.fOptions=fix.options.slice();delete optionOrders[rawIndex+"_f"];}
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
     });
     // Exemples contextualisés supplémentaires — lot 20.
     const exampleBatch21={
      1391:{example:"この道をまっすぐ通ると、駅に着きます。",romaji:"Kono michi o massugu tōru to, eki ni tsukimasu.",fr:"Si vous continuez tout droit sur cette route, vous arriverez à la gare."},
      1392:{example:"父は来月、大阪に赴任します。",romaji:"Chichi wa raigetsu, Ōsaka ni funin shimasu.",fr:"Mon père prendra ses fonctions à Osaka le mois prochain."},
      1393:{example:"遠距離通勤なので、毎朝早く家を出ます。",romaji:"Enkyori tsūkin na node, maiasa hayaku ie o demasu.",fr:"Comme mon trajet domicile-travail est long, je pars tôt chaque matin."},
      1399:{example:"問題の原因を正しく捉えることが大切です。",romaji:"Mondai no gen'in o tadashiku toraeru koto ga taisetsu desu.",fr:"Il est important de bien cerner la cause du problème."},
      1403:{example:"契約書には免責事項が書かれています。",romaji:"Keiyakusho ni wa menseki jikō ga kakarete imasu.",fr:"Les clauses d’exonération de responsabilité sont indiquées dans le contrat."},
      1405:{example:"職人は技術を極めるために、毎日練習しています。",romaji:"Shokunin wa gijutsu o kiwameru tame ni, mainichi renshū shite imasu.",fr:"L’artisan s’entraîne chaque jour pour maîtriser parfaitement sa technique."},
      1406:{example:"庭の花が暑さで枯れてる。",romaji:"Niwa no hana ga atsusa de kareteru.",fr:"Les fleurs du jardin sont fanées à cause de la chaleur."},
      1407:{example:"見た目だけで判断しないでください。",romaji:"Mitame dake de handan shinaide kudasai.",fr:"Veuillez ne pas juger uniquement sur l’apparence."},
      1409:{example:"常に安全を確認してください。",romaji:"Tsuneni anzen o kakunin shite kudasai.",fr:"Vérifiez toujours que tout est sûr."},
      1410:{example:"祝いの日には、鯛を食べる習慣があります。",romaji:"Iwai no hi ni wa, tai o taberu shūkan ga arimasu.",fr:"Il existe une tradition consistant à manger de la daurade lors des jours de fête."},
      1411:{example:"夕食に鰯を焼きました。",romaji:"Yūshoku ni iwashi o yakimashita.",fr:"J’ai fait griller des sardines pour le dîner."},
      1412:{example:"私は広告の言葉に釣られたことがあります。",romaji:"Watashi wa kōkoku no kotoba ni tsurareta koto ga arimasu.",fr:"Il m’est déjà arrivé de me laisser attirer par les mots d’une publicité."},
      1413:{example:"混雑した電車で、知らない人に腕を掴まれました。",romaji:"Konzatsu shita densha de, shiranai hito ni ude o tsukamaremashita.",fr:"Dans un train bondé, une personne que je ne connaissais pas m’a saisi le bras."},
      1414:{example:"道路に障害物があるので、気をつけてください。",romaji:"Dōro ni shōgaibutsu ga aru node, ki o tsukete kudasai.",fr:"Il y a un obstacle sur la route, soyez prudent."},
      1416:{example:"彼は常に冷静です。",romaji:"Kare wa tsuneni reisei desu.",fr:"Il reste toujours calme."},
      1418:{example:"公共の場所では、基本的な常識を守りましょう。",romaji:"Kōkyō no basho de wa, kihonteki na jōshiki o mamorimashō.",fr:"Dans les lieux publics, respectons les règles élémentaires du bon sens."},
      1419:{example:"駅前に大勢の群衆が集まっていました。",romaji:"Ekimae ni ōzei no gunshū ga atsumatte imashita.",fr:"Une foule nombreuse s’était rassemblée devant la gare."},
      1420:{example:"音楽を聞いて、待ち時間の退屈を紛らわしました。",romaji:"Ongaku o kiite, machijikan no taikutsu o magirawashimashita.",fr:"J’ai écouté de la musique pour me distraire pendant l’attente."},
      1421:{example:"白い花の中に、よく似た花が紛れていました。",romaji:"Shiroi hana no naka ni, yoku nita hana ga magirete imashita.",fr:"Une fleur très semblable se mêlait aux fleurs blanches."},
      1422:{example:"散歩をして、嫌な気分を紛らしました。",romaji:"Sanpo o shite, iya na kibun o magirashimashita.",fr:"Je me suis promené pour me changer les idées."},
      1429:{example:"先生の助言を参考にして、作文を書き直しました。",romaji:"Sensei no jogen o sankō ni shite, sakubun o kakinaoshimashita.",fr:"J’ai réécrit ma rédaction en tenant compte des conseils du professeur."},
      1430:{example:"会議の内容を短く纏めました。",romaji:"Kaigi no naiyō o mijikaku matomemashita.",fr:"J’ai résumé brièvement le contenu de la réunion."},
      1431:{example:"困ったときはお互い様です。",romaji:"Komatta toki wa otagaisama desu.",fr:"Quand quelqu’un est en difficulté, l’entraide est réciproque."},
      1432:{example:"授業中に電話が鳴ったので、電源を切りました。",romaji:"Jugyōchū ni denwa ga natta node, dengen o kirimashita.",fr:"Le téléphone a sonné pendant le cours, alors je l’ai éteint."},
      1433:{example:"ドアを開けようとしたが、鍵がかかっていました。",romaji:"Doa o akeyō to shita ga, kagi ga kakatte imashita.",fr:"J’ai essayé d’ouvrir la porte, mais elle était verrouillée."},
      1434:{example:"案内の指示に従ってください。",romaji:"Annai no shiji ni shitagatte kudasai.",fr:"Veuillez suivre les indications."}
     };
     Object.entries(exampleBatch21).forEach(([rawIndex,example])=>{
      const q=data[Number(rawIndex)];if(!q)return;
      q.example=example.example;q.exampleRomaji=example.romaji;q.exampleFr=example.fr;
     });
     // Exemples contextualisés supplémentaires — lot 22.
     const exampleBatch22={
      1397:{example:"彼は来年、昇進する予定です。",romaji:"Kare wa rainen, shōshin suru yotei desu.",fr:"Il devrait être promu l’année prochaine."},
      1401:{example:"この制度では、条件を満たすと授業料が免除されます。",romaji:"Kono seido de wa, jōken o mitasu to jugyōryō ga menjo saremasu.",fr:"Dans ce système, les frais de scolarité sont exonérés lorsque les conditions sont remplies."},
      1402:{example:"不要な項目を除外して、表を整理しました。",romaji:"Fuyō na kōmoku o jogai shite, hyō o seiri shimashita.",fr:"J’ai retiré les éléments inutiles et réorganisé le tableau."},
      1423:{example:"高貴な雰囲気のある建物を見学しました。",romaji:"Kōki na fun'iki no aru tatemono o kengaku shimashita.",fr:"J’ai visité un bâtiment à l’atmosphère noble."},
      1424:{example:"夏の暑さで、庭の花が枯れてしまいました。",romaji:"Natsu no atsusa de, niwa no hana ga karete shimaimashita.",fr:"À cause de la chaleur estivale, les fleurs du jardin se sont fanées."},
      1425:{example:"友達と好きな本を交換しました。",romaji:"Tomodachi to suki na hon o kōkan shimashita.",fr:"J’ai échangé des livres que j’aimais avec un ami."},
      1426:{example:"旅行の予算を先に決めました。",romaji:"Ryokō no yosan o saki ni kimemashita.",fr:"J’ai d’abord fixé le budget du voyage."},
      1427:{example:"この病院には、妊婦のための待合室があります。",romaji:"Kono byōin ni wa, ninpu no tame no machiaishitsu ga arimasu.",fr:"Cet hôpital dispose d’une salle d’attente réservée aux femmes enceintes."},
      1428:{example:"緊張すると、無意識に歯を食いしばってしまいます。",romaji:"Kinchō suru to, muishiki ni ha o kuishibatte shimaimasu.",fr:"Quand je suis tendu, je finis par serrer les dents sans m’en rendre compte."},
      1435:{example:"案内係の指示に従ってください。",romaji:"Annaigakari no shiji ni shitagatte kudasai.",fr:"Veuillez suivre les indications du personnel d’accueil."}
     };
     Object.entries(exampleBatch22).forEach(([rawIndex,example])=>{
      const q=data[Number(rawIndex)];if(!q)return;
      q.example=example.example;q.exampleRomaji=example.romaji;q.exampleFr=example.fr;
     });
     // Exemples contextualisés et lectures corrigées — lot 23.
     const exampleBatch23={
      1055:{meaning:"champ, plaine, campagne ; espace naturel",options:["champ, plaine, campagne ; espace naturel","centre-ville, quartier urbain","bâtiment, immeuble","route, chaussée"],example:"野に咲く花を見つけました。",romaji:"No ni saku hana o mitsukemashita.",fr:"J’ai trouvé des fleurs qui poussaient dans les champs."},
      1319:{word:"努める",reading:"つとめる",rOptions:["つとめる","つとまる","つとめた","つとめ"],meaning:"s’efforcer de, faire des efforts pour",options:["s’efforcer de, faire des efforts pour","abandonner, renoncer","se reposer, faire une pause","hésiter, remettre à plus tard"],example:"目標を達成するために、毎日努力するよう努めています。",romaji:"Mokuhyō o tassei suru tame ni, mainichi doryoku suru yō ni tsutomete imasu.",fr:"Je m’efforce chaque jour de faire des efforts pour atteindre mon objectif."},
      1343:{word:"俺について来い",reading:"おれについてこい",rOptions:["おれについてこい","おれについていく","おれについてくる","おれについてきた"],meaning:"suis-moi, viens avec moi (ordre familier et direct)",options:["suis-moi, viens avec moi (ordre familier et direct)","attends-moi ici (poli)","je vais te suivre (neutre)","rentre chez toi immédiatement"],example:"彼は「俺について来い」と言って、先に歩き始めた。",romaji:"Kare wa “ore ni tsuite koi” to itte, saki ni arukihajimeta.",fr:"Il a dit « Suis-moi » et s’est mis à marcher devant."},
      1397:{meaning:"monter, s’élever ; élément de mots composés comme 昇進",options:["monter, s’élever ; élément de mots composés comme 昇進","descendre, baisser","rester immobile","se déplacer latéralement"],example:"新しい会社で昇進を目指しています。",romaji:"Atarashii kaisha de shōshin o mezashite imasu.",fr:"Je vise une promotion dans ma nouvelle entreprise."},
      1398:{reading:"とりのぞく",rOptions:["とりのぞく","とりのこす","とりのぞける","とりのこされる"],meaning:"retirer, enlever, éliminer",options:["retirer, enlever, éliminer","ajouter, introduire","rassembler, réunir","laisser en place"],example:"作業の前に、机の上の不要な物を取り除きました。",romaji:"Sagyou no mae ni, tsukue no ue no fuyō na mono o torinozokimashita.",fr:"Avant de commencer, j’ai retiré les objets inutiles qui se trouvaient sur le bureau."},
      1401:{meaning:"exemption, dispense ; être exempté de",options:["exemption, dispense ; être exempté de","obligation, devoir","punition, sanction","autorisation, permission"],example:"条件を満たせば、授業料の一部が免除されます。",romaji:"Jōken o mitaseba, jugyōryō no ichibu ga menjo saremasu.",fr:"Si les conditions sont remplies, une partie des frais de scolarité est exonérée."},
      1402:{meaning:"exclure, retirer, éliminer (élément de composés comme 除外)",options:["exclure, retirer, éliminer (élément de composés comme 除外)","inclure, ajouter","conserver, garder","réunir, rassembler"],example:"不要な項目を除外して、一覧を作りました。",romaji:"Fuyō na kōmoku o jogai shite, ichiran o tsukurimashita.",fr:"J’ai exclu les éléments inutiles pour établir une liste."}
     };
     Object.entries(exampleBatch23).forEach(([rawIndex,fix])=>{
      const q=data[Number(rawIndex)];if(!q)return;
      if(fix.word)q.word=fix.word;
      if(fix.reading)q.reading=fix.reading;
      if(fix.rOptions)q.rOptions=fix.rOptions.slice();
      if(fix.meaning){q.meaning=fix.meaning;q.fOptions=fix.options.slice();delete optionOrders[rawIndex+"_f"];}
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
      if(fix.reading)delete optionOrders[rawIndex+"_r"];
     });
     // Exemples contextualisés et corrections lexicales confirmées — lot 24.
     const exampleBatch24={
      950:{meaning:"abattre, couper (un arbre) ; attaquer (forme ancienne)",options:["abattre, couper (un arbre) ; attaquer (forme ancienne)","planter, faire pousser","protéger, préserver","réparer, reconstruire"],example:"山の木を伐つ作業は、専門家に任せました。",romaji:"Yama no ki o utsu sagyō wa, senmonka ni makasemashita.",fr:"Le travail d’abattage des arbres de la montagne a été confié à des professionnels."},
      1058:{meaning:"court, bref ; élément de mots composés comme 短時間",options:["court, bref ; élément de mots composés comme 短時間","long, prolongé","large, étendu","profond, intense"],example:"短時間で要点をまとめました。",romaji:"Tanjikan de yōten o matomemashita.",fr:"J’ai résumé les points essentiels en peu de temps."},
      1121:{word:"炎",reading:"ほのお",rOptions:["ほのお","ほのほ","ほのおう","ほの"],meaning:"flamme, feu",options:["flamme, feu","fumée, vapeur","cendre, braise","chaleur, température"],example:"ろうそくの炎が静かに揺れていました。",romaji:"Rōsoku no honō ga shizuka ni yurete imashita.",fr:"La flamme de la bougie vacillait doucement."}
     };
     Object.entries(exampleBatch24).forEach(([rawIndex,fix])=>{
      const q=data[Number(rawIndex)];if(!q)return;
      if(fix.word)q.word=fix.word;
      if(fix.reading)q.reading=fix.reading;
      if(fix.rOptions)q.rOptions=fix.rOptions.slice();
      if(fix.meaning){q.meaning=fix.meaning;q.fOptions=fix.options.slice();delete optionOrders[rawIndex+"_f"];}
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
      if(fix.reading)delete optionOrders[rawIndex+"_r"];
     });
     Object.entries(verifiedEntries18).forEach(([rawIndex,fix])=>{
      const i=Number(rawIndex),q=data[i];if(!q)return;
      q.word=fix.word;q.meaning=fix.meaning;q.fOptions=fix.options.slice();
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
      delete optionOrders[i+"_r"];delete optionOrders[i+"_f"];
     });
     
     // Corrections lexicales vérifiées à partir de la lecture, du sens et de l'exemple.
     const verifiedEntries19={
      256:{word:"背負う",reading:"せおう",meaning:"porter sur le dos ; assumer, prendre en charge",rOptions:["せおう","せお","せおうう","せよう"],options:["porter sur le dos ; assumer, prendre en charge","se débarrasser de, abandonner","soutenir quelqu’un, aider","se détourner de, éviter"],example:"彼は家族の期待を背負う覚悟を決めた。",romaji:"Kare wa kazoku no kitai o seou kakugo o kimeta.",fr:"Il a décidé d’assumer les attentes de sa famille."},
      297:{word:"知恵",reading:"ちえ",meaning:"sagesse, intelligence pratique, ingéniosité",rOptions:["ちえ","ちい","ちぇ","ちえい"],options:["sagesse, intelligence pratique, ingéniosité","connaissances théoriques","expérience acquise","jugement, discernement"],example:"みんなが知恵を出し合って問題を解決した。",romaji:"Minna ga chie o dashiatte mondai o kaiketsu shita.",fr:"Tout le monde a mis ses idées en commun pour résoudre le problème."},
      304:{word:"狼狽える",reading:"うろたえる",meaning:"être décontenancé, perdre ses moyens",rOptions:["うろたえる","うろだえる","うろたえろ","うろてえる"],options:["être décontenancé, perdre ses moyens","être surpris","hésiter","se calmer"],example:"予想外の出来事に狼狽える人もいる。",romaji:"Yosōgai no dekigoto ni urotaeru hito mo iru.",fr:"Certaines personnes perdent leurs moyens face à un événement inattendu."},
      311:{word:"顧問弁護士",reading:"こもんべんごし",meaning:"avocat-conseil",rOptions:["こもんべんごし","こもんべんご","こもんべんごうし","こもんべんごじ"],options:["avocat-conseil","avocat commis d’office","juriste d’entreprise","notaire"],example:"会社は顧問弁護士に契約書を確認してもらった。",romaji:"Kaisha wa komon bengoshi ni keiyakusho o kakunin shite moratta.",fr:"L’entreprise a fait vérifier le contrat par son avocat-conseil."},
      438:{word:"大男総身に知恵が回り兼ね",reading:"おおおとこそうみにちえがまわりかね",meaning:"proverbe moqueur et ancien : un homme grand n’est pas forcément intelligent",rOptions:["おおおとこそうみにちえがまわりかね","おおおとこそうみにちえがまわりがね","おおおとこそうみにちえがまわりかねる","おおおとこそうみにちえがまわりかな"],options:["proverbe moqueur et ancien : un homme grand n’est pas forcément intelligent","proverbe sur la patience et la persévérance","proverbe sur la prudence avant d’agir","proverbe sur la chance et le destin"],example:"「大男総身に知恵が回り兼ね」ということわざがあります。",romaji:"Ōotoko sōmi ni chie ga mawarikane to iu kotowaza ga arimasu.",fr:"Il existe le proverbe « un homme grand n’est pas forcément intelligent », qui se moque d’un homme grand mais peu futé."},
      473:{word:"歓喜",reading:"かんき",meaning:"allégresse, jubilation",rOptions:["かんき","かんぎ","かんけ","かんきい"],options:["allégresse, jubilation","soulagement","admiration","gratitude"],example:"優勝の知らせに、会場は歓喜に包まれた。",romaji:"Yūshō no shirase ni, kaijō wa kanki ni tsutsumareta.",fr:"À l’annonce de la victoire, la salle fut remplie de joie."},
      479:{word:"船医",reading:"せんい",meaning:"médecin de bord (sur un navire)",rOptions:["せんい","せんえ","せんに","せいん"],options:["médecin de bord (sur un navire)","médecin de famille","chirurgien","infirmier de bord"],example:"長い航海には船医が同乗する。",romaji:"Nagai kōkai ni wa sen'i ga dōjō suru.",fr:"Un médecin de bord accompagne les longues traversées."},
      563:{word:"決める",reading:"きめる",meaning:"décider, fixer",rOptions:["きめる","きめろ","きめら","きめえる"],options:["décider, fixer","choisir","confirmer, approuver","modifier"],example:"大切なことは自分で決める。",romaji:"Taisetsu na koto wa jibun de kimeru.",fr:"Il faut décider soi-même des choses importantes."},
      619:{word:"兼",reading:"けん",meaning:"combiner, cumuler (dans des composés)",rOptions:["けん","けい","げん","けんい"],options:["combiner, cumuler (dans des composés)","séparer, diviser","réduire, diminuer","protéger, défendre"],example:"彼は広報と企画を兼任している。",romaji:"Kare wa kōhō to kikaku o kennin shite iru.",fr:"Il cumule les fonctions de communication et de planification."},
      642:{word:"殺人犯罪",reading:"さつじんはんざい",meaning:"crime d’homicide",rOptions:["さつじんはんざい","さつじんはんさい","さつじんばんざい","さつじんはんざん"],options:["crime d’homicide","conquête, soumission","vol avec violence","fraude, escroquerie"],example:"警察はその街での殺人犯罪を捜査している。",romaji:"Keisatsu wa sono machi de no satsujin hanzai o sōsa shite iru.",fr:"La police enquête sur les crimes d’homicide dans cette ville."},
      699:{word:"大盛り",reading:"おおもり",meaning:"grande portion, portion généreuse",rOptions:["おおもり","おおもれ","おおもりい","おおまり"],options:["grande portion, portion généreuse","portion normale","petit accompagnement","plat à emporter"],example:"お腹が空いていたので、ご飯を大盛りにした。",romaji:"Onaka ga suite ita node, gohan o ōmori ni shita.",fr:"Comme j’avais faim, j’ai pris une grande portion de riz."},
      727:{word:"有給",reading:"ゆうきゅう",meaning:"congé payé",rOptions:["ゆうきゅう","ゆうきゅ","ゆきゅう","ゆうきゅうう"],options:["congé payé","jour de repos","congé sans solde","heure supplémentaire"],example:"来週の金曜日に有給を取る予定です。",romaji:"Raishū no kin'yōbi ni yūkyū o toru yotei desu.",fr:"Je prévois de prendre un jour de congé payé vendredi prochain."}
     };
     Object.entries(verifiedEntries19).forEach(([rawIndex,fix])=>{
      const i=Number(rawIndex),q=data[i];if(!q)return;
      q.word=fix.word;q.reading=fix.reading;q.meaning=fix.meaning;
      q.rOptions=fix.rOptions.slice();q.fOptions=fix.options.slice();
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
      delete optionOrders[i+"_r"];delete optionOrders[i+"_f"];
     });
     

     const exampleBatch25={
      1:{example:"彼はその知らせを聞いて、怒った顔をした。",romaji:"Kare wa sono shirase o kiite, okotta kao o shita.",fr:"En entendant la nouvelle, il a pris un air furieux."},
      22:{example:"日本人の友人に、お正月の習慣を教えてもらった。",romaji:"Nihonjin no yūjin ni, oshōgatsu no shūkan o oshiete moratta.",fr:"Un ami japonais m’a expliqué les coutumes du Nouvel An."},
      83:{example:"江戸時代の社会には、身分による階層がありました。",romaji:"Edo jidai no shakai ni wa, mibun ni yoru kaisō ga arimashita.",fr:"Dans la société de l’époque d’Edo, il existait des classes fondées sur le statut social."},
      214:{example:"図を使って、仕組みを分かりやすく説明した。",romaji:"Zu o tsukatte, shikumi o wakariyasuku setsumei shita.",fr:"J’ai expliqué clairement le fonctionnement à l’aide d’un schéma."},
      781:{example:"駅員は、乗客に黄色い線の内側へ下がるよう促す必要があります。",romaji:"Ekiin wa, jōkyaku ni kiiroi sen no uchigawa e sagaru yō unagasu hitsuyō ga arimasu.",fr:"L’agent doit inciter les passagers à rester derrière la ligne jaune."},
      972:{example:"彼は約束を破られたことに怒るのではなく、冷静に話し合った。",romaji:"Kare wa yakusoku o yaburareta koto ni okoru no de wa naku, reisei ni hanashiatta.",fr:"Plutôt que de se mettre en colère après la promesse rompue, il en a discuté calmement."},
      1153:{example:"母は妹の絵の色使いをよく褒める。",romaji:"Haha wa imōto no e no irotsukai o yoku homeru.",fr:"Ma mère complimente souvent l’utilisation des couleurs dans les dessins de ma sœur."},
      1390:{example:"私は新刊を見つけると、どうしても買いたくてムラムラする。",romaji:"Watashi wa shinkan o mitsukeru to, dōshitemo kaitakute muramura suru.",fr:"Quand je découvre un nouveau livre, j’ai une envie irrésistible de l’acheter."},
      1394:{example:"屋根ありの駐車場なら、雨の日でも車がぬれません。",romaji:"Yane ari no chūshajō nara, ame no hi demo kuruma ga nuremasen.",fr:"Dans un parking couvert, la voiture ne sera pas mouillée même les jours de pluie."}
     };
     Object.entries(exampleBatch25).forEach(([rawIndex,fix])=>{
      const i=Number(rawIndex),q=data[i];if(!q)return;
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
     });
     const verifiedEntries21={
      1396:{word:"格",reading:"かく",meaning:"rang, statut, classe, qualité",rOptions:["かく","こう","きゃく","ごう"],options:["rang, statut, classe, qualité","grille, treillis","prix, valeur","caractère, personnalité"],example:"格式の高いホテルでは、接客にも品格が求められる。",romaji:"Kakushiki no takai hoteru de wa, sekkyaku ni mo hinkaku ga motomerareru.",fr:"Dans un hôtel prestigieux, un service raffiné est également attendu."}
     };
     const verifiedEntries22={
      972:{word:"怒る",reading:"おこる",meaning:"se mettre en colère, se fâcher, gronder",rOptions:["おこる","おこす","おきる","おくる"],options:["se mettre en colère, se fâcher, gronder","se produire, arriver","se réveiller, se lever","envoyer, expédier"],example:"彼は約束を破られたことに怒るのではなく、冷静に話し合った。",romaji:"Kare wa yakusoku o yaburareta koto ni okoru no de wa naku, reisei ni hanashiatta.",fr:"Plutôt que de se mettre en colère après la promesse rompue, il en a discuté calmement."}
     };
     const verifiedEntries26={
      1178:{word:"消する",reading:"しょうする",meaning:"disparaître, s'effacer (verbe littéraire ancien)",rOptions:["しょうする","しょうずる","けす","きえる"],options:["disparaître, s'effacer (verbe littéraire ancien)","effacer, supprimer","s'éteindre, disparaître","dissoudre, défaire"],example:"この恨みを消するすべなし。",romaji:"Kono urami o shōsuru sube nashi.",fr:"Il n'existe aucun moyen d'effacer cette rancune."},
      1400:{word:"紛",reading:"ふん",meaning:"désordre, confusion, enchevêtrement",rOptions:["ふん","ぶん","ふう","ふく"],options:["désordre, confusion, enchevêtrement","progrès, développement","chaleur, température","effort, persévérance"],example:"意見が紛糾し、会議は予定より長引いた。",romaji:"Iken ga funkyū shi, kaigi wa yotei yori nagabita.",fr:"Les avis se sont embrouillés et la réunion a duré plus longtemps que prévu."}
     };
     Object.entries(verifiedEntries26).forEach(([rawIndex,fix])=>{
      const i=Number(rawIndex),q=data[i];if(!q)return;
      q.word=fix.word;q.reading=fix.reading;q.meaning=fix.meaning;
      q.rOptions=fix.rOptions.slice();q.fOptions=fix.options.slice();
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
      delete optionOrders[i+"_r"];delete optionOrders[i+"_f"];
     });
     const verifiedEntries25={
      996:{word:"忘る",reading:"わする",meaning:"oublier, perdre de mémoire (forme ancienne/littéraire)",rOptions:["わする","わすれる","わすら","わするう"],options:["oublier, perdre de mémoire (forme ancienne/littéraire)","se souvenir, garder en mémoire","perdre ou égarer un objet","effacer, supprimer volontairement"],example:"初心忘るべからず。",romaji:"Shoshin wasuru bekarazu.",fr:"Il ne faut jamais oublier son idéal de départ."}
     };
     {const siteJapaneseLexicalPatchExtra={
      1047:{word:"不案内",reading:"ふあんない",meaning:"peu familier avec ; ne pas bien connaître un lieu ou un domaine",rOptions:["ふあんない","ふあんてい","ふあん","ふあんげ"],options:["peu familier avec ; ne pas bien connaître un lieu ou un domaine","instable, qui manque de stabilité","inquiet, anxieux","mal organisé, désordonné"],example:"私は京都の地理に不案内なので、駅までの道を教えてください。",romaji:"Watashi wa Kyōto no chiri ni fuannai na node, eki made no michi o oshiete kudasai.",fr:"Je connais mal la géographie de Kyoto ; pourriez-vous m’indiquer le chemin jusqu’à la gare ?"},
      1072:{word:"精子",reading:"せいし",meaning:"spermatozoïde",rOptions:["せいし","せいじ","しょうし","じょうし"],options:["spermatozoïde","devoir, responsabilité","base, fondement","art, technique"],example:"精子は受精に関わる細胞です。",romaji:"Seishi wa jusei ni kakawaru saibō desu.",fr:"Le spermatozoïde est une cellule qui participe à la fécondation."},
      1200:{word:"自らの手でぶっ壊してやるっていう",reading:"みずからのてでぶっこわしてやるっていう",meaning:"dire que l’on va tout détruire de ses propres mains (formulation familière)",rOptions:["みずからのてでぶっこわしてやるっていう","じぶんのてでなおしてやるっていう","みずからのてでつくってやるっていう","ひとのてをかりてなおすっていう"],options:["dire que l’on va tout détruire de ses propres mains (formulation familière)","dire que l’on va réparer soi-même","dire que l’on va tout construire soi-même","dire que l’on va demander de l’aide pour réparer"],example:"彼は「自らの手でぶっ壊してやる」と言った。",romaji:"Kare wa “mizukara no te de bukkowashite yaru” to itta.",fr:"Il a dit qu’il allait tout détruire de ses propres mains."},
      1356:{word:"物種",reading:"ものだね",meaning:"origine, fondement d’une chose ; graine, semence",rOptions:["ものだね","じまんばなし","ものたね","ものぐさ"],options:["origine, fondement d’une chose ; graine, semence","histoire vantarde, récit où l’on se vante","graine (lecture fautive)","paresse, personne paresseuse"],example:"命あっての物種だ。",romaji:"Inochi atte no monodane da.",fr:"Tant qu’il y a de la vie, il y a de l’espoir."}
     };
     Object.entries(siteJapaneseLexicalPatchExtra).forEach(([rawIndex,fix])=>{
      const i=Number(rawIndex),q=data[i];if(!q)return;
      q.word=fix.word;q.reading=fix.reading;q.meaning=fix.meaning;
      q.rOptions=fix.rOptions.slice();q.fOptions=fix.options.slice();
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
      delete optionOrders[i+"_r"];delete optionOrders[i+"_f"];
     });}
     Object.entries(verifiedEntries25).forEach(([rawIndex,fix])=>{
      const i=Number(rawIndex),q=data[i];if(!q)return;
      q.word=fix.word;q.reading=fix.reading;q.meaning=fix.meaning;
      q.rOptions=fix.rOptions.slice();q.fOptions=fix.options.slice();
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
      delete optionOrders[i+"_r"];delete optionOrders[i+"_f"];
     });
     const verifiedEntries32={
  "943": {
    "word": "初",
    "reading": "うぶ",
    "meaning": "innocent, naïf, inexpérimenté",
    "rOptions": [
      "うぶ",
      "はつ",
      "しょ",
      "うい"
    ],
    "options": [
      "innocent, naïf, inexpérimenté",
      "expérimenté, averti",
      "sophistiqué, raffiné",
      "méfiant, soupçonneux"
    ],
    "example": "彼女は初なところがあり、何でも信じてしまう。",
    "romaji": "Kanojo wa ubuna tokoro ga ari, nandemo shinjite shimau.",
    "fr": "Elle est encore naïve et croit tout ce qu’on lui dit."
  },
  "946": {
    "word": "又しても",
    "reading": "またしても",
    "meaning": "encore une fois, une nouvelle fois",
    "rOptions": [
      "またしても",
      "またもや",
      "また",
      "またたく"
    ],
    "options": [
      "encore une fois, une nouvelle fois",
      "à l’avance, par avance",
      "au lieu de, à la place de",
      "par hasard, accidentellement"
    ],
    "example": "彼は又しても同じ間違いをした。",
    "romaji": "Kare wa matashitemo onaji machigai o shita.",
    "fr": "Il a encore une fois commis la même erreur."
  },
  "958": {
    "word": "合わない答え",
    "reading": "あわないこたえ",
    "meaning": "réponse qui ne convient pas, réponse inadaptée",
    "rOptions": [
      "あわないこたえ",
      "あわないこと",
      "あわないかたち",
      "あわないことば"
    ],
    "options": [
      "réponse qui ne convient pas, réponse inadaptée",
      "réponse correcte",
      "réponse incomplète",
      "réponse hors sujet"
    ],
    "example": "この質問に合わない答えを選んでしまった。",
    "romaji": "Kono shitsumon ni awanai kotae o erande shimatta.",
    "fr": "J’ai choisi une réponse qui ne convenait pas à cette question."
  },
  "966": {
    "word": "不都合",
    "reading": "ふつごう",
    "meaning": "inconvénient, désagrément, problème",
    "rOptions": [
      "ふつごう",
      "ふつう",
      "ふこう",
      "ふごう"
    ],
    "options": [
      "inconvénient, désagrément, problème",
      "avantage, bénéfice",
      "commodité, facilité",
      "convenance, compatibilité"
    ],
    "example": "予定に不都合があれば、早めに知らせてください。",
    "romaji": "Yotei ni futsugō ga areba, hayame ni shirasete kudasai.",
    "fr": "S’il y a un problème avec l’horaire, prévenez-moi rapidement."
  },
  "968": {
    "word": "気分",
    "reading": "きぶん",
    "meaning": "humeur, état d’esprit, sensation",
    "rOptions": [
      "きぶん",
      "きもち",
      "きぶんがよい",
      "きぶんてき"
    ],
    "options": [
      "humeur, état d’esprit, sensation",
      "souvenir, mémoire",
      "opinion, avis",
      "habitude, coutume"
    ],
    "example": "今日は気分がいいので、散歩に行きたい。",
    "romaji": "Kyō wa kibun ga ii node, sanpo ni ikitai.",
    "fr": "Aujourd’hui, je suis de bonne humeur, alors j’ai envie d’aller me promener."
  },
  "970": {
    "word": "気分がよい",
    "reading": "きぶんがよい",
    "meaning": "se sentir bien, être de bonne humeur",
    "rOptions": [
      "きぶんがよい",
      "きぶんがわるい",
      "きぶんがいい",
      "きぶんがすぐれない"
    ],
    "options": [
      "se sentir bien, être de bonne humeur",
      "se sentir mal",
      "être fatigué",
      "être inquiet"
    ],
    "example": "よく眠れたので、今朝は気分がよい。",
    "romaji": "Yoku nemureta node, kesa wa kibun ga yoi.",
    "fr": "J’ai bien dormi, donc je me sens bien ce matin."
  },
  "972": {
    "word": "怒る",
    "reading": "おこる",
    "meaning": "se mettre en colère, se fâcher, gronder",
    "rOptions": [
      "おこる",
      "おこす",
      "おきる",
      "おくる"
    ],
    "options": [
      "se mettre en colère, se fâcher, gronder",
      "se calmer, s’apaiser",
      "se réjouir, être content",
      "s’excuser, présenter ses excuses"
    ],
    "example": "彼は小さなことで怒ることはない。",
    "romaji": "Kare wa chiisana koto de okoru koto wa nai.",
    "fr": "Il ne se fâche pas pour de petites choses."
  },
  "1000": {
    "word": "時",
    "reading": "とき",
    "meaning": "moment, instant, époque ; lorsque",
    "rOptions": [
      "とき",
      "とし",
      "とぎ",
      "とく"
    ],
    "options": [
      "moment, instant, époque ; lorsque",
      "lieu, endroit",
      "personne, individu",
      "raison, motif"
    ],
    "example": "困った時は、先生に相談してください。",
    "romaji": "Komatta toki wa, sensei ni sōdan shite kudasai.",
    "fr": "Quand vous avez un problème, consultez votre professeur."
  },
  "1003": {
    "word": "話",
    "reading": "はなし",
    "meaning": "conversation, récit, histoire",
    "rOptions": [
      "はなし",
      "はなす",
      "はな",
      "はなび"
    ],
    "options": [
      "conversation, récit, histoire",
      "lettre, courrier",
      "question, interrogation",
      "annonce, notification"
    ],
    "example": "昨日、先生から面白い話を聞きました。",
    "romaji": "Kinō, sensei kara omoshiroi hanashi o kikimashita.",
    "fr": "Hier, j’ai entendu une histoire intéressante de la part du professeur."
  },
  "1009": {
    "word": "運",
    "reading": "うん",
    "meaning": "chance, destin, fortune",
    "rOptions": [
      "うん",
      "うんどう",
      "うんてん",
      "うんめい"
    ],
    "options": [
      "chance, destin, fortune",
      "expérience, vécu",
      "habitude, coutume",
      "intention, objectif"
    ],
    "example": "運がよければ、試合に勝てるかもしれない。",
    "romaji": "Un ga yokereba, shiai ni kateru kamoshirenai.",
    "fr": "Si j’ai de la chance, je pourrai peut-être gagner le match."
  },
  "1010": {
    "word": "駅に着く",
    "reading": "えきにつく",
    "meaning": "arriver à la gare",
    "rOptions": [
      "えきにつく",
      "えきにいく",
      "えきでまつ",
      "えきからでる"
    ],
    "options": [
      "arriver à la gare",
      "quitter la gare",
      "changer de train",
      "attendre sur le quai"
    ],
    "example": "駅に着く前に、友達に連絡しました。",
    "romaji": "Eki ni tsuku mae ni, tomodachi ni renraku shimashita.",
    "fr": "J’ai contacté mon ami avant d’arriver à la gare."
  },
  "1011": {
    "word": "園芸",
    "reading": "えんげい",
    "meaning": "horticulture, jardinage",
    "rOptions": [
      "えんげい",
      "えんけい",
      "えんぎ",
      "えんげ"
    ],
    "options": [
      "horticulture, jardinage",
      "agriculture céréalière",
      "architecture",
      "peinture"
    ],
    "example": "祖母は園芸が好きで、庭に花を育てています。",
    "romaji": "Sobo wa engei ga suki de, niwa ni hana o sodatete imasu.",
    "fr": "Ma grand-mère aime le jardinage et fait pousser des fleurs dans son jardin."
  },
  "1026": {
    "word": "服を着る",
    "reading": "ふくをきる",
    "meaning": "s’habiller, mettre un vêtement",
    "rOptions": [
      "ふくをきる",
      "ふくをぬぐ",
      "ふくをかう",
      "ふくをあらう"
    ],
    "options": [
      "s’habiller, mettre un vêtement",
      "se déshabiller",
      "se coiffer",
      "se chausser"
    ],
    "example": "外出する前に服を着ることにした。",
    "romaji": "Gaishutsu suru mae ni fuku o kiru koto ni shita.",
    "fr": "J’ai décidé de m’habiller avant de sortir."
  },
  "1036": {
    "word": "調子",
    "reading": "ちょうし",
    "meaning": "état, condition ; ton, rythme",
    "rOptions": [
      "ちょうし",
      "ちょうじ",
      "ちょうさ",
      "ちょうせい"
    ],
    "options": [
      "état, condition ; ton, rythme",
      "cause, origine",
      "résultat, conclusion",
      "habitude, coutume"
    ],
    "example": "今日は体の調子がいいです。",
    "romaji": "Kyō wa karada no chōshi ga ii desu.",
    "fr": "Aujourd’hui, je me sens en forme."
  }
};
    Object.entries(verifiedEntries32).forEach(([rawIndex,fix])=>{
     const i=Number(rawIndex),q=data[i];if(!q)return;
     q.word=fix.word;q.reading=fix.reading;q.meaning=fix.meaning;
     q.rOptions=fix.rOptions.slice();q.fOptions=fix.options.slice();
     q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
     delete optionOrders[i+"_r"];delete optionOrders[i+"_f"];
    });
    const verifiedEntries33={
     692:{word:"完食しました",reading:"かんしょくしました",meaning:"finir entièrement son repas, ne rien laisser dans son assiette",rOptions:["かんしょくしました","かんしよくしました","かんしょくじました","かんしょぐしました"],options:["finir entièrement son repas, ne rien laisser dans son assiette","manger rapidement","laisser une partie du repas","servir un plat"],example:"出された料理を全部きれいに完食しました。",romaji:"Dasareta ryōri o zenbu kirei ni kanshoku shimashita.",fr:"J’ai terminé entièrement le plat qui m’avait été servi."},
     734:{word:"喉越し",reading:"のどごし",meaning:"sensation de fluidité au passage dans la gorge (boisson, nouilles)",rOptions:["のどごし","のどごじ","のどこし","のとごし"],options:["sensation de fluidité au passage dans la gorge (boisson, nouilles)","arrière-goût","texture croquante","odeur"],example:"冷たいそばは喉越しがよく、暑い日にぴったりです。",romaji:"Tsumetai soba wa nodogoshi ga yoku, atsui hi ni pittari desu.",fr:"Les soba froides glissent agréablement en bouche et sont parfaites quand il fait chaud."},
     735:{word:"開始",reading:"かいし",meaning:"début, commencement ; lancement",rOptions:["かいし","かいじ","かいしゅ","かいじょ"],options:["début, commencement ; lancement","fin, clôture","interruption, suspension","préparation, planification"],example:"午前の部が定刻に開始された。",romaji:"Gozen no bu ga teikoku ni kaishi sareta.",fr:"La session du matin a commencé à l’heure prévue."},
     741:{word:"貴重",reading:"きちょう",meaning:"précieux, de grande valeur, rare",rOptions:["きちょう","きしょう","きちゅう","きじょう"],options:["précieux, de grande valeur, rare","ordinaire, courant","sans importance","facile à remplacer"],example:"この経験は、私にとって貴重な財産です。",romaji:"Kono keiken wa, watashi ni totte kichō na zaisan desu.",fr:"Cette expérience est un bien précieux pour moi."},
     744:{word:"治療",reading:"ちりょう",meaning:"traitement médical, soins",rOptions:["ちりょう","ちょうり","じりょう","ちりょ"],options:["traitement médical, soins","diagnostic médical","prévention d’une maladie","examen médical"],example:"医師と相談して、治療の方針を決めました。",romaji:"Ishi to sōdan shite, chiryō no hōshin o kimemashita.",fr:"J’ai décidé de la stratégie de traitement après en avoir parlé avec le médecin."},
     807:{word:"電車 [......] 乗ります。",reading:"に",meaning:"Je monte dans le train.",rOptions:["に","が","へ","を"],options:["Je monte dans le train.","Je descends du train.","Je prends le bus.","Je vais à la gare."],example:"電車に乗ります。",romaji:"Densha ni norimasu.",fr:"Je monte dans le train."},
     808:{word:"電車 [......] 降ります。",reading:"を",meaning:"Je descends du train.",rOptions:["を","が","に","へ"],options:["Je descends du train.","Je monte dans le train.","Je prends le bus.","J’attends le train."],example:"電車を降ります。",romaji:"Densha o orimasu.",fr:"Je descends du train."},
     809:{word:"お風呂 [......] 入ります。",reading:"に",meaning:"J’entre dans le bain.",rOptions:["に","が","へ","を"],options:["J’entre dans le bain.","Je sors du bain.","Je prends une douche.","Je me lave les mains."],example:"お風呂に入ります。",romaji:"Ofuro ni hairimasu.",fr:"J’entre dans le bain."},
     810:{word:"部屋 [......] 出ます。",reading:"を",meaning:"Je sors de la pièce.",rOptions:["を","が","に","へ"],options:["Je sors de la pièce.","J’entre dans la pièce.","Je reste dans la pièce.","Je nettoie la pièce."],example:"部屋を出ます。",romaji:"Heya o demasu.",fr:"Je sors de la pièce."}
    };
    Object.entries(verifiedEntries33).forEach(([rawIndex,fix])=>{
     const i=Number(rawIndex),q=data[i];if(!q)return;
     q.word=fix.word;q.reading=fix.reading;q.meaning=fix.meaning;
     q.rOptions=fix.rOptions.slice();q.fOptions=fix.options.slice();
     q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
     delete optionOrders[i+"_r"];delete optionOrders[i+"_f"];
    });
     const verifiedEntries34={
  "1076": {
    "word": "脈",
    "reading": "みゃく",
    "meaning": "pouls, veine ; lien, fil conducteur",
    "options": [
      "pouls, veine ; lien, fil conducteur",
      "respiration, souffle",
      "muscle, tendon",
      "artère, circulation"
    ],
    "example": "話の脈絡をつかむのは難しい。",
    "romaji": "Hanashi no myakuraku o tsukamu no wa muzukashii.",
    "fr": "Il est difficile de saisir le fil conducteur de cette histoire.",
    "rOptions": [
      "みゃく",
      "こうしゅけい",
      "かわる",
      "ごめんなさい"
    ]
  },
  "1082": {
    "word": "ごちゃごちゃ",
    "reading": "ごちゃごちゃ",
    "meaning": "désordonné, confus, en désordre",
    "options": [
      "désordonné, confus, en désordre",
      "ordonné, bien rangé",
      "simple, clair",
      "silencieux, calme"
    ],
    "example": "机の上がごちゃごちゃしている。",
    "romaji": "Tsukue no ue ga gochagocha shite iru.",
    "fr": "Le dessus du bureau est en désordre.",
    "rOptions": [
      "ごちゃごちゃ",
      "にちようび",
      "かなわない",
      "かいけつほう"
    ]
  },
  "1083": {
    "word": "作成",
    "reading": "さくせい",
    "meaning": "création, élaboration, rédaction",
    "options": [
      "création, élaboration, rédaction",
      "correction, révision",
      "présentation, explication",
      "suppression, retrait"
    ],
    "example": "会議の前に資料を作成した。",
    "romaji": "Kaigi no mae ni shiryō o sakusei shita.",
    "fr": "J’ai préparé les documents avant la réunion.",
    "rOptions": [
      "さくせい",
      "しょうわ",
      "いきがい",
      "しぎょう"
    ]
  },
  "1097": {
    "word": "日照り",
    "reading": "ひでり",
    "meaning": "sécheresse, période sans pluie",
    "options": [
      "sécheresse, période sans pluie",
      "inondation",
      "tempête",
      "neige abondante"
    ],
    "example": "長い日照りで、畑の土が乾いてしまった。",
    "romaji": "Nagai hideri de, hatake no tsuchi ga kawaite shimatta.",
    "fr": "À cause d’une longue période de sécheresse, la terre du champ a séché.",
    "rOptions": [
      "ひでり",
      "まわす",
      "えんごしゃげき",
      "けっこう"
    ]
  },
  "1098": {
    "word": "日夜",
    "reading": "にちや",
    "meaning": "jour et nuit, continuellement",
    "options": [
      "jour et nuit, continuellement",
      "de temps en temps",
      "une fois par semaine",
      "seulement le matin"
    ],
    "example": "彼女は日夜、研究に取り組んでいる。",
    "romaji": "Kanojo wa nichiya, kenkyū ni torikunde iru.",
    "fr": "Elle travaille à ses recherches jour et nuit.",
    "rOptions": [
      "にちや",
      "ばあいによる",
      "きらう",
      "げい"
    ]
  },
  "1101": {
    "word": "人気",
    "reading": "にんき",
    "meaning": "popularité, succès, faveur du public",
    "options": [
      "popularité, succès, faveur du public",
      "rareté",
      "discrétion, anonymat",
      "simplicité, modestie"
    ],
    "example": "この店は若者に人気がある。",
    "romaji": "Kono mise wa wakamono ni ninki ga aru.",
    "fr": "Ce magasin est populaire auprès des jeunes.",
    "rOptions": [
      "にんき",
      "れきしじょう",
      "しまい",
      "けっか"
    ]
  },
  "1109": {
    "word": "大体",
    "reading": "だいたい",
    "meaning": "en gros, dans l’ensemble, approximativement",
    "options": [
      "en gros, dans l’ensemble, approximativement",
      "exactement, précisément",
      "rarement, presque jamais",
      "en secret, discrètement"
    ],
    "example": "大体の内容は理解できました。",
    "romaji": "Daitai no naiyō wa rikai dekimashita.",
    "fr": "J’ai compris le contenu dans les grandes lignes.",
    "rOptions": [
      "だいたい",
      "せいかつ",
      "いどうしゅだん",
      "かいそう"
    ]
  },
  "1119": {
    "word": "火曜日",
    "reading": "かようび",
    "meaning": "mardi",
    "options": [
      "mardi",
      "lundi",
      "mercredi",
      "jeudi"
    ],
    "example": "火曜日に会議があります。",
    "romaji": "Kayōbi ni kaigi ga arimasu.",
    "fr": "Il y a une réunion mardi.",
    "rOptions": [
      "かようび",
      "こき",
      "さい",
      "ひけつ"
    ]
  },
  "1146": {
    "word": "冷える",
    "reading": "ひえる",
    "meaning": "se refroidir, devenir froid",
    "options": [
      "se refroidir, devenir froid",
      "se réchauffer",
      "fondre",
      "bouillir"
    ],
    "example": "夜になると、空気が冷える。",
    "romaji": "Yoru ni naru to, kūki ga hieru.",
    "fr": "La nuit, l’air se refroidit.",
    "rOptions": [
      "ひえる",
      "こじんこうげき",
      "はじ",
      "きょこう"
    ]
  },
  "1148": {
    "word": "約束",
    "reading": "やくそく",
    "meaning": "promesse, engagement, rendez-vous",
    "options": [
      "promesse, engagement, rendez-vous",
      "excuse, prétexte",
      "invitation",
      "récompense"
    ],
    "example": "友達と駅で会う約束をした。",
    "romaji": "Tomodachi to eki de au yakusoku o shita.",
    "fr": "J’ai convenu de retrouver un ami à la gare.",
    "rOptions": [
      "やくそく",
      "ちゃばん",
      "ねたりる",
      "こうかい"
    ]
  },
  "1152": {
    "word": "曲がる",
    "reading": "まがる",
    "meaning": "tourner, se courber, se plier",
    "options": [
      "tourner, se courber, se plier",
      "continuer tout droit",
      "s’arrêter",
      "traverser"
    ],
    "example": "次の角を右に曲がる。",
    "romaji": "Tsugi no kado o migi ni magaru.",
    "fr": "Tourner à droite au prochain coin.",
    "rOptions": [
      "まがる",
      "しはつ",
      "がめんきょうゆう",
      "びやく"
    ]
  },
  "1156": {
    "word": "狭い",
    "reading": "せまい",
    "meaning": "étroit, exigu, resserré",
    "options": [
      "étroit, exigu, resserré",
      "large, spacieux",
      "profond",
      "haut"
    ],
    "example": "この部屋は少し狭い。",
    "romaji": "Kono heya wa sukoshi semai.",
    "fr": "Cette pièce est un peu étroite.",
    "rOptions": [
      "せまい",
      "かっき",
      "うらめ",
      "ぞう"
    ]
  },
  "1159": {
    "word": "偏",
    "reading": "へん",
    "meaning": "radical gauche (élément placé à gauche d’un kanji)",
    "options": [
      "radical gauche (élément placé à gauche d’un kanji)",
      "radical droit (élément placé à droite)",
      "radical supérieur (élément placé en haut)",
      "radical inférieur (élément placé en bas)"
    ],
    "example": "「氵」は、漢字の偏としてよく使われます。",
    "romaji": "“Sanzui” wa, kanji no hen to shite yoku tsukawaremasu.",
    "fr": "Le composant « 氵 » est souvent utilisé comme radical gauche dans les kanji.",
    "rOptions": [
      "へん",
      "かずある",
      "しすぎる",
      "がんばる"
    ]
  },
  "1162": {
    "word": "消す",
    "reading": "けす",
    "meaning": "effacer, éteindre, supprimer",
    "options": [
      "effacer, éteindre, supprimer",
      "allumer",
      "réparer",
      "conserver"
    ],
    "example": "部屋を出るときは、電気を消す。",
    "romaji": "Heya o deru toki wa, denki o kesu.",
    "fr": "Quand on quitte la pièce, on éteint la lumière.",
    "rOptions": [
      "けす",
      "ゆうきをだす",
      "がぞう",
      "おおみそか"
    ]
  }
};
     Object.entries(verifiedEntries34).forEach(([rawIndex,fix])=>{
      const i=Number(rawIndex),q=data[i];if(!q)return;
      q.word=fix.word;q.reading=fix.reading;q.meaning=fix.meaning;
      q.rOptions=fix.rOptions.slice();q.fOptions=fix.options.slice();
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
      delete optionOrders[i+"_r"];delete optionOrders[i+"_f"];
     });
     const verifiedEntries35={
  "811": {
    "word": "車 [......] 注意してください。",
    "reading": "に",
    "meaning": "Faites attention aux voitures.",
    "rOptions": [
      "に",
      "が",
      "へ",
      "を"
    ],
    "options": [
      "Faites attention aux voitures.",
      "Faites attention aux piétons.",
      "Traversez la rue.",
      "Attendez le bus."
    ],
    "example": "車に注意してください。",
    "romaji": "Kuruma ni chūi shite kudasai.",
    "fr": "Faites attention aux voitures."
  },
  "831": {
    "word": "大学 [......] 通っています。",
    "reading": "に",
    "meaning": "Je fréquente l’université.",
    "rOptions": [
      "に",
      "が",
      "へ",
      "を"
    ],
    "options": [
      "Je fréquente l’université.",
      "Je travaille à l’université.",
      "Je visite l’université.",
      "J’enseigne à l’université."
    ],
    "example": "大学に通っています。",
    "romaji": "Daigaku ni kayotte imasu.",
    "fr": "Je fréquente l’université."
  },
  "832": {
    "word": "ミーティング [......] 出席します。",
    "reading": "に",
    "meaning": "J’assiste à la réunion.",
    "rOptions": [
      "に",
      "が",
      "へ",
      "を"
    ],
    "options": [
      "J’assiste à la réunion.",
      "J’organise la réunion.",
      "J’annule la réunion.",
      "Je quitte la réunion."
    ],
    "example": "ミーティングに出席します。",
    "romaji": "Mītingu ni shusseki shimasu.",
    "fr": "J’assiste à la réunion."
  },
  "833": {
    "word": "スキー旅行 [......] 参加します。",
    "reading": "に",
    "meaning": "Je participe au voyage de ski.",
    "rOptions": [
      "に",
      "が",
      "へ",
      "を"
    ],
    "options": [
      "Je participe au voyage de ski.",
      "Je prépare le voyage de ski.",
      "Je réserve le voyage de ski.",
      "Je reviens du voyage de ski."
    ],
    "example": "スキー旅行に参加します。",
    "romaji": "Sukī ryokō ni sanka shimasu.",
    "fr": "Je participe au voyage de ski."
  }
};;
     Object.entries(verifiedEntries35).forEach(([rawIndex,fix])=>{
      const i=Number(rawIndex),q=data[i];if(!q)return;
      q.word=fix.word;q.reading=fix.reading;q.meaning=fix.meaning;
      q.rOptions=fix.rOptions.slice();q.fOptions=fix.options.slice();
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
      delete optionOrders[i+"_r"];delete optionOrders[i+"_f"];
     });
     const verifiedEntries23={
      923:{word:"温",reading:"ぬく",meaning:"idiot, personne stupide (terme archaïque et péjoratif ; à reconnaître, pas à employer)",rOptions:["ぬく","ぬくい","ぬくめる","ぬくもる"],options:["idiot, personne stupide (terme archaïque et péjoratif ; à reconnaître, pas à employer)","personne courageuse","personne prudente","personne bienveillante"],example:"江戸時代の文献には、人をののしる「温（ぬく）」という古い語が見られる。",romaji:"Edo jidai no bunken ni wa, hito o nonoshiru “nuku” to iu furui go ga mirareru.",fr:"Dans des textes de l’époque d’Edo, on trouve l’ancien terme péjoratif « nuku » pour insulter quelqu’un."}
     };
     const verifiedEntries27={
      930:{word:"猫",reading:"ねこ",meaning:"chat",rOptions:["ねこ","いぬ","うま","うさぎ"],options:["chat","chien","cheval","lapin"],example:"猫が窓のそばで昼寝をしています。",romaji:"Neko ga mado no soba de hirune o shite imasu.",fr:"Le chat fait la sieste près de la fenêtre."},
      1088:{word:"正しい",reading:"ただしい",meaning:"correct, juste, exact",rOptions:["ただしい","ただす","たしか","たのしい"],options:["correct, juste, exact","faux, erroné","certain, sûr","agréable, amusant"],example:"この答えは正しいです。",romaji:"Kono kotae wa tadashii desu.",fr:"Cette réponse est correcte."},
      1145:{word:"お釣り",reading:"おつり",meaning:"monnaie rendue",rOptions:["おつり","おつかい","つりあい","おつとめ"],options:["monnaie rendue","prix affiché","montant total à payer","billet de banque"],example:"千円を払って、三百円のお釣りをもらいました。",romaji:"Sen-en o haratte, sanbyaku-en no otsuri o moraimashita.",fr:"J’ai payé 1 000 yens et reçu 300 yens de monnaie."}
     };
     Object.entries(verifiedEntries27).forEach(([rawIndex,fix])=>{
      const i=Number(rawIndex),q=data[i];if(!q)return;
      q.word=fix.word;q.reading=fix.reading;q.meaning=fix.meaning;
      q.rOptions=fix.rOptions.slice();q.fOptions=fix.options.slice();
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
      delete optionOrders[i+"_r"];delete optionOrders[i+"_f"];
     });
     const verifiedEntries31={
      1047:{word:"不案内",reading:"ふあんない",meaning:"ne pas bien connaître ; être peu familier avec (un lieu, un domaine)",rOptions:["ふあんない","ふあんあい","ふあんねい","ふあんらい"],options:["ne pas bien connaître ; être peu familier avec (un lieu, un domaine)","être anxieux, inquiet","être bien informé, expérimenté","être guidé, accompagné"],example:"この町には不案内なので、駅までの道を教えてください。",romaji:"Kono machi ni wa fuannai na node, eki made no michi o oshiete kudasai.",fr:"Je connais mal cette ville ; pourriez-vous m’indiquer le chemin de la gare ?"}
     };
     Object.entries(verifiedEntries31).forEach(([rawIndex,fix])=>{
      const i=Number(rawIndex),q=data[i];if(!q)return;
      q.word=fix.word;q.reading=fix.reading;q.meaning=fix.meaning;
      q.rOptions=fix.rOptions.slice();q.fOptions=fix.options.slice();
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
      delete optionOrders[i+"_r"];delete optionOrders[i+"_f"];
     });
     Object.entries(verifiedEntries23).forEach(([rawIndex,fix])=>{
      const i=Number(rawIndex),q=data[i];if(!q)return;
      q.word=fix.word;q.reading=fix.reading;q.meaning=fix.meaning;
      q.rOptions=fix.rOptions.slice();q.fOptions=fix.options.slice();
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
      delete optionOrders[i+"_r"];delete optionOrders[i+"_f"];
     });
     Object.entries(verifiedEntries22).forEach(([rawIndex,fix])=>{
      const i=Number(rawIndex),q=data[i];if(!q)return;
      q.word=fix.word;q.reading=fix.reading;q.meaning=fix.meaning;
      q.rOptions=fix.rOptions.slice();q.fOptions=fix.options.slice();
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
      delete optionOrders[i+"_r"];delete optionOrders[i+"_f"];
     });
     {const siteJapaneseReadingDistractorRepairs_20261224={
      596:{word:"網羅",reading:"もうら",meaning:"couvrir, englober de manière exhaustive",rOptions:["もうら","もうり","もうらん","あみら"],options:["couvrir, englober de manière exhaustive","résumer brièvement","classer par ordre chronologique","supprimer les éléments inutiles"],example:"この報告書は、関連資料を幅広く網羅している。",romaji:"Kono hōkokusho wa, kanren shiryō o habahiroku mōra shite iru.",fr:"Ce rapport couvre de manière exhaustive un large éventail de documents connexes."},
      665:{word:"山の麓",reading:"やまのふもと",meaning:"au pied de la montagne",rOptions:["やまのふもと","やまのもと","やまのふところ","やまのふも"],options:["au pied de la montagne","au sommet de la montagne","au milieu de la montagne","au bord de la rivière"],example:"山の麓に小さな温泉宿がある。",romaji:"Yama no fumoto ni chiisana onsen yado ga aru.",fr:"Il y a une petite auberge thermale au pied de la montagne."},
      714:{word:"兼務",reading:"けんむ",meaning:"cumuler des fonctions, exercer plusieurs fonctions",rOptions:["けんむ","けんぶ","けんみ","けんも"],options:["cumuler des fonctions, exercer plusieurs fonctions","transférer un poste","prendre sa retraite","changer d’entreprise"],example:"彼は営業と広報を兼務している。",romaji:"Kare wa eigyō to kōhō o kenmu shite iru.",fr:"Il cumule les fonctions commerciales et de communication."}
     };
     Object.entries(siteJapaneseReadingDistractorRepairs_20261224).forEach(([rawIndex,fix])=>{
      const i=Number(rawIndex),q=data[i];if(!q)return;
      q.word=fix.word;q.reading=fix.reading;q.meaning=fix.meaning;
      q.rOptions=fix.rOptions.slice();q.fOptions=fix.options.slice();
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
      delete optionOrders[i+"_r"];delete optionOrders[i+"_f"];
     });}
     Object.entries(verifiedEntries21).forEach(([rawIndex,fix])=>{
      const i=Number(rawIndex),q=data[i];if(!q)return;
      q.word=fix.word;q.reading=fix.reading;q.meaning=fix.meaning;
      q.rOptions=fix.rOptions.slice();q.fOptions=fix.options.slice();
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
      delete optionOrders[i+"_r"];delete optionOrders[i+"_f"];
     });
     
     {const siteJapaneseDistractorAuditBatchA_20261224={
      109:{word:"意地悪い",reading:"いじわるい",meaning:"méchant, cruel, mesquin",rOptions:["いじわるい","いじわる","いじる","いしわる"],options:["méchant, cruel, mesquin","gentil, bienveillant","honnête, sincère","timide, réservé"],example:"そんな意地悪いことを言わないでください。",romaji:"Sonna ijiwarui koto o iwanaide kudasai.",fr:"Ne dites pas quelque chose d’aussi méchant."},
      284:{word:"残響",reading:"ざんきょう",meaning:"réverbération, écho",rOptions:["ざんきょう","ざんきょ","ざんぎょう","ざんきゅう"],options:["réverbération, écho","résonance","bruit de fond","silence complet"],example:"コンサートホールに残響が長く残った。",romaji:"Konsāto hōru ni zankyō ga nagaku nokotta.",fr:"La réverbération a longtemps persisté dans la salle de concert."},
      473:{word:"歓喜",reading:"かんき",meaning:"allégresse, jubilation",rOptions:["かんき","かんぎ","かんけい","かんきょ"],options:["allégresse, jubilation","tristesse, chagrin","colère, irritation","surprise, étonnement"],example:"合格の知らせを聞いて、家族は歓喜した。",romaji:"Gōkaku no shirase o kiite, kazoku wa kanki shita.",fr:"En apprenant la nouvelle de la réussite, la famille a jubilé."},
      912:{word:"色々",reading:"いろいろ",meaning:"divers, varié, de toutes sortes",rOptions:["いろいろ","いろうろ","いろりろ","いろいろう"],options:["divers, varié, de toutes sortes","identique, pareil","unique, un seul","simple, élémentaire"],example:"この店には色々な種類のパンがある。",romaji:"Kono mise ni wa iroiro na shurui no pan ga aru.",fr:"Dans cette boutique, il y a différentes sortes de pain."},
      930:{word:"猫",reading:"ねこ",meaning:"chat",rOptions:["ねこ","ねご","ねっこ","にゃこ"],options:["chat","chien","lapin","renard"],example:"猫が窓辺で昼寝をしている。",romaji:"Neko ga madobe de hirune o shite iru.",fr:"Le chat fait la sieste près de la fenêtre."},
      943:{word:"初",reading:"うぶ",meaning:"naïf, ingénu, innocent (peu expérimenté)",rOptions:["うぶ","はつ","しょ","うい"],options:["naïf, ingénu, innocent (peu expérimenté)","expérimenté, aguerri","méfiant, soupçonneux","mature, averti"],example:"彼は初なところがあり、すぐに人を信じてしまう。",romaji:"Kare wa ubu na tokoro ga ari, sugu ni hito o shinjite shimau.",fr:"Il a un côté naïf et fait facilement confiance aux autres."},
      955:{word:"フランス",reading:"ふらんす",meaning:"France",rOptions:["ふらんす","ふらんず","ふらんし","ふらんせ"],options:["France","Belgique","Italie","Espagne"],example:"フランスはヨーロッパにある国です。",romaji:"Furansu wa Yōroppa ni aru kuni desu.",fr:"La France est un pays situé en Europe."},
      957:{word:"寝足りる",reading:"ねたりる",meaning:"avoir suffisamment dormi",rOptions:["ねたりる","ねたり","ねだりる","ねたれる"],options:["avoir suffisamment dormi","avoir du mal à s’endormir","se réveiller trop tôt","faire une sieste"],example:"休日には寝足りるまでゆっくり休んだ。",romaji:"Kyūjitsu ni wa netariru made yukkuri yasunda.",fr:"Pendant mon jour de repos, je me suis reposé tranquillement jusqu’à avoir assez dormi."},
      966:{word:"不都合",reading:"ふつごう",meaning:"inconvénient, problème ; gênant, incommode",rOptions:["ふつごう","ふとごう","ふつこう","ふつご"],options:["inconvénient, problème ; gênant, incommode","avantage, bénéfice","commodité, facilité","accord, convenance"],example:"予定に不都合があれば、早めに知らせてください。",romaji:"Yotei ni futsugō ga areba, hayame ni shirasete kudasai.",fr:"Si l’horaire vous pose un problème, veuillez nous prévenir rapidement."},
      967:{word:"俺",reading:"おれ",meaning:"je, moi (familier, généralement masculin)",rOptions:["おれ","おら","われ","おろ"],options:["je, moi (familier, généralement masculin)","tu, toi","il, lui","nous, nous"],example:"俺はこの町で育った。",romaji:"Ore wa kono machi de sodatta.",fr:"J’ai grandi dans cette ville."},
      968:{word:"気分",reading:"きぶん",meaning:"humeur, état d’esprit, sensation",rOptions:["きぶん","きぷん","きふん","きぶ"],options:["humeur, état d’esprit, sensation","température, chaleur","apparence, aspect","situation matérielle"],example:"旅行の後は気分がすっきりした。",romaji:"Ryokō no ato wa kibun ga sukkiri shita.",fr:"Après le voyage, je me suis senti revigoré."},
      970:{word:"気分がよい",reading:"きぶんがよい",meaning:"se sentir bien, être de bonne humeur",rOptions:["きぶんがよい","きぶんがよく","きぶんがわるい","きぶんがよる"],options:["se sentir bien, être de bonne humeur","se sentir mal","être inquiet","être fatigué"],example:"今日は気分がよい。",romaji:"Kyō wa kibun ga yoi.",fr:"Aujourd’hui, je me sens bien."},
      974:{word:"喜劇的",reading:"きげきてき",meaning:"comique, burlesque",rOptions:["きげきてき","きげきてっき","きげきてい","きげきてく"],options:["comique, burlesque","tragique, dramatique","sérieux, solennel","émouvant, touchant"],example:"その映画には喜劇的な場面が多い。",romaji:"Sono eiga ni wa kigekiteki na bamen ga ōi.",fr:"Ce film comporte de nombreuses scènes comiques."},
      992:{word:"一人",reading:"ひとり",meaning:"une personne ; seul, tout seul",rOptions:["ひとり","ふたり","ひとつ","ひとりい"],options:["une personne ; seul, tout seul","deux personnes","plusieurs personnes","tout le monde"],example:"今日は一人で図書館へ行った。",romaji:"Kyō wa hitori de toshokan e itta.",fr:"Aujourd’hui, je suis allé seul à la bibliothèque."},
      1003:{word:"話",reading:"はなし",meaning:"conversation, récit, histoire",rOptions:["はなし","はなす","わ","はな"],options:["conversation, récit, histoire","silence, absence de parole","lettre, courrier","promesse, engagement"],example:"その話を最後まで聞いてください。",romaji:"Sono hanashi o saigo made kiite kudasai.",fr:"Veuillez écouter cette histoire jusqu’au bout."},
      1011:{word:"園芸",reading:"えんげい",meaning:"horticulture, jardinage",rOptions:["えんげい","えんけい","えんがい","えんぎ"],options:["horticulture, jardinage","agriculture céréalière","élevage d’animaux","pêche commerciale"],example:"祖母は庭で園芸を楽しんでいる。",romaji:"Sobo wa niwa de engei o tanoshinde iru.",fr:"Ma grand-mère aime jardiner dans son jardin."},
      1025:{word:"店長",reading:"てんちょう",meaning:"gérant, responsable de magasin",rOptions:["てんちょう","てんしょう","てんちゅう","てんちょ"],options:["gérant, responsable de magasin","employé de magasin","client, acheteur","propriétaire du bâtiment"],example:"店長は毎朝、店の準備を確認する。",romaji:"Tenchō wa maiasa, mise no junbi o kakunin suru.",fr:"Le responsable du magasin vérifie chaque matin les préparatifs."},
      1028:{word:"眉",reading:"まゆ",meaning:"sourcil",rOptions:["まゆ","まい","まに","まゆう"],options:["sourcil","cils","front","joue"],example:"彼は眉を上げて驚いた。",romaji:"Kare wa mayu o agete odoroita.",fr:"Il a haussé les sourcils de surprise."},
      1031:{word:"所持",reading:"しょじ",meaning:"possession, détention",rOptions:["しょじ","しょし","しょち","しょに"],options:["possession, détention","emprunt, prêt","vente, commerce","abandon, renoncement"],example:"入場時には、身分証明書の所持を確認します。",romaji:"Nyūjōji ni wa, mibun shōmeisho no shoji o kakunin shimasu.",fr:"À l’entrée, nous vérifions que chacun possède une pièce d’identité."},
      1035:{word:"猫",reading:"ねこ",meaning:"chat",rOptions:["ねこ","ねご","ねっこ","にゃこ"],options:["chat","chien","lapin","renard"],example:"猫は高いところに登るのが得意だ。",romaji:"Neko wa takai tokoro ni noboru no ga tokui da.",fr:"Les chats savent très bien grimper en hauteur."},
      1036:{word:"調子",reading:"ちょうし",meaning:"état, condition ; ton, rythme",rOptions:["ちょうし","ちょうじ","ちょし","ちょうじい"],options:["état, condition ; ton, rythme","raison, motif","occasion, opportunité","habitude, coutume"],example:"今日は機械の調子がよくない。",romaji:"Kyō wa kikai no chōshi ga yokunai.",fr:"La machine ne fonctionne pas bien aujourd’hui."},
      1038:{word:"気にしないで",reading:"きにしないで",meaning:"ne t’en fais pas, ne t’inquiète pas",rOptions:["きにしないで","きにしないて","きにしなくて","きにしないよ"],options:["ne t’en fais pas, ne t’inquiète pas","je suis désolé","merci beaucoup","à bientôt"],example:"失敗しても気にしないで。次に頑張ろう。",romaji:"Shippai shite mo ki ni shinaide. Tsugi ni ganbarō.",fr:"Ne t’inquiète pas pour cette erreur. Faisons mieux la prochaine fois."},
      1044:{word:"場所",reading:"ばしょ",meaning:"tournoi de sumo (場所)",rOptions:["ばしょ","ばしょう","ばじょ","ばしゅう"],options:["tournoi de sumo (場所)","combat individuel","rang d’un lutteur","cérémonie d’ouverture"],example:"今年の夏場所は多くの観客でにぎわった。",romaji:"Kotoshi no natsu basho wa ōku no kankyaku de nigiwatta.",fr:"Le tournoi d’été de sumo a attiré beaucoup de spectateurs cette année."},
      1048:{word:"気体",reading:"きたい",meaning:"gaz, vapeur",rOptions:["きたい","きだい","きたいし","きた"],options:["gaz, vapeur","liquide","solide","plasma"],example:"水蒸気は気体の一種です。",romaji:"Suijōki wa kitai no isshu desu.",fr:"La vapeur d’eau est une sorte de gaz."},
      1049:{word:"個体",reading:"こたい",meaning:"individu, organisme individuel",rOptions:["こたい","こだい","こてい","こたいち"],options:["individu, organisme individuel","espèce, groupe d’êtres vivants","population, ensemble d’individus","milieu naturel, environnement"],example:"この研究では、個体ごとの特徴を調べた。",romaji:"Kono kenkyū de wa, kotai goto no tokuchō o shirabeta.",fr:"Cette étude a examiné les caractéristiques de chaque individu."},
      1056:{word:"直す",reading:"なおす",meaning:"réparer, corriger",rOptions:["なおす","なおる","なおせる","なす"],options:["réparer, corriger","détruire, casser","emprunter, louer","oublier, perdre"],example:"間違いは、早めに直すことが大切です。",romaji:"Machigai wa, hayame ni naosu koto ga taisetsu desu.",fr:"Il est important de corriger les erreurs rapidement."},
      1066:{word:"売り出し",reading:"うりだし",meaning:"mise en vente, promotion",rOptions:["うりだし","うりだす","うりたし","うりだち"],options:["mise en vente, promotion","achat, acquisition","remboursement","réservation"],example:"駅前の店では、新商品の売り出しが始まった。",romaji:"Ekimae no mise de wa, shinshōhin no uridashi ga hajimatta.",fr:"La mise en vente du nouveau produit a commencé dans le magasin près de la gare."},
      1067:{word:"鼻水",reading:"はなみず",meaning:"écoulement nasal, morve",rOptions:["はなみず","はなみづ","はなずみ","はなみ"],options:["écoulement nasal, morve","toux","fièvre","mal de gorge"],example:"風邪をひいて、鼻水が止まらない。",romaji:"Kaze o hiite, hanamizu ga tomaranai.",fr:"J’ai attrapé un rhume et mon nez n’arrête pas de couler."},
      1071:{word:"下がる",reading:"さがる",meaning:"descendre, baisser, diminuer ; être suspendu",rOptions:["さがる","さげる","さかる","さがれる"],options:["descendre, baisser, diminuer ; être suspendu","monter, augmenter","rester stable","s’approcher"],example:"気温が急に下がる日もある。",romaji:"Kion ga kyū ni sagaru hi mo aru.",fr:"Il arrive aussi que la température baisse brusquement."},
      1088:{word:"正しい",reading:"ただしい",meaning:"correct, juste, exact",rOptions:["ただしい","ただしく","ただす","ただし"],options:["correct, juste, exact","faux, erroné","prudent, réfléchi","compliqué, difficile"],example:"正しい答えを選んでください。",romaji:"Tadashii kotae o erande kudasai.",fr:"Veuillez choisir la bonne réponse."},
      1097:{word:"日照り",reading:"ひでり",meaning:"sécheresse, période prolongée sans pluie",rOptions:["ひでり","ひより","ひてり","ひでる"],options:["sécheresse, période prolongée sans pluie","pluie abondante","tempête, vent violent","neige persistante"],example:"長い日照りで、畑の土が乾いてしまった。",romaji:"Nagai hideri de, hatake no tsuchi ga kawaite shimatta.",fr:"À cause de la longue sécheresse, la terre du champ s’est asséchée."},
      1098:{word:"日夜",reading:"にちや",meaning:"jour et nuit, sans relâche",rOptions:["にちや","にちよ","ひよる","にちよる"],options:["jour et nuit, sans relâche","de temps en temps","une fois par semaine","à midi seulement"],example:"彼は日夜、研究に取り組んでいる。",romaji:"Kare wa nichiya, kenkyū ni torikunde iru.",fr:"Il travaille jour et nuit à ses recherches."},
      1101:{word:"人気",reading:"にんき",meaning:"popularité, succès, être apprécié",rOptions:["にんき","にんぎ","ひとけ","にんけい"],options:["popularité, succès, être apprécié","réputation négative","indifférence, manque d’intérêt","rareté, manque de disponibilité"],example:"この店は地元の人に人気がある。",romaji:"Kono mise wa jimoto no hito ni ninki ga aru.",fr:"Ce magasin est populaire auprès des habitants du quartier."}
     };
     Object.entries(siteJapaneseDistractorAuditBatchA_20261224).forEach(([rawIndex,fix])=>{
      const i=Number(rawIndex),q=data[i];if(!q)return;
      q.word=fix.word;q.reading=fix.reading;q.meaning=fix.meaning;
      q.rOptions=fix.rOptions.slice();q.fOptions=fix.options.slice();
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
      delete optionOrders[i+"_r"];delete optionOrders[i+"_f"];
     });}
     {const siteJapaneseDistractorAuditBatchB_20261224={
      933:{word:"気にしないで",reading:"きにしないで",meaning:"ne t’en fais pas, n’y prête pas attention",rOptions:["きにしないで","きにしないて","きにしなくて","きにしないよ"],options:["ne t’en fais pas, n’y prête pas attention","je suis désolé","merci beaucoup","à bientôt"],example:"失敗しても気にしないで。次に頑張ろう。",romaji:"Shippai shite mo ki ni shinaide. Tsugi ni ganbarō.",fr:"Ne t’inquiète pas pour cette erreur. Faisons mieux la prochaine fois."},
      1109:{word:"大体",reading:"だいたい",meaning:"en gros, environ, à peu près",rOptions:["だいたい","だいだい","たいだい","だいかい"],options:["en gros, environ, à peu près","exactement, précisément","rarement, de temps en temps","presque jamais"],example:"大体の内容は理解できました。",romaji:"Daitai no naiyō wa rikai dekimashita.",fr:"J’ai compris l’essentiel du contenu."},
      1113:{word:"本人",reading:"ほんにん",meaning:"la personne concernée, elle-même",rOptions:["ほんにん","ほんじん","ほんねん","ほんに"],options:["la personne concernée, elle-même","un tiers","un témoin","un représentant"],example:"本人に直接確認してください。",romaji:"Honnin ni chokusetsu kakunin shite kudasai.",fr:"Veuillez vérifier directement auprès de la personne concernée."},
      1125:{word:"水族館",reading:"すいぞくかん",meaning:"aquarium",rOptions:["すいぞくかん","すいぞっかん","すいぞくがん","すいそくかん"],options:["aquarium","musée d’art","jardin botanique","parc zoologique"],example:"休日に家族と水族館へ行った。",romaji:"Kyūjitsu ni kazoku to suizokukan e itta.",fr:"Pendant mon jour de repos, je suis allé à l’aquarium avec ma famille."},
      1148:{word:"約束",reading:"やくそく",meaning:"promesse, engagement",rOptions:["やくそく","やくぞく","やっそく","やくさく"],options:["promesse, engagement","invitation, proposition","excuse, justification","annulation, rupture"],example:"友達との約束を守った。",romaji:"Tomodachi to no yakusoku o mamotta.",fr:"J’ai tenu ma promesse envers mon ami."},
      1156:{word:"狭い",reading:"せまい",meaning:"étroit, exigu, confiné",rOptions:["せまい","せばい","せまえ","せみい"],options:["étroit, exigu, confiné","large, spacieux","profond","haut"],example:"この部屋は少し狭い。",romaji:"Kono heya wa sukoshi semai.",fr:"Cette pièce est un peu étroite."},
      1168:{word:"降りる",reading:"おりる",meaning:"descendre (d’un véhicule ou d’un endroit élevé)",rOptions:["おりる","おれる","おろす","おいる"],options:["descendre (d’un véhicule ou d’un endroit élevé)","monter","embarquer","traverser"],example:"次の駅で電車を降りる。",romaji:"Tsugi no eki de densha o oriru.",fr:"Je descends du train à la prochaine station."},
      1170:{word:"試練",reading:"しれん",meaning:"épreuve, difficulté, période difficile",rOptions:["しれん","しねん","じれん","しれい"],options:["épreuve, difficulté, période difficile","récompense","occasion, opportunité","réussite, succès"],example:"彼は多くの試練を乗り越えた。",romaji:"Kare wa ōku no shiren o norikoeta.",fr:"Il a surmonté de nombreuses épreuves."},
      1179:{word:"噎せる",reading:"むせる",meaning:"tousser après avoir avalé de travers, s’étouffer brièvement",rOptions:["むせる","むれる","むしる","むせろ"],options:["tousser après avoir avalé de travers, s’étouffer brièvement","respirer profondément","s’endormir","se reposer"],example:"急いで飲むと、噎せることがある。",romaji:"Isoide nomu to, museru koto ga aru.",fr:"Quand on boit trop vite, il arrive que l’on tousse après avoir avalé de travers."},
      1181:{word:"買ったまま",reading:"かったまま",meaning:"laisser tel quel après l’achat",rOptions:["かったまま","かったまで","かってまま","かったまに"],options:["laisser tel quel après l’achat","utiliser immédiatement","revendre aussitôt","rendre au magasin"],example:"買ったままの本を、まだ一度も読んでいない。",romaji:"Katta mama no hon o, mada ichido mo yonde inai.",fr:"Je n’ai toujours pas lu le livre que j’ai acheté et laissé de côté."},
      1183:{word:"噛む",reading:"かむ",meaning:"mordre, mâcher",rOptions:["かむ","がむ","かめ","かも"],options:["mordre, mâcher","lécher","avaler sans mâcher","caresser"],example:"食べ物をよく噛むことが大切です。",romaji:"Tabemono o yoku kamu koto ga taisetsu desu.",fr:"Il est important de bien mâcher les aliments."},
      1205:{word:"再婚",reading:"さいこん",meaning:"remariage",rOptions:["さいこん","さいごん","ざいこん","さいこう"],options:["remariage","premier mariage","divorce","fiançailles"],example:"彼女は数年後に再婚した。",romaji:"Kanojo wa sūnen go ni saikon shita.",fr:"Elle s’est remariée quelques années plus tard."},
      1211:{word:"連絡",reading:"れんらく",meaning:"contact, communication, prendre contact",rOptions:["れんらく","れんがく","れんらっく","れんら"],options:["contact, communication, prendre contact","annulation","demande","réservation"],example:"到着したら、連絡してください。",romaji:"Tōchaku shitara, renraku shite kudasai.",fr:"Veuillez me contacter lorsque vous serez arrivé."},
      1212:{word:"遠慮",reading:"えんりょ",meaning:"retenue, réserve, hésitation ; se retenir de faire quelque chose",rOptions:["えんりょ","えんじょ","えんりょう","えんよ"],options:["retenue, réserve, hésitation ; se retenir de faire quelque chose","insistance, audace","confiance en soi","impatience"],example:"遠慮しないで、何でも聞いてください。",romaji:"Enryo shinaide, nandemo kiite kudasai.",fr:"N’hésitez pas à poser toutes vos questions."},
      1216:{word:"遅い",reading:"おそい",meaning:"lent, en retard, tardif",rOptions:["おそい","おしい","おそく","おぞい"],options:["lent, en retard, tardif","rapide, tôt","prochain, futur","léger, facile"],example:"今日は帰りが遅い。",romaji:"Kyō wa kaeri ga osoi.",fr:"Aujourd’hui, je rentre tard."},
      1218:{word:"増える",reading:"ふえる",meaning:"augmenter, se multiplier",rOptions:["ふえる","ふやす","ふれる","ふうる"],options:["augmenter, se multiplier","diminuer","disparaître","rester stable"],example:"観光客が増えると、駅前はさらににぎやかになる。",romaji:"Kankōkyaku ga fueru to, ekimae wa sara ni nigiyaka ni naru.",fr:"Quand le nombre de touristes augmente, les environs de la gare deviennent encore plus animés."},
      1239:{word:"名乗り",reading:"なのり",meaning:"se présenter, annoncer son nom",rOptions:["なのり","なまり","なりの","なのる"],options:["se présenter, annoncer son nom","se cacher","se taire","se retirer"],example:"彼は最初に自分の名前を名乗り、その後で自己紹介をした。",romaji:"Kare wa saisho ni jibun no namae o nanori, sono ato de jikoshōkai o shita.",fr:"Il a d’abord donné son nom, puis s’est présenté."},
      1249:{word:"千里眼",reading:"せんりがん",meaning:"clairvoyance, seconde vue",rOptions:["せんりがん","せんりかん","せんにがん","せんりげん"],options:["clairvoyance, seconde vue","mémoire exceptionnelle","sens de l’orientation","observation minutieuse"],example:"彼女は千里眼のように先のことを言い当てた。",romaji:"Kanojo wa senrigan no yō ni saki no koto o iiateta.",fr:"Elle a prédit ce qui allait arriver comme si elle avait une seconde vue."},
      1260:{word:"花蕊",reading:"かずい",meaning:"centre floral, pistils et étamines",rOptions:["かずい","かすい","はなしべ","かずえ"],options:["centre floral, pistils et étamines","pétales","feuilles","racines"],example:"花蕊を観察すると、花のつくりがよく分かる。",romaji:"Kazui o kansatsu suru to, hana no tsukuri ga yoku wakaru.",fr:"En observant le centre floral, on comprend mieux la structure de la fleur."},
      1270:{word:"飛び出し",reading:"とびだし",meaning:"sortie brusque, surgissement",rOptions:["とびだし","とびだす","とびたし","とびでし"],options:["sortie brusque, surgissement","arrivée, entrée","arrêt, immobilisation","retour, rentrée"],example:"彼は席から飛び出して、外へ走っていった。",romaji:"Kare wa seki kara tobidashite, soto e hashitte itta.",fr:"Il a bondi de sa place et est sorti en courant."},
      1281:{word:"遅れないようにして",reading:"おくれないようにして",meaning:"faire en sorte de ne pas être en retard",rOptions:["おくれないようにして","おくれないことにして","おくれないようにする","おくれないようにした"],options:["faire en sorte de ne pas être en retard","décider de ne pas être en retard","être en retard","ne pas se présenter"],example:"明日は遅れないようにしてね。",romaji:"Ashita wa okurenai yō ni shite ne.",fr:"Demain, fais en sorte de ne pas être en retard."}
     };
     Object.entries(siteJapaneseDistractorAuditBatchB_20261224).forEach(([rawIndex,fix])=>{
      const i=Number(rawIndex),q=data[i];if(!q)return;
      q.word=fix.word;q.reading=fix.reading;q.meaning=fix.meaning;
      q.rOptions=fix.rOptions.slice();q.fOptions=fix.options.slice();
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
      delete optionOrders[i+"_r"];delete optionOrders[i+"_f"];
     });}
     {const siteJapaneseDistractorAuditBatchC_20261224={
  "1282": {
    "word": "遅れないことにして",
    "reading": "おくれないことにして",
    "meaning": "décider de ne pas être en retard",
    "rOptions": [
      "おくれないことにして",
      "おくれないようにして",
      "おくれないことにする",
      "おくれないようにする"
    ],
    "options": [
      "décider de ne pas être en retard",
      "faire en sorte de ne pas être en retard",
      "être en retard",
      "ne pas se présenter"
    ],
    "example": "遅れないことにして、早めに家を出た。",
    "romaji": "Okurenai koto ni shite, hayame ni ie o deta.",
    "fr": "J’ai décidé de ne pas être en retard et je suis parti de chez moi plus tôt."
  },
  "1324": {
    "word": "花を育てる",
    "reading": "はなをそだてる",
    "meaning": "cultiver des fleurs",
    "rOptions": [
      "はなをそだてる",
      "はなをそだつ",
      "はなをそだて",
      "はなをそだてた"
    ],
    "options": [
      "cultiver des fleurs",
      "arroser les fleurs",
      "cueillir des fleurs",
      "offrir des fleurs"
    ],
    "example": "庭で花を育てるのが好きです。",
    "romaji": "Niwa de hana o sodateru no ga suki desu.",
    "fr": "J’aime cultiver des fleurs dans le jardin."
  },
  "1325": {
    "word": "けが",
    "reading": "けが",
    "meaning": "blessure",
    "rOptions": [
      "けが",
      "けか",
      "けあ",
      "けがい"
    ],
    "options": [
      "blessure",
      "maladie",
      "fatigue",
      "rhume"
    ],
    "example": "転んでけがをした。",
    "romaji": "Koronde kega o shita.",
    "fr": "Je suis tombé et je me suis blessé."
  },
  "1326": {
    "word": "追いかける",
    "reading": "おいかける",
    "meaning": "poursuivre, courir après",
    "rOptions": [
      "おいかける",
      "おいかえる",
      "おいかけた",
      "おいかせる"
    ],
    "options": [
      "poursuivre, courir après",
      "s’éloigner",
      "attendre",
      "éviter"
    ],
    "example": "子どもはボールを追いかけるのが好きだ。",
    "romaji": "Kodomo wa bōru o oikakeru no ga suki da.",
    "fr": "L’enfant aime courir après le ballon."
  },
  "1328": {
    "word": "災厄",
    "reading": "さいやく",
    "meaning": "malheur, calamité, désastre",
    "rOptions": [
      "さいやく",
      "さいあく",
      "さいやっく",
      "さいらく"
    ],
    "options": [
      "malheur, calamité, désastre",
      "chance, fortune",
      "bonheur, joie",
      "réussite, succès"
    ],
    "example": "災厄を避けるため、事前に準備をした。",
    "romaji": "Saiyaku o sakeru tame, jizen ni junbi o shita.",
    "fr": "Nous nous sommes préparés à l’avance pour éviter un malheur."
  },
  "1350": {
    "word": "雰囲気づくり",
    "reading": "ふんいきづくり",
    "meaning": "création d’une ambiance, mise en place d’une atmosphère",
    "rOptions": [
      "ふんいきづくり",
      "ふいんきづくり",
      "ふんいきつくり",
      "ふんいきづくる"
    ],
    "options": [
      "création d’une ambiance, mise en place d’une atmosphère",
      "changement de décor",
      "gestion du temps",
      "aménagement des horaires"
    ],
    "example": "会場の雰囲気づくりに工夫をした。",
    "romaji": "Kaijō no fun'iki zukuri ni kufū o shita.",
    "fr": "Nous avons fait des efforts pour créer une bonne ambiance dans la salle."
  },
  "1354": {
    "word": "軽々",
    "reading": "かるがる",
    "meaning": "facilement, sans effort, avec aisance",
    "rOptions": [
      "かるがる",
      "かるかる",
      "かるがら",
      "かるがり"
    ],
    "options": [
      "facilement, sans effort, avec aisance",
      "difficilement, avec peine",
      "avec prudence",
      "à contrecœur"
    ],
    "example": "彼は重い荷物を軽々と持ち上げた。",
    "romaji": "Kare wa omoi nimotsu o karugaru to mochiageta.",
    "fr": "Il a soulevé facilement un bagage lourd."
  },
  "1359": {
    "word": "快速",
    "reading": "かいそく",
    "meaning": "train rapide à arrêts limités",
    "rOptions": [
      "かいそく",
      "かいぞく",
      "かいそっく",
      "かいさく"
    ],
    "options": [
      "train rapide à arrêts limités",
      "train local",
      "train omnibus",
      "train de nuit"
    ],
    "example": "快速は各駅停車より停車駅が少ない。",
    "romaji": "Kaisoku wa kakueki teisha yori teishaeki ga sukunai.",
    "fr": "Le train rapide s’arrête à moins de gares que le train omnibus."
  },
  "1360": {
    "word": "旅館",
    "reading": "りょかん",
    "meaning": "auberge japonaise traditionnelle",
    "rOptions": [
      "りょかん",
      "りょうかん",
      "りょがん",
      "りょか"
    ],
    "options": [
      "auberge japonaise traditionnelle",
      "hôtel d’affaires",
      "auberge de jeunesse",
      "camping"
    ],
    "example": "旅行では旅館に泊まった。",
    "romaji": "Ryokō de wa ryokan ni tomatta.",
    "fr": "Pendant le voyage, j’ai séjourné dans une auberge japonaise traditionnelle."
  },
  "1361": {
    "word": "速達",
    "reading": "そくたつ",
    "meaning": "courrier express",
    "rOptions": [
      "そくたつ",
      "そくたっつ",
      "そくたち",
      "そくたし"
    ],
    "options": [
      "courrier express",
      "courrier ordinaire",
      "colis standard",
      "lettre recommandée"
    ],
    "example": "書類を速達で送った。",
    "romaji": "Shorui o sokutatsu de okutta.",
    "fr": "J’ai envoyé les documents en courrier express."
  },
  "1369": {
    "word": "普通",
    "reading": "ふつう",
    "meaning": "normal, ordinaire",
    "rOptions": [
      "ふつう",
      "ふっつう",
      "ふとう",
      "ふつお"
    ],
    "options": [
      "normal, ordinaire",
      "spécial, exceptionnel",
      "rare, inhabituel",
      "extraordinaire"
    ],
    "example": "普通の方法で解決できた。",
    "romaji": "Futsū no hōhō de kaiketsu dekita.",
    "fr": "Nous avons pu résoudre le problème de manière ordinaire."
  },
  "1375": {
    "word": "基礎率",
    "reading": "きそりつ",
    "meaning": "taux de base (statistiques, probabilités)",
    "rOptions": [
      "きそりつ",
      "きそつ",
      "きそうりつ",
      "きそりっつ"
    ],
    "options": [
      "taux de base (statistiques, probabilités)",
      "taux de croissance",
      "taux d’intérêt",
      "taux de chômage"
    ],
    "example": "確率を考える前に、基礎率を確認する。",
    "romaji": "Kakuritsu o kangaeru mae ni, kisoritsu o kakunin suru.",
    "fr": "Avant de réfléchir à la probabilité, il faut vérifier le taux de base."
  },
  "1386": {
    "word": "通称名",
    "reading": "つうしょうめい",
    "meaning": "nom usuel, appellation courante",
    "rOptions": [
      "つうしょうめい",
      "つうじょうめい",
      "つうしょうめ",
      "つうしょめい"
    ],
    "options": [
      "nom usuel, appellation courante",
      "nom officiel",
      "nom de famille",
      "nom temporaire"
    ],
    "example": "この植物には通称名がいくつかある。",
    "romaji": "Kono shokubutsu ni wa tsūshōmei ga ikutsuka aru.",
    "fr": "Cette plante possède plusieurs appellations courantes."
  },
  "1388": {
    "word": "昇進",
    "reading": "しょうしん",
    "meaning": "promotion, avancement professionnel",
    "rOptions": [
      "しょうしん",
      "しょうじん",
      "しょうし",
      "しょうしんん"
    ],
    "options": [
      "promotion, avancement professionnel",
      "mutation",
      "démission",
      "retraite"
    ],
    "example": "彼は努力が認められて昇進した。",
    "romaji": "Kare wa doryoku ga mitomerarete shōshin shita.",
    "fr": "Ses efforts ont été reconnus et il a obtenu une promotion."
  },
  "1389": {
    "word": "登録者",
    "reading": "とうろくしゃ",
    "meaning": "abonné, personne inscrite",
    "rOptions": [
      "とうろくしゃ",
      "とうろくしょ",
      "とうろくじゃ",
      "とうろくさ"
    ],
    "options": [
      "abonné, personne inscrite",
      "visiteur occasionnel",
      "administrateur",
      "invité"
    ],
    "example": "登録者に新しいお知らせを送った。",
    "romaji": "Tōrokusha ni atarashii oshirase o okutta.",
    "fr": "Nous avons envoyé une nouvelle annonce aux personnes inscrites."
  },
  "1404": {
    "word": "賢く",
    "reading": "かしこく",
    "meaning": "intelligemment, avec sagesse",
    "rOptions": [
      "かしこく",
      "かしこい",
      "かしこか",
      "かしこくう"
    ],
    "options": [
      "intelligemment, avec sagesse",
      "imprudemment",
      "lentement",
      "au hasard"
    ],
    "example": "彼女は問題を賢く解決した。",
    "romaji": "Kanojo wa mondai o kashikoku kaiketsu shita.",
    "fr": "Elle a résolu le problème avec intelligence."
  },
  "1405": {
    "word": "極める",
    "reading": "きわめる",
    "meaning": "maîtriser, perfectionner, approfondir jusqu’à la perfection",
    "rOptions": [
      "きわめる",
      "きめる",
      "きわまる",
      "きわえる"
    ],
    "options": [
      "maîtriser, perfectionner, approfondir jusqu’à la perfection",
      "commencer",
      "abandonner",
      "éviter"
    ],
    "example": "彼は技術を極めるために努力している。",
    "romaji": "Kare wa gijutsu o kiwameru tame ni doryoku shite iru.",
    "fr": "Il fait des efforts pour maîtriser parfaitement cette technique."
  },
  "1423": {
    "word": "高貴",
    "reading": "こうき",
    "meaning": "noble, distingué, de haute naissance",
    "rOptions": [
      "こうき",
      "こうぎ",
      "こうけい",
      "こうきい"
    ],
    "options": [
      "noble, distingué, de haute naissance",
      "ordinaire, commun",
      "grossier, impoli",
      "modeste, discret"
    ],
    "example": "高貴な雰囲気のある建物だった。",
    "romaji": "Kōki na fun'iki no aru tatemono datta.",
    "fr": "C’était un bâtiment à l’atmosphère noble et distinguée."
  },
  "1429": {
    "word": "噛まれた",
    "reading": "かまれた",
    "meaning": "s’être fait mordre",
    "rOptions": [
      "かまれた",
      "かまれ",
      "かめられた",
      "かまれって"
    ],
    "options": [
      "s’être fait mordre",
      "avoir été griffé",
      "avoir été touché",
      "avoir été poursuivi"
    ],
    "example": "犬に手を噛まれた。",
    "romaji": "Inu ni te o kamareta.",
    "fr": "Je me suis fait mordre la main par un chien."
  },
  "1431": {
    "word": "纏める",
    "reading": "まとめる",
    "meaning": "résumer, rassembler, organiser",
    "rOptions": [
      "まとめる",
      "まとまる",
      "まとめた",
      "まとまれる"
    ],
    "options": [
      "résumer, rassembler, organiser",
      "disperser, séparer",
      "comparer",
      "interrompre"
    ],
    "example": "会議の内容を短く纏める。",
    "romaji": "Kaigi no naiyō o mijikaku matomeru.",
    "fr": "Résumer brièvement le contenu de la réunion."
  },
  "1434": {
    "word": "ようとする",
    "reading": "ようとする",
    "meaning": "essayer de faire quelque chose, être sur le point de",
    "rOptions": [
      "ようとする",
      "ようにする",
      "ようになる",
      "ようとして"
    ],
    "options": [
      "essayer de faire quelque chose, être sur le point de",
      "décider définitivement de faire",
      "avoir déjà terminé",
      "être obligé de faire"
    ],
    "example": "彼はドアを開けようとする。",
    "romaji": "Kare wa doa o ake yō to suru.",
    "fr": "Il essaie d’ouvrir la porte."
  }
};;
     Object.entries(siteJapaneseDistractorAuditBatchC_20261224).forEach(([rawIndex,fix])=>{
      const i=Number(rawIndex),q=data[i];if(!q)return;
      q.word=fix.word;q.reading=fix.reading;q.meaning=fix.meaning;
      q.rOptions=fix.rOptions.slice();q.fOptions=fix.options.slice();
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
      delete optionOrders[i+"_r"];delete optionOrders[i+"_f"];
     });}
     {const siteJapaneseDistractorAuditBatchD_20261224={
      1180:{word:"餌食",reading:"えじき",meaning:"proie, victime",rOptions:["えじき","えさき","えしき","えじぎ"],options:["proie, victime","protecteur, défenseur","allié, partenaire","spectateur, témoin"],example:"彼は詐欺の餌食になった。",romaji:"Kare wa sagi no ejiki ni natta.",fr:"Il est devenu la victime d’une escroquerie."},
      1193:{word:"脅す",reading:"おどす",meaning:"menacer, intimider",rOptions:["おどす","おろす","おとす","おどる"],options:["menacer, intimider","rassurer, calmer","féliciter, complimenter","remercier"],example:"相手を脅すような言い方はやめましょう。",romaji:"Aite o odosu yō na iikata wa yamemashō.",fr:"Évitons de parler d’une manière qui intimide l’autre personne."},
      1332:{word:"誤解されるかもしれないね",reading:"ごかいされるかもしれないね",meaning:"il pourrait y avoir un malentendu",rOptions:["ごかいされるかもしれないね","ごかいするかもしれないね","ごかいされているね","ごかいされないようにね"],options:["il pourrait y avoir un malentendu","tout a déjà été confirmé","il n’y aura aucun problème","il faut partir immédiatement"],example:"その言い方だと、誤解されるかもしれないね。",romaji:"Sono iikata da to, gokai sareru kamoshirenai ne.",fr:"Avec cette formulation, il pourrait y avoir un malentendu."},
      1394:{word:"屋根あり",reading:"やねあり",meaning:"couvert, avec un toit",rOptions:["やねあり","やねなし","やねいり","やねありい"],options:["couvert, avec un toit","à ciel ouvert","à l’intérieur, fermé","sans accès"],example:"屋根ありの場所なら、雨の日も安心です。",romaji:"Yane ari no basho nara, ame no hi mo anshin desu.",fr:"Dans un endroit couvert, on est à l’abri même les jours de pluie."}
     };
     Object.entries(siteJapaneseDistractorAuditBatchD_20261224).forEach(([rawIndex,fix])=>{
      const i=Number(rawIndex),q=data[i];if(!q)return;
      q.word=fix.word;q.reading=fix.reading;q.meaning=fix.meaning;
      q.rOptions=fix.rOptions.slice();q.fOptions=fix.options.slice();
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
      delete optionOrders[i+"_r"];delete optionOrders[i+"_f"];
     });}
     {const siteJapaneseDistractorAuditBatchE_20261224={
      1189:{word:"静かなのは",reading:"しずかなのは",meaning:"ce qui est calme, c’est…",rOptions:["しずかなのは","しずかになるのは","しずかにするのは","しずかだったのは"],options:["ce qui est calme, c’est…","ce qui devient bruyant, c’est…","ce qui rend calme, c’est…","ce qui était calme, c’était…"],example:"この町で一番静かなのは、図書館の周りです。",romaji:"Kono machi de ichiban shizuka na no wa, toshokan no mawari desu.",fr:"L’endroit le plus calme de cette ville est autour de la bibliothèque."},
      1315:{word:"貸し",reading:"かし",meaning:"prêt, prêt à autrui ; location",rOptions:["かし","かす","かしき","かしつ"],options:["prêt, prêt à autrui ; location","emprunt, objet emprunté","achat, acquisition","vente, mise en vente"],example:"この本は貸し出し中です。",romaji:"Kono hon wa kashidashi-chū desu.",fr:"Ce livre est actuellement en prêt."},
      1393:{word:"遠距離",reading:"えんきょり",meaning:"longue distance, éloignement",rOptions:["えんきょり","えんきょうり","えんきょる","えんきより"],options:["longue distance, éloignement","courte distance, proximité","distance moyenne","trajet local"],example:"遠距離通勤は時間がかかる。",romaji:"Enkyori tsūkin wa jikan ga kakaru.",fr:"Les trajets domicile-travail sur une longue distance prennent du temps."}
     };
     Object.entries(siteJapaneseDistractorAuditBatchE_20261224).forEach(([rawIndex,fix])=>{
      const i=Number(rawIndex),q=data[i];if(!q)return;
      q.word=fix.word;q.reading=fix.reading;q.meaning=fix.meaning;
      q.rOptions=fix.rOptions.slice();q.fOptions=fix.options.slice();
      q.example=fix.example;q.exampleRomaji=fix.romaji;q.exampleFr=fix.fr;
      delete optionOrders[i+"_r"];delete optionOrders[i+"_f"];
     });}
if(typeof saveState==="function")saveState();
    if(typeof saveClass==="function")saveClass();
    updateGlobalStats();
    render();
   
    // Romaji après validation ; traduction française derrière un bouton.
    (function installParticleFeedbackControls(){
     const romaji=document.getElementById("pqRomaji");
     const fr=document.getElementById("pqFr");
     const check=document.getElementById("pqCheck");
     if(!romaji||!fr||!check)return;
     let button=document.getElementById("pqTranslationBtn");
     if(!button){
      button=document.createElement("button");
      button.id="pqTranslationBtn";
      button.type="button";
      button.className="btn secondary";
      button.textContent="Traduction";
      button.setAttribute("aria-expanded","false");
      fr.parentNode.insertBefore(button,fr);
     }
     const hideFeedback=()=>{
      romaji.style.display="none";
      fr.style.display="none";
      button.style.display="none";
      button.textContent="Traduction";
      button.setAttribute("aria-expanded","false");
     };
     const revealFeedback=()=>{
      romaji.style.display="block";
      button.style.display="inline-block";
     };
     button.onclick=()=>{
      const visible=fr.style.display!=="none";
      fr.style.display=visible?"none":"block";
      button.textContent=visible?"Traduction":"Masquer la traduction";
      button.setAttribute("aria-expanded",String(!visible));
     };
     if(!check.__pqFeedbackListener){
      check.addEventListener("click",()=>{
       window.setTimeout(()=>{
        const feedback=document.getElementById("pqFeedback");
        if(feedback&&feedback.classList.contains("show")&&
           !feedback.textContent.includes("Complète tous les emplacements")){
         revealFeedback();
        }
       },0);
      });
      check.__pqFeedbackListener=true;
     }
     const meta=document.getElementById("pqMeta");
     if(meta&&!meta.__pqFeedbackObserver){
      const observer=new MutationObserver(hideFeedback);
      observer.observe(meta,{childList:true,characterData:true,subtree:true});
      meta.__pqFeedbackObserver=observer;
     }
     hideFeedback();
    })();

    // Traductions des feedbacks principaux : cachées jusqu'au clic sur « Traduction ».
    (function installFeedbackTranslationButtons(){
     if(!document.getElementById("feedbackTranslationToggleStyle")){
      const style=document.createElement("style");
      style.id="feedbackTranslationToggleStyle";
      style.textContent="#feedback .translation,#classFeedback .translation,#classFeedback .n1-fr,#jlptFeedback .translation,#jlptFeedback .n1-fr,#vocabGrid .vc-fr,#vocabGrid .vc-en{display:none}";
      document.head.appendChild(style);
     }
     function decorate(container){
      if(!container)return;
      container.querySelectorAll(".translation,.n1-fr").forEach((translation)=>{
       if(translation.dataset.translationToggleReady==="1")return;
       translation.style.display="none";
       const button=document.createElement("button");
       button.type="button";
       button.className="btn secondary translation-toggle";
       button.textContent="Traduction";
       button.setAttribute("aria-expanded","false");
       button.addEventListener("click",()=>{
        const visible=translation.style.display!=="none";
        translation.style.display=visible?"none":"block";
        button.textContent=visible?"Traduction":"Masquer la traduction";
        button.setAttribute("aria-expanded",String(!visible));
       });
       translation.parentNode.insertBefore(button,translation);
       translation.dataset.translationToggleReady="1";
      });
     }
     function decorateVocabularyCards(container){
      if(!container||container.id!=="vocabGrid")return;
      container.querySelectorAll(".vocab-card").forEach((card)=>{
       if(card.dataset.translationToggleReady==="1")return;
       const translations=Array.from(card.querySelectorAll(".vc-fr,.vc-en"));
       if(!translations.length)return;
       translations.forEach((translation)=>translation.style.display="none");
       const button=document.createElement("button");
       button.type="button";
       button.className="btn secondary translation-toggle";
       button.textContent="Traduction";
       button.setAttribute("aria-expanded","false");
       button.addEventListener("click",()=>{
        const visible=translations.some((translation)=>translation.style.display!=="none");
        translations.forEach((translation)=>translation.style.display=visible?"none":"block");
        button.textContent=visible?"Traduction":"Masquer la traduction";
        button.setAttribute("aria-expanded",String(!visible));
       });
       const romaji=card.querySelector(".vc-romaji");
       if(romaji)romaji.insertAdjacentElement("afterend",button);
       else card.prepend(button);
       card.dataset.translationToggleReady="1";
      });
     }
     ["feedback","classFeedback","jlptFeedback","vocabGrid"].forEach((id)=>{
      const container=document.getElementById(id);
      if(!container||container.dataset.translationObserverReady==="1")return;
      const observer=new MutationObserver(()=>{
       decorate(container);
       if(id==="vocabGrid")decorateVocabularyCards(container);
      });
      observer.observe(container,{childList:true,subtree:true});
      container.dataset.translationObserverReady="1";
      decorate(container);
      if(id==="vocabGrid")decorateVocabularyCards(container);
     });
    })();

    const particleFrenchDistractorsById = {"1":["Je descends du train.","Je change de train.","J'attends le train."],"2":["Je monte dans le train.","Je change de train.","J'attends sur le quai."],"3":["Je sors du bain.","Je prends une douche.","Je nettoie la salle de bain."],"4":["J'entre dans la pièce.","Je nettoie la pièce.","Je quitte la maison."],"5":["Je regarde les voitures.","J'évite les voitures.","J'attends les voitures."],"6":["J'achète du jus tous les jours.","Je prépare du jus tous les jours.","Je bois de l'eau tous les jours."],"7":["Je lis un rapport.","Je corrige un rapport.","Je rends un rapport."],"8":["J'ai un dictionnaire.","Je cherche un dictionnaire.","J'utilise un dictionnaire."],"9":["J'ai ouvert la fenêtre.","J'ai nettoyé la fenêtre.","J'ai fermé la porte."],"10":["Veuillez signer le document.","Veuillez retirer votre sceau.","Veuillez apporter votre sceau."],"11":["Je retire le bouton.","Je tourne le bouton.","Je répare le bouton."],"12":["Veuillez allumer la lumière.","Veuillez changer l'ampoule.","Veuillez ouvrir la fenêtre."],"13":["J'ai préparé l'examen.","J'ai corrigé l'examen.","J'ai réussi l'examen."],"14":["J'ai un ordinateur.","Je répare un ordinateur.","Je vends un ordinateur."],"15":["La clé a été perdue.","La clé est cassée.","La clé est neuve."],"16":["Je grimpe la montagne.","Je dessine la montagne.","Je photographie la montagne."],"17":["Les fleurs sont fanées.","Les fleurs sont arrosées.","Les fleurs sont coupées."],"18":["Un bébé dort.","Un bébé grandit.","Un bébé pleure."],"19":["La cérémonie de mariage se termine.","La cérémonie est reportée.","La cérémonie est annulée."],"20":["Le train est parti.","Le train a accéléré.","Le train est arrivé."],"21":["Un immeuble a été détruit.","Un immeuble est en rénovation.","Un immeuble a été vendu."],"22":["J'enseigne le japonais.","Je traduis le japonais.","Je parle japonais."],"23":["J'écris les kanji.","Je lis les kanji.","Je mémorise les kanji."],"24":["Je commence le travail.","Je quitte mon travail.","Je cherche un emploi."],"25":["Je quitte l'université.","J'étudie à l'université.","Je travaille à l'université."],"26":["J'organise la réunion.","J'annule la réunion.","Je quitte la réunion."],"27":["Je prépare le voyage de ski.","Je réserve le voyage de ski.","Je reviens du voyage de ski."],"28":["J'ai commencé un nouveau travail.","J'ai quitté mon nouveau travail.","J'ai changé de travail."],"29":["Je reviens de France.","Je vis en France.","Je quitte la France."],"30":["Je travaille à Yokohama.","Je visite Yokohama.","Je quitte Yokohama."],"31":["Moi, j'achète du jus tous les jours.","Moi, je prépare du jus tous les jours.","Moi, je bois de l'eau tous les jours."],"32":["Moi, j'ai un ordinateur.","Moi, je répare un ordinateur.","Moi, je vends un ordinateur."],"33":["Moi, je travaille à Yokohama.","Moi, je visite Yokohama.","Moi, je quitte Yokohama."],"34":["Moi, je quitte l'université.","Moi, j'étudie à l'université.","Moi, je travaille à l'université."],"35":["Moi, j'enseigne le japonais.","Moi, je traduis le japonais.","Moi, je parle japonais."],"36":["Moi, j'écris les kanji.","Moi, je lis les kanji.","Moi, je mémorise les kanji."],"37":["Moi, je regarde les voitures.","Moi, j'évite les voitures.","Moi, j'attends les voitures."],"38":["Moi, j'ai préparé l'examen.","Moi, j'ai corrigé l'examen.","Moi, j'ai réussi l'examen."],"39":["Moi, j'ai ouvert la fenêtre.","Moi, j'ai nettoyé la fenêtre.","Moi, j'ai fermé la porte."],"40":["Moi, je commence le travail.","Moi, je quitte mon travail.","Moi, je cherche un emploi."],"41":["Mon petit frère quitte l'université.","Mon petit frère étudie à l'université.","Mon petit frère travaille à l'université."],"42":["J'envoie une carte à un ami.","Je lis une lettre d'un ami.","Je réponds à un ami par téléphone."],"43":["Je veux visiter Kyoto seul.","Je veux quitter Kyoto avec ma famille.","Je veux aller à Kyoto sans ma famille."],"44":["J'ai lu le journal à la gare.","J'ai acheté un billet à la gare.","J'ai acheté le journal au supermarché."],"45":["J'enseigne à l'université.","Je travaille à l'université.","Je visite l'université."],"46":["Veuillez écrire votre adresse ici.","Veuillez lire votre nom ici.","Veuillez signer le document."],"47":["Veuillez signer le document ici.","Veuillez retirer votre sceau ici.","Veuillez apporter votre sceau ici."],"48":["C'est sous le bureau.","C'est à côté du bureau.","C'est dans le tiroir."],"49":["Je reviens d'un voyage en France.","Je vis en France.","Je pars en voyage en Italie."],"50":["J'ai regardé des photos de France.","J'ai pris des photos au Japon.","J'ai acheté des photos en France."],"51":["On fabrique du pain à partir d'orge.","On brasse de la bière à partir de riz.","On achète de la bière à base d'orge."],"52":["Les trains ont été retardés à cause de la neige.","Les trains ont continué malgré le typhon.","Les bus se sont arrêtés à cause du typhon."],"53":["On voit la mer depuis la chambre.","On voit la montagne depuis le jardin.","On voit la montagne depuis le train."],"54":["Les fleurs sont fanées dans le jardin.","Les fleurs sont arrosées dans le jardin.","Les arbres ont fleuri dans le jardin."],"55":["Mme Kimura a adopté un bébé.","Mme Kimura a rendu visite à un bébé.","Mme Kimura s'occupe de son petit-fils."],"56":["J'ai aidé ma fille à faire les courses.","J'ai demandé à mon fils de faire les courses.","J'ai fait les courses avec ma fille."],"57":["J'enlève les furigana des kanji.","J'ajoute des notes aux phrases.","Je lis les furigana des kanji."],"58":["Je trie les déchets à la maison.","Je ramasse les poubelles dans la rue.","Je dépose les déchets devant la maison."],"59":["Je pratique le judo.","Je regarde un match de judo.","Je n'aime pas le judo."],"60":["Je n'ai pas passé l'examen.","J'ai réussi l'examen.","J'ai reporté l'examen."],"61":["J'ai attendu M. Thawaphon à la gare.","J'ai quitté M. Thawaphon à la gare.","J'ai retrouvé M. Thawaphon à la gare."],"62":["Je suis allé déposer mon enfant.","J'ai accompagné mon enfant à l'école.","J'ai attendu mon enfant à la maison."],"63":["M. Tanaka a quitté l'hôpital.","M. Tanaka est tombé malade au travail.","M. Tanaka a consulté un médecin."],"64":["Veuillez écrire avec un stylo bleu.","Veuillez dessiner avec un crayon noir.","Veuillez écrire au crayon."],"65":["J'entends quelqu'un jouer du piano.","Je joue du piano.","Je regarde un piano."],"66":["Moi, j'envoie une carte à un ami.","Moi, je lis une lettre d'un ami.","Moi, je réponds à un ami par téléphone."],"67":["Moi, je veux visiter Kyoto seul.","Moi, je veux quitter Kyoto avec ma famille.","Moi, je veux aller à Kyoto sans ma famille."],"68":["Moi, j'ai lu le journal à la gare.","Moi, j'ai acheté un billet à la gare.","Moi, j'ai acheté le journal au supermarché."],"69":["Moi, j'enseigne à l'université.","Moi, je travaille à l'université.","Moi, je visite l'université."],"70":["Moi, j'ai regardé des photos de France.","Moi, j'ai pris des photos au Japon.","Moi, j'ai acheté des photos en France."],"71":["Moi, je reviens d'un voyage en France.","Moi, je vis en France.","Moi, je pars en voyage en Italie."],"72":["M. Hayashi a corrigé sa propre prononciation.","J'ai corrigé la prononciation de M. Hayashi.","M. Hayashi m'a appris un nouveau mot."],"73":["Le professeur m'a enseigné le français.","J'ai enseigné le japonais au professeur.","Le professeur m'a parlé en japonais."],"74":["J'ai demandé à mon petit frère de faire ses devoirs.","J'ai corrigé les devoirs de mon petit frère.","Mon petit frère m'a aidé à faire mes devoirs."],"75":["J'ai commandé un plat avec mon ami.","Mon ami m'a préparé un plat.","J'ai apporté un plat à mon ami."],"76":["Je vois la mer depuis ma chambre.","Je vois la montagne depuis le jardin.","Je vois la montagne depuis le train."],"77":["Moi, j'ai écrit mon adresse ici.","Moi, j'ai lu mon nom ici.","Moi, j'ai signé le document ici."],"78":["Moi, j'ai aidé ma fille à faire les courses.","Moi, j'ai demandé à mon fils de faire les courses.","Moi, j'ai fait les courses avec ma fille."],"79":["Moi, je pratique le judo.","Moi, je regarde un match de judo.","Moi, je n'aime pas le judo."],"80":["Moi, je n'ai pas passé l'examen.","Moi, j'ai réussi l'examen.","Moi, j'ai reporté l'examen."],"81":["Il y a une photo sous le bureau.","Il y a une photo sur le mur.","Il y a une photo dans le tiroir."],"82":["J'entends de la musique dans la maison voisine.","Je fais du bruit dans la maison voisine.","Je vois de la lumière dans la maison voisine."],"83":["M. Tanaka a quitté l'hôpital.","M. Tanaka a consulté un médecin.","M. Tanaka est tombé malade chez lui."],"84":["Peindre est amusant.","Lire est amusant.","Écrire est amusant."],"85":["Moi, j'aime dessiner les étoiles.","Moi, j'aime compter les étoiles.","Moi, je n'aime pas regarder les étoiles."],"86":["J'ai oublié mes clés.","J'ai perdu mon portefeuille.","J'ai apporté mon portefeuille."],"87":["J'ai oublié d'ouvrir la fenêtre.","J'ai fermé la porte.","J'ai oublié d'éteindre la lumière."],"88":["Moi, je déteste ranger.","Moi, j'aime cuisiner.","Moi, je range ma chambre tous les jours."],"89":["Le professeur m'a enseigné l'anglais.","J'ai enseigné le japonais au professeur.","Le professeur m'a appris à écrire les kanji."],"90":["J'ai offert des chaussettes à la femme de M. Matsumoto.","La femme de M. Matsumoto m'a emprunté des chaussettes.","M. Matsumoto m'a offert des chaussures."],"91":["J'invite mon professeur à une réunion.","Mon professeur m'invite à son mariage.","Je remercie mon professeur pendant le mariage."],"92":["Moi, je retire la carte d'ici.","Moi, je pose la carte sur la table.","Moi, je range la carte dans mon portefeuille."],"93":["Quand j'entre dans la pièce, j'allume la lumière.","Quand je sors, je ferme la fenêtre.","Quand je quitte la maison, j'éteins la télévision."],"94":["En traversant la route, je regarde les feux.","En traversant la route, je cours.","En traversant la route, je téléphone."],"95":["En allant au travail, j'ai acheté un café à la gare.","En venant au travail, j'ai lu le journal dans le train.","En venant au travail, j'ai acheté le journal au supermarché."],"96":["Moi, j'écris avec un stylo bleu.","Moi, je dessine avec un crayon noir.","Moi, j'écris avec un clavier."],"97":["Moi, je fabrique du pain à partir d'orge.","Moi, je brasse de la bière à partir de riz.","Moi, j'achète de la bière à base d'orge."],"98":["Moi, j'enlève les furigana des kanji.","Moi, j'ajoute des notes aux phrases.","Moi, je lis les furigana des kanji."],"99":["Moi, je trie les déchets à la maison.","Moi, je ramasse les poubelles dans la rue.","Moi, je dépose les déchets devant la maison."],"100":["Moi, je suis allé déposer mon enfant.","Moi, j'ai accompagné mon enfant à l'école.","Moi, j'ai attendu mon enfant à la maison."]};
    const particleFrenchMeaningCorrections = {"16":"On voit la montagne.","51":"On brasse de la bière à partir d'orge.","53":"On voit la montagne depuis la chambre.","54":"Les fleurs sont en train de fleurir dans le jardin.","55":"Mme Kimura a eu un bébé.","60":"Je n'ai pas réussi l'examen.","65":"J'entends le son du piano.","72":"M. Hayashi a corrigé ma prononciation.","76":"Je vois la montagne depuis ma chambre.","80":"Moi, je n'ai pas réussi l'examen.","83":"M. Tanaka a été hospitalisé pour une maladie.","91":"J'invite mon professeur d'université au mariage.","95":"En venant au travail, j'ai acheté un journal à la gare.","97":"Moi, je brasse de la bière à partir d'orge."};
    const particleWordCorrections = {"1":"電車 [......] 乗ります。","3":"お風呂 [......] 入ります。","5":"車 [......] 注意してください。","25":"大学 [......] 通っています。","26":"ミーティング [......] 出席します。","27":"スキー旅行 [......] 参加します。","28":"新しい仕事 [......] 慣れました。"};
    data.forEach((question) => {
      if (!question || !question.isParticle) return;
      const id = String(question.particleId);
      if (particleFrenchMeaningCorrections[id]) {
        question.meaning = particleFrenchMeaningCorrections[id];
        const parts = String(question.exampleFr || "").split(" — ");
        question.exampleFr = parts.length > 1
          ? question.meaning + " — " + parts.slice(1).join(" — ")
          : question.meaning;
      }
      if (particleWordCorrections[id]) question.word = particleWordCorrections[id];
      const distractors = particleFrenchDistractorsById[id];
      if (distractors) question.fOptions = [question.meaning, ...distractors];
    });
    if (!window.__siteJapaneseStudentSafeHide && Array.isArray(data)) {
      window.__siteJapaneseStudentSafeHide = true;
      // Exclure temporairement dix-huit entrées du parcours élève :
      // cartes lexicales ambiguës ou corrompues, ainsi que des entrées réservées aux adultes.
      const hiddenIndices = new Set([482, 745, 934, 998, 1035, 1040, 1060, 1115, 1192, 1198, 1199, 1200, 1223, 1330, 1332, 1346, 1349, 1390]);
      hiddenIndices.forEach((hiddenIndex) => {
        if (data[hiddenIndex]) data[hiddenIndex].excludedForStudents = true;
      });
      const visibleTotal = data.length - hiddenIndices.size;
      const isHidden = (i) => hiddenIndices.has(i);
      const seekVisible = (i, direction) => {
        while (i >= 0 && i < data.length && isHidden(i)) i += direction;
        return i;
      };

      const originalReverseIndices = reverseIndices;
      reverseIndices = function() {
        return originalReverseIndices().filter((i) => !isHidden(i));
      };
      const originalReverseOptionsFor = reverseOptionsFor;
      reverseOptionsFor = function(i, q) {
        const cached = reverseOrders[i];
        if (cached && cached.some((option) => data.some((entry, j) =>
          isHidden(j) && entry.word === option.word && entry.reading === option.reading))) {
          delete reverseOrders[i];
        }
        if (!reverseOrders[i]) {
          const target = reverseTarget(q);
          const candidates = data.filter((x, j) => j !== i && !isHidden(j) &&
            !x.isGrammar && !x.isParticle && x.word && x.reading &&
            !/[<>]/.test(x.word) && /[一-龯々]/.test(x.word) &&
            /^[ぁ-ゖー]+$/.test(x.reading) && x.word !== q.word);
          const ranked = candidates.sort((a, b) =>
            Math.abs(String(a.word).length - String(q.word).length) -
            Math.abs(String(b.word).length - String(q.word).length));
          const chosen = [];
          for (const x of ranked) {
            const label = reverseTarget(x);
            if (label !== target && !chosen.some((y) => y.label === label)) {
              chosen.push({word:x.word,reading:x.reading,label});
            }
            if (chosen.length === 3) break;
          }
          const all = [{word:q.word,reading:q.reading,label:target}, ...chosen];
          for (let k = all.length - 1; k > 0; k--) {
            const z = Math.floor(Math.random() * (k + 1));
            [all[k], all[z]] = [all[z], all[k]];
          }
          reverseOrders[i] = all;
        }
        return reverseOrders[i];
      };

      const originalGoToQuestion = goToQuestion;
      goToQuestion = function(targetIdx) {
        let target = Math.max(0, Math.min(data.length - 1, Number(targetIdx) || 0));
        if (isHidden(target)) target = seekVisible(target, target >= index ? 1 : -1);
        if (target < 0 || target >= data.length) return;
        return originalGoToQuestion(target);
      };

      const originalRender = render;
      let lastVisibleIndex = index;
      render = function() {
        if (isHidden(index)) {
          const direction = index >= lastVisibleIndex ? 1 : -1;
          const target = seekVisible(index, direction);
          if (target < 0 || target >= data.length) {
            if (direction > 0) showFinish();
            return;
          }
          index = target;
        }
        lastVisibleIndex = index;
        originalRender();
        let hiddenBefore = 0;
        hiddenIndices.forEach((hiddenIndex) => {
          if (hiddenIndex < index) hiddenBefore++;
        });
        const visibleNumber = index + 1 - hiddenBefore;
        const counter = document.getElementById("counter");
        if (counter) {
          counter.textContent = reverseMode
            ? "Mode français → japonais · Question " + visibleNumber + " / " + visibleTotal
            : "Question " + visibleNumber + " / " + visibleTotal;
        }
      };

      const originalRenderReverse = renderReverse;
      renderReverse = function() {
        originalRenderReverse();
        const keys = Object.keys(reverseResults).filter((key) => !isHidden(Number(key)));
        const rightCount = keys.filter((key) => reverseResults[key]).length;
        const done = document.getElementById("done");
        const right = document.getElementById("right");
        const wrong = document.getElementById("wrong");
        const bar = document.getElementById("bar");
        if (done) done.textContent = keys.length;
        if (right) right.textContent = rightCount;
        if (wrong) wrong.textContent = keys.length - rightCount;
        if (bar) bar.style.width = (keys.length / Math.max(1, visibleTotal) * 100).toFixed(1) + "%";
      };

      const originalUpdateStats = updateStats;
      updateStats = function() {
        originalUpdateStats();
        const hiddenResults = Object.keys(results).filter((key) => isHidden(Number(key)));
        const hiddenRight = hiddenResults.filter((key) => results[key]).length;
        const hiddenWrong = hiddenResults.length - hiddenRight;
        const done = document.getElementById("done");
        const right = document.getElementById("right");
        const wrong = document.getElementById("wrong");
        if (done) done.textContent = Math.max(0, Number(done.textContent || 0) - hiddenResults.length);
        if (right) right.textContent = Math.max(0, Number(right.textContent || 0) - hiddenRight);
        if (wrong) wrong.textContent = Math.max(0, Number(wrong.textContent || 0) - hiddenWrong);
        const total = document.getElementById("total");
        if (total) total.textContent = Math.max(0, Number(total.textContent || 0) - hiddenIndices.size);
        const homeMeta = document.getElementById("homeExMeta");
        if (homeMeta && total) homeMeta.textContent = total.textContent + " questions • Lancer →";
        const bar = document.getElementById("bar");
        if (bar && done && total) {
          bar.style.width = (Number(done.textContent) / Math.max(1, Number(total.textContent)) * 100).toFixed(1) + "%";
        }
      };

      const originalShowFinish = showFinish;
      showFinish = function() {
        originalShowFinish();
        const keys = Object.keys(results).filter((key) => !isHidden(Number(key)));
        const right = keys.filter((key) => results[key]).length;
        const summary = document.getElementById("summary");
        if (summary) summary.textContent = keys.length + " questions corrigées · " + right +
          " correctes · " + (keys.length - right) + " incorrectes. Les questions passées peuvent être reprises en revenant en arrière.";
      };

      finishReverse = function() {
        const keys = Object.keys(reverseResults).filter((key) => !isHidden(Number(key)));
        const right = keys.filter((key) => reverseResults[key]).length;
        document.getElementById("quiz").classList.add("hidden");
        document.getElementById("finish").classList.remove("hidden");
        document.getElementById("summary").textContent = "Mode français → japonais : " + keys.length +
          " questions corrigées · " + right + " correctes · " + (keys.length - right) + " incorrectes.";
      };

      const originalBuildDropdown = buildDropdown;
      buildDropdown = function() {
        originalBuildDropdown();
        const select = document.getElementById("qDropdown");
        hiddenIndices.forEach((hiddenIndex) => {
          const option = select && select.options[hiddenIndex];
          if (option) {
            option.disabled = true;
            option.hidden = true;
            option.textContent = "Entrée indisponible";
          }
        });
      };
      buildDropdown();
      const select = document.getElementById("qDropdown");
      hiddenIndices.forEach((hiddenIndex) => {
        const hiddenOption = select && select.options[hiddenIndex];
        if (hiddenOption) {
          hiddenOption.disabled = true;
          hiddenOption.hidden = true;
          hiddenOption.textContent = "Entrée indisponible";
        }
      });
      saveState();
      updateStats();
      render();
    }


    // Correction sourcée : さず correspond à 左図 (figure située à gauche).
    // Sources lexicales : Digital Daijisen / Kotobank et JMdict.
    const verifiedEntries36 = {
      1286: {
        word: "左図",
        reading: "さず",
        meaning: "figure de gauche, schéma placé à gauche (dans un document)",
        rOptions: ["さず", "うず", "さき", "ず"],
        fOptions: [
          "figure de gauche, schéma placé à gauche (dans un document)",
          "figure de droite, schéma placé à droite",
          "indication mentionnée ci-dessus",
          "plan général, schéma d’ensemble"
        ],
        example: "左図を見てください。",
        exampleRomaji: "Sazu o mite kudasai.",
        exampleFr: "Veuillez regarder la figure de gauche."
      }
    };
    Object.entries(verifiedEntries36).forEach(([rawIndex, fix]) => {
      const question = data[Number(rawIndex)];
      if (question) {
        Object.assign(question, fix);
        delete optionOrders[rawIndex + "_r"];
        delete optionOrders[rawIndex + "_f"];
        delete reverseOrders[rawIndex];
      }
    });
    saveState();
    render();

    // Exemples manquants rétablis pour les entrées de vocabulaire vérifiées.
    const missingExampleRepairs = {
      7: {
        meaning: "se rendre à l’hôpital, visiter l’hôpital",
        fOptions: ["se rendre à l’hôpital, visiter l’hôpital", "quitter l’hôpital", "consulter un médecin", "être hospitalisé"],
        example: "祖父が入院したので、病院を訪れました。",
        exampleRomaji: "Sofu ga nyūin shita node, byōin o otozuremashita.",
        exampleFr: "Comme mon grand-père était hospitalisé, je me suis rendu à l’hôpital."
      },
      18: {
        meaning: "cadet, élève ou collègue moins ancien",
        fOptions: ["cadet, élève ou collègue moins ancien", "aîné, personne plus ancienne", "professeur principal", "nouvel arrivant dans une autre école"],
        example: "私の後輩は毎日熱心に日本語を勉強しています。",
        exampleRomaji: "Watashi no kōhai wa mainichi nesshin ni Nihongo o benkyō shite imasu.",
        exampleFr: "Mon cadet étudie le japonais avec assiduité chaque jour."
      },
      108: {
        meaning: "cadet, élève ou collègue moins ancien",
        fOptions: ["cadet, élève ou collègue moins ancien", "aîné, personne plus ancienne", "directeur de l’école", "personne chargée de donner un cours"],
        example: "部活の後輩に練習方法を教えました。",
        exampleRomaji: "Bukatsu no kōhai ni renshū hōhō o oshiemashita.",
        exampleFr: "J’ai expliqué une méthode d’entraînement à un élève plus jeune de mon club."
      },
      195: {
        meaning: "respect, estime, admiration",
        fOptions: ["respect, estime, admiration", "mépris, dédain", "jalousie, envie", "colère, irritation"],
        example: "私は努力を続ける彼を尊敬しています。",
        exampleRomaji: "Watashi wa doryoku o tsuzukeru kare o sonkei shite imasu.",
        exampleFr: "J’admire cet homme parce qu’il continue à faire des efforts."
      },
      775: {
        meaning: "vérifier, s’assurer de",
        fOptions: ["vérifier, s’assurer de", "oublier volontairement", "deviner sans vérifier", "négliger, laisser de côté"],
        example: "出かける前に、窓の鍵を確かめました。",
        exampleRomaji: "Dekakeru mae ni, mado no kagi o tashikamemashita.",
        exampleFr: "Avant de sortir, j’ai vérifié la serrure de la fenêtre."
      }
    };
    Object.entries(missingExampleRepairs).forEach(([rawIndex, fix]) => {
      const question = data[Number(rawIndex)];
      if (question) Object.assign(question, fix);
    });
    const duplicateExampleRepairs = {
      370: {
        example: "日本は世界有数の長寿国として知られています。",
        exampleRomaji: "Nihon wa sekai yūsū no chōjukoku to shite shirarete imasu.",
        exampleFr: "Le Japon est connu comme l’un des pays où l’espérance de vie est la plus élevée au monde."
      },
      472: {
        example: "困ったときに助けてくれた友人の恩を忘れません。",
        exampleRomaji: "Komatta toki ni tasukete kureta yūjin no on o wasuremasen.",
        exampleFr: "Je n’oublierai pas le bienfait de cet ami qui m’a aidé quand j’en avais besoin."
      },
      934: {
        example: "駅まで少し遠いので、チャリで行きました。",
        exampleRomaji: "Eki made sukoshi tōi node, chari de ikimashita.",
        exampleFr: "Comme la gare était un peu loin, j’y suis allé à vélo."
      },
      958: {
        example: "この質問に合わない答えを選んでしまった。",
        exampleRomaji: "Kono shitsumon ni awanai kotae o erande shimatta.",
        exampleFr: "J’ai choisi une réponse qui ne correspondait pas à cette question."
      },
      1037: {
        example: "彼女は毎月、達成したい目標をノートに書いています。",
        exampleRomaji: "Kanojo wa maitsuki, tassei shitai mokuhyō o nōto ni kaite imasu.",
        exampleFr: "Chaque mois, elle note dans un carnet les objectifs qu’elle souhaite atteindre."
      },
      1040: {
        example: "天気がいい日は、チャリで川沿いを走ります。",
        exampleRomaji: "Tenki ga ii hi wa, chari de kawazoi o hashirimasu.",
        exampleFr: "Quand il fait beau, je roule à vélo le long de la rivière."
      }
    };
    Object.entries(duplicateExampleRepairs).forEach(([rawIndex, fix]) => {
      const question = data[Number(rawIndex)];
      if (question) Object.assign(question, fix);
    });

    // Corrections lexicales et grammaticales confirmées à partir des formes affichées.
    const verifiedEntries37 = {
      1256: { word:"脅される", reading:"おどされる", meaning:"être menacé, subir des menaces", rOptions:["おどされる","おどす","おどろく","おそれる"], fOptions:["être menacé, subir des menaces","menacer quelqu’un","être surpris, s’étonner","craindre, avoir peur"], example:"彼は知らない人に脅された。", exampleRomaji:"Kare wa shiranai hito ni odosareta.", exampleFr:"Il a été menacé par une personne inconnue." },
      1258: { word:"終わるなら", reading:"おわるなら", meaning:"si cela se termine ; si tu termines", rOptions:["おわるなら","おわったら","おわらない","おわらせる"], fOptions:["si cela se termine ; si tu termines","même si cela se termine","avant que cela se termine","parce que cela ne se termine pas"], example:"仕事が早く終わるなら、映画を見に行きましょう。", exampleRomaji:"Shigoto ga hayaku owaru nara, eiga o mi ni ikimashō.", exampleFr:"Si le travail se termine tôt, allons voir un film.", isGrammar:true },
      1261: { word:"〜のが", reading:"のが", meaning:"nominalisation d’une action ; le fait de… (souvent sujet)", rOptions:["のが","のを","のに","ので"], fOptions:["nominalisation d’une action ; le fait de… (souvent sujet)","nominalisation comme objet direct","bien que, malgré le fait que","parce que, puisque"], example:"日本語を勉強するのが楽しいです。", exampleRomaji:"Nihongo o benkyō suru no ga tanoshii desu.", exampleFr:"Étudier le japonais est amusant.", isGrammar:true },
      1263: { word:"なので・ので", reading:"なので・ので", meaning:"parce que, puisque ; exprimer une cause ou une raison", rOptions:["なので・ので","のに・なのに","のが","のを"], fOptions:["parce que, puisque ; exprimer une cause ou une raison","bien que, alors que","nominalisation comme sujet","nominalisation comme objet"], example:"雨なので、今日は出かけません。", exampleRomaji:"Ame na node, kyō wa dekakemasen.", exampleFr:"Comme il pleut, je ne sors pas aujourd’hui.", isGrammar:true },
      1264: { word:"のに・なのに", reading:"のに・なのに", meaning:"bien que, alors que ; malgré le fait que", rOptions:["のに・なのに","なので・ので","のが","のを"], fOptions:["bien que, alors que ; malgré le fait que","parce que, puisque","nominalisation comme sujet","nominalisation comme objet"], example:"雨なのに、彼は傘を持っていません。", exampleRomaji:"Ame na noni, kare wa kasa o motte imasen.", exampleFr:"Bien qu’il pleuve, il n’a pas de parapluie.", isGrammar:true },
      1265: { word:"ことに〜なった／した", reading:"ことになった／ことにした", meaning:"il a été décidé que… ; décider de faire…", rOptions:["ことになった／ことにした","ことがある","ことにする","ことになる"], fOptions:["il a été décidé que… ; décider de faire…","avoir déjà fait quelque chose","faire en sorte de…","il est habituellement le cas que…"], example:"来月から日本で働くことになりました。", exampleRomaji:"Raigetsu kara Nihon de hataraku koto ni narimashita.", exampleFr:"Il a été décidé que je travaillerais au Japon à partir du mois prochain.", isGrammar:true },
      1268: { word:"駐車場", reading:"ちゅうしゃじょう", meaning:"parking, aire de stationnement", rOptions:["ちゅうしゃじょう","ちゅうしゃしょう","ちゅしゃじょう","ちゅうさじょう"], fOptions:["parking, aire de stationnement","station-service","arrêt de bus","garage automobile"], example:"駅の近くに大きな駐車場があります。", exampleRomaji:"Eki no chikaku ni ōkina chūshajō ga arimasu.", exampleFr:"Il y a un grand parking près de la gare." },
      1277: { word:"卒業", reading:"そつぎょう", meaning:"fin des études ; obtention d’un diplôme", rOptions:["そつぎょう","そつきょう","そっぎょう","そつぎょ"], fOptions:["fin des études ; obtention d’un diplôme","inscription à l’université","entrée dans une école","changement de spécialité"], example:"姉は去年、大学を卒業しました。", exampleRomaji:"Ane wa kyonen, daigaku o sotsugyō shimashita.", exampleFr:"Ma sœur a terminé l’université l’année dernière." },
      1281: { word:"遅れないようにして", reading:"おくれないようにして", meaning:"faire en sorte de ne pas être en retard", rOptions:["おくれないようにして","おくれたようにして","おそれないようにして","おくらないようにして"], fOptions:["faire en sorte de ne pas être en retard","faire comme si l’on était en retard","faire en sorte de ne pas avoir peur","faire en sorte de ne pas envoyer"], example:"明日は遅れないようにしてください。", exampleRomaji:"Ashita wa okurenai yō ni shite kudasai.", exampleFr:"Fais en sorte de ne pas être en retard demain.", isGrammar:true },
      1284: { word:"乙女に", reading:"おとめに", meaning:"à la jeune fille, à la jeune femme", rOptions:["おとめに","おとめが","おとめを","おとめの"], fOptions:["à la jeune fille, à la jeune femme","la jeune fille (sujet)","la jeune fille (objet direct)","de la jeune fille"], example:"彼は乙女に花を渡しました。", exampleRomaji:"Kare wa otome ni hana o watashimashita.", exampleFr:"Il a offert des fleurs à la jeune fille." },
      1285: { word:"はず", reading:"はず", meaning:"être censé ; devoir normalement (attente ou déduction)", rOptions:["はず","わけ","べき","ため"], fOptions:["être censé ; devoir normalement (attente ou déduction)","raison, motif","devoir moralement faire","pour, dans le but de"], example:"彼はもう駅に着いているはずです。", exampleRomaji:"Kare wa mō eki ni tsuite iru hazu desu.", exampleFr:"Il devrait déjà être arrivé à la gare.", isGrammar:true },
      1288: { word:"してしまう", reading:"してしまう", meaning:"finir par faire ; faire malheureusement ou par inadvertance", rOptions:["してしまう","しておく","してみる","しようとする"], fOptions:["finir par faire ; faire malheureusement ou par inadvertance","faire à l’avance pour plus tard","essayer de faire","être sur le point de faire"], example:"大切なメールを間違えて消してしまいました。", exampleRomaji:"Taisetsu na mēru o machigaete keshite shimaimashita.", exampleFr:"J’ai malheureusement supprimé un courriel important par erreur.", isGrammar:true },
      1289: { word:"〜ておく", reading:"ておく", meaning:"faire à l’avance ; préparer quelque chose pour plus tard", rOptions:["ておく","てしまう","てみる","てある"], fOptions:["faire à l’avance ; préparer quelque chose pour plus tard","finir par faire, parfois avec regret","essayer de faire","être dans un état résultant d’une action"], example:"旅行の前にホテルを予約しておきます。", exampleRomaji:"Ryokō no mae ni hoteru o yoyaku shite okimasu.", exampleFr:"Je réserve l’hôtel à l’avance avant le voyage.", isGrammar:true },
      1290: { word:"滑って", reading:"すべって", meaning:"glisser, déraper (forme en て de 滑る)", rOptions:["すべって","すべらせて","すべり","すべった"], fOptions:["glisser, déraper (forme en て de 滑る)","faire glisser quelque chose","glissement, dérapage (nom)","a glissé (forme passée)"], example:"雨で道が滑って、転んでしまいました。", exampleRomaji:"Ame de michi ga subette, koronde shimaimashita.", exampleFr:"À cause de la pluie, j’ai glissé sur la route et je suis tombé.", isGrammar:true },
      1292: { isGrammar:true },
      1293: { isGrammar:true },
      1300: { word:"画", reading:"が", meaning:"trait de pinceau ; dessin, image (selon le contexte)", rOptions:["が","かく","え","がく"], fOptions:["trait de pinceau ; dessin, image (selon le contexte)","peinture, tableau (絵)","angle, coin","étude, apprentissage"], example:"この漢字は一画足りません。", exampleRomaji:"Kono kanji wa ikkaku tarimasen.", exampleFr:"Il manque un trait à ce kanji." },
      1305: { word:"院", reading:"いん", meaning:"institution, établissement ; institut (dans les mots composés)", rOptions:["いん","えん","おん","あん"], fOptions:["institution, établissement ; institut (dans les mots composés)","jardin, parc","hôpital uniquement","salle de classe"], example:"姉は大学院で日本文学を研究しています。", exampleRomaji:"Ane wa daigakuin de Nihon bungaku o kenkyū shite imasu.", exampleFr:"Ma sœur étudie la littérature japonaise en institut universitaire." },
      1309: { word:"走", reading:"はしる", meaning:"courir (lecture verbale de 走る)", rOptions:["はしる","はれる","そう","はしれ"], fOptions:["courir (lecture verbale de 走る)","se dégager (pour le ciel)","accompagner, suivre","courir ! (impératif)"], example:"毎朝、公園を走っています。", exampleRomaji:"Maiasa, kōen o hashitte imasu.", exampleFr:"Je cours dans le parc chaque matin." },
      1315: { word:"貸し", reading:"かし", meaning:"prêt, mise à disposition d’un objet", rOptions:["かし","かす","かり","たい"], fOptions:["prêt, mise à disposition d’un objet","prêter (verbe)","emprunt, fait d’emprunter","intérêt, taux d’intérêt"], example:"この図書館では本の貸し出しをしています。", exampleRomaji:"Kono toshokan de wa hon no kashidashi o shite imasu.", exampleFr:"Cette bibliothèque propose le prêt de livres." },
      1318: { word:"種", reading:"たね", meaning:"graine, semence ; origine, source", rOptions:["たね","しゅ","たび","ねた"], fOptions:["graine, semence ; origine, source","espèce, catégorie (lecture しゅ)","voyage, déplacement","blague, histoire amusante"], example:"春に花の種をまきました。", exampleRomaji:"Haru ni hana no tane o makimashita.", exampleFr:"Au printemps, j’ai semé des graines de fleurs." },
      1343: { word:"俺に付いて来い", reading:"おれについてこい", meaning:"suis-moi (impératif familier et masculin)", rOptions:["おれについてこい","おれについてきた","おれについていく","おれについてくる"], fOptions:["suis-moi (impératif familier et masculin)","je l’ai suivi","je vais le suivre","il vient avec moi"], example:"俺に付いて来い。道は分かっている。", exampleRomaji:"Ore ni tsuite koi. Michi wa wakatte iru.", exampleFr:"Suis-moi. Je connais le chemin.", isGrammar:true },
      1347: { word:"熟語", reading:"じゅくご", meaning:"mot composé ; expression composée ; idiome", rOptions:["じゅくご","じゅうご","じゅくこ","じゅご"], fOptions:["mot composé ; expression composée ; idiome","mot polysémique","kanji isolé","phrase sans lien grammatical"], example:"「花火」は二つの漢字からできた熟語です。", exampleRomaji:"“Hanabi” wa futatsu no kanji kara dekita jukugo desu.", exampleFr:"« Hanabi » est un mot composé formé de deux kanji." },
      1350: { word:"雰囲気づくり", reading:"ふんいきづくり", meaning:"création d’une ambiance, création d’une atmosphère", rOptions:["ふんいきづくり","ふいんきづくり","ふんいきづくりい","ふんきづくり"], fOptions:["création d’une ambiance, création d’une atmosphère","destruction d’une ambiance","ambiance déjà existante","changement de lieu"], example:"照明を工夫して、落ち着いた雰囲気づくりをしました。", exampleRomaji:"Shōmei o kufū shite, ochitsuita fun'ikizukuri o shimashita.", exampleFr:"J’ai créé une atmosphère apaisante en travaillant l’éclairage." },
      1352: { word:"流行", reading:"りゅうこう", meaning:"mode, tendance ; épidémie (selon le contexte)", rOptions:["りゅうこう","りゅこう","はやり","りゅうごう"], fOptions:["mode, tendance ; épidémie (selon le contexte)","forme de lecture incorrecte","personne populaire","courant d’eau"], example:"その服のデザインは若者の間で流行しています。", exampleRomaji:"Sono fuku no dezain wa wakamono no aida de ryūkō shite imasu.", exampleFr:"Le design de ce vêtement est à la mode chez les jeunes." },
      1356: { word:"物種", reading:"ものだね", meaning:"origine, source ; graine, semence", rOptions:["ものだね","ものたね","ものぐさ","ものざね"], fOptions:["origine, source ; graine, semence","type d’être vivant uniquement","histoire drôle, anecdote","objet fabriqué"], example:"命あっての物種だ。", exampleRomaji:"Inochi atte no monodane da.", exampleFr:"La vie est ce qu’il y a de plus précieux." },
      1367: { word:"盆踊り", reading:"ぼんおどり", meaning:"danse traditionnelle du Bon (fête estivale japonaise)", rOptions:["ぼんおどり","ぼのどり","ぼんどり","ぼんおど"], fOptions:["danse traditionnelle du Bon (fête estivale japonaise)","danse du Nouvel An","danse de mariage","spectacle de théâtre"], example:"夏祭りで盆踊りに参加しました。", exampleRomaji:"Natsumatsuri de bon odori ni sanka shimashita.", exampleFr:"J’ai participé à la danse du Bon lors d’un festival d’été." },
      1370: { word:"頃", reading:"ころ", meaning:"vers, aux alentours de ; à l’époque de", rOptions:["ころ","ごろ","かど","ごろう"], fOptions:["vers, aux alentours de ; à l’époque de","autour de (lecture avec sonorisation dans certains contextes)","coin, angle","nom propre masculin"], example:"子どもの頃、よく川で遊びました。", exampleRomaji:"Kodomo no koro, yoku kawa de asobimashita.", exampleFr:"Quand j’étais enfant, je jouais souvent près de la rivière." },
      1396: { word:"格", reading:"かく", meaning:"rang, statut, catégorie ; niveau", rOptions:["かく","こう","がく","かけ"], fOptions:["rang, statut, catégorie ; niveau","image, dessin","institution, établissement","confusion, désordre"], example:"彼とは格が違います。", exampleRomaji:"Kare to wa kaku ga chigaimasu.", exampleFr:"Il joue dans une autre catégorie que lui." },
      1398: { word:"取り除く", reading:"とりのぞく", meaning:"enlever, retirer, éliminer", rOptions:["とりのぞく","とりのこす","とりつく","とりまく"], fOptions:["enlever, retirer, éliminer","laisser de côté","s’attacher à","entourer"], example:"机の上のほこりを取り除きました。", exampleRomaji:"Tsukue no ue no hokori o torinozokimashita.", exampleFr:"J’ai enlevé la poussière sur le bureau." },
      1434: { word:"ようとする／ようとした", reading:"ようとする／ようとした", meaning:"essayer de faire ; être sur le point de faire", rOptions:["ようとする／ようとした","ようにする","ようになる","ことにする"], fOptions:["essayer de faire ; être sur le point de faire","faire en sorte de faire","finir par devenir","décider de faire"], example:"彼は何か言おうとしました。", exampleRomaji:"Kare wa nanika iō to shimashita.", exampleFr:"Il a essayé de dire quelque chose.", isGrammar:true }
    };
    Object.entries(verifiedEntries37).forEach(([rawIndex, fix]) => {
      const question = data[Number(rawIndex)];
      if (!question) return;
      Object.assign(question, fix);
      delete optionOrders[rawIndex + "_r"];
      delete optionOrders[rawIndex + "_f"];
    });

    // Compléter les 20 fiches sans exemple repérées pendant l'audit du jeu de données.
    // Les exemples restent attachés au mot/la phrase exacts et sont affichés après la navigation.
    const missingExamples = {
      "病院を訪れる": ["祖母のお見舞いに病院を訪れました。", "Sobo no omimai ni byouin o otozuremashita.", "Je suis allé à l’hôpital rendre visite à ma grand-mère."],
      "後輩": ["後輩に仕事のやり方を教えました。", "Kouhai ni shigoto no yarikata o oshiemashita.", "J’ai expliqué à mon junior comment faire le travail."],
      "尊敬": ["私は努力を続ける彼を尊敬しています。", "Watashi wa doryoku o tsuzukeru kare o sonkei shiteimasu.", "Je respecte cet homme qui continue à faire des efforts."],
      "確かめる": ["出かける前に、窓が閉まっているか確かめてください。", "Dekakeru mae ni, mado ga shimatte iru ka tashikamete kudasai.", "Avant de sortir, vérifiez que la fenêtre est fermée."],
      "日本語が少し話せる（　　　）。": ["日本語が少し話せるようになった。", "Nihongo ga sukoshi hanaseru you ni natta.", "Je suis devenu capable de parler un peu japonais."],
      "来月から大阪で働く（　　　）。": ["来月から大阪で働くことになった。", "Raigetsu kara Oosaka de hataraku koto ni natta.", "Il a été décidé que je travaillerais à Osaka à partir du mois prochain."],
      "この料理を一度食べ（　　　）。": ["この料理を一度食べてみたい。", "Kono ryouri o ichido tabete mitai.", "J’aimerais goûter ce plat au moins une fois."],
      "電車に乗ろう（　　　）としたが、間に合わなかった。": ["電車に乗ろうとしたが、間に合わなかった。", "Densha ni norou to shita ga, maniawanakatta.", "J’ai essayé de prendre le train, mais je n’ai pas réussi à temps."],
      "毎日、日本語で日記を書く（　　　）している。": ["毎日、日本語で日記を書くようにしている。", "Mainichi, Nihongo de nikki o kaku you ni shiteiru.", "Je fais en sorte d’écrire un journal en japonais chaque jour."],
      "最近、漢字が読める（　　　）なった。": ["最近、漢字が読めるようになった。", "Saikin, kanji ga yomeru you ni natta.", "Récemment, je suis devenu capable de lire les kanji."],
      "会議はオンラインで行う（　　　）なりました。": ["会議はオンラインで行うことになりました。", "Kaigi wa onrain de okonau koto ni narimashita.", "Il a été décidé que la réunion aurait lieu en ligne."],
      "難しそうですが、まずやっ（　　　）ください。": ["難しそうですが、まずやってみてください。", "Muzukashisou desu ga, mazu yatte mite kudasai.", "Cela semble difficile, mais essayez d’abord."],
      "彼は何かを言おう（　　　）口を開いた。": ["彼は何かを言おうとして口を開いた。", "Kare wa nanika o iou to shite kuchi o hiraita.", "Il a ouvert la bouche comme s’il allait dire quelque chose."],
      "忘れない（　　　）、毎晩復習します。": ["忘れないように、毎晩復習します。", "Wasurenai you ni, maiban fukushuu shimasu.", "Je révise chaque soir pour ne pas oublier."],
      "来年、日本へ留学する（　　　）なった。": ["来年、日本へ留学することになった。", "Rainen, Nihon e ryuugaku suru koto ni natta.", "Il a été décidé que j’étudierais au Japon l’année prochaine."],
      "新しいアプリを使っ（　　　）けど、便利だった。": ["新しいアプリを使ってみたけど、便利だった。", "Atarashii apuri o tsukatte mita kedo, benri datta.", "J’ai essayé une nouvelle application et elle était pratique."],
      "子どものころから泳げる（　　　）なりたかった。": ["子どものころから泳げるようになりたかった。", "Kodomo no koro kara oyogeru you ni naritakatta.", "Depuis mon enfance, je voulais devenir capable de nager."],
      "彼女はドアを開け（　　　）した。": ["彼女はドアを開けようとした。", "Kanojo wa doa o akeyou to shita.", "Elle a essayé d’ouvrir la porte."],
      "健康のために、毎朝歩く（　　　）しています。": ["健康のために、毎朝歩くようにしています。", "Kenkou no tame ni, maiasa aruku you ni shiteimasu.", "Pour ma santé, je fais en sorte de marcher chaque matin."]
    };
    data.forEach(question => {
      const example = missingExamples[question.word];
      if (!example || (question.example && question.exampleRomaji && question.exampleFr)) return;
      [question.example, question.exampleRomaji, question.exampleFr] = example;
    });

    // Garantir que la bonne réponse exacte reste sélectionnable après TOUS les lots de corrections.
    // La réponse déjà choisie par un élève est conservée ; seul un autre choix est remplacé.
    data.forEach((question, questionIndex) => {
      const alignCorrectOption = (field, answer, selected) => {
        if (!answer) return false;
        const options = Array.isArray(question[field]) ? question[field].slice(0, 4) : [];
        while (options.length < 4) options.push("");
        if (options.includes(answer)) return false;
        let replaceIndex = -1;
        for (let i = options.length - 1; i >= 0; i--) {
          if (options[i] !== selected && options[i] !== answer) {
            replaceIndex = i;
            break;
          }
        }
        if (replaceIndex < 0) replaceIndex = options.length - 1;
        options[replaceIndex] = answer;
        question[field] = options;
        return true;
      };
      const pick = picks[questionIndex] || {};
      const readingChanged = alignCorrectOption("rOptions", question.reading, pick.r);
      const meaningChanged = alignCorrectOption("fOptions", question.meaning, pick.f);
      if (readingChanged) delete optionOrders[questionIndex + "_r"];
      if (meaningChanged) delete optionOrders[questionIndex + "_f"];
    });
    // Ajouter un exemple complet et naturel à la fiche 所持.
    const shojiQuestion=data.find(q=>q.word==="所持");
    if(shojiQuestion){
      shojiQuestion.example="私は有効なパスポートを所持しています。";
      shojiQuestion.exampleRomaji="Watashi wa yūkō na pasupōto o shoji shite imasu.";
      shojiQuestion.exampleFr="Je possède un passeport en cours de validité.";
    }

    // Correction ciblée : fournir un exemple naturel et complet pour 天性.
    const tenseiQuestion=data.find(q=>q.word==="天性");
    if(tenseiQuestion){
      tenseiQuestion.example="彼は天性のリーダーだと思います。";
      tenseiQuestion.exampleRomaji="Kare wa tensei no riidaa da to omoimasu.";
      tenseiQuestion.exampleFr="Je pense qu’il est un meneur né.";
    }

    // Correction ciblée : 喜劇的 signifie « comique, burlesque ».
    // On retire « comique » seul, trop proche et ambigu comme distracteur.
    const kigekitekiQuestion=data.find(q=>q.word==="喜劇的");
    if(kigekitekiQuestion){
     kigekitekiQuestion.meaning="comique, burlesque";
     kigekitekiQuestion.fOptions=[
      "comique, burlesque",
      "tragique, dramatique",
      "sérieux, solennel",
      "réaliste, fidèle"
     ];
     delete optionOrders[data.indexOf(kigekitekiQuestion)+"_f"];
    }

    // Migration ciblée des réponses sauvegardées touchées par une correction.
    // Une réponse auparavant juste n'est jamais laissée affichée comme fausse après changement
    // de lecture/sens : seule cette tentative devenue obsolète est réinitialisée.
    let __siteJapaneseResetCount=0;
    __siteJapanesePreviousState.forEach((previous,i)=>{
     const question=data[i];
     if(!question||question.isParticle)return;
     const changed=previous.reading!==question.reading||previous.meaning!==question.meaning;
     if(!changed)return;
     const selected=previous.pick||{};
     const readingRemoved=!!selected.r&&!(question.rOptions||[]).includes(selected.r);
     const meaningRemoved=!!selected.f&&!(question.fOptions||[]).includes(selected.f);
     const formerlyCorrectReading=!!selected.r&&selected.r===previous.reading&&selected.r!==question.reading;
     const formerlyCorrectMeaning=!!selected.f&&selected.f===previous.meaning&&selected.f!==question.meaning;
     const correctResultNowStale=previous.result===true&&(
      (selected.r&&selected.r!==question.reading)||(selected.f&&selected.f!==question.meaning)
     );
     if(readingRemoved||meaningRemoved||formerlyCorrectReading||formerlyCorrectMeaning||correctResultNowStale){
      delete picks[i];
      delete results[i];
      delete optionOrders[i+"_r"];
      delete optionOrders[i+"_f"];
      __siteJapaneseResetCount++;
     }
    });
    if(__siteJapaneseResetCount)console.info("Site japonais : "+__siteJapaneseResetCount+" ancienne(s) réponse(s) réinitialisée(s) après correction.");
    saveState();
    render();
    // Retraduire les options du menu après chaque reconstruction de ses libellés.
    // Le numéro, l'état de progression et les éléments japonais restent inchangés.
    if(typeof syncDropdownLabels==="function"&&!window.__siteViDropdownWrapped){
      const __oldSyncDropdownLabels=syncDropdownLabels;
      syncDropdownLabels=function(){
        const result=__oldSyncDropdownLabels.apply(this,arguments);
        try{
          const parentWindow=window.parent;
          const translate=parentWindow&&parentWindow.viQueueAutoTranslation;
          if(parentWindow&&parentWindow.document.documentElement.lang==="vi"&&typeof translate==="function"){
            translate(document.getElementById("qDropdown"));
          }
        }catch(e){}
        return result;
      };
      window.__siteViDropdownWrapped=true;
      syncDropdownLabels();
    }

    // Aligner la clé de correction du mini-QCM de classe sur le premier choix français affiché.
    if(Array.isArray(CLASS_DATA)){
      CLASS_DATA.forEach(q=>{
        if(Array.isArray(q.fOptions)&&q.fOptions.length)q.meaning=q.fOptions[0];
      });
    }

    // Reprendre automatiquement la section et la question affichées après actualisation.
    const __resumeKey="site_japonais_resume_v1";
    const __readResume=()=>{try{return JSON.parse(localStorage.getItem(__resumeKey)||"{}");}catch(e){return {};}};
    const __writeResume=(patch)=>{try{localStorage.setItem(__resumeKey,JSON.stringify({...__readResume(),...patch}));}catch(e){}};
    if(typeof renderParticleQuiz==="function"&&!window.__siteResumeParticleWrapped){
      const __oldParticleRender=renderParticleQuiz;
      renderParticleQuiz=function(){
        __writeResume({mode:"particles",particleIndex:pqIdx,particleLevel:pqLevel});
        return __oldParticleRender.apply(this,arguments);
      };
      window.__siteResumeParticleWrapped=true;
    }
    if(typeof switchMode==="function"&&!window.__siteResumeModeWrapped){
      const __oldSwitchMode=switchMode;
      switchMode=function(mode){
        __writeResume({mode:mode==="particles"?"particles":"quiz"});
        return __oldSwitchMode.apply(this,arguments);
      };
      window.__siteResumeModeWrapped=true;
    }
    if(typeof switchClassMode==="function"&&!window.__siteResumeClassWrapped){
      const __oldSwitchClass=switchClassMode;
      switchClassMode=function(){
        __writeResume({mode:"class"});
        return __oldSwitchClass.apply(this,arguments);
      };
      window.__siteResumeClassWrapped=true;
    }
    if(typeof switchN1Mode==="function"&&!window.__siteResumeN1Wrapped){
      const __oldSwitchN1=switchN1Mode;
      switchN1Mode=function(){
        __writeResume({mode:"n1"});
        return __oldSwitchN1.apply(this,arguments);
      };
      window.__siteResumeN1Wrapped=true;
    }
    // Mémoriser aussi les sections ouvertes depuis les menus, y compris le QCM principal.
    if(typeof openExercices==="function"&&!window.__siteResumeOpenExercisesWrapped){
      const __oldOpenExercices=openExercices;
      openExercices=function(sub="quiz"){
        __writeResume({mode:sub==="particles"?"particles":sub==="class"?"class":sub==="jlpt"?"jlpt":"quiz"});
        return __oldOpenExercices.apply(this,arguments);
      };
      window.__siteResumeOpenExercisesWrapped=true;
    }
    if(typeof openCours==="function"&&!window.__siteResumeOpenCoursWrapped){
      const __oldOpenCours=openCours;
      openCours=function(sub="vocab"){
        __writeResume({mode:"cours",courseSub:sub});
        return __oldOpenCours.apply(this,arguments);
      };
      window.__siteResumeOpenCoursWrapped=true;
    }
    if(typeof goHome==="function"&&!window.__siteResumeGoHomeWrapped){
      const __oldGoHome=goHome;
      goHome=function(){
        try{localStorage.removeItem(__resumeKey);}catch(e){}
        return __oldGoHome.apply(this,arguments);
      };
      window.__siteResumeGoHomeWrapped=true;
    }
    if(typeof renderJlptQuestion==="function"&&!window.__siteResumeJlptWrapped){
      const __oldRenderJlpt=renderJlptQuestion;
      renderJlptQuestion=function(){
        __writeResume({mode:"jlpt",jlptIdx:typeof jlptIdx==="number"?jlptIdx:0,jlptFilter:typeof jlptFilter==="string"?jlptFilter:"all"});
        return __oldRenderJlpt.apply(this,arguments);
      };
      window.__siteResumeJlptWrapped=true;
    }
    const __resume=__readResume();
    if(__resume.mode==="particles"){
      if(Number.isInteger(__resume.particleIndex))pqIdx=Math.max(0,Math.min(PARTICLE_QUIZ.length-1,__resume.particleIndex));
      if(typeof __resume.particleLevel==="string")pqLevel=__resume.particleLevel;
      switchMode("particles");
    }else if(__resume.mode==="class"){
      switchClassMode();
    }else if(__resume.mode==="n1"){
      switchN1Mode();
    }else if(__resume.mode==="jlpt"){
      if(typeof openExercices==="function")openExercices("jlpt");
      if(typeof __resume.jlptIdx==="number")jlptIdx=Math.max(0,__resume.jlptIdx);
      if(typeof renderJlptQuestion==="function")renderJlptQuestion();
    }else if(__resume.mode==="quiz"){
      if(typeof openExercices==="function")openExercices("quiz");
    }else if(__resume.mode==="cours"){
      if(typeof openCours==="function")openCours(["vocab","n1","particles"].includes(__resume.courseSub)?__resume.courseSub:"vocab");
    }

})(); 
  `;
  doc.body.appendChild(patch);
 }
 frame.addEventListener('load',applyFixes);
 if(frame.contentDocument&&frame.contentDocument.readyState==="complete")applyFixes();
})();