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
