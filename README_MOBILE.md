# RGS Staff Portal - Android app (alag setup)

Yeh phone app school ke computer wale **RGS School Management System** se school Wi-Fi par judti hai. Staff apna profile dekhta hai, apni attendance dekhta hai,
aur **chehre (face) se Mark Attendance** karta hai. Attendance computer wali Staff Attendance mein usi waqt aa jati hai (time in, baad mein time out).

Design: screenshots wala layout (header, tiles, profile card, Personal / Official / Education tabs) lekin **RGS ke apne rang**: maroon (#8b1e1e) aur gold (#f5a623), jo computer software ka UI hai.

## 1. School computer (ek dafa)
1. Naya `RGS_School_Management_System_with_Website.zip` wala software chalayen (is mein `mobile_api.py` shamil hai). Software computer par chalta rehna chahiye.
2. Windows Firewall ka sawal aaye to **Allow** karein (jaise website ke liye karte hain). Router par "AP / client isolation" band ho, warna phone computer tak nahi pahunchega.
3. Computer ka address wohi hai jo Website Management mein dikhta hai, jaise `192.168.1.20:8080`.
4. **Har staff ka login:** Staff > Employee profile mein us employee ka login banayen (user name + password). Phone usi login se chalta hai.
   **Phone ke rights:** System Management > Users > us user ko edit karein > naya section **Mobile App (Android staff app)**. Section ko *Full access* dein (ya sirf dekhne ke liye *View only*),
   aur andar ke options *No / View / Allowed* se tay karein:
   * *Phone app: own profile* - apna profile dekh sake.
   * *Phone app: own attendance history* - apni attendance dekh sake.
   * *Phone app: face register and Mark Attendance* - chehra register kare aur attendance lagaye (yeh **Full access** maangta hai; View only kaafi nahi).
   Jis user ko koi right nahi, woh app mein login nahi kar sakta. Rights badalte hi app mein foran lag jate hain (app sirf wohi tiles dikhati hai jo allow hon). **Purane logins par yeh rights khud nahi lagte, har staff user ko ek dafa tick karna hoga.**
   Computer software ke menu mein "Mobile App" ka koi page nahi; yeh sirf phone app ke rights hain.
4b. **Attendance ke waqt:** Staff > Staff Attendance > naya tab **Phone app times**. Chaar waqt likhein: Check-in kab se kab tak, Check-out kab se kab tak (jaise 07:30-09:00 aur 13:30-15:30).
   * Check-in sirf check-in ke waqt mein lagti hai, check-out sirf check-out ke waqt mein. Is ke bahar koi staff attendance nahi laga sakta (message mein waqt likha aata hai).
   * Dobara koshish par (chahe check-in ho ya check-out) message aata hai: **"Attendance already marked."**
   * Check-out sirf us din lagti hai jis din check-in lagi ho. Check-in ke baghair check-out nahi lagti (office ko batayen, woh manual theek kar de).
   * Staff Attendance mein wohi asli waqt (computer ki ghari) likha jata hai. Jab tak yeh waqt save na hon, phone se attendance sab ke liye band rehti hai.
5. **Face ke models:** pehli dafa face use hone par software khud 2 chhoti files internet se download karta hai (OpenCV YuNet + SFace, kul ~40 MB) folder
   `...\RGS School Management System\models\` mein. Agar computer par internet nahi to yeh 2 files kisi aur computer se la kar usi folder mein rakh dein:
   `face_detection_yunet_2023mar.onnx` aur `face_recognition_sface_2021dec.onnx` (opencv_zoo ke `models/face_detection_yunet` aur `models/face_recognition_sface`).
6. Har employee ki **passport photo** software mein maujood honi chahiye (face register karte waqt isi se milaya jata hai).

## 1b. Offline kaam (naya, version 1.1.0)
* **Pehli dafa** school Wi-Fi se login zaroori hai. Is ke baad app ke andar ye data phone mein save rehta hai: profile, photo, pichle 3 mahine ki attendance, check-in/check-out ke waqt, aur face registered hone ki maloomat.
* Uske baad **bagair school connection ke bhi** app khulti hai aur login ho jata hai (password phone par sirf salted hash ki shakal mein, asli password kahin save nahi hota). Agar office ne password badal diya ya login band kar diya to agli dafa connect hone par purana offline login khud khatam ho jata hai.
* **Offline Mark Attendance:** agar school computer tak connection na ho, to chehre ki 4 tasveerein phone mein save hoti hain ("Waiting to send") aur waqt **school computer ki ghari + phone ke stopwatch** se likha jata hai (phone ki date/time badalne se fayda nahi; phone restart ya ghari 10 minute se zyada badalne par offline attendance band, ek dafa Wi-Fi se connect karna parta hai).
* **Auto push:** jaise hi phone school computer tak pahunchta hai (app khulne par, Wi-Fi milne par, ya har minute) pending attendance khud chali jati hai. Computer chehra tab check karta hai; Staff Attendance mein "Entered By" = `Face (Mobile, offline)` aur asal waqt (jo phone par laga tha) likha jata hai. Result app ke Home par "Messages from the school" mein aata hai.
* Server har item ko ek hi dafa leta hai (dobara bhejne se duplicate nahi banta). 3 din se purani offline attendance qabool nahi hoti. Footer mein Connected / Offline aur "N waiting to send" nazar aata hai.
* Face **register** karna hamesha school Wi-Fi par hota hai (photo se milana computer par hota hai).
* App ka Drawer > **Remove my data from this phone**: phone se is staff ka saara saved data (aur na bheji hui attendance) mita deta hai. **Log out** sirf login band karta hai; saved data offline login ke liye rehta hai.

## 2. APK banana (Windows PC, internet ke saath)
`RGS_Mobile` folder mein **build_apk.bat** par double click karein. Yeh Java (agar na ho), Android tools aur Gradle khud download kar ke
`RGS-Staff-Portal.apk` bana deta hai. Pehli dafa 10-20 minute lag sakte hain.
Doosra tareeqa: folder ko Android Studio mein kholein aur *Build > Build APK(s)* dabayen.

### APK GitHub se banana
Dekhein **GITHUB_APK_GUIDE_UR.md** (step by step). Is folder ko GitHub repository mein upload karein; `.github/workflows/build-apk.yml` khud APK bana deta hai. Sab builds ek hi signing key (`app/rgs-staff.jks`) se bante hain, is liye nayi APK purani app ke **upar** install hoti hai aur data nahi jata.

## 3. Phone par lagana
APK file phone mein bhejein (USB, WhatsApp, Bluetooth), kholein, "Install unknown apps" allow karein. Phone ko **school Wi-Fi** se jorein.
App kholein > school computer ka address likhein (`192.168.1.20:8080`) > Connect > apna user name / password > Login.

## 4. Face attendance kaise chalti hai
* **Register Face:** employee ek dafa 6 tasveerein (seedha, muskura kar, thora left, thora right...) deta hai. Software check karta hai ke yeh chehra office mein registered photo se milta hai,
  warna register nahi hota (koi aur apne account par kisi ka chehra register na kare).
* **Mark Attendance:** pehle app computer se poochti hai ke abhi check-in ka waqt hai, check-out ka, ya band (ya pehle se lag chuki). Sirf khule waqt par camera khulta hai; button par 4 tasveerein li jati hain
  (palak jhapakne ko kaha jata hai) aur software sirf **usi employee** ke registered chehre se milata hai (1:1). Waqt hamesha **computer ki ghari** ka lagta hai, phone ka nahi.
* 6 nakam koshishon ke baad 10 minute ke liye rok lagti hai. Har kaam Activity Log mein "Mobile App" ke naam se likha jata hai. Staff Attendance mein "Entered By" = `Face (Mobile)`.
* Password badalne ya login band karne par phone ka purana login khud khatam ho jata hai.

## 5. Zaroori hadood (sach)
* Minimum Android: **5.0 (API 21)**. Camera ke liye phone mein "Android System WebView" / Chrome updated hona chahiye.
* Yeh app yahan (development machine par) **compile nahi ki ja saki**: wahan Android SDK aur internet nahi tha. App ka page (HTML/JS) aur computer wala hissa (API, face, attendance)
  browser mein asli server ke saath test hue hain, lekin APK ka Java wrapper (`MainActivity.java`) aur `build_apk.bat` pehli dafa aap ke PC / phone par chalenge.
  Agar build mein koi error aaye to error ka photo bhej dein, theek kar dunga.
* Face matching asli face models ke saath is machine par test nahi ho saki (models download nahi ho sakte the). Pehle 2-3 staff par aazma kar dekhein.
* Yeh **asli liveness detection nahi** hai: kisi ki saaf photo / video phone ke saamne rakh kar koshish ki ja sakti hai. Is liye attendance ko Principal / office ki nigrani mein rakhein.
  (Agle qadam ke taur par har attendance ki tasveer office ko dikhane ka option banaya ja sakta hai.)
* Sirf school network par chalta hai; internet se is tak koi nahi pahunch sakta.

## 6. "NumPy ... X86_V2" ka error (purane processor wale computer)
Naye NumPy (2.3 aur upar) purane processors par nahi chalte. `requirements.txt` mein ab `numpy>=1.26,<2.3` hai, aur software ab is masle ke bawajood **start hota hai**
(sirf face attendance band rehti hai aur phone ko wajah ka message milta hai). Face attendance us computer par chalane ke liye software ko naye requirements se dobara build karein (`build_windows.bat`).
