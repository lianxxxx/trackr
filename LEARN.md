# LEARN

Mga natutunan sa bawat step ng Trackr v2. Sabihin ang "quiz me" para sa mga tanong, isa-isa.

## Step 1: The math

**Ano ang ginawa:** Mga function na nagkukuwenta lang, wala pang screen. Papasok ang data, lalabas ang sagot. Kaya madaling i-test: hindi kailangan ng login, database o browser.

**3 importanteng file**

- `src/lib/pwedePa.ts`: ang malaking number. Pera, bawas bills at ipon, hati sa natitirang araw.
- `src/lib/peligro.ts`: kung kailan mauubos ang pera. Nilalakad niya ang bawat araw hanggang sahod.
- `src/lib/quickAdd.ts`: binabasa ang `140 milktea gcash`. Walang AI, sa phone lang.

**Pinakamahirap na desisyon:** Paano bababa ang number pag gumastos ka ngayon? Kung ₱3,000 para sa 10 araw, ₱300 ang para ngayon. Bumili ka ng ₱100 na kape. Kung hahatiin lang ulit ang natira, ₱290 ang lalabas, parang walang nangyari. Kaya kinukuha muna ang hati ng umaga (₱300), saka ibinabawas ang gastos ngayon. ₱200 na lang. Mas totoo sa pakiramdam.

**Ano ang puwedeng masira**

- Ang gastos na walang account ay hindi gumagalaw ng balance, kaya hindi rin gagalaw ang number.
- Kapag payday pero hindi pa nailalagay ang sahod, maliit ang number. Dapat ipaalala ng screen.
- Hula lang ang basa ng quick add. Kaya may preview bago i-save.

**3 tanong**

1. Bakit hindi binibilang ang bill na due mismo sa araw ng sahod?
2. Bakit centavos (whole number) ang gamit sa paghahati, at laging pababa ang round?
3. Bakit "kulang pa ang data" ang sagot ng peligro kung isang linggo kang hindi naglista?

**Mga sagot**

1. Kasi ang bagong sahod na ang sasagot doon. Ang number ay para lang sa mga araw bago dumating ang sahod.
2. May maliliit na mali ang decimals sa computer (0.1 + 0.2 ay hindi eksaktong 0.3). At kung pataas ang round, mangangako tayo ng perang wala.
3. Kasi hindi alam ng app kung wala kang ginastos o nakalimutan mo lang ilista. Mas mabuting umamin kaysa manghula.

## Step 2: Tatlong looks sa demo mode

**Ano ang ginawa:** Iisang app, tatlong itsura. Pare-pareho ang data, kuwenta at quick add. Ang layout at kulay lang ang iba. Kaya ang mapipili mo ay itsura, hindi features.

**3 importanteng file**

- `src/components/demo/DemoProvider.tsx`: hawak ang gawa-gawang data. Nasa memory lang ng tab, kaya balik sa umpisa pag ni-refresh.
- `src/lib/copy/`: lahat ng salita sa screen. Dito ka mag-edit kung may gusto kang palitan.
- `src/components/looks/QuickAdd.tsx`: ang isang linya na ginagamit ng tatlong looks.

**Pinakamahirap na desisyon:** Ano ang uunahing sabihin sa ilalim ng number? Kung ₱0 na ang para sa ngayon, nakakalito kung ang malaking text ay "aabot ka hanggang sahod". Kaya ang mas urgent ang nauuna: sobra na ngayon, o kulang para sa bills.

**Ano ang puwedeng masira**

- Dalawang mabilis na pindot sa "Ilista". Dapat isang beses lang ma-save, at walang error na lalabas.
- Malaking text sa maliit na phone. Dapat kita pa rin ang quick add.
- Kulay lang ang babala. Kaya laging may kasamang salita.

**3 tanong**

1. Bakit nasa iisang file ang lahat ng salita?
2. Bakit sa browser ginagawa ang demo data at hindi sa server?
3. Bakit nagki-clear ang search kapag may bagong inilista?

**Mga sagot**

1. Para isang lugar lang ang papalitan, at hindi kailangang hanapin sa code.
2. Kasi nakabase ito sa petsa ngayon sa phone, at walang dapat ipadala o i-save kahit saan.
3. Kasi baka hindi tugma ang bago sa hinahanap mo. Magmumukhang hindi na-save.

## Step 3: Ang database

**Ano ang ginawa:** Isang bagong SQL file na nagdadagdag ng lugar para sa sahod, bills, utang at lipat pera. Nagdadagdag lang ito, walang binubura. Kaya tuloy ang lumang app habang wala pa ang bago. Hindi hinawakan ang live na database: ang tests ay may sariling maliit na Postgres sa memory.

**3 importanteng file**

- `supabase/migrations/20261230000000_money_plans.sql`: ang bagong tables, rules at triggers.
- `supabase/tests/money_plans.test.ts`: sinusubukan ni Ben na silipin at galawin ang data ni Ana. Dapat laging bigo.
- `supabase/undo/20261230000000_money_plans.sql`: pambalik kung may mali.

**Pinakamahirap na desisyon:** Paano magiging isang beses lang ang "Bayad na" kahit dalawang phone ang pumindot? Ipinapadala ng app ang due date na nakikita sa screen. Kapag bayad na, umusod na ang due date ng bill, kaya hindi na tugma ang pangalawang pindot at walang mangyayari. May bantay pa: bawal sa database ang dalawang bayad para sa parehong bill at petsa.

**Ano ang puwedeng masira**

- Kapag pinatakbo ulit ang lumang security file, mawawala ang isang bagong rule. Kaya dapat patakbuhin ulit lahat ng kasunod.
- Hindi puwedeng baguhin ang halaga ng lipat o utang na nagalaw na ang balance. Burahin at ilagay ulit.
- Kapag binura ang account, mananatili ang record pero wala nang account na nakakabit.

**3 tanong**

1. Bakit nasa database ang paggalaw ng balance at hindi sa app?
2. Ano ang ginagawa ng row level security?
3. Bakit hindi expense ang lipat pera, pero expense ang fee?

**Mga sagot**

1. Kung dalawang phone ang sabay na nagbawas, puwedeng mabura ng isa ang gawa ng isa. Sa database, pumipila sila, kaya laging tama ang total.
2. Bago ibigay ang isang row, tinitingnan ng database kung sa iyo ito. Kahit may makakuha ng public key ng app, sariling data lang niya ang makikita niya.
3. Ang lipat ay pera mo pa rin, nasa ibang bulsa lang. Ang fee ay umalis na talaga sa iyo.

## Step 4: Ang totoong app

**Ano ang ginawa:** Nasa totoong app na ang malaking number, ang petsa de peligro, ang quick add at ang kaya ba. Iisang code ang gamit ng demo at ng totoong app. Ang iba lang ay kung saan galing ang data.

**3 importanteng file**

- `src/lib/store.ts`: listahan ng kayang gawin sa data (kunin, idagdag, baguhin, burahin). Dalawa ang sumusunod dito: `liveStore` (database) at `demoStore` (memory lang).
- `src/context/EntryContext.tsx`: ang quick add. Lalabas agad ang entry sa screen, saka ise-save sa likod.
- `src/components/home/HomeView.tsx`: ang home screen.

**Pinakamahirap na desisyon:** Hihintayin ba muna ang database bago ipakita ang entry? Hindi. Mabagal ang signal dito, at ang kape ay dapat isang linya lang. Kaya ipinapakita agad (tawag dito ay "optimistic update"), at ibinabalik ang number kung pumalya. Ang kapalit: kailangang nakapila ang mga pagbabago, para hindi maunahan ng "Ibalik" ang mismong entry.

**Ano ang puwedeng masira**

- Kung may magbago sa database trigger at hindi sinabayan sa `demoStore`, magkaiba na ang demo at ang totoo. May test na nagkukumpara sa dalawa.
- Kapag nawala ang sagot ng server, hindi alam ng phone kung na-save ba. Kaya iisang id ang gamit pag inulit: hindi madodoble.

**3 tanong**

1. Bakit sa phone ginagawa ang id ng entry at hindi sa database?
2. Bakit hindi napipili ng quick add ang credit card, kahit iyon ang huling ginamit?
3. Paano nasusubukan ang app sa totoong rules ng database nang hindi kumokonekta sa live?

**Mga sagot**

1. Para pag inulit ang pag-save, pareho ang id. Tatanggihan ng database ang pangalawa, kaya isa lang ang entry.
2. Hindi kasama ang credit card sa Pwede pa. Kung iyon ang pipiliin nang tahimik, gagastos ka pero hindi gagalaw ang number. Puwede pa ring piliin, at sasabihin ng app.
3. May maliit na Postgres (PGlite) na tumatakbo sa loob ng test. Doon pinapatakbo ang totoong migration files.

## Step 5: Bills, Utang at Lipat pera

**Ano ang ginawa:** May listahan na ng bills (may "Bayad na" at calendar file), utang (dalawang direksyon, puwedeng hulugan, may Singilin na message), at lipat pera sa sariling accounts.

**3 importanteng file**

- `src/lib/demoStore.ts`: ginagaya ang rules ng database para sa demo.
- `supabase/tests/demo_store.test.ts`: isang buong buwan na pinapatakbo sa dalawa. Dapat pareho ang ending.
- `src/hooks/useForm.ts`: may iisang id ang bawat bukas na form.

**Pinakamahirap na desisyon:** Ano ang gagawin kapag pinindot ang save, nawala ang signal, at pinindot ulit? Hindi alam ng phone kung umabot ang una. Kaya iisa ang id ng form, at bago mag-save ulit, tinatanggal muna ang posibleng naiwan. Isa lang ang matitira, at iyon ang huling nakasulat sa form.

**Ano ang puwedeng masira**

- Kapag ang edit form ay nagpadala ng lahat ng field, puwede nitong burahin ang ginawa ng ibang phone. Kaya ang due date ay ipinapadala lang kung binago mo.
- Ang bill na tuwing ika-31 ay nagiging 28 sa February. Dapat maalala ang 31 para bumalik sa March.
- Kapag may nagdagdag ng bagong klase ng galaw ng pera, dapat hindi ito mabilang na gastos kung hindi naman.

**3 tanong**

1. Bakit hindi gastos ang nagpautang ka ng ₱500?
2. Bakit dapat isang id lang ang gamit ng isang form kahit ilang beses pinindot?
3. Bakit hindi puwedeng ang app ang magpadala ng singil?

**Mga sagot**

1. Sa iyo pa rin ang pera, nasa ibang tao lang muna. Kung bibilangin itong gastos, at saka mo ibibili pagkabalik, dalawang beses mabibilang ang iisang piso.
2. Ang id ang palatandaan na iisa lang ang gusto mong i-save. Kapag bago ang id bawat pindot, akala ng database ay magkaibang bagay sila.
3. Pera at relasyon iyon. Ikaw dapat ang magdesisyon kung kailan, saan at kung itutuloy. Sinusulat lang ng app ang draft.

## Step 6: Ang buong app sa bagong itsura

**Ano ang ginawa:** Pare-pareho ang itsura ng lahat ng page. Sumubok muna tayo ng bagong itsura na may kapal, pero nang makita mo ang buong app, mas gusto mo ang dati. Kaya ibinalik ang design ng live na Trackr, kasama ang charts, at nanatili ang mga bagong feature. Nadagdag ang "Saan napunta?", isang listahan na sumasagot sa tanong.

**3 importanteng file**

- `src/app/globals.css`: ang mga kulay. Isang palit dito, buong app ang susunod.
- `e2e/look.spec.ts`: binubuksan ang bawat page sa 14 na laki at tinitingnan kung may lumalampas, naputol, sobrang liit, o malabong text.
- `src/components/home/HomeView.tsx`: ang dashboard. Huling naglo-load ang charts para mauna ang mga numero.

**Pinakamahirap na desisyon:** Paano ibabalik ang dating itsura nang hindi nawawala ang mga bagong feature? Hindi puwedeng ibalik na lang ang lumang files, dahil kasama roong mawawala ang quick add at offline. Kaya ang mga kulay, card at button lang ang pinalitan, at hindi ginalaw ang logic.

**Ano ang puwedeng masira**

- Luma ang pictures sa landing page: wala pa roon ang Pwede pa, bills at utang.
- Ang bagong kulay ay puwedeng maging malabo sa dark mode. Sasabihin ng test.

**3 tanong**

1. Bakit ikinukumpara ang Jan 1 hanggang 4 sa Dec 1 hanggang 4, at hindi sa buong December?
2. Bakit mahalaga ang contrast ng text?
3. Bakit huling naglo-load ang charts?

**Mga sagot**

1. Kung apat na araw laban sa buong buwan, laging mukhang nakatipid ka. Hindi patas.
2. Maraming gumagamit ng phone sa ilalim ng araw o malabo ang mata. Kung hindi mabasa, walang silbi ang ganda.
3. Totoong pera at pangalan ang nasa account. Ang demo ay gawa-gawa lahat, at laging pareho ang itsura.

## Step 7: Kahit walang signal

**Ano ang ginawa:** Puwedeng i-install ang Trackr sa home screen. Bumubukas ito kahit walang signal, ipinapakita ang huling numbers, at puwede ka pa ring maglista. Kusang ipinapadala ang mga entry pagbalik ng signal.

**3 importanteng file**

- `src/context/EntryContext.tsx`: ang pila. Itinatago muna sa phone ang entry, saka ipinapakita, saka ipinapadala.
- `src/lib/device.ts`: ang tinatago sa phone (IndexedDB), at ang pagbura nito sa logout.
- `src/sw.js`: ang service worker. Maliit na program sa browser na nagtatago ng pages para bumukas kahit offline.

**Pinakamahirap na desisyon:** Ano ang paniniwalaan kapag may entry na hindi pa naipapadala: ang phone o ang database? Hindi pa alam ng database ang entry, kaya mali pa ang balance nito. Kaya hindi muna tinatanggap ang numbers ng database hanggang maipadala lahat. Hindi tumatalon ang number mo.

**Ano ang puwedeng masira**

- Kapag may bagong page, idagdag ito sa listahan sa `src/sw.js`. Kung hindi, hindi ito bubukas offline.
- Kapag walang login, ang sagot ng database ay "walang laman", hindi error. Kung paniniwalaan, magmumukhang ubos ang pera mo. Kaya hinaharang ito sa `src/lib/supabase.ts`.

**3 tanong**

1. Paano naging isang beses lang ang pagdating ng entry kahit tatlong beses ipinadala?
2. Bakit hindi gumagana offline ang pag-edit?
3. Bakit burado ang data sa phone pag nag-logout?

**Mga sagot**

1. May id na ito mula sa phone. Ang database ay tumatanggap ng isang row lang bawat id. Ang pangalawa ay tinatanggihan, at alam ng app na ang ibig sabihin noon ay nakarating na.
2. Baka binago na ang parehong entry sa ibang phone. Kailangan pang pumili kung sino ang susundin. Bagong entry ay walang kaaway, kaya ligtas.
3. Baka hiram ang phone, o ibebenta. Pera mo iyon, kaya walang dapat maiwan.

## Step 8: Buwanang resibo

**Ano ang ginawa:** Sa Insights, may "Gawing resibo". Nagiging mahabang resibo ang buwan mo, na puwedeng i-save o i-share bilang picture.

**3 importanteng file**

- `src/lib/resibo.ts`: kung ano ang nakasulat sa resibo. Walang drawing dito, kaya madaling i-test.
- `src/components/insights/drawReceipt.ts`: ang nagdo-drawing sa canvas.
- `src/lib/copy/`: ang mga nakakatawang linya, sa `resibo`. Puwede mong palitan.

**Pinakamahirap na desisyon:** Ano ang hindi dapat lumabas sa picture? Kapag na-share na, hindi na mababawi. Kaya percent muna ang lumalabas, at kahit ang category na ikaw ang nag-type ay nagiging "Other", dahil baka pangalan iyon ng tao.

**Ano ang puwedeng masira**

- Kapag nagdagdag ng bagong category, kailangan din ng nakakatawang pangalan sa `copy.ts`. Sasabihin ng TypeScript o ng test.
- Ang letra sa canvas ay kailangang hintaying mag-load. Kung hindi, ibang font ang lalabas.

**3 tanong**

1. Bakit hindi puwedeng basta i-round ang bawat percent?
2. Bakit walang biro kapag ubos na ang pera?
3. Bakit hiwalay ang `resibo.ts` at `drawReceipt.ts`?

**Mga sagot**

1. Tatlong pantay na gastos ay 33% bawat isa, 99% lang ang total. Kaya ibinibigay ang kulang sa may pinakamalaking sobra: 34, 33, 33.
2. Nakaka-stress na iyon. Ang biro ay para sa magaan na araw, hindi para sa may problema.
3. Ang una ay may tamang sagot, kaya may test. Ang pangalawa ay itsura, kaya tinitingnan ng mata.

## Step 9: Mas mabilis

**Ano ang ginawa:** Sinukat muna ang app na may 5,000 entries sa mabagal na phone at signal. Saka inayos ang tatlong pinakamabagal.

**3 importanteng file**

- `src/lib/money.ts`: isang beses na lang ginagawa ang formatter ng piso, hindi bawat halaga.
- `src/lib/fetchAll.ts`: sabay-sabay na hinihingi ang mga susunod na pahina ng entries.
- `src/lib/zod.ts`: iniwan ang mga error message sa 50 wika na hindi natin gamit.

**Pinakamahirap na desisyon:** Hanggang saan? Puwede pang gawing virtual list ang Listahan, pero dagdag na package at komplikasyon iyon. Mula 3.3 segundo, 0.2 na lang ang bawat letra sa search, kaya tama na muna.

**Ano ang puwedeng masira**

- Kapag may gumamit ulit ng `toLocaleString` sa loob ng mahabang listahan, babagal ulit.
- Kapag in-import ang zod bilang `{ z }`, babalik ang 50 wika.

**3 tanong**

1. Bakit sukat muna bago ayos?
2. Bakit mabagal ang `toLocaleString` sa loob ng loop?
3. Bakit ang unang pahina ng entries ay hinihintay muna bago hingin ang iba?

**Mga sagot**

1. Madalas mali ang hula. Akala natin ang bigat ng code, pero ang pinakamabagal pala ay ang pag-format ng piso.
2. Gumagawa ito ng bagong formatter tuwing tatawagin. 5,000 beses iyon sa bawat letra na tina-type mo.
3. Karamihan ay wala pang 1,000 entries. Kung hihingi agad ng lima, apat ang sayang.

## Dalawang wika: English at Filipino

**Ano ang nangyari:** Bawat salita ng app ay nasa dalawang listahan na magkapareho ang laman. Kapag pinindot ang EN o FIL, iba na ang listahang binabasa ng buong app.

**3 importanteng file**

- `src/lib/copy/en.ts` at `fil.ts`: ang mga salita. Dito ka mag-e-edit.
- `src/lib/copy/index.ts`: alin ang napili, at kung saan ito naka-save.
- `src/hooks/useCopy.ts`: ang ginagamit ng components para mag-update agad ang screen.

**Pinakamahirap na desisyon:** Package ba o sariling gawa? Dalawang wika lang at walang magkaibang URL, kaya sapat na ang dalawang object. TypeScript na ang nagbabantay kung may kulang.

**Ano ang puwedeng masira**

- Kapag kinuha ang salita sa taas ng file, hindi na ito magbabago kahit magpalit ng wika.
- Kapag may bagong text na isinulat diretso sa component, English lang iyon palagi.

**3 tanong**

1. Bakit may `useCopy()` at may `words()` pa?
2. Bakit hindi isinasalin ang mga category gaya ng Food?
3. Ano ang mangyayari kapag may idinagdag ka sa `en.ts` pero nakalimutan sa `fil.ts`?

**Mga sagot**

1. Ang `useCopy()` ay para sa components, para mag-render ulit. Ang `words()` ay para sa labas ng React, gaya ng toast at form errors.
2. Naka-save ang mga iyon sa database. Kung isasalin, hindi na magtutugma ang mga luma at bago.
3. Magka-error ang typecheck, kaya hindi ito makakalusot.
