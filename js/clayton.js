/* Clayton: the guide who arrives by saucer. One file for every page. */
(function(){
'use strict';
var D=document,W=window;if(W.__clayton)return;W.__clayton=1;
var RM=W.matchMedia&&W.matchMedia('(prefers-reduced-motion:reduce)').matches;
var TEL='1-800-481-8638';
var FIX=[
 [/\bseo+\s*serv(i|e)?c?es?\b/g,'seo services'],[/\bseoo+\b/g,'seo'],[/\bserch|searh|seach\b/g,'search'],
 [/\boptimizashun|optimiz?ation|optimisation|optimze|optimise\b/g,'optimization'],
 [/\bweb\s?sight|websight|webstie|wesbite|websit\b/g,'website'],[/\bwebsites?\b/g,'website'],
 [/\bmark(e)?ting|marketting|markting\b/g,'marketing'],[/\bconverson|convertion|convrsion\b/g,'conversion'],
 [/\bremark(e)?ting|retargting|retargetting\b/g,'remarketing'],[/\bgoogl(e)?\s?adds?|ad\s?words\b/g,'google ads'],
 [/\bchat\s?bot|chatboat|chatbott\b/g,'chatbot'],[/\bagentics\b/g,'agentic'],
 [/\bwarrenty|waranty\b/g,'warranty'],[/\binstalation|instal\b/g,'installation'],
 [/\bwalkin\s?tub|walk\s?in\s?bathtub\b/g,'walk in tub'],[/\brollin\s?shower|wheel\s?chair\s?shower\b/g,'roll in shower'],
 [/\bu\b/g,'you'],[/\bur\b/g,'your'],[/\br\b/g,'are'],[/\bpls|plz\b/g,'please'],[/\bthx|thanx|ty\b/g,'thanks'],
 [/\bidk\b/g,'i do not know'],[/\bhowmuch\b/g,'how much'],[/\bcuz|bc\b/g,'because'],
 [/\bwanna\b/g,'want to'],[/\bgonna\b/g,'going to'],[/\bdont\b/g,'do not'],[/\bcant\b/g,'cannot'],
 [/\bwhats\b/g,'what is'],[/\bhows\b/g,'how is'],[/\bim\b/g,'i am'],[/\bive\b/g,'i have'],
 [/\bbiz\b/g,'business'],[/\bco\b/g,'company'],[/\bad\s?words\b/g,'google ads'],
 [/\bppc\b/g,'ppc paid ads'],[/\bcro\b/g,'conversion optimization'],[/\bgbp\b/g,'google business profile']
];
function norm(s){
  s=' '+String(s||'').toLowerCase().replace(/[^\w\s$?!.'-]/g,' ').replace(/\s+/g,' ')+' ';
  for(var i=0;i<FIX.length;i++)s=s.replace(FIX[i][0],FIX[i][1]);
  return s.replace(/\s+/g,' ');
}
function any(s,list){for(var i=0;i<list.length;i++)if(s.indexOf(' '+list[i]+' ')>-1||s.indexOf(' '+list[i])===0)return true;return false;}


var used={};
function pick(key,arr){if(arr.length===1)return arr[0];var last=used[key],i;do{i=Math.floor(Math.random()*arr.length);}while(i===last);used[key]=i;return arr[i];}

var KB=[
{i:'greet',k:['hello','hi','hey','hiya','howdy','yo','sup','wassup','whassup','what up','what is up','what is happening','good morning','morning','good afternoon','good evening','evening','greetings','hola','aloha','anybody there','anyone there','you there','hey there'],
 a:['Hey, Earthling. What are you looking for?','Hi! I parked in a loading zone, but I have time. What do you need?','Hey hey. Games, websites, AI, or are you here to find Zach?']},
{i:'howru',k:['how are you','how are things','how is it going','how goes it','you good','all good','how is your day','hbu','how you been'],
 a:['Good! A little squished. How about you?','Can&rsquo;t complain. Nobody has stepped on me today. What brings you by?']},
{i:'bot',k:['are you real','are you human','are you a robot','are you a bot','are you ai','is this a bot','real person or bot','am i talking to a person','are you a real person','are you alive'],
 a:['I&rsquo;m a scripted guide in an alien suit. Not a person, and not an AI. For the real Zach, call <b>'+TEL+'</b>.']},
{i:'name',k:['what is your name','who are you','your name','what should i call you','who is clayton','clayton'],
 a:['Clayton. As in Clay-ton. I know. I&rsquo;m Zach&rsquo;s guide around here. What can I show you?']},
{i:'alien',k:['alien','where are you from','what planet','mars','martian','ufo','saucer','flying saucer','spaceship','your ship','nice ride'],
 a:['Mars, near the big volcano. Great views, terrible parking. Zach is somewhere in our labyrinth. <a href="/labyrinth/">Want to go find him?</a>']},
{i:'clay',k:['clay','claymation','are you made of clay','stop motion','who made you'],
 a:['Head to toe. If you look close you can see the fingerprints. Zach made me, and he could make a character for your business, too.']},
{i:'hair',k:['nice hair','your hair','blond','blonde','surfer','sunglasses'],
 a:['Thanks, it&rsquo;s all natural clay. Zach and I share a barber.']},
{i:'joke',k:['tell me a joke','joke','make me laugh','something funny','are you funny','another joke','i am bored','entertain me'],
 a:['Why did the alien move his website? It needed more space.','A website walks into a bar. Nobody finds it. Zach fixes that, by the way.','I tried stand-up once. My knees were too soft.','What do you call a maze with no exit? A Monday. <a href="/labyrinth/">Ours has one, I promise.</a>']},
{i:'maze',k:['labyrinth','maze','find zach','where is zach','the game','play','well','wormhole','upside down','madness','lava'],
 a:['He&rsquo;s at the bottom of a well, through a wormhole. Totally normal Tuesday. <a href="/labyrinth/play/">Go find him</a>, or <a href="/labyrinth/">see how it works</a> first. Start on Easy. Trust me.']},
{i:'controls',k:['how do i play','controls','controller','hands','recliner','seated','quest','quest 3','headset','oculus','meta quest','vr headset','need a headset','how do i turn','how do i move','turn','move'],
 a:['Sit back and use your hands. Pinch and hold to move where you look. A quick left or right pinch turns you. No headset? It plays on a phone or laptop, too. <a href="/labyrinth/">Full instructions</a>.']},
{i:'games',k:['games','game','vr','virtual reality','lap planet','lapplanet','seatbreak','couchcape','lookinsidevr','look inside','mylifevr','attack of the ai','world vr mall','flight simulator','arcade','3d'],
 a:['Zach makes planets. <a href="https://playlapplanet.com/" target="_blank" rel="noopener">Lap Planet</a> is a whole world in your lap. There&rsquo;s also LookInsideVR, SeatBreak, Attack of the AI, CouchCape and more. <a href="/#games">See them all</a>.']},
{i:'hiregame',k:['make me a game','build a game','game developed','develop a game','game developer','game idea','hire game','need a game','vr developer','make a game','game for my business','custom game','branded game','showroom','vr app'],
 a:['You want a game built? Now we&rsquo;re talking. Zach makes VR games, browser games and 3D showrooms. <a href="/video-game-developer/">See how he works</a>, or <a href="/lets-talk/">tell him your idea</a>.']},
{i:'gamecost',k:['game cost','how much for a game','game price','cost of a game','price of a game','how much is a game','how much does a game cost'],
 a:['It depends on the game, so Zach quotes each one after a short talk. A small branded game is a very different job from a whole VR world. Call <b>'+TEL+'</b> or <a href="/lets-talk/">send the idea</a>.']},
{i:'auto',k:['automation','automate','automatic','ai agent','agents','agentic','workflow','ai','artificial intelligence','agent','save time','repetitive'],
 a:['He builds AI agents that do the repeat work: sorting leads, drafting quotes, nudging follow-ups. Money and promises still wait for a human yes. <a href="/#automation">Pick a job and watch it run</a>.']},
{i:'chatbot',k:['chatbot','chat bot','bot for my site','virtual assistant','live chat','a bot like you'],
 a:['Want one of me? Zach builds chatbots that know your business, your prices and your sense of humor. Alien optional. <a href="/what-i-build/">Take a look</a>.']},
{i:'price',k:['website cost','cost of a website','website price','website pricing','much does a website','price','pricing','cost','how much','what do you charge','rates','rate','fees','expensive','budget','ballpark','quote me','afford','quote'],
 a:['Custom websites start at <b>$99 a month</b> on the subscribe-to-own program. Games, AI and marketing get quoted to fit the job. <a href="/build-my-package/">Get a ballpark</a>, or call <b>'+TEL+'</b>.']},
{i:'contract',k:['contract','lock in','commitment','long term','cancel anytime','month to month','lease','own it','subscribe to own'],
 a:['Subscribe-to-own usually runs 2 to 4 years, with an option to buy the site at fair market value. For exact terms, call Zach at <b>'+TEL+'</b>. I&rsquo;m clay, not a contract.']},
{i:'free',k:['free','is it free','is the labyrinth free','is the game free','no cost','discount','deal','coupon','promo'],
 a:['The labyrinth is free. So are the <a href="/marketing-tools/">marketing tools</a> and <a href="/sales-tools/">sales tools</a>. Go nuts.']},
{i:'web',k:['website','web design','web designer','build me a site','new site','redesign','rebuild','landing page','web developer','custom site','wordpress','wix','shopify','squarespace','webflow'],
 a:['Zach hand-codes websites, and he&rsquo;ll also work in WordPress, Shopify or whatever you already use. <a href="/web-designer/">See how</a>. Is yours brand new or does it need a rescue?']},
{i:'seo',k:['seo','rank','ranking','rankings','google','search engine','get found','traffic','organic','page one','first page','map pack','google maps','local seo','google business profile'],
 a:['Getting found is his day job. Google, the map, and AI answers. <a href="/seo-expert/">Here&rsquo;s how he does it</a>. Are you after local customers or bigger ones?']},
{i:'aio',k:['aio','geo','aeo','ai search','chatgpt','perplexity','ai overview','ai overviews','llm','claude','gemini','cited by ai'],
 a:['When people ask an AI who to hire, you want to be in the answer. Nobody can promise that spot, but Zach builds sites to be eligible for it. <a href="/seo-expert/">More here</a>.']},
{i:'cro',k:['conversion','conversion optimization','conversion rate','convert','not converting','no calls','no leads','nobody calls','bounce','more leads','lead generation','leads'],
 a:['Visitors but no calls? That&rsquo;s fixable. He looks at the offer, the first screen, the proof and how fast you answer. <a href="/conversion-optimization/">See how it works</a>.']},
{i:'cmo',k:['fractional','cmo','marketing director','consultant','strategy','marketing manager','marketing expert','marketing','ads','google ads','ppc paid ads','facebook ads','social media'],
 a:['Zach can run your marketing as a <a href="/fractional-cmo/">fractional CMO</a>: the plan, the systems and the follow-through, without a full-time salary.']},
{i:'sales',k:['sales','selling','closing','objection','sales script','sales training','sales team','close more'],
 a:['Sales is his specialty. He ran sales teams before he built websites. Try the <a href="/sales-tools/">free sales tools</a> or <a href="https://mysaleshelp.com/" target="_blank" rel="noopener">mysaleshelp.com</a>.']},
{i:'guarantee',k:['guarantee','guaranteed','promise','number one','no 1','guarantee rankings','do you guarantee','guarantee first page'],
 a:['Nope. Google says nobody can guarantee a number one spot, and Zach won&rsquo;t pretend. He does promise to work on your business as if it were his.']},
{i:'howlong',k:['how long','how fast','timeline','how soon','time frame','asap','urgent','right now','today'],
 a:['Depends on the job, and I won&rsquo;t make up a number. The quickest way to a real answer is calling Zach at <b>'+TEL+'</b>.']},
{i:'proof',k:['proof','case study','results','examples','portfolio','references','show me','projects','work'],
 a:['Everything he shows off is live, so go click it. <a href="/projects/">Here are the projects</a>.']},
{i:'reviews',k:['reviews','reputation','testimonials','bbb','rated','trustworthy','legit','scam'],
 a:['His agency, Eye To Ad Media, has 60 Google reviews with a 5.0 average, is A+ BBB accredited, and has been running since 2012.']},
{i:'who',k:['who is zach','about zach','zach wennstedt','his story','his background','experience','tell me about zach','about him'],
 a:['Born in Nebraska, raised in Boulder, builds games and websites in Denver. Paints, writes poems, surfs when there&rsquo;s an ocean. <a href="/my-story/">The long version is good</a>.']},
{i:'allofus',k:['allofus','all of us','allofus one','allofus.one','social network','add you','follow','follow zach','facebook','instagram','tiktok','connect with zach'],
 a:['Find him on <a href="https://allofus.one/?v=makers" target="_blank" rel="noopener">allofus.one</a>, the social network he built. Look for his card under Makers.']},
{i:'video',k:['video','videos','movie','film','music','song','songs','commercial','earth movie','madwackd'],
 a:['He makes movies and writes songs. <a href="/films/">Grab some popcorn</a>. Need a video for your business? <a href="https://www.madwackd.ai/" target="_blank" rel="noopener">Madwackd Studio</a> is his, too.']},
{i:'art',k:['art','paint','painting','artist','poetry','poem','poems'],
 a:['He paints abstracts and landscapes and writes poetry. It&rsquo;s why nothing here is beige.']},
{i:'app',k:['app','apps','iphone app','iphone apps','android','ios','mobile app','software','dashboard','web app'],a:['Yep, he codes apps, tools and dashboards, too. <a href="/lets-talk/">Tell Zach what it should do</a> and he&rsquo;ll tell you what it takes.']},
{i:'logo',k:['logo','logos','branding','brand identity','graphic design'],a:['Logos and branding run through his company <a href="https://searchconverts.com/" target="_blank" rel="noopener">Search Converts</a>. Or call Zach at <b>'+TEL+'</b>.']},
{i:'bath',k:['walk in tub','roll in shower','tub','shower','bathroom','bath remodel','aging safely'],a:['Wrong planet, right guy. Zach also runs <a href="https://agingsafelybaths.com/" target="_blank" rel="noopener">Aging Safely Baths</a> for walk-in tubs and accessible showers.']},
{i:'domain',k:['domain','domains','buy a domain','url','domain name','hosting'],
 a:['He owns hundreds of keyword domains. <a href="https://bestdomainsforbusiness.com/" target="_blank" rel="noopener">Browse the ones for sale</a>, or <a href="https://buyweburl.com/" target="_blank" rel="noopener">search for a new one</a>.']},
{i:'invest',k:['invest','investor','investing','partner','partnership','collaborate','collab'],
 a:['Zach likes good partners. <a href="/lets-talk/">Send him a note</a> and say what you have in mind.']},
{i:'where',k:['where are you located','location','denver','colorado','based','office','address','service area','my state','international','worldwide'],
 a:['Denver, Colorado, on Earth: 1001 Bannock St #660. He works with businesses all over the world.']},
{i:'spanish',k:['spanish','espanol','bilingual','habla'],a:['S&iacute;. Zach works in English and Spanish. Ll&aacute;malo al <b>'+TEL+'</b>.']},
{i:'contact',k:['contact','call','phone','number','email','email address','his email','reach you','reach him','get in touch','talk to','talk to zach','book','schedule','appointment','meeting','hire','hire you','hire zach','get started','human','real person','call me','callback'],
 a:['Fastest way is <b><a href="tel:+18004818638">'+TEL+'</a></b>. Or <a href="/lets-talk/">leave the details</a> and Zach writes back himself.']},
{i:'privacy',k:['privacy','my data','cookies','tracking me','store my data','delete me','unsubscribe','stop'],
 a:['I don&rsquo;t save what you type here. If you fill in a form, it goes to Zach and he never sells it.']},
{i:'compliment',k:['great site','nice site','love this site','cool website','this is awesome','this is cool','well done','looks great','amazing','you are cool','love it','cute'],
 a:['Aw. I&rsquo;d blush, but I&rsquo;m green. Want something like this for your business? <a href="/lets-talk/">Tell Zach</a>.']},
{i:'thanks',k:['thanks','thank you','appreciate it','cheers','perfect','great','nice','sounds good','helpful','ok','okay'],a:['Anytime. I&rsquo;ll be over here, slowly drying out.','You got it. Anything else?']},
{i:'bye',k:['bye','goodbye','later','ttyl','see ya','cya','take care','talk soon','peace'],a:['Later, Earthling. Mind the lava.','Bye! If you see Zach in the maze, tell him his car is being towed.']},
{i:'upset',k:['useless','terrible','awful','waste of time','you suck','stupid','hate this','frustrated','annoying','not helpful','shut up','idiot'],
 a:['Sorry, I&rsquo;m only clay. Tell me the one thing you need, or skip me and call Zach at <b>'+TEL+'</b>.']}
];
var MISS=['That one flew over my antennae. Try me on games, the labyrinth, websites, AI or prices. Or call Zach at <b>'+TEL+'</b>.','No idea, and I won&rsquo;t make something up. Ask about games, websites, AI or finding Zach.','My clay brain has a dent there. Want games, websites, automation, or a real human?'];
var CRISIS=/(kill myself|killing myself|suicide|suicidal|end my life|want to die|hurt myself|harm myself|self harm|no reason to live)/;
var URGENT911=/(i fell|i have fallen|just fell|fallen down|cannot get up|can not get up|hit my head|chest pain|trouble breathing|cannot breathe|can not breathe|bleeding|i am hurt|i am injured|badly hurt|broken bone|heart attack|having a stroke|unconscious|call an ambulance|call 911|911|mom fell|dad fell|wife fell|husband fell|mother fell|father fell|she fell|he fell|someone fell|fell in the tub|fell in the shower|fell in the bathroom)/;

function reply(raw){
  var s=norm(raw),best=null,score=0;
  if(CRISIS.test(s))return 'I&rsquo;m only a clay guide on a website, and this is much bigger than me, but it matters. If you&rsquo;re in the US, call or text <b>988</b> any time to reach the Suicide and Crisis Lifeline. Anywhere else, your local emergency number can connect you. Please talk to a real person now.';
  if(URGENT911.test(s)&&!/ (pit|pits|hole|maze|labyrinth|lava|level|game|well|spikes?|clayton) /.test(s.replace(/[?!.]/g,' ')))return 'Please get help first. If you or someone near you may be seriously hurt, call <b>911</b> or your local emergency number right now.';
  if(/ (build|make|develop|create|design|code|program) (?:\w+ ){0,4}?(game|games|vr|showroom|3d world)/.test(s))return pick('hiregame',KB.filter(function(x){return x.i==='hiregame';})[0].a);
  for(var i=0;i<KB.length;i++){var sc=0,e=KB[i];for(var j=0;j<e.k.length;j++)if(s.indexOf(' '+e.k[j]+' ')>-1||s.indexOf(' '+e.k[j]+'?')>-1||s.indexOf(' '+e.k[j]+'!')>-1||s.indexOf(' '+e.k[j]+'.')>-1)sc+=e.k[j].length*e.k[j].length;if(sc>score){score=sc;best=e;}}
  return best?pick(best.i,best.a):pick('miss',MISS);
}

/* ---------- drawing him: 24 poses, stepped like stop motion ---------- */
var F={fall:[0,1,2],land:[3,4],wave:[5,6,7,8,9,10],idle:[11,12,13,14,15,11,12,13,14,15,16],talk:[17,18,19,20],point:[21,22],peek:[23,23,23,23,23,23,23,23,23,23,23,24]};
var COL=5,ROW=5;
function el(t,c,h){var e=D.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e;}
function setF(n,i){n.style.backgroundPosition=(i%COL)*100/(COL-1)+'% '+Math.floor(i/COL)*100/(ROW-1)+'%';}
var actors=[];
function actor(node,pose,every){var a={n:node,p:F[pose],i:0,c:0,e:every||2,pose:pose};setF(node,a.p[0]);actors.push(a);clock();return a;}
function pose(a,name,every){if(a.pose===name)return;a.pose=name;a.p=F[name];a.i=0;a.e=every||2;setF(a.n,a.p[0]);}
var tick=0;
function clock(){if(tick||RM)return;tick=setInterval(function(){
  if(D.hidden)return;for(var k=actors.length-1;k>=0;k--){var a=actors[k];if(!a.n.isConnected){actors.splice(k,1);continue;}if(++a.c%a.e)continue;a.i=(a.i+1)%a.p.length;setF(a.n,a.p[a.i]);}
  if(!actors.length){clearInterval(tick);tick=0;}},1000/16);}

var css='#cl-stage{position:fixed;inset:0;z-index:84;pointer-events:none;overflow:hidden}'+
'.cl-s{background:url(/images/mars/clayton.webp) 0 0/500% 500% no-repeat;display:block}'+
'#cl-body{position:absolute;right:14px;bottom:0;width:174px;height:211px;border:0;padding:0;cursor:pointer;pointer-events:auto;transform-origin:50% 96%;background-color:transparent}'+
'#cl-ufo{position:absolute;left:0;top:0;width:300px;height:225px;background:url(/images/mars/saucer.webp) 0 0/400% 200% no-repeat;will-change:transform}'+
'#cl-beam{position:absolute;right:6px;bottom:0;width:190px;opacity:0;transition:opacity .25s;background:linear-gradient(rgba(214,255,150,.85),rgba(190,255,120,.25));clip-path:polygon(38% 0,62% 0,100% 100%,0 100%)}'+
'#cl-beam.on{opacity:1}'+
'#cl-say{position:absolute;right:182px;bottom:112px;width:max-content;max-width:min(270px,48vw);background:#fff;color:#2a1038;border:0;text-align:left;font:600 16.5px/1.4 var(--ff);padding:14px 44px 16px 18px;border-radius:24px 20px 6px 26px;box-shadow:0 12px 26px -12px rgba(42,16,56,.6);opacity:0;transform:translateY(10px) scale(.96);transform-origin:100% 100%;transition:opacity .2s,transform .2s;pointer-events:none}'+
'#cl-say.on{opacity:1;transform:none;pointer-events:auto}#cl-say p{margin:0;cursor:pointer}#cl-say u{font-weight:800}'+
'#cl-say button{position:absolute;right:4px;top:4px;width:40px;height:40px;border:0;background:none;font-size:24px;line-height:1;color:#2a1038;cursor:pointer}'+
'#cl-tab{position:fixed;right:-30px;bottom:18px;z-index:80;width:112px;height:104px;border:0;padding:0;background:none;cursor:pointer;overflow:visible;transition:right .25s}'+
'#cl-tab:hover,#cl-tab:focus-visible{right:-12px}'+
'#cl-tab .cl-s{position:absolute;right:0;top:-24px;width:112px;height:136px;clip-path:inset(0 0 17% 0)}'+
'#cl-tab b{position:absolute;right:98px;bottom:26px;white-space:nowrap;background:#2a1038;color:#fff;font:700 14.5px/1 var(--ff);padding:10px 12px 11px;border-radius:14px 12px 5px 15px;opacity:0;transition:opacity .2s;pointer-events:none}'+
'#cl-tab:hover b,#cl-tab:focus-visible b{opacity:1}'+
'#cl-chat{position:fixed;right:14px;bottom:14px;width:min(390px,calc(100vw - 28px));height:min(600px,calc(100dvh - 28px));z-index:96;display:none;flex-direction:column;background:#fff;color:#2a1038;border-radius:32px 26px 34px 24px;box-shadow:0 30px 60px -20px rgba(42,16,56,.7),0 0 0 4px #2a1038;overflow:hidden}'+
'#cl-chat.open{display:flex}'+
'.cl-hd{background:#8be04e;display:flex;align-items:flex-end;gap:6px;padding:8px 8px 0 14px;flex-shrink:0;height:96px;overflow:hidden}'+
'.cl-hd .cl-s{width:104px;height:126px;margin-bottom:-38px;flex-shrink:0}'+
'.cl-hd div{align-self:center;line-height:1.25}.cl-hd strong{display:block;font:400 25px/1.1 var(--fd)}.cl-hd small{font-size:14px;font-weight:600}'+
'.cl-hd button{margin-left:auto;align-self:flex-start;width:44px;height:44px;border:0;background:none;font-size:30px;line-height:1;color:#2a1038;cursor:pointer}'+
'.cl-log{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px;background:#f1ffe5;overscroll-behavior:contain}'+
'.cl-m{max-width:86%;padding:11px 15px 12px;font-size:16px;line-height:1.45;border-radius:20px 18px 20px 5px;background:#fff;align-self:flex-start}'+
'.cl-m.u{background:#7a3fd6;color:#fff;border-radius:18px 20px 5px 20px;align-self:flex-end}'+
'.cl-m b{white-space:nowrap}.cl-m a{color:#6a2fd0;font-weight:700}'+
'.cl-q{display:flex;flex-wrap:wrap;gap:7px;padding:10px 14px 4px;background:#f1ffe5;flex-shrink:0}'+
'.cl-q button{border:0;background:#ffc832;color:#2a1038;font:700 14.5px/1.2 var(--ff);padding:10px 13px 12px;border-radius:15px 12px 16px 11px;cursor:pointer;box-shadow:inset 0 -3px 0 rgba(42,16,56,.14)}'+
'.cl-in{display:flex;gap:8px;padding:12px 14px 14px;background:#f1ffe5;flex-shrink:0}'+
'.cl-in input{flex:1;min-width:0;border:2px solid #9a7fa8;border-radius:16px 14px 17px 13px;padding:12px 14px;font:500 16px var(--ff);color:#2a1038;background:#fff}'+
'.cl-in button{border:0;background:#2a1038;color:#fff;font:800 16px var(--ff);padding:0 18px;border-radius:16px 13px 17px 12px;cursor:pointer}'+
'@media(max-width:700px){#cl-body{width:128px;height:155px;right:4px}#cl-ufo{width:210px;height:158px}#cl-beam{width:140px;right:0}#cl-say{right:122px;bottom:84px;font-size:15.5px;max-width:58vw}#cl-tab{width:88px;height:82px;right:-26px;bottom:12px}#cl-tab .cl-s{width:88px;height:107px;top:-18px}#cl-tab b{display:none}}';

var stage,body,say,me,gone=0,tab,chat,log,inp,face,store={get:function(k){try{return sessionStorage.getItem(k);}catch(e){return null;}},set:function(k,v){try{sessionStorage.setItem(k,v);}catch(e){}}};
var later=[];function wait(f,ms){later.push(setTimeout(f,ms));}

/* ---------- the entrance ---------- */
var LINES={home:['Take me to your leader. Oh wait, he&rsquo;s lost in our maze.','<u>Help me find Zach</u>, or ask me anything.'],other:['Greetings, Earthling.','<u>Ask me anything</u> about games, websites or AI.']};
function land(){
  if(gone||chat&&chat.classList.contains('open'))return;
  store.set('clSeen','1');
  stage=el('div');stage.id='cl-stage';stage.innerHTML='<div id="cl-beam"></div><div id="cl-ufo"></div>';D.body.appendChild(stage);
  body=el('button','cl-s');body.id='cl-body';body.type='button';body.setAttribute('aria-label','Chat with Clayton, the site guide');body.style.visibility='hidden';body.addEventListener('click',open);stage.insertBefore(body,D.getElementById('cl-ufo'));
  say=el('div','','<p></p><button type="button" aria-label="Close">&times;</button>');say.id='cl-say';stage.appendChild(say);say.querySelector('p').addEventListener('click',open);say.querySelector('button').addEventListener('click',function(){store.set('clHush','1');leave();});
  me=actor(body,'fall',2);
  var small=innerWidth<=700,uw=small?210:300,uh=small?158:225,bw=small?128:174,bh=small?155:211,right=small?4:14;
  var ufo=D.getElementById('cl-ufo'),beam=D.getElementById('cl-beam');
  var X=innerWidth-right-bw/2-uw/2,Y=Math.max(70,innerHeight-bh-uh-(small?70:110));
  beam.style.height=(innerHeight-Y-uh*.72)+'px';
  if(RM){ufo.remove();beam.remove();body.style.visibility='';setF(body,F.wave[0]);talk();return;}
  var t0=0,fr=0,phase=0,by=0;
  function uf(i){ufo.style.backgroundPosition=(i%4)*100/3+'% '+(i>3?100:0)+'%';}
  function at(x,y,r,s){ufo.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) rotate('+r.toFixed(2)+'deg) scale('+s.toFixed(3)+')';}
  function step(ts){
    if(gone)return;if(!t0)t0=ts;var t=(ts-t0)/1000,k=Math.floor(t*14);
    if(k!==fr){fr=k;t=k/14;
      if(t<2.3){ /* swoop in, loop past, come back and brake */
        var u=t/2.3,e=1-Math.pow(1-u,2.4);at(-uw+(X+uw)*e+Math.sin(u*3.14)*innerWidth*.10,Y*.35+(Y-Y*.35)*e-Math.sin(u*6.28)*70*(1-u),16*(1-u)-Math.sin(u*9)*12*(1-u),.55+.45*e);uf(k%6);
      }else if(t<4.35){
        if(!phase){phase=1;beam.classList.add('on');}
        at(X+Math.sin(t*5)*3,Y+Math.sin(t*3.4)*5,Math.sin(t*4)*2.2,1);uf(t<2.75?k%6:6+k%2);
        if(t>=2.75){var f=Math.min(1,(t-2.75)/1.05);body.style.visibility='';by=-(innerHeight-Y-uh*.62-bh*.2)*(1-f*f);body.style.transform='translateY('+by.toFixed(0)+'px) rotate('+(Math.sin(f*9)*9*(1-f)).toFixed(1)+'deg) scale('+(.55+.45*f).toFixed(2)+')';if(f>=1&&phase<2){phase=2;beam.classList.remove('on');pose(me,'land',3);}}
      }else if(t<5.2){
        if(phase<3){phase=3;pose(me,'wave',2);wait(talk,350);}
        var z=(t-4.35)/.85;at(X-z*z*innerWidth*.55,Y-z*z*(Y+uh+60),-22*z,1-z*.55);uf(6+k%2);
      }else{ufo.remove();beam.remove();return;}
    }
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
function talk(){
  if(!say)return;var L=D.body.classList.contains('home')?LINES.home:LINES.other,p=say.querySelector('p');
  p.innerHTML=L[0];say.classList.add('on');
  wait(function(){p.innerHTML=L[1];if(me)pose(me,'point',5);},3600);
  wait(function(){if(me)pose(me,'idle',3);},7000);
  wait(leave,14000);
}
function clearAll(){later.forEach(clearTimeout);later=[];}
function leave(){if(gone)return;gone=1;clearAll();
  if(stage){var s=stage;if(say)say.classList.remove('on');if(body&&!RM){body.style.transition='transform .35s steps(5)';body.style.transform='translateX(130%) rotate(14deg)';}setTimeout(function(){s.remove();},400);stage=null;}
  showTab();}
function showTab(){
  if(tab){tab.style.display='';return;}
  tab=el('button','','<i class="cl-s"></i><b>Ask Clayton</b>');tab.id='cl-tab';tab.type='button';tab.setAttribute('aria-label','Ask Clayton, the site guide');tab.addEventListener('click',open);D.body.appendChild(tab);actor(tab.firstChild,'peek',4);
}

/* ---------- the chat ---------- */
function build(){
  chat=el('div');chat.id='cl-chat';chat.setAttribute('role','dialog');chat.setAttribute('aria-label','Chat with Clayton');
  chat.innerHTML='<div class="cl-hd"><i class="cl-s"></i><div><strong>Clayton</strong><small>Scripted guide. Mostly clay.</small></div><button type="button" aria-label="Close chat">&times;</button></div>'+
   '<div class="cl-log" role="log" aria-live="polite"></div><div class="cl-q">'+['Find Zach','I need a game','What can you automate?','What does it cost?'].map(function(x){return '<button type="button">'+x+'</button>';}).join('')+'</div>'+
   '<form class="cl-in"><label for="cl-i" class="hp">Message</label><input id="cl-i" type="text" autocomplete="off" maxlength="300" placeholder="Ask me anything"><button type="submit">Send</button></form>';
  D.body.appendChild(chat);log=chat.querySelector('.cl-log');inp=chat.querySelector('input');face=actor(chat.querySelector('.cl-s'),'idle',3);
  chat.querySelector('.cl-hd button').addEventListener('click',close);
  chat.querySelector('form').addEventListener('submit',function(e){e.preventDefault();ask(inp.value);});
  [].forEach.call(chat.querySelectorAll('.cl-q button'),function(b){b.addEventListener('click',function(){ask(b.textContent);});});
  D.addEventListener('keydown',function(e){if(e.key==='Escape'&&chat.classList.contains('open'))close();});
  log.addEventListener('click',function(e){var a=e.target.closest('a');if(a&&a.getAttribute('href').indexOf('/#')===0&&location.pathname==='/'){close();}});
}
function add(t,who){var m=el('div','cl-m'+(who?' u':''));if(who)m.textContent=t;else m.innerHTML=t;log.appendChild(m);log.scrollTop=log.scrollHeight;return m;}
var hush=0;
function speak(html){add(html);pose(face,'talk',2);clearTimeout(hush);hush=setTimeout(function(){pose(face,'idle',3);},Math.min(4200,700+html.length*14));}
function ask(q){q=String(q||'').trim();if(!q)return;add(q,1);inp.value='';var r=reply(q);setTimeout(function(){speak(r);},RM?0:380);}
function open(){
  gone=1;clearAll();if(stage){stage.remove();stage=null;}
  if(!chat)build();chat.classList.add('open');if(tab)tab.style.display='none';
  if(!face.n.isConnected||actors.indexOf(face)<0){actors.push(face);clock();}
  if(!log.childNodes.length)speak('Hi, I&rsquo;m Clayton! I know my way around Zach&rsquo;s games, websites and AI. What are you after?');
  if(W.matchMedia('(hover:hover)').matches)inp.focus();else chat.querySelector('.cl-hd button').focus();
}
function close(){chat.classList.remove('open');store.set('clHush','1');showTab();tab.focus();}
W.CLAYTON={open:open,close:close,ask:ask,reply:reply,land:land};

function boot(){
  D.head.appendChild(el('style','',css));
  if(store.get('clSeen')||store.get('clHush')||location.pathname==='/lets-talk/'){gone=1;showTab();return;}
  var imgs=['clayton','saucer'].map(function(n){var i=new Image();i.src='/images/mars/'+n+'.webp';return i;});
  var home=D.body.classList.contains('home');
  setTimeout(function(){Promise.all(imgs.map(function(i){return i.decode?i.decode().catch(function(){}):0;})).then(land);},home?1500:3500);
}
if(D.readyState==='complete')boot();else W.addEventListener('load',boot);
})();
