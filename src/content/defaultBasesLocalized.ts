import { DEFAULT_BASES_ES } from "./defaultBasesEs";
import type { Locale } from "@/i18n";

type BasesDoc = {
  title: string;
  lead: string;
  map_query: string;
  body: string;
};

/** Traducciones de la versión castellana maestra (DEFAULT_BASES_ES / la editable en admin). */
const CA: BasesDoc = {
  title: "Bases i termes del concurs",
  lead:
    "Normes i consells sobre la participació a AITORTILLA, ús de la plataforma digital AITORTILLA.COM, consum responsable de vi i models diversos de xantatge a l'organització.",
  map_query: DEFAULT_BASES_ES.map_query,
  body: `## 1. Objecte i abast

AITORTILLA és un concurs gastronòmic de pintxos. Té per objecte fomentar la creativitat a la cuina, la trobada entre equips i assistents, la crítica positiva i també destructiva de les arts alienes en l'elaboració dels més bojos pintxos, tapes, racions i antojitos imaginables.

## 2. On i quan

Com a l'edició anterior, el concurs tindrà lloc el proper **28 de març, a les 13:00**, al **carrer Martí 136**, de Barcelona.

{{mapa}}

## 3. Què portar, què fer

Porta el necessari per preparar o presentar el teu pintxo i per gaudir de l'esdeveniment amb seguretat. És a dir: no t'embrantis massa, és una casa i no una cuina professional, comptareu com a molt amb un microones per escalfar el pintxo, però pensa en tot el necessari per muntar-lo i que quedi decent i bo.

Caldrà preparar **25 racions del pintxo**, tapa, ració o com en vulguis dir.

Cada pintxo s'haurà de presentar en directe, micro en mà, i ha de tenir un **títol o nom representatiu**.

Es podrà triar **una cançó** per a la presentació del pintxo; la reproducció durant el concurs quedarà subjecta a l'estat mental i físic del DJ escollit per a aquesta tasca.

El pintxo pot ser salat, dolç, mixt, pot ser líquid, sòlid o fins i tot extrasensorial, però no s'accepten truites a concurs... fora de concurs sí; si voleu portar una truita, encantats: l'organització l'apreciarà.

**Entrar sense vi està prohibit; altres nèctars de déus, amb o sense alcohol, seran sempre benvinguts, però si no hi ha vi no hi ha pintxo…**

## 4. Categories del concurs

Es votaran les categories següents:

- **Millor pintxo:** no cal dir res més….
- **Millor presentació:** fantasia de composicions, formes, posada en escena, el pintxo més instagramable, la perfecció, postureig del bo.
- **Més original:** ostres, no m'ho esperava, què curiós, innovador, un geni…
- **Pintxo basura:** el pitjor, es mereix marxar, a la piscina, què fàstic, pantera rosa…
- **Pintxo il·lusió:** semblava que sí però… és una merda… no pintava malament, al seu cap semblava perfecte… però és una basura… s'ha esforçat, ho ha venut bé, s'ho ha treballat… però no prou…

**Tots els pintxos guanyadors se n'aniran a casa amb un premi acord amb els seus mèrits i avenços… … … …**

## 5. Votació

La votació del públic es fa mitjançant codis d'accés individuals (escanejant un codi QR). Cada codi permet votar segons la configuració establerta (habitualment un pintxo per categoria). Els vots s'han d'emetre de bona fe. L'organitzador es reserva anul·lar vots que detecti com a fraudulents, duplicats o generats de forma automatitzada.

Hi haurà el ja clàssic comitè de recompte de vots, aquesta vegada recolzat per les noves tecnologies, que de forma totalment imparcial i sense ànim de fotre ningú, supervisarà el recompte mentre els assistents es posaran fins.

## 6. Això s'allarga segur

Després del concurs, votacions, discursos, lliurament de premis etc, l'organització, igual que l'any passat, tindrà tot preparat per a un bon tardeo-berenar-sopar, això sí, a les 11 de la nit tothom fora pel bé de la convivència amb els veïns.

Les destinacions posteriors mai no se saben....

## 7. Acceptació i modificacions

Participar a AITORTILLA suposa l'acceptació d'aquestes bases. L'organitzador podrà actualitzar aquest text per necessitats de l'esdeveniment; la versió publicada a la web farà fe. Les qüestions no previstes es resoldran per l'organitzador, la decisió del qual en el desenvolupament del concurs serà inapel·lable en l'àmbit de l'esdeveniment.

**Però és clar que qualsevol regal, afalac material en formes diverses, sobrecet o qualsevol altre art d'afecte capitalista semblant, podrà comportar canvis positius per a tothom; des de l'organització donem suport al suborn en la seva forma més rudimentària i bàsica, per què no? En aquesta vida saber-ho fer bé és un art.**

## 8. Dades personals, imatge i continguts

Les dades personals tractades en el marc del concurs (per exemple, en validar un codi o en pujar fotografies) es gestionaran d'acord amb la normativa vigent en matèria de protecció de dades i la informació facilitada pel responsable del tractament. Les imatges de l'esdeveniment es podran difondre en mitjans o en aquesta web, respectant la legislació aplicable i les indicacions de l'organitzador.

bla, bla bla`,
};

const EN: BasesDoc = {
  title: "Contest rules and terms",
  lead:
    "Rules and tips on participating in AITORTILLA, use of the AITORTILLA.COM digital platform, responsible wine consumption and assorted models of blackmail toward the organization.",
  map_query: DEFAULT_BASES_ES.map_query,
  body: `## 1. Purpose and scope

AITORTILLA is a pintxo gastronomic contest. Its purpose is to foster creativity in the kitchen, bring teams and attendees together, and positive as well as destructive criticism of others' arts in making the wildest pintxos, tapas, portions and imaginable snacks.

## 2. Where and when

As in the previous edition, the contest will take place on **March 28 at 1:00 p.m.**, at **Martí Street 136**, Barcelona.

{{mapa}}

## 3. What to bring, what to do

Bring what you need to prepare or present your pintxo and to enjoy the event safely. In other words: don't get too fancy — it's a home, not a professional kitchen; you'll have at most a microwave to heat the pintxo, but think of everything you need to assemble it so it looks decent and tastes good.

You must prepare **25 portions of the pintxo**, tapa, ración or whatever you call it.

Each pintxo must be presented live, mic in hand, and must have a **representative title or name**.

You may choose **a song** for the pintxo presentation; whether it is played during the contest is subject to the mental and physical state of the DJ chosen for that role.

The pintxo may be savoury, sweet, mixed, liquid, solid or even extrasensorial, but Spanish omelettes (tortillas) are not accepted in the contest... out of competition, yes; if you bring a tortilla anyway, we'll be delighted — the organisers will appreciate it.

**Entering without wine is forbidden; other nectars of the gods, with or without alcohol, are always welcome — but no wine, no pintxo…**

## 4. Contest categories

The following categories will be voted on:

- **Best pintxo:** no need to say more….
- **Best presentation:** wild compositions, shapes, staging, the most Instagrammable pintxo, perfection, the good kind of posing.
- **Most original:** damn, didn't see that coming, how weird, innovative, a genius…
- **Trash pintxo:** the worst, deserves to leave, to the pool, gross, pink panther…
- **Delusion pintxo:** looked like maybe… but it's awful… didn't look that bad, in their head it was perfect… but it's trash… they tried, sold it well, put in the work… but not enough…

**All winning pintxos will go home with a prize fitting their merits and achievements… … … …**

## 5. Voting

Public voting uses individual access codes (by scanning a QR code). Each code allows voting according to the setup (typically one pintxo per category). Votes must be cast in good faith. The organizer reserves the right to cancel votes that appear fraudulent, duplicated or generated automatically.

The classic vote-counting committee will be back, this time backed by new technology — fully impartial, with no intention of messing anyone around — overseeing the count while the crowd get happily tipsy.

## 6. This is definitely going to run long

After the contest, voting, speeches, prize-giving, etc., the organisers will have everything ready for a proper afternoon-snack-dinner hangout, just like last year — but at 11 p.m. everyone must leave, for the neighbours' sake.

What comes next… nobody knows.

## 7. Acceptance and changes

Taking part in AITORTILLA means you accept these rules. The organizer may update this text as needed; the version published on the website shall be authoritative. Matters not covered here will be decided by the organizer, whose decisions on running the contest are final within the scope of the event.

**But of course any gift, material flattery in various forms, little envelope or any other similar capitalist display of affection, may bring positive changes for everyone; from the organisation we endorse bribery in its most rudimentary and basic form — why not? In this life, knowing how to do it well is an art.**

## 8. Personal data, image and content

Personal data processed in the context of the contest (for example when validating a code or uploading photos) will be handled in accordance with applicable data protection law and the information provided by the controller. Event images may be shared in media or on this website, subject to applicable law and the organizer's directions.

blah, blah blah`,
};

const EU: BasesDoc = {
  title: "Lehiaketaren oinarriak eta baldintzak",
  lead:
    "AITORTILLAn parte hartzeari, AITORTILLA.COM plataforma digitalaren erabilerari, ardoaren kontsumo arduratsuari eta antolakuntzaren aurkako xantaia ereduei buruzko arau eta aholkuak.",
  map_query: DEFAULT_BASES_ES.map_query,
  body: `## 1. Xedea eta esparrua

AITORTILLA pintxo gastronomiko lehiaketa bat da. Helburua da sormena sustatzea sukaldean, taldeen eta bertaratutakoen arteko topaketa, eta kanpoko arteetan egiten den kritika positiboa eta suntsitzailea ere, pintxorik eroenak, tapak, racioak eta irudimeneko antojitoak prestatzerakoan.

## 2. Non eta noiz

Aurreko edizioan bezala, lehiaketa **martxoaren 28an, 13:00etan** izango da, **Martí kalea 136**, Bartzelona.

{{mapa}}

## 3. Zer ekarri, zer egin

Ekarri zure pintxoa prestatu edo aurkezteko eta ekitaldiaz segurtasunez gozatzeko behar duzuna. Hau da: ez zaitez gehiegi igo, etxe bat da eta ez sukalde profesionala; mikrouhin bat izango duzue gehienez pintxoa berotzeko, baina pentsatu muntatzeko behar duzun guztian, zintzoa eta goxoa izan dadin.

**Pintxoaren 25 racio** prestatu beharko dira, tapa, racio edo nahi duzun bezala deitu.

Pintxo bakoitza zuzenean aurkeztu beharko da, mikrofonoa eskuan, eta **izenburu edo izen adierazgarri** bat izan beharko du.

Pintxoaren aurkezpenerako **abesti bat** aukera daiteke; lehiaketan jotzea horretarako aukeratutako DJ-aren egoera mental eta fisikoaren mende geratuko da.

Pintxoa gazia, gozoa, mistoa, likidoa, solidoa edo baita extrasentsoriala ere izan daiteke, baina tortillarik ez da onartzen lehiaketan... lehiaketatik kanpo bai; tortilla bat ekarri nahi baduzue, pozik: antolakuntzak baloratuko du.

**Ardorik gabe sartzea debekatuta dago; jainkoen beste nektar batzuk, alkoholarekin edo gabe, beti ongi etorriak izango dira, baina ardorik ez badago ez dago pintxorik…**

## 4. Lehiaketako kategoriak

Kategoria hauek bozkatuko dira:

- **Pintxo onena:** ez dago gehiago esan beharrik….
- **Aurkezpen onena:** konposizioen fantasia, formak, eszenaratzea, Instagramerako pintxorik onena, perfekzioa, postureo ona.
- **Originalena:** ostia, ez nuen espero, zein bitxia, berritzailea, jenio bat…
- **Pintxo zaborra:** okerrena, joan behar du, igerilekura, zer nazka, pantera arrosa…
- **Pintxo ilusioa:** bai zirudien baina… kaka bat da… ez zirudien txarra, bere buruan perfektua zirudien… baina zaborra da… ahalegindu da, ondo saldu du, lan egin du… baina ez nahikoa…

**Pintxo irabazle guztiak etxera joango dira beren merezimenduei eta lorpenei dagokien sariarekin… … … …**

## 5. Bozketa

Publikoaren bozketa sarbide-kode indibidualen bidez egiten da (QR kode bat eskaneatuz). Kode bakoitzak ezarritako konfigurazioaren arabera bozkatzea ahalbidetzen du (normalean pintxo bat kategoriako). Botoak fede onez eman behar dira. Antolatzaileak boto iruzurtiak, bikoiztuak edo automatikoki sortuak deuseztatzeko eskubidea gordetzen du.

Botoen zenbaketa batzorde klasikoa egongo da, oraingoan teknologia berriek lagunduta, erabat inpartzialki eta inori joder gurarik gabe, zenbaketa gainbegiratuko duena bertaratuak fino jartzen diren bitartean.

## 6. Hau luzatu egingo da ziur

Lehiaketaren, bozketen, diskurtsoen, sarien banaketaren eta abarren ondoren, antolakuntzak, iaz bezala, dena prest izango du arratsaldeko merienda-afari on baterako; baina gaueko 11etan denak kanpora, bizilagunekin elkarbizitzaren mesedetan.

Geroko helmugak inoiz ez dira jakiten....

## 7. Onarpena eta aldaketak

AITORTILLAn parte hartzeak oinarri hauek onartzea dakar. Antolatzaileak testu hau eguneratu ahal izango du ekitaldiaren beharretarako; webgunean argitaratutako bertsioak balio izango du. Aurrikusi gabeko gaiak antolatzaileak ebatziko ditu, eta haren erabakia lehiaketaren garapenean ezingo da errekurritu ekitaldiaren esparruan.

**Baina argi dago edozein opari, lausengu material forma ugaritan, gutuntxo edo antzeko kapitalista afektu-artek aldaketa positiboak ekar ditzakeela denontzat; antolakuntzatik eroskeria bere forma oinarrizkoenean babesten dugu, zergatik ez? Bizitza honetan ondo egiten jakitea arte bat da.**

## 8. Datu pertsonalak, irudia eta edukiak

Lehiaketaren esparruan tratatutako datu pertsonalak (adibidez, kode bat balioztatzean edo argazkiak igotzean) datuen babesari buruzko indarreko araudiaren eta tratamenduaren arduradunak emandako informazioaren arabera kudeatuko dira. Ekitaldiko irudiak hedabideetan edo webgune honetan zabal daitezke, indarreko legeria eta antolatzailearen jarraibideak errespetatuz.

bla, bla bla`,
};

const IT: BasesDoc = {
  title: "Regolamento e termini del concorso",
  lead:
    "Norme e consigli sulla partecipazione ad AITORTILLA, uso della piattaforma digitale AITORTILLA.COM, consumo responsabile di vino e vari modelli di ricatto all’organizzazione.",
  map_query: DEFAULT_BASES_ES.map_query,
  body: `## 1. Oggetto e ambito

AITORTILLA è un concorso gastronomico di pintxos. Ha lo scopo di promuovere la creatività in cucina, l’incontro tra squadre e partecipanti, la critica positiva e anche distruttiva delle arti altrui nella preparazione dei più folli pintxos, tapas, porzioni e stuzzichini immaginabili.

## 2. Dove e quando

Come nell’edizione precedente, il concorso avrà luogo il **28 marzo alle 13:00**, in **calle Martí 136**, a Barcellona.

{{mapa}}

## 3. Cosa portare, cosa fare

Porta ciò che ti serve per preparare o presentare il tuo pintxo e per goderti l’evento in sicurezza. Insomma: non esagerare, è una casa e non una cucina professionale; avrete al massimo un microonde per scaldarlo, ma pensa a tutto il necessario per montarlo in modo decente e buono.

Andranno preparate **25 porzioni del pintxo**, tapa, ración o come preferisci chiamarlo.

Ogni pintxo andrà presentato dal vivo, microfono in mano, e dovrà avere un **titolo o nome rappresentativo**.

Si potrà scegliere **una canzone** per la presentazione del pintxo; la sua riproduzione durante il concorso dipenderà dallo stato mentale e fisico del DJ scelto per quel ruolo.

Il pintxo può essere salato, dolce, misto, liquido, solido o addirittura extrasensoriale, ma le tortillas spagnole non sono ammesse in gara... fuori gara sì; se volete portare una tortilla, felici: l’organizzazione la saprà apprezzare.

**Entrare senza vino è proibito; altri nettari degli dei, con o senza alcol, sono sempre i benvenuti — ma senza vino non c’è pintxo…**

## 4. Categorie del concorso

Si voteranno le seguenti categorie:

- **Miglior pintxo:** non serve dire altro….
- **Miglior presentazione:** fantasia di composizioni, forme, messa in scena, il pintxo più instagrammabile, la perfezione, postureo di qualità.
- **Più originale:** cavolo, non me l’aspettavo, che curioso, innovativo, un genio…
- **Pintxo spazzatura:** il peggio, merita di andarsene, in piscina, che schifo, pantera rosa…
- **Pintxo illusione:** sembrava di sì ma… è una merda… non sembrava niente male, nella sua testa era perfetto… ma è spazzatura… ci ha messo impegno, l’ha venduto bene, ci ha lavorato… ma non abbastanza…

**Tutti i pintxos vincitori torneranno a casa con un premio all’altezza dei loro meriti e risultati… … … …**

## 5. Votazione

La votazione del pubblico avviene tramite codici di accesso individuali (scansionando un QR). Ogni codice permette di votare secondo la configurazione (di solito un pintxo per categoria). I voti devono essere espressi in buona fede. L’organizzatore si riserva di annullare voti fraudolenti, duplicati o generati automaticamente.

Ci sarà il già classico comitato di scrutinio, questa volta supportato dalle nuove tecnologie, che in modo totalmente imparziale e senza voglia di fregare nessuno supervisionerà il conteggio mentre i presenti si faranno belli.

## 6. Questo si allunga di sicuro

Dopo il concorso, le votazioni, i discorsi, la consegna dei premi ecc., l’organizzazione, come l’anno scorso, avrà tutto pronto per un bel merenda-cena-tardeo; però alle 23 tutti fuori, per il bene della convivenza con i vicini.

Le destinazioni successive non si sanno mai....

## 7. Accettazione e modifiche

Partecipare ad AITORTILLA implica l’accettazione di questo regolamento. L’organizzatore potrà aggiornare il testo per esigenze dell’evento; farà fede la versione pubblicata sul sito. Le questioni non previste saranno risolte dall’organizzatore, la cui decisione nello svolgimento del concorso sarà inappellabile nell’ambito dell’evento.

**Ma chiaramente qualsiasi regalo, lusinga materiale in varie forme, bustina o altro arte di affetto capitalista simile, potrà comportare cambiamenti positivi per tutti; dall’organizzazione sosteniamo la corruzione nella sua forma più rudimentale e basica — perché no? In questa vita saperlo fare bene è un’arte.**

## 8. Dati personali, immagine e contenuti

I dati personali trattati nell’ambito del concorso (ad esempio validando un codice o caricando foto) saranno gestiti secondo la normativa vigente sulla protezione dei dati e le informazioni fornite dal titolare del trattamento. Le immagini dell’evento potranno essere diffuse sui media o su questo sito, nel rispetto della legge e delle indicazioni dell’organizzatore.

bla, bla bla`,
};

export const DEFAULT_BASES_BY_LOCALE: Record<Locale, BasesDoc> = {
  es: { ...DEFAULT_BASES_ES },
  ca: CA,
  en: EN,
  eu: EU,
  it: IT,
};

export function getDefaultBasesForLocale(locale: string): BasesDoc {
  return DEFAULT_BASES_BY_LOCALE[(locale as Locale) in DEFAULT_BASES_BY_LOCALE ? (locale as Locale) : "es"];
}
