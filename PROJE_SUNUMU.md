# TaskFlow Sunum Notları

## Problem

Küçük yazılım ekipleri görevlerini hızlıca planlayabilecekleri, kartları sütunlar arasında taşıyabilecekleri ve sayfa yenilendiğinde sıralamayı kaybetmeyecekleri sade bir Kanban aracına ihtiyaç duyuyor.

## Çözüm

TaskFlow; hesap oluşturma, board yönetimi, sütun ekleme, kart oluşturma, kart detaylarını düzenleme, sürükle-bırak taşıma, mobil taşıma modu ve aktivite geçmişi sunan statik bir web uygulamasıdır.

## Öne Çıkan Özellikler

- Kullanıcı hesabı oluşturma ve giriş/çıkış akışı
- Birden fazla board oluşturma
- Board içinde sütun ve kart ekleme
- Kart başlığı, açıklaması, etiketi, sorumlusu ve teslim tarihini düzenleme
- Kartları sürükle-bırak ile sütunlar arasında taşıma
- Kart ve sütun sıralamasını değiştirme
- Sayfa yenilenince veriyi ve sıralamayı koruma
- Mobil cihazlar için alternatif taşıma modu

## Teknik Yaklaşım

Veriler `localStorage` içinde saklanır. Boardlar sütun sırasını `columnIds`, sütunlar kart sırasını `cardIds` dizisiyle tutar. Bu model hem ilişkiyi sade tutar hem de taşıma sonrası tüm kartları yeniden hesaplama ihtiyacını azaltır.

## Sürükle-Bırak Kararı

Bu proje için tarayıcı yerleşik HTML Drag and Drop API kullanıldı. Artıları: ek bağımlılık yok, paket boyutu sıfır, masaüstünde hızlı ve Vercel dağıtımı basit. Eksileri: mobil cihazlarda tutarsız davranabilir ve gelişmiş erişilebilirlik için ek iş ister. Bu nedenle mobilde kart menüsünden çalışan “taşıma modu” ve yukarı/aşağı sıralama butonları eklendi.

Alternatif olarak `dnd-kit` modern, aktif geliştirilen ve erişilebilirlik tarafı güçlü bir React çözümüdür. Daha büyük ve uzun ömürlü bir React uygulamasında ilk tercih olurdu. `react-beautiful-dnd` artık bakımda olmadığı için tercih edilmez. SortableJS hafif ve pratik olsa da React veri modeliyle uyum için daha dikkatli entegrasyon ister.

## 48 Saatlik Öncelik

Öncelik çok özellik eklemek yerine temel Kanban deneyimini sağlam kurmaktı: doğru veri modeli, kalıcı sıralama, anlaşılır taşıma davranışı, mobil kullanılabilirlik ve Vercel’e uygun sade dağıtım.

## Yayınlama

Proje Vercel’e hazırdır. `vercel.json` dosyası build komutunu ve çıktı klasörünü tanımlar.

- Build command: `node scripts/build.js`
- Output directory: `dist`
