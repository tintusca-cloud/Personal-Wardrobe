import { createStore, pref, setPref } from './store';

export type Lang = 'en' | 'it';
export const lang = createStore<{ lang: Lang }>({ lang: pref<Lang>('lang', 'en') });
export const setLang = (l: Lang) => { setPref('lang', l); lang.set({ lang: l }); document.documentElement.lang = l; };
export const currentLang = (): Lang => lang.get().lang;
export const locale = () => (currentLang() === 'it' ? 'it-IT' : 'en-GB');

/** English (British) is the source language; keys are the English strings. Missing keys fall back to English. */
const IT: Record<string, string> = {
  // navigation
  Wardrobe: 'Guardaroba', Create: 'Crea', Outfits: 'Outfit', Trips: 'Viaggi', Archive: 'Archivio', Settings: 'Impostazioni', 'All clothing': 'Tutti i capi',
  'Open menu': 'Apri menu', 'Close menu': 'Chiudi menu', 'Add item': 'Aggiungi capo', 'Language': 'Lingua', Close: 'Chiudi', Back: 'Indietro', Cancel: 'Annulla',
  'View all {name}': 'Vedi tutto: {name}',
  // wardrobe / browser
  WARDROBE: 'GUARDAROBA', ARCHIVE: 'ARCHIVIO', LOOKBOOK: 'LOOKBOOK', TRIPS: 'VIAGGI',
  'Search brand, colour, material, location…': 'Cerca marchio, colore, materiale, luogo…', Filters: 'Filtri', Filter: 'Filtra', 'Toggle gallery layout': 'Cambia vista',
  All: 'Tutti', Sort: 'Ordina', Select: 'Seleziona', Done: 'Fatto', 'Clear all': 'Cancella tutto', 'Clear search': 'Cancella ricerca', 'Select all {n}': 'Seleziona tutti ({n})',
  '{n} selected': '{n} selezionati', Location: 'Luogo', Restore: 'Ripristina', 'Sort by': 'Ordina per', 'Recently added': 'Aggiunti di recente', 'Oldest added': 'Aggiunti meno di recente',
  Brand: 'Marchio', 'Item name': 'Nome del capo', Category: 'Categoria', Subcategory: 'Sottocategoria', Size: 'Taglia', Colour: 'Colore', Material: 'Materiale', Season: 'Stagione',
  'Show {n}': 'Mostra {n}', 'No matches': 'Nessun risultato', 'Try removing a filter or changing your search.': 'Prova a togliere un filtro o a cambiare la ricerca.', 'Reset filters': 'Azzera filtri',
  'Your boutique awaits': 'La tua boutique ti aspetta', 'Add your first piece with the + button, or explore the app with sample pieces (removable in Settings).': 'Aggiungi il tuo primo capo con il pulsante +, oppure esplora l’app con capi di esempio (rimovibili dalle Impostazioni).',
  'Load sample wardrobe': 'Carica guardaroba di esempio', 'Loading…': 'Caricamento…', 'Nothing archived': 'Niente in archivio',
  'Pieces you still own but rarely wear can rest here. They keep their location, details and outfits.': 'I capi che possiedi ancora ma indossi di rado riposano qui. Mantengono luogo, dettagli e outfit.',
  '{n} items moved to {loc}': '{n} capi spostati a {loc}', '{n} items archived': '{n} capi archiviati', '{n} items restored': '{n} capi ripristinati',
  'Move to location': 'Sposta in un luogo', 'Where {is} stored now?': 'Dove si trova ora?', 'Reason (optional)': 'Motivo (facoltativo)',
  'Archived pieces stay in their location with all details and saved outfits. You can restore them anytime.': 'I capi archiviati restano nel loro luogo con tutti i dettagli e gli outfit salvati. Puoi ripristinarli quando vuoi.',
  'Archive {n} pieces': 'Archivia {n} capi', 'All locations': 'Tutti i luoghi',
  // archive reasons / seasons
  'No longer my style': 'Non è più il mio stile', 'Does not currently fit': 'Al momento non mi va bene', 'Not wearing it this season': 'Non lo indosso in questa stagione',
  'Keeping for sentimental reasons': 'Lo tengo per ragioni affettive', 'Not currently using it': 'Al momento non lo uso', Other: 'Altro',
  Spring: 'Primavera', Summer: 'Estate', Autumn: 'Autunno', Winter: 'Inverno', 'All-season': 'Tutte le stagioni',
  // item detail
  'Edit item': 'Modifica capo', 'Add to an outfit': 'Aggiungi a un outfit', 'View saved outfits ({n})': 'Vedi outfit salvati ({n})', 'No saved outfits yet': 'Ancora nessun outfit salvato',
  'Change location': 'Cambia luogo', Unarchive: 'Ripristina', 'Delete permanently': 'Elimina definitivamente', Notes: 'Note', Archived: 'Archiviato', 'Saved outfits': 'Outfit salvati',
  'Restored to wardrobe': 'Ripristinato nel guardaroba', 'Delete permanently?': 'Eliminare definitivamente?', Delete: 'Elimina', 'Item deleted': 'Capo eliminato',
  'This piece appears in {n} saved outfits. Those outfits are kept, but will show it as a removed piece.\n\nConsider archiving instead.': 'Questo capo compare in {n} outfit salvati. Gli outfit restano, ma lo mostreranno come capo rimosso.\n\nValuta di archiviarlo invece.',
  'This cannot be undone. Consider archiving instead.': 'Questa azione non si può annullare. Valuta di archiviarlo invece.',
  'This piece no longer exists.': 'Questo capo non esiste più.', 'Back to wardrobe': 'Torna al guardaroba',
  // form
  'New item': 'Nuovo capo', 'Edit item ': 'Modifica capo', Photos: 'Foto', Library: 'Libreria', Camera: 'Fotocamera', 'Category *': 'Categoria *',
  'PNG cut-outs keep their transparent background. ★ marks the main image.': 'I PNG ritagliati mantengono lo sfondo trasparente. ★ indica l’immagine principale.',
  'Add at least one photo': 'Aggiungi almeno una foto', 'Choose a category': 'Scegli una categoria', 'e.g. Wool overcoat': 'es. Cappotto di lana', 'Type to search or add': 'Scrivi per cercare o aggiungere',
  'Will use existing “{name}”': 'Verrà usato “{name}” già esistente', 'Or custom: W28 L30, 38.5, …': 'Oppure personalizzata: W28 L30, 38.5, …', Colours: 'Colori', Custom: 'Personalizzato', 'Colour name': 'Nome del colore', Add: 'Aggiungi',
  'Name the colour': 'Dai un nome al colore', 'Material composition': 'Composizione del materiale', 'Percentages are optional.': 'Le percentuali sono facoltative.', '+ Add material': '+ Aggiungi materiale', Cotton: 'Cotone',
  'Physical location': 'Luogo fisico', 'Care, fit, where you bought it…': 'Cura, vestibilità, dove l’hai comprato…', 'Save + add another': 'Salva e aggiungi un altro', 'Save item': 'Salva capo', 'Save changes': 'Salva modifiche', 'Saving…': 'Salvataggio…',
  'Added to your wardrobe': 'Aggiunto al tuo guardaroba', 'Changes saved': 'Modifiche salvate', 'Material adds up to {n}%': 'Il materiale arriva al {n}%', 'Save anyway?': 'Salvare comunque?', 'Save anyway': 'Salva comunque',
  'Letter': 'Lettere', 'One size': 'Taglia unica', 'Edit image': 'Modifica immagine', Apply: 'Applica', 'Applying…': 'Applicazione…', Original: 'Originale', 'Drag the image to reposition. Transparency is preserved.': 'Trascina l’immagine per riposizionarla. La trasparenza viene mantenuta.',
  // builder / outfits
  'Create outfit': 'Crea outfit', 'Edit outfit': 'Modifica outfit', 'For {name}': 'Per {name}', 'Auto flat-lay': 'Disposizione automatica', 'Clear canvas': 'Svuota la tela', 'A blank board': 'Una tela bianca',
  'Tap “Add pieces” to pick from your wardrobe, then drag them into place.': 'Tocca “Aggiungi capi” per scegliere dal guardaroba, poi trascinali al loro posto.', 'Add pieces': 'Aggiungi capi', 'Save outfit': 'Salva outfit',
  'Tap a piece to resize, rotate or remove it · drag to move': 'Tocca un capo per ridimensionarlo, ruotarlo o rimuoverlo · trascina per spostarlo', Rotate: 'Ruota', 'Bring to front': 'Porta in primo piano', 'Remove from canvas': 'Rimuovi dalla tela',
  'Search your wardrobe': 'Cerca nel guardaroba', 'No pieces match.': 'Nessun capo corrisponde.', 'Done · {n} on canvas': 'Fatto · {n} sulla tela', 'Showing this trip’s clothes': 'Mostro i capi del viaggio', 'Showing your whole wardrobe': 'Mostro tutto il guardaroba',
  'Trip only': 'Solo viaggio', 'Show all': 'Mostra tutto', 'No clothes in this trip yet — tap “Show all” to pick from your wardrobe.': 'Ancora nessun capo in questo viaggio — tocca “Mostra tutto” per scegliere dal guardaroba.',
  Name: 'Nome', 'Untitled outfit': 'Outfit senza nome', Occasions: 'Occasioni', 'Outfit saved': 'Outfit salvato', 'Saved to trip': 'Salvato nel viaggio', 'Could not save: ': 'Impossibile salvare: ',
  'No outfits yet': 'Ancora nessun outfit', 'Style your first look on the Create tab.': 'Crea il tuo primo look nella scheda Crea.', 'No outfits for this filter.': 'Nessun outfit per questo filtro.', 'All occasions': 'Tutte le occasioni', Favourites: 'Preferiti',
  Pieces: 'Capi', Edit: 'Modifica', Duplicate: 'Duplica', 'Delete outfit': 'Elimina outfit', 'Delete outfit?': 'Eliminare l’outfit?', 'The outfit will be removed. Your clothing is not affected.': 'L’outfit verrà rimosso. I tuoi capi non vengono toccati.',
  'Removed piece': 'Capo rimosso', Duplicated: 'Duplicato', Favourite: 'Preferito', 'This outfit contains items in {places}.': 'Questo outfit contiene capi a {places}.',
  // trips
  'Where to next?': 'Prossima meta?', 'Plan what to pack and which outfits to wear on your next trip.': 'Pianifica cosa mettere in valigia e quali outfit indossare nel prossimo viaggio.', 'Plan a trip': 'Pianifica un viaggio', 'New trip': 'Nuovo viaggio', 'Edit trip': 'Modifica viaggio',
  'Cover image (optional)': 'Immagine di copertina (facoltativa)', 'Add a cover photo': 'Aggiungi una foto di copertina', 'Trip name *': 'Nome del viaggio *', 'e.g. Milan weekend': 'es. Weekend a Milano', Destination: 'Destinazione', 'City, country': 'Città, paese',
  From: 'Dal', To: 'Al', 'Give your trip a name': 'Dai un nome al viaggio', 'Create trip': 'Crea viaggio', 'Trip created': 'Viaggio creato', 'Trip updated': 'Viaggio aggiornato', 'Could not read this image': 'Impossibile leggere questa immagine',
  Clothes: 'Capi', 'Nothing packed yet': 'Ancora niente in valigia', 'Choose pieces from your wardrobe to bring on this trip.': 'Scegli i capi del guardaroba da portare in questo viaggio.', 'Add clothes': 'Aggiungi capi', '{a} of {b} packed': '{a} di {b} in valigia',
  'No packed pieces match.': 'Nessun capo in valigia corrisponde.', 'Mark as packed': 'Segna come in valigia', 'Mark as unpacked': 'Segna come non in valigia', 'Remove from trip': 'Rimuovi dal viaggio', 'New outfit': 'Nuovo outfit', 'Add saved outfit': 'Aggiungi outfit salvato',
  'Style looks with the pieces you’re bringing, or add outfits you’ve already saved.': 'Crea look con i capi che porti, oppure aggiungi outfit già salvati.', Remove: 'Rimuovi', 'Delete this outfit?': 'Eliminare questo outfit?', 'Remove from trip?': 'Rimuovere dal viaggio?',
  'This outfit was created for this trip and will be deleted. Your clothes are not affected.': 'Questo outfit è stato creato per questo viaggio e verrà eliminato. I tuoi capi non vengono toccati.', 'It stays in your saved outfits.': 'Resta tra i tuoi outfit salvati.',
  'Outfit deleted': 'Outfit eliminato', 'Removed from trip': 'Rimosso dal viaggio', 'Add saved outfit ': 'Aggiungi outfit salvato', 'All your saved outfits are already here, or none exist yet.': 'Tutti i tuoi outfit salvati sono già qui, oppure non ne esistono ancora.',
  'Added — its clothes joined your packing list': 'Aggiunto — i suoi capi sono entrati nella tua valigia', 'Trip options': 'Opzioni del viaggio', 'Duplicate trip': 'Duplica viaggio', 'Delete trip': 'Elimina viaggio', 'Trip duplicated': 'Viaggio duplicato', 'Trip deleted': 'Viaggio eliminato',
  'Delete this trip?': 'Eliminare questo viaggio?', 'Your wardrobe and saved outfits are not affected.': 'Il tuo guardaroba e gli outfit salvati non vengono toccati.', '{n} outfits created for this trip will be deleted too. ': '{n} outfit creati per questo viaggio verranno eliminati. ',
  'This trip no longer exists.': 'Questo viaggio non esiste più.', 'Back to trips': 'Torna ai viaggi', 'Add clothes ': 'Aggiungi capi', 'Done · {n} in this trip': 'Fatto · {n} in questo viaggio',
  // settings
  'Backup & restore': 'Backup e ripristino', 'Your wardrobe lives only on this phone. A backup is one file with everything — clothes, photos, outfits and trips. Save it to Files or iCloud Drive.': 'Il tuo guardaroba vive solo su questo telefono. Un backup è un unico file con tutto — capi, foto, outfit e viaggi. Salvalo in File o iCloud Drive.',
  'Last backup: {d}': 'Ultimo backup: {d}', never: 'mai', 'Back up': 'Esegui backup', 'Preparing…': 'Preparazione…', Offline: 'Offline', 'Ready to use offline': 'Pronta per l’uso offline', Yes: 'Sì', 'Not yet — open the app once while online': 'Non ancora — apri l’app una volta con la connessione',
  'Adding, editing, outfits and trips all work without internet. Nothing is ever sent anywhere.': 'Aggiungere, modificare, outfit e viaggi funzionano senza internet. Non viene mai inviato nulla da nessuna parte.', Storage: 'Spazio', 'Used on this device': 'Usato su questo dispositivo', Available: 'Disponibile',
  'Protected from clean-up': 'Protetto dalla pulizia', 'Not guaranteed': 'Non garantito', '{a} active · {b} archived': '{a} attivi · {b} archiviati', 'Outfits · Trips': 'Outfit · Viaggi', 'Ask the phone to protect my data': 'Chiedi al telefono di proteggere i miei dati',
  'Storage protected': 'Dati protetti', 'iOS decides this automatically — keep backups': 'iOS lo decide in automatico — fai dei backup', 'Sample data': 'Dati di esempio',
  'Demo clothes, outfits and a trip for exploring. They never mix with your own items and can be removed any time.': 'Capi, outfit e un viaggio dimostrativi per esplorare. Non si mischiano mai ai tuoi capi e si possono rimuovere in qualsiasi momento.',
  'Remove sample data': 'Rimuovi dati di esempio', 'Add sample data': 'Aggiungi dati di esempio', 'Remove sample data?': 'Rimuovere i dati di esempio?', 'Only the demo items, outfits and trip are removed. Your own items are not touched.': 'Vengono rimossi solo capi, outfit e viaggio dimostrativi. I tuoi capi non vengono toccati.',
  'Sample data removed': 'Dati di esempio rimossi', 'Sample data added': 'Dati di esempio aggiunti', 'WARDROBE · all data stays on this device': 'GUARDAROBA · tutti i dati restano su questo dispositivo', 'Restore backup': 'Ripristina backup',
  'Merge with my wardrobe': 'Unisci al mio guardaroba', 'Replace everything': 'Sostituisci tutto', 'Backup from {d}': 'Backup del {d}', 'Replace everything?': 'Sostituire tutto?',
  'All wardrobe data currently on this device will be erased and replaced by the backup. This cannot be undone.': 'Tutti i dati del guardaroba presenti su questo dispositivo verranno cancellati e sostituiti dal backup. Non si può annullare.',
  'Merge keeps what you have and adds anything missing (nothing is duplicated). Replace erases this device’s wardrobe first.': 'Unisci mantiene ciò che hai e aggiunge ciò che manca (nessun duplicato). Sostituisci cancella prima il guardaroba di questo dispositivo.',
  'Wardrobe restored': 'Guardaroba ripristinato', 'Merged: {a} added, {b} already here': 'Unito: {a} aggiunti, {b} già presenti', 'Restore failed: ': 'Ripristino non riuscito: ', 'Backup failed: ': 'Backup non riuscito: ', 'Backup ready — choose “Save to Files”': 'Backup pronto — scegli “Salva in File”',
  'Backup saved: {a} items, {b} images': 'Backup salvato: {a} capi, {b} immagini', Photos_: 'Foto', 'It has been a while since your last backup.': 'È passato un po’ dall’ultimo backup.', 'You haven’t backed up your wardrobe yet.': 'Non hai ancora fatto il backup del guardaroba.',
  'A new version is available.': 'È disponibile una nuova versione.', 'Update now': 'Aggiorna ora', Dismiss: 'Chiudi',
  'Where is this piece physically stored now?': 'Dove si trova ora fisicamente questo capo?', 'Where are these {n} pieces physically stored now?': 'Dove si trovano ora fisicamente questi {n} capi?', 'Main image': 'Immagine principale', 'Could not read “{name}”. Try a JPEG or PNG.': 'Impossibile leggere “{name}”. Prova con un JPEG o un PNG.',
  'No archived trips.': 'Nessun viaggio archiviato.', Active: 'Attivi', 'Trip restored': 'Viaggio ripristinato', 'Trip archived': 'Viaggio archiviato', 'Unarchive trip': 'Ripristina viaggio', 'Archive trip': 'Archivia viaggio',
  'New update available': 'Nuovo aggiornamento disponibile', Version: 'Versione', 'Your wardrobe, outfits and trips stay exactly as they are.': 'Il tuo guardaroba, i tuoi outfit e i tuoi viaggi restano esattamente come sono.', Update: 'Aggiorna', Later: 'Più tardi',
  'Flat Lay': 'Disposizione piatta', 'Model View': 'Vista modella', 'You can change your preferred model in': 'Puoi cambiare il modello preferito in',
  'Preferred Model': 'Modello preferito', 'Clothes are fitted to the model’s body automatically. Colours and patterns stay exact; there is no draping or folds. Adjust any piece and it is remembered.': 'I capi si adattano automaticamente al corpo del modello. Colori e fantasie restano esatti; non ci sono drappeggi o pieghe. Regola un capo e verrà ricordato.',
  'Reset to automatic fit': 'Ripristina adattamento automatico', Width: 'Larghezza', Length: 'Lunghezza', 'Send to back': 'Porta dietro', 'Reset fit': 'Ripristina',
  'East Asian woman': 'Donna dell’Asia orientale', 'White woman — brunette': 'Donna bianca — castana', 'White woman — blonde': 'Donna bianca — bionda', 'East Asian man': 'Uomo dell’Asia orientale', 'White man — brunette': 'Uomo bianco — castano', 'White man — blond, blue eyes': 'Uomo bianco — biondo, occhi azzurri',
  'Remove background': 'Rimuovi sfondo', 'Downloading the model (first time only, {mb} MB)… {pct}%': 'Download del modello (solo la prima volta, {mb} MB)… {pct}%', 'Removing background…': 'Rimozione dello sfondo…',
  'Done on your phone — nothing is uploaded': 'Elaborato sul tuo telefono — non viene caricato nulla', 'Background removal failed. You can retry or keep the original.': 'Rimozione dello sfondo non riuscita. Puoi riprovare o tenere l’originale.',
  'Cut-out': 'Ritagliata', 'Check edges and details. Colours and texture are unchanged.': 'Controlla bordi e dettagli. Colori e texture restano invariati.', 'Use cut-out': 'Usa l’immagine ritagliata', Retry: 'Riprova', 'Retry · high quality': 'Riprova · alta qualità', 'Retry · fast': 'Riprova · veloce', 'Keep original': 'Tieni l’originale',
  'Automatic background removal': 'Rimozione automatica dello sfondo', 'Removes the background of new photos on your phone, with a preview before saving. Nothing is uploaded.': 'Rimuove lo sfondo delle nuove foto sul tuo telefono, con anteprima prima di salvare. Non viene caricato nulla.',
  'Standard model': 'Modello standard', 'High-quality model': 'Modello ad alta qualità', Ready: 'Pronto', 'Download for offline use': 'Scarica per l’uso offline', 'Downloading… {pct}%': 'Download… {pct}%', 'Model downloaded': 'Modello scaricato',
  // categories
  'Upper body': 'Parte superiore', 'Lower body': 'Parte inferiore', 'Dresses and jumpsuits': 'Abiti e tute', Outerwear: 'Capispalla', Shoes: 'Scarpe', Bags: 'Borse', Accessories: 'Accessori', Undergarments: 'Intimo',
  'T-shirts': 'T-shirt', 'Tank tops': 'Canotte', Shirts: 'Camicie', Blouses: 'Bluse', 'Long-sleeve tops': 'Maglie a maniche lunghe', 'Other tops': 'Altri top', Jumpers: 'Maglioni', Cardigans: 'Cardigan', Turtlenecks: 'Dolcevita', Hoodies: 'Felpe con cappuccio', Sweatshirts: 'Felpe',
  Trousers: 'Pantaloni', Jeans: 'Jeans', Shorts: 'Pantaloncini', Skirts: 'Gonne', Leggings: 'Leggings', Dresses: 'Abiti', Jumpsuits: 'Tute intere', Playsuits: 'Tutine', Blazers: 'Blazer', Jackets: 'Giacche', Coats: 'Cappotti', 'Trench coats': 'Trench', 'Puffer jackets': 'Piumini', Vests: 'Gilet',
  Trainers: 'Sneakers', Boots: 'Stivali', Loafers: 'Mocassini', Flats: 'Ballerine', Heels: 'Tacchi', Sandals: 'Sandali', Handbags: 'Borse a mano', 'Shoulder bags': 'Borse a spalla', 'Crossbody bags': 'Tracolle', 'Tote bags': 'Shopper', Backpacks: 'Zaini',
  Belts: 'Cinture', Scarves: 'Sciarpe', Hats: 'Cappelli', Jewellery: 'Gioielli', Sunglasses: 'Occhiali da sole', 'Other accessories': 'Altri accessori', Activewear: 'Abbigliamento sportivo', Swimwear: 'Costumi da bagno', Loungewear: 'Abbigliamento comodo', 'Other clothing': 'Altro abbigliamento',
  Socks: 'Calze', Bras: 'Reggiseni', Underwear: 'Mutande',
  // locations / occasions / colours / materials
  London: 'Londra', Milan: 'Milano', Elsewhere: 'Altrove', Unspecified: 'Non specificato',
  Everyday: 'Quotidiano', 'Work / Office': 'Lavoro / Ufficio', 'Business casual': 'Business casual', 'Formal / Business': 'Formale / Business', Dinner: 'Cena', 'Date night': 'Serata romantica', Weekend: 'Weekend', Travel: 'Viaggio', Holiday: 'Vacanza', 'Party / Going out': 'Festa / Uscita', 'Special occasion': 'Occasione speciale', 'Sport / Activewear': 'Sport / Abbigliamento sportivo',
  Black: 'Nero', White: 'Bianco', Cream: 'Crema', Beige: 'Beige', Camel: 'Cammello', Brown: 'Marrone', Grey: 'Grigio', Charcoal: 'Antracite', Navy: 'Blu navy', Blue: 'Blu', 'Light blue': 'Azzurro', Green: 'Verde', Olive: 'Verde oliva', Red: 'Rosso', Burgundy: 'Bordeaux', Pink: 'Rosa', Yellow: 'Giallo', Orange: 'Arancione', Purple: 'Viola', Silver: 'Argento', Gold: 'Oro',
  Wool: 'Lana', 'Merino wool': 'Lana merino', Silk: 'Seta', Leather: 'Pelle', Cashmere: 'Cashmere', Polyester: 'Poliestere', Viscose: 'Viscosa', Linen: 'Lino', Nylon: 'Nylon',
};
const IT_PLURAL: Record<string, [string, string]> = {
  item: ['capo', 'capi'], piece: ['capo', 'capi'], outfit: ['outfit', 'outfit'], image: ['immagine', 'immagini'], 'saved outfit': ['outfit salvato', 'outfit salvati'], 'removed piece': ['capo rimosso', 'capi rimossi'],
};

export function tr(s: string, p?: Record<string, string | number>): string {
  let out = currentLang() === 'it' ? IT[s] ?? s : s;
  if (p) for (const k in p) out = out.split(`{${k}}`).join(String(p[k]));
  return out;
}
/** Translate a stored built-in name (category, location, colour…) – custom names pass through unchanged. */
export const trName = (s: string) => (currentLang() === 'it' ? IT[s] ?? s : s);
export function plural(n: number, one: string, many = one + 's') {
  if (currentLang() === 'it') { const p = IT_PLURAL[one]; if (p) return `${n} ${n === 1 ? p[0] : p[1]}`; }
  return `${n} ${n === 1 ? one : many}`;
}
/** Hook: re-renders the component when the language changes. */
export function useT() { lang.use((s) => s.lang); return tr; }
