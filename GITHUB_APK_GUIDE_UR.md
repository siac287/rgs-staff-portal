# GitHub se Android APK banana (step by step)

Is mein PC par kuch install nahi karna. GitHub ka server khud APK bana kar deta hai.

## A. Pehli dafa (sirf ek baar)

1. **github.com** par jayen, account banayen (Sign up) ya login karein.
2. Upar right mein **+** > **New repository** dabayen.
   * Repository name: `rgs-staff-portal`
   * **Private** chunein (school ka code sab ko na dikhe).
   * **Create repository** dabayen.
3. Naye khali repository ke page par **"uploading an existing file"** ka link dabayen.
4. PC par `RGS_Mobile_Android_Project.zip` ko **Extract** karein. Extract hone wale `RGS_Mobile` folder ko kholein. Is ke **andar ki sari cheezein** (`app`, `.github`, `github_workflow_copy`, `build.gradle`, `settings.gradle`, `gradle.properties`, `README_MOBILE.md`, ... ) select karein (Ctrl+A) aur browser ke upload box mein **drag & drop** karein. (`RGS_Mobile` folder khud nahi, uske andar ka saman.)
5. Neeche **Commit changes** (hara button) dabayen. Upload khatam hone ka intezar karein.
6. **Zaroori check:** repository mein `.github/workflows/build-apk.yml` nazar aani chahiye.
   Agar `.github` upload nahi hua: **Add file > Create new file** > naam ke box mein likhein `.github/workflows/build-apk.yml` (slash likhte hi folder ban jate hain) > `github_workflow_copy/build-apk.yml` ki poori likhai copy karke paste karein > **Commit changes**.

## B. APK ban'na

1. Repository ke upar **Actions** tab dabayen. Agar "Workflows aren't being run" likha ho to **I understand my workflows, go ahead and enable them** dabayen.
2. Left mein **Build Android APK** > agar khud shuru na hua ho to right par **Run workflow** > **Run workflow**.
3. Peela gola = ban raha hai (5-10 minute). **Hara tick** = ban gayi. Laal **X** = error: us run par click karein, laal step kholein, aur uska **screenshot mujhe bhej dein**.

## C. APK utarna

* **Tareeqa 1 (aasan):** repository ke main page par right side **Releases** > **RGS Staff Portal (latest APK)** > neeche **Assets** mein **RGS-Staff-Portal.apk** par click.
* **Tareeqa 2:** **Actions** > us hare run par click > neeche **Artifacts** > **RGS-Staff-Portal-APK** (zip hogi, Extract karein).

Private repository mein download ke liye GitHub login chahiye. PC par download karke phone ko **USB / WhatsApp / Bluetooth** se bhej dena sab se aasan hai.

## D. Phone par lagana

1. Phone mein `RGS-Staff-Portal.apk` kholein.
2. Jab phone "Install unknown apps" ka kahe, **Settings** > us app (Files / WhatsApp / Chrome) ke liye **Allow** karein, wapas aa kar **Install**.
3. App kholein > school computer ka address (`192.168.1.20:8080`, jo Website Management / System Management mein likha hai) > **Connect** > apna user name / password > **Login**. Phone **school Wi-Fi** par ho.
4. Pehli dafa login ke baad app apna data phone mein save kar leti hai (ye sync hone mein kuch second lagte hain). Ab Wi-Fi ke baghair bhi app khul jati hai.

## E. Offline kaam kaise test karein

1. Phone ka Wi-Fi band karein. App kholein: footer mein **Offline** likha aayega, profile aur pichli attendance nazar aayegi.
2. Attendance ke dauran **Mark Attendance** karein: "saved on this phone" ka message aur **Waiting to send** nazar aayega.
3. Wi-Fi dobara on karein (school network). Kuch second mein "sent to the school" aa jata hai. School computer ke **Staff Attendance** mein asal waqt ke saath `Face (Mobile, offline)` likha hoga.

## F. App update karna

Repository mein koi file badalne (ya nayi upload karne) ke baad **Commit** karte hi naya build khud shuru hota hai. Nayi APK purani app ke upar install ho jati hai aur data nahi jata (signing key hamesha wahi hai).
