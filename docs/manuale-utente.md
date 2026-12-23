---
title: Manuale utente – Vista semplice
description: Guida per gli utenti che usano la vista semplice dell'app
---

# Manuale utente – Vista semplice

## Legenda dei pulsanti

Le icone sono indicate con il nome della libreria Lucide (tranne `Galaxy`, disegnata per l'app), i colori sono quelli dei pulsanti nell'app. I pulsanti portano da una sezione all'altra o aprono un dettaglio.

| Pulsante | Icona |
|---|---|
| Vai alla [stazione](#stazioni) | `Orbit` |
| Vai alle [missioni](#missioni) collegate | `Crosshair` |
| Crea missione dalla stazione | `CirclePlus` |
| Mostra la stazione sulla [mappa](#mappa) | `Galaxy` |
| Vai al [pianeta](#dettaglio-pianeta) (dalle richieste d'aiuto) | `Eclipse` |
| Note della missione o della stazione | `FileText` |
| Note del pianeta | `Info` |
| Richiedi intervento Ranger | `Compass` |
| Richiedi intervento Esploratori | `Search` |
| Richiedi intervento Costruttori | `Hammer` |
| Richiedi [aiuto](#richieste-daiuto) per il pianeta | `Siren` |
| Apri la [farm](#farm) del pianeta | `Factory` |
| Vai al [pet](#pet) | `PawPrint` |
| Duplica un [evento](#eventi) | `Copy` |

Note e richieste d'aiuto **non** hanno lo stesso colore: le note sono arancioni, la richiesta d'aiuto è gialla.

Colori delle specializzazioni:

| Specializzazione | Icona |
|---|---|
| [Ranger](#ranger) | `Compass` |
| [Esploratore](#esploratore-e-costruttore) | `Search` |
| [Costruttore](#esploratore-e-costruttore) | `Hammer` |

<a id="1-concetti-generali"></a>

## 1. Concetti generali

**Vista semplice e ruoli.** In vista semplice tutti hanno gli stessi permessi, anche moderatori e admin, che vengono trattati come utenti normali. Quello che cambia è la **specializzazione** scelta nel profilo: Ranger, Costruttore o Esploratore. Per questo il manuale è organizzato per specializzazione, non per ruolo.

**Pagine non disponibili in vista semplice.** Utenti e Giocatori offline sono nascosti, come le impostazioni dell'alleanza, l'export Excel e la gestione completa delle missioni (crearle, modificarle del tutto o assegnarle ad altri). Stazioni, Missioni e Pianeti restano visibili con i permessi da utente. Moderatori e admin le vedono passando a "vista admin" con il toggle nell'header o con la casella "Vista semplice" nel profilo.

**Primo accesso.**
1. Accedi con Google.
2. L'account parte come **in attesa di approvazione**. Finché un moderatore o un admin non lo approva puoi solo completare il profilo ed uscire.
3. Quando l'account viene approvato, se l'alleanza ha attivato l'avviso ricevi un'**email** all'indirizzo Google con cui hai fatto l'accesso (solo per l'approvazione, non per altri cambi di stato). Puoi anche semplicemente riaccedere.
4. Se l'accesso viene congelato, compare un messaggio con l'invito a contattare i moderatori. Il congelamento è reversibile: i dati dell'utente (stazioni, missioni, farm, pet) restano, ma finché è congelato stazioni e missioni risultano orfane e l'utente non compare in classifica. Scongelandolo, l'utente torna approvato e ritrova subito stazioni e missioni.

**Profilo.** Si apre dall'header ed è modificabile solo dal proprietario. Contiene:
- nome in gioco;
- codice amico NMS, 13 caratteri alfanumerici (i trattini sono ignorati);
- nelle schede NMS, il codice amico è visibile a tutti i membri approvati, anche in vista semplice, nel formato `XXXX-XXXX-XXXXX`;
- una o più piattaforme: PC, SteamOS, PlayStation, Xbox, Nintendo Switch, Mac;
- specializzazione: Costruttore, Ranger o Esploratore;
- contatti Telegram e Discord, opzionali;
- l'opzione **Mostra le animazioni**, che puoi deselezionare per disattivare le animazioni di pulsazione nell'app.

Senza profilo completo non puoi prendere missioni né ricevere assegnazioni. Un banner ti avvisa.

**Navigazione.** Dalla sidebar vedi Stazioni, Missioni, Pianeti, Mappa, Farm, Pet, Eventi, Classifica, Servizio taxi, Messaggi, Richieste d'aiuto e Guida. Accanto ad alcune voci un contatore mostra, per esempio, i messaggi non letti e le richieste in corso. Sono presenti anche i link alla community (Discord/Telegram). Nell'header trovi lingua, profilo, vista (solo per moderatori/admin) ed esci.

## 2. Come funziona una missione

Una missione riguarda un pianeta/sistema, identificato da un indirizzo portale (12 glifi esadecimali) più la galassia (0-255). Stati: **In attesa → In corso → Completata**.

Ogni specializzazione ha le sue voci di avanzamento da spuntare:
- **Ranger:** Stazione riscattata, Sistema scansionato, Sistema rinominato, Dati sistema caricati.
- **Esploratore:** Sistema scansionato, Sistema esplorato, Dati caricati.
- **Costruttore:** Edifici costruiti, Basi caricate.

Per il Ranger, "Sistema scansionato" richiede la sala scanner dell'ammiraglia; per l'Esploratore si può anche atterrare su ogni pianeta del sistema.

Passa il puntatore su un task, oppure selezionalo con la tastiera, per aprire il tooltip. Nei riepiloghi compatti di sola lettura viene mostrato il nome del task e i quadratini dei task coperti da un'altra specializzazione sono nascosti. Quando il nome è già visibile accanto alla casella modificabile, il tooltip descrive cosa prevede; per la stazione riscattata e il sistema rinominato mostra anche il nome dell'alleanza configurato. Nelle caselle modificabili, i task presi in carico restano visibili e indicano chi li ha svolti.

Se l'Esploratore ha già spuntato "Sistema scansionato", le voci Ranger "Sistema scansionato" e "Dati sistema caricati" compaiono spuntate, non modificabili e con il simbolo dell'Esploratore, e non contano nell'avanzamento del Ranger.

Se invece il Ranger o lo scopritore ha già scansionato il sistema, "Sistema scansionato" dell'Esploratore appare spuntato e non modificabile, con la bussola del Ranger e il tooltip "Preso in carico dal Ranger/scopritore". Il task è escluso dall'avanzamento dell'Esploratore; "Dati caricati" rimane invariato.

Le voci Ranger sono condivise tra lo scopritore della stazione e il Ranger con una missione assegnata sul sistema: chi spunta per primo una voce ne prende il merito in classifica. L'altro la vede spuntata e non modificabile, con l'icona della stazione (scopritore) o la bussola (Ranger) e il tooltip "Preso in carico dallo scopritore" o "Preso in carico dal Ranger". Solo chi l'ha spuntata può toglierla. Moderatori e amministratori, fuori dalla vista semplice, possono sempre modificarla.

Le voci spuntate fanno salire la percentuale fino a un massimo dell'80%. Il 100% si raggiunge con "Completa missione", attivo solo quando le tue voci sono tutte spuntate.

Nelle pagine di dettaglio, il collegamento di ritorno riporta alla pagina da cui hai aperto la scheda, mantenendo l'eventuale ricerca nell'indirizzo. Nei passaggi tra schede trovi «Torna alla scheda missione» o «Torna alla scheda stazione»; per gli elenchi resta «Torna alle missioni» o «Torna alle stazioni». Aprendo un indirizzo direttamente, senza una pagina di provenienza, il ritorno porta alla sezione corrispondente.

## 3. Ruolo per ruolo

<a id="ranger"></a>

### Ranger (verde)
Scopre i sistemi e registra le **stazioni**.

**Stazioni**
- Vede tutte le stazioni dell'alleanza e può filtrare per "Tutte", "Mie stazioni", "In attesa", "In missione", "Le mie missioni" (solo se hai missioni assegnate su quella stazione) e "Missione completata", oltre a cercare per portale, proprietario, galassia o note.
- Registra una nuova stazione con "Aggiungi stazione": indirizzo portale, galassia, nome (max 80 caratteri) e note (max 1000). Può registrare solo per sé.
- Sulle **proprie** stazioni può:
  - spuntare le voci Ranger (Stazione riscattata, Sistema scansionato, Sistema rinominato, Dati sistema caricati);
  - modificare nome e note;
  - eliminare la stazione, solo se non ha missioni collegate;
  - creare una missione per Esploratori/Costruttori (icona "+"), se non sono già coperti.
- Può aprire il dettaglio del pianeta e leggere le note.

**Missioni.** Vede quelle destinate a "Tutti" o ai Ranger. Può prendere o iniziare una missione assegnata a sé e spuntare le proprie voci.

<a id="esploratore-e-costruttore"></a>

### Esploratore (blu) e Costruttore (arancione)
Hanno lo stesso funzionamento, ciascuno con le proprie voci.

**Stazioni**
- Vedono tutte le stazioni ma non possono registrarne né modificarne di altrui.
- Possono creare una missione **per la propria specializzazione** da una stazione (icona "+"). Viene assegnata automaticamente a loro e, appena creata, si apre il **dettaglio della nuova missione** con la notifica **Missione creata**. Il sistema impedisce di crearla se quella specializzazione è già coperta, o se c'è già un altro pianeta dello stesso sistema.
- Se una missione esiste già, l'icona con il mirino apre il dettaglio della missione per la tua specializzazione: trovi prima tutte le missioni associate, poi la stazione e i pianeti del sistema, senza duplicare la missione in un blocco separato. Se è già in carico a un altro membro compare l'etichetta "missione associata".

**Missioni**
- Vedono le missioni per "Tutti", per la propria specializzazione, o "Esploratore + Costruttore" se sono Esploratori o Costruttori. Se una missione ha un assegnatario, la vede solo lui.
- Cliccano "Prendi" su una missione libera (diventa subito "In corso").
- Se la missione è assegnata ma "In attesa", cliccano "Inizia".
- Spuntano le proprie voci, poi cliccano "Completa". Una missione completata si può riaprire.
- Aprono dalla scheda le note del pianeta (se presenti) e il dettaglio.

## 4. Pagina per pagina

Missioni e Stazioni mostrano fino a 50 elementi per pagina; Pianeti mostra fino a 20 sistemi per pagina, senza dividere i pianeti di un sistema tra pagine diverse. Quando ci sono più pagine, usa **Pagina precedente** e **Pagina successiva**. Ricerca e filtri si applicano all'intero elenco e riportano alla prima pagina.

<a id="stazioni"></a>

### `Orbit` Stazioni
Descritta sopra per ogni specializzazione. Il nome della pagina è "Le mie stazioni" per i Ranger.

Nell'intestazione del sistema (Pianeti), accanto al pulsante della stazione, l'icona **Mostra sulla mappa** apre la mappa sulla galassia del sistema con il marker giallo e pulsante (resta anche nel dettaglio stazione, dove il pulsante della stazione non compare). Nell'intestazione del sistema (Pianeti) e sulla scheda stazione, passando il mouse (o selezionando con la tastiera) l'icona della **razza**, le stelle dell'**economia** e i pallini del **conflitto** compare un suggerimento con il valore esatto (per esempio «Livello economia: 2/3»).

Sotto il nome della stazione, la scheda indica quanti **pianeti** e quante **lune** ha il sistema (le lune compaiono solo se ce ne sono) e il colore della stella; il conteggio è calcolato dall'indirizzo portale.

Se il sistema della stazione ospita un **buco nero**, un'**Interfaccia Atlas** o è un sistema viola ridotto a un **gigante gassoso** (un solo pianeta con cinque lune), sulla scheda compare un'etichetta apposita (viola per il buco nero, rossa con il logo di No Man's Sky per l'Atlas, ambra con un pianeta ad anello per il gigante gassoso). La stessa etichetta appare accanto al nome nell'intestazione del sistema nella pagina Pianeti. Il dato è calcolato dall'indirizzo portale, quindi è sempre disponibile e non dipende da Almanac.

Le card stazione dello stesso sistema e della stessa galassia dell'hub configurato dall'amministratore mostrano il ribbon rosso **Hub alleanza** in alto a sinistra, al posto di **New**. Il confronto ignora il primo glifo del portale, che identifica il pianeta.

Quando un membro viene eliminato, o non è più approvato, le sue stazioni restano nell'archivio ma diventano **orfane**: solo moderatori e admin (fuori dalla vista semplice) le vedono, in **Tutte** e nel tab **Orfane** (compare solo se ce ne sono), con il proprietario indicato come **Ex membro** e senza profilo da aprire. Sulla scheda restano soltanto le note e i pulsanti **Modifica** ed **Elimina** (niente titolo cliccabile, spunte, creazione di missioni o mappa): possono modificarla per assegnarla a un altro membro approvato, o eliminarla se non ha missioni collegate. Solo gli admin (fuori dalla vista semplice) possono modificare di una stazione orfana anche galassia e indirizzo del portale, anche se ha missioni: le missioni collegate si spostano con la stazione. Per gli altri membri non esistono finché il proprietario non viene approvato di nuovo.

Un codice portale che inizia con `0` indica il primo pianeta: immagini e caratteristiche Almanac sono quelle del pianeta 1 dello stesso sistema e della stessa galassia; il codice registrato resta invariato. L'elenco riutilizza i dati già archiviati, senza richiedere nuovamente quelli completi. Quando Almanac impone una pausa per il limite di richieste, i dati già disponibili restano utilizzabili e quelli mancanti possono essere temporaneamente non disponibili.

Il **titolo** della scheda stazione (nome, galassia e dati del sistema) apre una pagina dedicata con i blocchi **Stazione**, **Missioni associate**, **Sistema e pianeti**, **Farm collegate** e **Pet collegati** (questi ultimi solo se nel sistema ci sono farm o pet). Il blocco **Missioni associate** appare solo se ci sono missioni e le mostra direttamente, senza tab, ricerca o paginazione. Solo in questo dettaglio sono visibili tutte le missioni dello stesso sistema e della stessa galassia, anche di altre specializzazioni o assegnate ad altri. **Inizia** e **Completa** sono disponibili solo sulle missioni assegnate a te; **Prendi in carico** compare sulle missioni libere per la tua specializzazione o per tutti. Le missioni di altre specializzazioni o assegnate ad altri non mostrano azioni operative. Le azioni di gestione di moderatori e admin restano invariate. Nella pagina **Missioni** restano i consueti filtri di visibilità e la possibilità di prendere in carico le missioni compatibili. **Torna alle stazioni** riapre l'elenco principale.

Il collegamento usa proprietario, portale e galassia: se questi cambiano, cambia anche il link. Dopo una modifica vieni indirizzato al dettaglio aggiornato; dopo l'eliminazione torni all'elenco.
I collegamenti a una stazione specifica da Pianeti, Missioni, Farm, Pet, Mappa, Messaggi e Servizio taxi aprono direttamente questo dettaglio, nella galassia corretta. Se la stazione non è più disponibile, nei messaggi e nelle richieste taxi non viene mostrato un link non valido. I collegamenti alle stazioni di un membro continuano invece ad aprire l'elenco filtrato.
Il link di ritorno indica la pagina di provenienza: **Torna ai pianeti**, **Torna alle missioni**, **Torna alle farm**, **Torna ai pet**, **Torna alla mappa**, **Torna ai messaggi** o **Torna al servizio taxi**. Se apri il dettaglio direttamente o dall'elenco stazioni, trovi **Torna alle stazioni**. La provenienza resta nel collegamento anche dopo una modifica delle coordinate o del proprietario.

Nel blocco **Sistema e pianeti** del dettaglio non viene mostrato il collegamento alla stazione, perché sei già nella sua pagina.
Se il sistema ha richieste d'aiuto, il dettaglio mostra anche **Richieste d'aiuto** come ultimo blocco, dopo **Sistema e pianeti** e gli eventuali **Farm collegate** e **Pet collegati**. Sono incluse le richieste per qualsiasi pianeta dello stesso sistema e della stessa galassia, con le risposte e le consuete azioni consentite. Il blocco non appare se non ci sono richieste associate.
La scheda stazione nel dettaglio occupa tutta la larghezza del blocco.
Il titolo è un normale link, quindi si può aprire anche in una nuova scheda. Nella pagina di dettaglio il titolo non è un link: apre invece il dettaglio del pianeta; il modale del pianeta resta raggiungibile anche dalle schede del blocco **Sistema e pianeti**.
Nel dettaglio è nascosta anche l'azione **Apri missioni associate**, perché le missioni sono già elencate sotto la stazione. Il pulsante **+** per creare una missione resta disponibile quando consentito dal ruolo e dalla specializzazione.
L'azione di eliminazione, quando consentita, è sempre l'ultima, dopo modifica ed eventuali note.

<a id="missioni"></a>

### `Crosshair` Missioni
- Filtri per stato: Tutte, In corso, In attesa, Completate (assegnate o libere).
- Ordine: le missioni con priorità **Urgente** compaiono per prime, poi quelle con priorità **Alta**, poi le altre; a parità di priorità la più recente viene prima. Nella scheda **Tutte** della vista semplice le missioni restano raggruppate per stato (in corso, in attesa assegnate, in attesa libere, completate) e la priorità ordina le missioni dentro ogni gruppo. Le missioni completate non vengono più anticipate per la loro priorità.
- Ogni scheda mostra pianeta e galassia (fuori da Euclide in rosso, con tra parentesi il numero, per esempio «Calypso (galassia 3)», contando Euclide come 1; vale anche per le schede stazione), specializzazione richiesta, scopritore, assegnatario, priorità e avanzamento.
- Il nastro in alto a sinistra delle missioni libere indica **Disponibile**; se la missione è urgente diventa rosso con la scritta **Urgente**, se ha priorità alta diventa giallo con la scritta **Prioritaria**. In questi due casi anche il bordo della scheda pulsa nello stesso colore (se disattivi **Mostra le animazioni** nel profilo il bordo resta colorato ma non pulsa). Le missioni completate mostrano **Completata**.
- Il titolo apre il **dettaglio missione**; subito sotto compare il codice alfanumerico del portale (anche sulle schede stazione, sotto il titolo).
- Il nome di scopritore e assegnatario apre il profilo del membro, da cui si può scrivere un messaggio.
- Sulle missioni assegnate a te, anche completate, il pulsante con la matita permette di modificare **nome**, **obiettivo**, **nome del sistema** e **note**. Indirizzo, tipo, assegnatario, priorità e stato non si cambiano da lì.
- Nelle missioni non assegnate a te, se ci sono delle note, il pulsante **note** le mostra in sola lettura. In quelle assegnate a te c'è solo la matita, da cui leggi e modifichi le note.
- Chi ha completato una missione può riaprirla.
- Le missioni il cui assegnatario o il proprietario della stazione è stato eliminato, o non è più approvato, sono **orfane**: solo moderatori e admin (fuori dalla vista semplice) le vedono, nell'elenco e nel tab **Orfane** (compare solo se ce ne sono). Per gli altri membri sono nascoste anche nei dettagli di stazione e missione, nei Pianeti e nelle schede della Classifica; la stazione continua però a risultare coperta per le specializzazioni di quelle missioni. **Eccezione:** chi ha la missione assegnata la vede comunque, con il contrassegno **Orfana** (il tooltip spiega il motivo), e può aprirne il dettaglio e proseguire il lavoro; la stazione orfana resta invece nascosta, quindi il dettaglio mostra la missione senza il blocco stazione. Il nome di chi non è più approvato (eliminato, congelato o in attesa) appare come **Ex membro**, anche come scopritore o assegnatario, senza profilo da aprire. Se la missione orfana non è ancora iniziata, i pulsanti Inizia, Prendi in carico e Richiedi sono disattivati; a chi ce l'ha assegnata compare invece un pulsante rosso che pulsa, **Lascia missione** (chiede conferma): la missione torna libera e sparisce dalla sua vista.

<a id="dettaglio-pianeta"></a>

### `Eclipse` Dettaglio pianeta
Mostra i dati del pianeta e, tramite l'icona sirena, permette di inviare una **richiesta d'aiuto** (vedi [Richieste d'aiuto](#richieste-daiuto)).
Sulle card della pagina **Pianeti** compare in alto a destra la casella **Visitato** (etichetta con la spunta a destra) per i pianeti dei sistemi in cui hai una **missione assegnata** (se sei Esploratore o Costruttore) oppure di cui sei lo **scopritore della stazione** (qualunque specializzazione). La spunta è personale: la vedi solo tu. Il filtro **Visitati da me** mostra solo i pianeti che hai già visitato oppure quelli **da visitare** (spuntabili ma non ancora visitati); compare solo se hai almeno un pianeta spuntabile. Se in seguito perdi il diritto a un pianeta (per esempio la missione viene riassegnata), quel pianeta esce dai due filtri e perde la casella, ma la tua spunta resta salvata e continua a contare in classifica. Sugli stessi pianeti, in basso a destra dopo le icone, compare il pulsante con la **sirena** (bordo grigio, rosso al passaggio del mouse): apre la scheda del pianeta con il modulo di **richiesta d'aiuto** già pronto per quel pianeta. Se sul pianeta è registrata una **farm**, prima della sirena compare il pulsante con l'icona `Factory` verde (bordo grigio, verde al passaggio del mouse) che apre il dettaglio della farm; se le farm sono più di una apre la più recente. La quantità d'acqua è indicata da **una goccia** in basso a destra, a destra degli indicatori della dimensione: vuota se il pianeta è asciutto, piena per un terzo con acqua bassa, per due terzi con l'oceano e completamente piena con l'acqua profonda.

La dimensione di un pianeta è indicata da quattro cerchi: quello pieno segnala se è **Piccolo**, **Medio**, **Grande** o **Enorme**. Per una **Luna** compare invece il simbolo della luna.

Il filtro **Ricchezza** della pagina **Pianeti** raggruppa i sistemi per la descrizione economica fornita da Almanac (per esempio Indigente, Promettente, Benestante), che affina le stelle dell'economia. I valori Almanac dell'economia e della ricchezza sono tradotti in italiano.

Il filtro **Sistema speciale** della pagina **Pianeti** mostra solo i sistemi con un buco nero, un'Interfaccia Atlas o un gigante gassoso (le voci disponibili dipendono dai sistemi presenti).

Sulle card dei pianeti il simbolo **Paradiso** (palma verde) e il simbolo **Dissonante** (onda viola) compaiono tra gli indicatori in basso a destra, insieme a dimensione e acqua: appaiono quando indicati dai dati Almanac, senza sostituire le descrizioni delle condizioni del pianeta.

Nella pagina **Pianeti**, le card mostrano anche le icone di flora, fauna e minerali con i conteggi disponibili in Almanac. Gli stessi contatori compaiono nel dettaglio pianeta, prima del codice portale, e si aggiornano selezionando un altro pianeta. I valori mancanti non vengono mostrati; un conteggio pari a zero resta visibile.

### Dettaglio missione

Sotto i glifi la card missione, in tutte le viste, mostra gli stessi dati di sistema della stazione (stella, economia con le stelle, conflitto con i pallini, razza con la sua icona); se Almanac non ha dati, la vista estesa mostra la descrizione testuale del sistema. Il **titolo** della card missione apre una pagina dedicata; nella pagina di dettaglio della missione il titolo apre invece il dettaglio del pianeta/sistema.
La pagina mostra prima la missione selezionata a tutta larghezza, poi gli stessi blocchi del dettaglio stazione: **Stazione**, **Missioni associate**, **Sistema e pianeti** ed eventuali **Richieste d'aiuto**.
La missione selezionata resta anche nell'elenco delle associate: azioni e avanzamento si aggiornano in entrambe le copie.
Valgono gli stessi permessi del dettaglio stazione: puoi prendere in carico missioni libere compatibili con la tua specializzazione e gestire le tue missioni; le altre restano consultabili.
Se la stazione collegata non è più disponibile, compare un avviso e la pagina resta accessibile secondo i normali permessi di visibilità delle missioni, senza rendere visibili missioni altrui normalmente nascoste.
Il link di ritorno indica la sezione di provenienza; eliminando la missione selezionata si torna a **Missioni**.

<a id="mappa"></a>

### `Galaxy` Mappa
L'icona della sezione (una spirale con due bracci) è disegnata per l'app e non fa parte di Lucide; il suo colore è l'indaco.
Dalla scheda stazione l'icona **Mostra sulla mappa** apre la mappa sulla galassia della stazione, con il suo marker **giallo e pulsante** (indirizzo `/map?galaxy=<numero>&portal=<codice>`; con parametri non validi o senza stazioni in quella galassia si apre la mappa normale). Su desktop la mappa occupa la stessa colonna delle schede stazione, con legenda e note a destra. Mostra dall'alto una galassia (la select **Galassia** elenca quelle in cui ci sono stazioni; di default **Euclide**) con un marker per ogni regione che contiene almeno una stazione, posizionato in base alle coordinate del portale (**rosso** il hub dell'alleanza, **verde** le stazioni per cui c'è già una missione libera per la tua specializzazione o ne puoi ancora creare una, **arancione** le tue stazioni quando non c'è nulla da fare, **blu** le altre, come indica la legenda; il marker indicato da un link è **giallo e pulsante**; il centro galattico è in giallo, i cerchi tratteggiati sono guide di distanza). Si sposta trascinando, si ingrandisce con la rotellina o con i pulsanti **+**/**−**, e il pulsante con il mirino mostra di nuovo tutta la galassia. Selezionando un marker (anche da tastiera) si apre una finestrella con il nome della stazione e il link alla sua scheda (si chiude con la X, con Esc o cliccando fuori): dal dettaglio, **Torna alla mappa** riporta qui. Un numero sul marker indica più stazioni nella stessa regione. Valgono le stesse regole di visibilità dell'elenco Stazioni; le stazioni senza un indirizzo valido non compaiono e vengono solo contate.

<a id="farm"></a>

### `Factory` Farm
Raccoglie i pianeti dove gli alleati coltivano o raccolgono risorse. Tutti i membri approvati vedono tutte le farm; la scheda **Le mie farm** mostra solo le tue e la ricerca filtra per nome, sistema, pianeta, portale, proprietario, galassia o risorsa. Il pulsante **Filtri** accanto alla ricerca apre due menu, **Piante** e **Materiali**, con le sole risorse presenti nelle farm registrate; i filtri attivi compaiono come etichette rimovibili, con un pulsante per azzerarli tutti. Moderatori e admin vedono nella barra laterale il numero totale di farm.
Con **Aggiungi farm** si apre una finestra simile a quella delle stazioni: nome della farm, galassia e i 12 glifi del portale. Il **nome del sistema**, facoltativo e modificabile, usa il nome della stazione visibile già registrata nello stesso sistema e galassia; altrimenti viene generato localmente dai glifi. Il **nome del pianeta** viene compilato dai dati Almanac già salvati ma resta modificabile. Una nuova richiesta ad Almanac può partire solo durante l'inserimento e solo se quel pianeta, nella stessa galassia, non è già nei dati Almanac archiviati. Un dato mancante non impedisce il salvataggio: puoi scrivere il nome a mano. La modifica di una farm usa soltanto l'archivio. Va scelta almeno una risorsa tra **Materiali** e **Piante** (la casella di ricerca filtra l'elenco). Per le piante, il modulo e la scheda mostrano il prodotto; puoi cercare sia la pianta sia il prodotto, usando il nome inglese oppure la traduzione disponibile. Nei filtri delle farm e dei pianeti, se i nomi sono diversi, il prodotto compare tra parentesi dopo il nome della pianta. **Coordinate** e **Note farm** sono facoltative.
Nella form sono proposte solo piante coltivabili in una base o su un mercantile e materiali ottenibili con estrattori minerari o di gas.
Le farm che aggiungi sono tue; moderatori e admin possono scegliere un altro proprietario oppure **Non assegnato** (di default sé stessi). Solo il proprietario, i moderatori e gli admin vedono i pulsanti per modificare o eliminare una farm; quelle senza proprietario sono gestibili solo da moderatori e admin. In vista semplice valgono i permessi da utente.
Quando nel sistema e nella galassia della farm è registrata una stazione visibile, il pulsante blu con l'icona `Orbit` apre la sua scheda; da lì **Torna alle farm** riporta alla lista.
Il nome della farm apre la sua pagina di dettaglio: prima la card farm a tutta larghezza, poi il pianeta della farm, la stazione collegata, le missioni associate, il sistema con i pianeti e le eventuali richieste d'aiuto. Le azioni mantengono gli stessi permessi delle rispettive sezioni. Se non esiste una stazione accessibile nello stesso sistema e galassia, il dettaglio mostra la card farm e, solo se esistono dati Almanac salvati per quel pianeta, la sua scheda; gli altri blocchi non vengono mostrati. Il dettaglio, le schede e le finestre dei pianeti riusano soltanto i dati archiviati e non fanno nuove richieste ad Almanac. Se arrivi dal pulsante della card pianeta, il blocco in alto elenca tutte le farm di quel pianeta (quella aperta per prima, poi le altre dalla più recente), ciascuna con il proprio link al dettaglio; dalle altre origini compare solo la farm aperta. **Torna alle farm** riporta alla lista o alla pagina da cui hai aperto il dettaglio. Modificare la farm aggiorna i blocchi collegati senza cambiarne l'indirizzo; eliminarla riporta alla pagina precedente.

<a id="pet"></a>

### `PawPrint` Pet
Condivide dove gli alleati hanno trovato i loro animali. Tutti i membri approvati vedono tutti i pet, in schede con paginazione. Le schede **Tutti** e **I miei pet** filtrano la lista; il pulsante **Filtri** accanto alla ricerca apre il pannello con i filtri per tipo, attività, habitat, rarità, scambio uova e grado di Combattimento, Agilità e Salute, con i filtri attivi mostrati sotto come etichette removibili e un pulsante per azzerarli. La ricerca cerca per nome, pianeta, portale, scopritore, galassia, coordinate, note, tipo, attività, habitat o rarità.
Il pulsante **Aggiungi pet** apre la finestra con il nome del pet, le classi di **Combattimento**, **Agilità** e **Salute** (ognuna **S**, **A**, **B** o **C**, obbligatorie), il **tipo** (Tropicale, Fuoco, Gelo, Radioattivo, Tossico, Deserto, Meccanico o Anomalo, obbligatorio; ogni tipo ha la propria icona e il proprio colore, mostrati accanto al campo e sulla scheda del pet), lo **scambio uova disponibile** (interruttore No/Sì, di default No, sulla stessa riga del tipo), l'**attività** (Sconosciuto, Sempre attivo, Diurno, Prevalentemente diurno, Notturno o Prevalentemente notturno; di default Sconosciuto), l'**habitat** (Sconosciuto, Terrestre, Volante, Sotterraneo, Subacqueo, Acque profonde o Montagna; di default Sconosciuto), la **rarità** (Sconosciuta, Comune, Non comune o Rara; di default Sconosciuta), un'**immagine** facoltativa (PNG, JPEG, WebP o AVIF fino a 5 MB, con anteprima, che cliccata apre la scelta del file, e pulsante per rimuoverla; sulla scheda del pet, cliccando l'immagine piccola si apre una finestra che la mostra grande, che si chiude con la X, con Esc o cliccando fuori), le note, la galassia, i 12 glifi del portale, il nome del pianeta (compilato dai glifi se il pianeta è nell'Almanac, modificabile) e le coordinate. Come per le farm, il pianeta può non essere in un sistema delle galassie conosciute: l'indirizzo deve solo essere valido e la ricerca nell'Almanac non blocca mai l'inserimento.
Se lo scambio uova è disponibile, accanto al nome dello scopritore compare un pulsante con l'uovo (se sei tu lo scopritore, se il pet non è assegnato o se lo scopritore è un profilo offline compare solo l'icona dell'uovo, senza azione): apre la finestra per scrivergli un messaggio sullo scambio, con il pet come oggetto e la stessa conferma «solo per questo» dei messaggi su pianeti e missioni. Il messaggio è un messaggio privato: lo vedono solo i due interessati (e gli admin nella scheda **Tutti**), arriva tra i **Messaggi** dello scopritore, che può rispondere, ed è contrassegnato dall'icona rosa con la zampa, che apre la scheda del pet finché il pet esiste. Moderatori e admin vedono nella barra laterale, accanto a **Pet**, il numero totale di pet, che si aggiorna da solo quando ne aggiungi o elimini. I pet che aggiungi hanno te come **scopritore**; moderatori e admin possono scegliere un altro scopritore oppure **Non assegnato** (di default sé stessi). Solo lo scopritore, i moderatori e gli admin vedono i pulsanti per modificare o eliminare un pet; quelli non assegnati sono gestibili solo da moderatori e admin. Quando nel sistema e nella galassia del pet è registrata una stazione visibile, il pulsante blu con l'icona `Orbit` apre la sua scheda; da lì **Torna ai pet** riporta alla lista. Nel dettaglio di una stazione o di una missione, prima delle richieste d'aiuto, compare il blocco **Pet collegati** con i pet trovati nello stesso sistema e galassia (su qualsiasi pianeta), in sola lettura e con paginazione; se non ce ne sono, il blocco non compare. Il nome del pet apre la sua pagina di dettaglio: prima la card pet a tutta larghezza, poi il pianeta del pet, la stazione collegata, le missioni associate, il sistema con i pianeti e le eventuali richieste d'aiuto, con gli stessi permessi delle rispettive sezioni; senza una stazione visibile nello stesso sistema compaiono la card pet e il pianeta solo se i suoi dati sono già nella cache dell'Almanac. Da lì **Torna ai pet** (o **Torna alla scheda pet** se arrivi da un altro dettaglio) riporta a dove eri. Se arrivi dal pulsante della card pianeta, il blocco in alto elenca tutti i pet di quel pianeta (quello aperto per primo, poi gli altri dal più recente), ciascuno con il proprio link al dettaglio; dalle altre origini compare solo il pet aperto. Modificare un pet mantiene la pagina, eliminarlo riporta alla pagina di provenienza. Sulle card della pagina **Pianeti**, se sul pianeta è registrato almeno un pet, compare in basso a destra il pulsante rosa con la zampa (a sinistra di quello della farm e della sirena): apre il dettaglio del pet più recente di quel pianeta. Eliminando un pet si elimina anche la sua immagine. Quando un profilo offline viene collegato a un account, i suoi pet passano a quell'account.

<a id="eventi"></a>

### `CalendarDays` Eventi
Raccoglie gli appuntamenti in gioco: **Mercatino**, **Raduno** e **Altro**. Tutti i membri approvati vedono tutti gli eventi e possono crearne: fino a **3 negli ultimi 7 giorni** (duplicati compresi, contati dal giorno di creazione), senza limiti per moderatori e admin.

Con **Aggiungi evento** inserisci tipo, titolo, descrizione, inizio, **fine** (facoltativa), un'immagine facoltativa e il luogo: **Hub alleanza**, una stazione tra quelle che vedi oppure un indirizzo portale. Il luogo viene salvato con l'evento: se l'hub o la stazione cambiano, l'appuntamento resta dov'era. Giorni e ore sono mostrati nel tuo fuso orario.

Le schede **In programma** (dal più vicino) e **Passati** (dal più recente) dividono gli eventi; senza ora di fine un evento diventa passato 3 ore dopo l'inizio. Puoi filtrare per tipo e passare dalla **vista compatta**, raggruppata per giorno, alla **vista estesa** a schede: la scelta resta memorizzata nel browser.

Il titolo apre la pagina dell'evento, con **Luogo**, **La mia partecipazione**, **Partecipanti** e **Messaggi**. Rispondi **Ci sono** o **Forse**; premendo di nuovo la risposta scelta la ritiri. A evento passato le risposte non si cambiano più. Nei messaggi (solo testo, visibili a tutti i membri approvati) puoi chiedere informazioni o dire cosa porti o cerchi, e **Rispondere** a un messaggio preciso: le risposte stanno sotto di esso, su un solo livello. Puoi cancellare i tuoi messaggi (con le risposte che hanno ricevuto); moderatori e admin tutti.

Se nel sistema del luogo c'è una stazione che puoi vedere, il pulsante blu con l'icona `Orbit` apre la sua scheda; da lì **Torna agli eventi** o **Torna alla scheda evento** riporta indietro.

Il creatore, i moderatori e gli admin possono modificare o eliminare l'evento (eliminandolo si eliminano risposte, messaggi e immagine). **Duplica** prepara un nuovo evento con gli stessi dati, senza l'immagine.

Mentre un evento è in corso, nel menu l'icona del calendario diventa bianca e compare un pallino arancione che pulsa (fermo se hai disattivato le animazioni). Se l'amministratore ha attivato le notifiche eventi, ogni nuovo evento viene annunciato nel gruppo Telegram.

<a id="classifica"></a>

### `Trophy` Classifica
Mostra la posizione dei membri per punti: stazioni scoperte, missioni completate, **pianeti visitati** (con l'icona e i colori della sezione Pianeti, come i tabelloni Stazioni scoperte e Missioni completate hanno quelli delle rispettive sezioni; conta solo quanti pianeti ha spuntato ciascuno, non quali), **farm** possedute (in verde con l'icona `Factory`; le farm non assegnate non contano), **pet** di cui si è scopritori (in rosa con l'icona `PawPrint`, accanto alle farm; i pet non assegnati non contano) e voci spuntate, più i totali dell'alleanza (pianeti, membri, stazioni, missioni, task, farm, pet). Le schede delle specializzazioni (Ranger, Esploratore, Costruttore) mostrano sempre 12 posizioni in totale, divise in parti uguali tra i task della specializzazione (3 per ciascuno dei 4 task Ranger, 4 per ciascuno dei 3 task Esploratore, 6 per ciascuno dei 2 task Costruttore). **Clicca sul nome di un membro** per aprire la sua scheda NMS, con specializzazione, piattaforme e codice amico. La classifica è in sola lettura. Nella classifica **settimanale**, solo per la settimana corrente, il numero tra parentesi indica il lavoro ancora aperto oggi: per Esploratori e Costruttori le missioni **In corso**, per i Ranger le stazioni registrate in questa settimana con task Ranger ancora da completare. Non cambia l'ordine e non compare se è zero. **Clicca sul numero** per aprire la settimana di quel membro: per Esploratori e Costruttori le schede delle missioni completate e, nella settimana corrente, di quelle in corso; per i Ranger le schede delle stazioni completate e di quelle da completare. Le schede sono visibili a tutti i membri approvati, anche per missioni e stazioni di altri, e sono in sola lettura; il link al dettaglio compare solo se puoi già aprirlo. Le **note** di missioni e stazioni sono leggibili da tutti; possono modificarle, come sempre, moderatori, amministratori e l'assegnatario della missione (per le stazioni lo scopritore). **Moderatori e amministratori**, fuori dalla vista semplice, hanno sulle schede le stesse azioni delle pagine Missioni e Stazioni. Anche sulla **tua** pagina hai le azioni, con i permessi che hai in quelle pagine.

### `CarTaxiFront` Servizio taxi

Chiedi un passaggio o aiuta un alleato rispondendo alla sua richiesta.
Il contatore nel menu mostra il numero di richieste taxi in corso (senza contare risposte e richieste archiviate) e si aggiorna automaticamente.

- Premi **Richiedi un taxi**, scegli la **galassia di destinazione**, il **punto d'incontro** e scrivi un messaggio.
- Per creare una richiesta serve un codice amico NMS valido in **Il mio profilo NMS**. Se manca, il pulsante apre il profilo per completarlo. Puoi comunque leggere e rispondere.
- Il punto d'incontro parte da **Offline**. Puoi scegliere **Da concordare nelle risposte**, **Hub dell'alleanza** (se configurato) o una stazione. Clicca sul campo o sulla freccia per aprire l'elenco e scrivi per cercare.
- **Clicca sul nome del richiedente o di chi risponde** per aprire la scheda NMS e trovare il suo **codice amico**.
- Il link del punto d'incontro apre la scheda della stazione. Per l'hub compare se esiste una stazione nello stesso sistema e nella stessa galassia.
- Tutti i membri approvati possono vedere le richieste e rispondere.
- Puoi eliminare le tue richieste e risposte; moderatori/admin possono eliminare anche quelle altrui. Eliminando una richiesta vengono eliminate tutte le sue risposte.
- Le richieste taxi restano separate dalle Richieste d'aiuto e dai messaggi privati.
- I tab **In corso** e **Archiviati** separano le richieste aperte da quelle concluse. L'autore della richiesta e i moderatori/admin possono premere **Archivia**, prima di Cancella: l'intera conversazione viene conservata, ma non accetta nuove risposte. Gli archiviati sono inizialmente chiusi: usa la freccia per espandere il messaggio e le risposte. In **Archiviati**, gli stessi utenti possono usare **Ripristina** per riportarla in corso e consentire di nuovo le risposte. In vista semplice valgono i permessi da utente.

#### Notifiche Taxi

Su Discord, dopo il codice amico compare il contatto Discord del profilo, se presente: **Discord del richiedente** e, nelle risposte, **Discord di chi risponde**. È testo di contatto, non una menzione con notifica. Non viene inviato a Telegram o Web Push.

I dati di contatto sono ordinati come **nome NMS**, **codice amico**, **Telegram** (solo su Telegram). Nelle risposte compare prima il blocco di chi risponde, poi quello del richiedente originale; seguono destinazione, ritrovo e link.

Se nel profilo del richiedente è presente uno username Telegram valido, con o senza `@` iniziale, il bot lo menziona nel gruppo come **Richiedente: @username**. Negli avvisi delle risposte, in cima compaiono nome NMS e codice amico valido di chi risponde, anche su Discord; su Telegram compare anche il suo tag, se valido. Sotto restano i dati e il tag del richiedente originale. Inserisci lo username, non un nome visualizzato o un link. Il campo è autodichiarato e non verifica la proprietà dell'account; l'effettiva notifica dipende dalle impostazioni Telegram. Il tag non viene incluso su Discord o Web Push.

Se il ritrovo è una stazione o l'hub e nello stesso sistema e nella stessa galassia esiste una scheda stazione, gli alert Discord e Telegram includono **Scheda stazione del ritrovo**. Il collegamento apre quella scheda e permette di tornare al Taxi. Se la stazione non è presente o è stata eliminata, il ritrovo resta indicato senza link.

Negli avvisi condivisi, «Apri la richiesta per i dettagli e rispondere.» precede il link finale. Su Telegram il collegamento appare come **Vai al dettaglio Taxi**, con titolo in grassetto; su Discord è visibile l'URL. I link a localhost usati nelle prove locali richiedono il computer di sviluppo.

Negli avvisi Discord e Telegram è indicato anche il **ritrovo** della richiesta originale: Offline, Da concordare nelle risposte, Hub dell'alleanza o stazione. Per hub e stazioni compaiono indirizzo portale e galassia del ritrovo, che può essere diversa dalla destinazione; per le stazioni compare anche il nome, se disponibile. Questo vale anche per gli avvisi delle risposte. Web Push rimane sintetico e non include il ritrovo.

Se l'amministratore abilita i canali, le nuove richieste Taxi e, se previsto, le risposte generano avvisi nel canale Discord, nel gruppo Telegram e tramite Web Push. L'amministratore può indicare anche un **ID topic Telegram** opzionale per indirizzare avvisi e prove a un topic specifico del gruppo; lasciandolo vuoto, l'invio rimane invariato. Gli avvisi contengono la galassia di destinazione e un link al dettaglio, non il testo completo. Discord e Telegram includono anche il codice amico attuale del richiedente originale, se disponibile e valido, nel formato `XXXX-XXXX-XXXXX`, anche negli avvisi delle risposte: è visibile a chiunque abbia accesso al canale o gruppo. Web Push non contiene codici amico. Il link richiede comunque l'accesso come membro approvato.

In **Il mio profilo NMS → Notifiche Taxi nel browser** puoi attivare o disattivare la ricezione personale su tutti i tuoi dispositivi. Premi **Collega questo browser** e concedi il permesso alle notifiche per ogni dispositivo; **Scollega questo browser** rimuove solo quello corrente. Il salvataggio di queste preferenze è separato dal pulsante di salvataggio del profilo. Non ricevi notifiche Push per le tue azioni.

Le notifiche possono arrivare anche con la pagina chiusa, nei browser e sistemi compatibili; non sono garantite se il browser è stato terminato completamente. Servono HTTPS (oppure localhost per le prove) e il consenso del browser. Su iPhone/iPad occorre prima aggiungere l'app alla schermata Home (iOS 16.4 o successivo). La consegna è senza garanzia né ritentativi automatici. Aiuto e messaggi privati non generano ancora alert.

Gli admin, fuori dalla vista semplice, gestiscono i canali e il chat ID del gruppo in **Amministrazione → Notifiche Taxi**. I canali partono disabilitati. Dopo aver salvato, **Invia prova** verifica il canale scelto; la prova Push arriva solo ai dispositivi abilitati dell'admin.

<a id="messaggi"></a>

### `Mail` Messaggi
- Le pagine di dettaglio conversazione sono disponibili tramite indirizzo diretto (`/messages/ID`, `/help-requests/ID`, `/taxi/ID`), senza nuovi collegamenti negli elenchi per ora. Mostrano soltanto il messaggio iniziale, tutte le risposte aperte e il ritorno alla sezione, mantenendo le azioni consentite. L'indirizzo di una risposta apre la conversazione completa accessibile. Le richieste archiviate restano senza possibilità di rispondere fino al ripristino.
- I nomi di mittente e destinatario sono cliccabili e aprono la scheda NMS in sola consultazione. I nomi senza un membro associato restano testo normale.
- Si scrive dal profilo di un membro (cliccando il suo nome). Il messaggio deve riguardare un **pianeta**, una **missione** o lo **scambio uova** di un pet (dal pulsante con l'uovo sulla scheda del pet). Prima dell'invio bisogna confermare che serve solo per quello, perché per il resto si usa Telegram o Discord.
- Si può scrivere solo a membri approvati e non offline. Max 2000 caratteri.
- Vedi i messaggi ricevuti e inviati, raggruppati in conversazioni. Puoi rispondere e segnare come letto. Puoi eliminare un messaggio solo se sei mittente o destinatario.

<a id="richieste-daiuto"></a>

### `Siren` Richieste d'aiuto
- Clicca il nome dell'autore di una richiesta o risposta per consultarne la scheda NMS.
- Elenco delle richieste di tutti gli alleati, con eventuali risposte.
- Si invia dalla scheda di un pianeta: scrivi il messaggio (max 2000 caratteri), spunta la conferma e premi "Invia richiesta".
- Tutti possono rispondere alle richieste in corso.
- Si possono eliminare solo le proprie richieste (insieme alle loro risposte) e le proprie risposte. Chi ha il ruolo moderatore/admin può eliminare quelle altrui.
- I tab **In corso** e **Archiviati** funzionano come nel Servizio taxi, anche nel dettaglio stazione: **Archivia** conserva richiesta e risposte senza consentirne altre; **Ripristina** riapre la conversazione. Entrambe le azioni sono disponibili all'autore della richiesta e ai moderatori/admin (in vista semplice valgono i permessi da utente). Il contatore nel menu include solo le richieste in corso.

<a id="profilo"></a>

### `UserRound` Profilo
Vedi la sezione [Concetti generali](#1-concetti-generali).

## 5. Cose che non si possono fare in vista semplice
- Approvare, congelare o cambiare ruolo agli utenti.
- Creare, modificare o cancellare missioni qualsiasi, o assegnarle ad altri (sulle missioni assegnate a te puoi modificare solo i testi).
- Registrare stazioni per altri o modificare quelle altrui.
- Esportare le stazioni o le farm in Excel.
- Modificare le impostazioni dell'alleanza.
