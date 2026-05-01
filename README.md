# TaskFlow - Kanban Proje Yönetim Tahtası

TaskFlow, küçük yazılım ekipleri için hazırlanmış Trello benzeri bir Kanban uygulamasıdır. Kullanıcılar hesap oluşturabilir, board ekleyebilir, sütun ve kart yönetebilir, kartları sürükle-bırak ile taşıyabilir ve sıralamayı sayfa yenilense bile koruyabilir.

## Çalıştırma

```bash
node server.js
```

Uygulama varsayılan olarak `http://localhost:4173` adresinde çalışır.

## Vercel

Bu proje bağımlılıksız statik uygulamadır. Vercel için `vercel.json` hazırdır:

- Build command: `node scripts/build.js`
- Output directory: `dist`

## Teknik Kararlar

- Sürükle-bırak: Tarayıcı yerleşik HTML Drag and Drop API kullanıldı. Paket boyutu sıfır, destek geniş, Vercel dağıtımı risksiz. Mobilde yerleşik DnD tutarsız olabildiği için kart aksiyon menüsüne “Taşı” modu ve yukarı/aşağı sıralama kontrolleri eklendi.
- Veri saklama: Demo kapsamı için `localStorage` kullanıldı. Board, sütun, kart ve aktivite ilişkileri tek bir sürümlü veri modelinde tutulur.
- Sıralama: Her sütun kart kimliklerini kendi `cardIds` dizisinde saklar. Taşıma sırasında sadece ilgili diziler güncellenir; böylece sayfa yenilense de sıra korunur.
- Veri modeli: `user -> boards -> columns -> cards` ilişkisi korunur. Board sütun sırasını `columnIds`, sütun kart sırasını `cardIds` ile yönetir.
- Mobil kullanılabilirlik: Board yatay kaydırılır, kart ve sütun işlemleri butonlarla erişilebilir. Sürükleme kullanılamayan cihazlarda taşıma modu aynı işi yapar.
