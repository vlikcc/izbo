/* eslint-disable */
// @ts-nocheck — ilkokul-platformu prototipinden (js/content-sinif3-temalar.js, js/data.js) olduğu gibi taşındı.
// Mantık bilerek değiştirilmedi; yalnızca görsel ve sayfa yolları /kampus/ altına alındı.
//
// 3. sınıf Fen Bilimleri · 1. Ünite: Bilimsel Keşif Yolculuğu — FB.3.1.1 Bilimsel Bilgiye Ulaşma Yolları.
// - Konu Anlatımı: 7 aşamalı etkileşimli video; her aşama kendi sayfası (public/kampus/anlatim/fen3-bilimsel-bilgi/asama-N),
//   ortak dosyalar .../ortak. Oynatıcı: stops/PageLesson.tsx.
// - Alıştırmalar: zengin Fen etkinlikleri (fen-sort, fen-kids, fen-remote, fen-puzzle, fen-efe, fen-wordsearch,
//   fen-rocket-tf). Çizim: stops/fenEx.ts, ekran: stops/FenExercises.tsx.
// - Konu Özeti: çok sayfalı resimli defter notu (summary.notebook). Çizim: stops/defter.ts.
// İçerik değişince sunucu kataloğu yeniden üretilmeli: node scripts/kampus/export-catalog.mjs
import { COURSES, MEB_PLAN, TOPICS, TOPIC_PLANETS } from './data';

(() => {
  const ch = (id, prompt, options, answer, explain) => ({
    id, type: 'choice', prompt,
    options: Array.isArray(options[0]) ? options.map(([v, label]) => ({ v: String(v), label: String(label) })) : options.map(x => ({ v: String(x), label: String(x) })),
    answer: String(answer), explain
  });
  // İpucu (hints) yalnızca ilk satırdır ve cevabı söylemez; ikinci satır cevabı açıklar, yalnızca çözüm ekranında (explain) görünür.
  const hint = h => (h || []).slice(0, 1);
  const tf = (id, prompt, answer, h) => ({ id, type: 'tf', prompt, answer, hints: hint(h), explain: h });
  const sk = (skill, list) => list.map(q => ({ ...q, skill }));
  const base = (course, title, code, learned, homeTip) => ({
    course, title, code, learned, homeTip,
    watch: [{ text: learned, visual: title }],
    practice: [], check: []
  });

  Object.assign(TOPIC_PLANETS, {
    'fen3-bilimsel-bilgi': { badge: 'Keşif Yolcusu', icon: '🔬', color: '#1E88E5', art: '/kampus/assets/patika/gezegen-fen3-bilimsel-bilgi.png' }
  });

  const FEN3_TOPICS = {
    // ==================== 3. SINIF FEN BİLİMLERİ · 1. ÜNİTE: BİLİMSEL KEŞİF YOLCULUĞU ====================
    'fen3-bilimsel-bilgi': {
      ...base('3-fen', 'Bilimsel Bilgiye Ulaşma Yolları', 'FB.3.1.1',
        'Bilimsel bilgiye ulaşırken gözlem, tahmin, deney, model oluşturma ve veri toplamayı öğrendin',
        'Evde su ve şampuanla baloncuk yaparken "Daha az su koyarsak ne olur?" diye tahmin edip birlikte deneyerek gözlemleyin.'),
      // Konu Anlatımı: 7 aşamalı etkileşimli video (her aşama kendi sayfası; ortak dosyalar anlatim/fen3-bilimsel-bilgi/ortak).
      // Aşama, sonundaki "Neler öğrendik?" soruları bitince tamamlanmış sayılır.
      lesson: ['Merak', 'Araştırma', 'Gözlem Yapma', 'Modelleme ve Deney Yapma', 'Veri Toplama ve Kaydetme',
        'Çıkarım Yapma ve İletişim Kurma', 'Yöntem Belirleme'
      ].map((text, i) => ({ text, page: `/kampus/anlatim/fen3-bilimsel-bilgi/asama-${i + 1}/index.html` })),
      exercises: sk('Bilimsel bilgiye ulaşma yolları', [
        {
          id: 'fb1-a1',
          type: 'fen-sort',
          prompt: 'Kartları “Bilimsel Bilgiye Ulaşma Yolu” ve “Bilimsel Yol Değil” kutularına ayıralım.',
          question: 'Hangi kartlar bilimsel bilgiye ulaşmanın bir yolu? Her kartı seçip doğru düğmeye basarak raflara ayıralım.',
          items: [
            { key: 's1', label: 'Gözlem Yapma',    cat: 'yes' },
            { key: 's2', label: 'Şans Oyunu',      cat: 'no'  },
            { key: 's3', label: 'Deney Yapma',     cat: 'yes' },
            { key: 's4', label: 'Model Oluşturma', cat: 'yes' },
            { key: 's5', label: 'Rastgele Seçim',  cat: 'no'  },
            { key: 's6', label: 'Belge Taraması',  cat: 'yes' },
            { key: 's7', label: 'İletişim Kurma',  cat: 'yes' },
            { key: 's8', label: 'Resim Boyama',    cat: 'no'  }
          ],
          hints: [
            'Bilimsel bilgiye ulaşırken merak ettiğimiz soruya kanıt ararız; şansa ya da eğlenceye dayalı işler bu grupta değildir.',
            'Şans Oyunu, Rastgele Seçim ve Resim Boyama bilimsel bilgiye ulaşma yolları değildir.'
          ],
          praise: 'Harika! Bilimsel yollarla diğer etkinlikleri tam doğru ayırdın.'
        },
        {
          id: 'fb1-a2',
          type: 'fen-kids',
          prompt: 'Her çocuğun kullandığı bilimsel yolu başının üstündeki kutuya yerleştirelim.',
          question: 'Araştırma ekibinde kim hangi yöntemi kullanıyor? Bir karaktere dokunalım. Ne yaptığını okuyup kullandığı yöntemin rozetini seçelim.',
          
          items: [
            { key: 'oguz', name: 'Oğuz', img: '/kampus/assets/alistirma/fen3-bilimsel-bilgi/p2-oguz.png', speech: 'Salyangozu büyüteçle dikkatlice izliyorum.', answer: 'Gözlem yapma' },
            { key: 'ayca', name: 'Ayça', img: '/kampus/assets/alistirma/fen3-bilimsel-bilgi/p2-ayca.png', speech: 'Anneanneme eskiden hangi oyunları oynadığını soruyorum.', answer: 'İletişim kurma' },
            { key: 'mete', name: 'Mete', img: '/kampus/assets/alistirma/fen3-bilimsel-bilgi/p2-mete.png', speech: 'İki farklı kâğıttan uçak yapıp hangisinin daha uzağa uçtuğunu ölçüyorum.', answer: 'Deney yapma' },
            { key: 'sema', name: 'Sema', img: '/kampus/assets/alistirma/fen3-bilimsel-bilgi/p2-sema.png?v=2', speech: 'Yeşil muzlar birkaç güne sararır bence.', answer: 'Tahmin etme' }
          ],
          options: ['Tahmin etme', 'Model oluşturma', 'Gözlem yapma', 'Belge taraması', 'Deney yapma', 'İletişim kurma'],
          decoys: ['Model oluşturma', 'Belge taraması'],
          hints: [
            'Her çocuğun elindeki nesneye ve sözüne bak: biri izliyor, biri soruyor, biri test ediyor, biri olacakları önceden düşünüyor.',
            'Büyüteçle izlemek Gözlem yapma, sorup dinlemek İletişim kurma, test etmek Deney yapma, önceden söylemek Tahmin etmedir.'
          ],
          praise: 'Süpersin! Dört çocuğun kullandığı bilimsel yolu da tam isabet buldun.'
        },
        {
          id: 'fb1-a3',
          type: 'fen-remote',
          prompt: 'Kumandadaki cümleleri okuyalım. Araştırma yaparken uygun olan davranışları seçelim.',
          question: 'Sema araştırma yaparken hangi adımları izlemeli?',
          steps: { start: 'Sema’nın planına eklemek istediğimiz adımlara dokunalım.', next: 'Plana eklemek istediğimiz başka adım var mı? Hazırsak “Kontrol et” düğmesine basalım.' },
          bubble: 'Bilim ekranını açmak için doğru araştırma davranışlarını seçelim!',
          img: '/kampus/assets/alistirma/fen3-bilimsel-bilgi/p3-bilim-kasifi.png?v=2',
          items: [
            { key: 'r1', text: 'Merak ettiğim soru için güvenilir kaynakları incelerim.', correct: true },
            { key: 'r2', text: 'Tahminim tutmazsa araştırmayı yarım bırakırım.', correct: false },
            { key: 'r4', text: 'Bilgiye ulaşmak için mutlaka laboratuvarda deney yaparım.', correct: false },
            { key: 'r3', text: 'Ölçüm ve gözlemlerimi düzenli olarak not alırım.', correct: true },
            { key: 'r6', text: 'Araştırmada her zaman tek bir yolla yetinirim.', correct: false },
            { key: 'r5', text: 'Elde ettiğim bulguları karşılaştırıp sonuca ulaşırım.', correct: true },
            { key: 'r7', text: 'Konuya göre farklı bilimsel yolları birlikte kullanabilirim.', correct: true },
            { key: 'r8', text: 'Başkalarına soru sorarak bilimsel bilgi öğrenilemez.', correct: false }
          ],
          hints: [
            'Hangi davranışlar güvenilir bilgi toplamamıza ve topladığımız bilgileri değerlendirmemize yardım eder?',
            'Güvenilir kaynak inceleme, düzenli not alma, bulguları karşılaştırma ve farklı yolları birlikte kullanma doğru davranışlardır.'
          ],
          praise: 'Harika! Sema’nın araştırma planı hazır; uygun adımların hepsini seçtin.'
        },
        {
          id: 'fb1-a4',
          type: 'fen-puzzle',
          prompt: 'Cümlelerdeki boşlukları alttaki yapboz parçalarıyla tamamlayalım.',
          question: 'Cümlelerdeki boşluklara hangi kavramlar gelir?',
          steps: { start: 'Alttan bir yapboz parçası seçelim.', selected: 'Şimdi bu parçanın tamamladığı cümleye dokunalım.' },
          items: [
            { key: 'z1', num: 1, before: 'Ölçerek veya gözlem yaparak elde ettiğimiz bilgilere', after: 'denir.', answer: 'veri' },
            { key: 'z2', num: 2, before: 'Farklı kaynaklardan bilgi bulup bir araya getirmek', after: 'sürecidir.', answer: 'veri toplama' },
            { key: 'z3', num: 3, before: 'İki sonucun benzer ve farklı yönlerini belirlemek', after: 'yapmaktır.', answer: 'karşılaştırma' },
            { key: 'z4', num: 4, before: 'Elde edilen bulgulara dayanarak bir sonuca varmak', after: 'yapmaktır.', answer: 'çıkarım' }
          ],
          options: ['karşılaştırma', 'model', 'veri toplama', 'çıkarım', 'tahmin', 'veri'],
          decoys: ['model', 'tahmin'],
          hints: [
            'Cümledeki anahtar ifadelere bak: “elde ettiğimiz bilgiler”, “bir araya getirmek”, “benzer ve farklı yönler”, “sonuca varmak”.',
            'Benzer ve farklı yönleri belirlemek karşılaştırma, bulgulardan sonuca ulaşmak ise çıkarım yapmaktır.'
          ],
          praise: 'Bravo! Tüm yapboz parçaları yerlerine tam oturdu.'
        },
        {
          id: 'fb1-a5',
          type: 'fen-efe',
          prompt: 'Oğuz’un araştırmasındaki her adımı uygun kavramla eşleştirelim.',
          question: 'Oğuz’un araştırmasındaki her adım hangi kavrama uyuyor?',
          steps: { start: 'Oğuz’un ilk adımını okuyalım, sonra alttan uygun kavramı seçelim.', selected: 'Bu kavram hangi adıma uyuyor? O adımın kutusuna dokunalım.' },
          img: '/kampus/assets/alistirma/fen3-bilimsel-bilgi/p5-oguz-top.jpg',
          cardTitle: 'Oğuz’un Top Araştırması',
          imgAlt: 'Oğuz topu çim ve sert zeminde zıplatıyor',
          items: [
            { key: 'e1', num: 1, text: 'Topun sert zeminde daha yükseğe zıplayacağını düşündü.', answer: 'Tahmin etme' },
            { key: 'e2', num: 2, text: 'Topu aynı yükseklikten çime ve sert zemine bıraktı.', answer: 'Deney yapma' },
            { key: 'e3', num: 3, text: 'Topun çimde 35 cm, sert zeminde 85 cm yüksekliğe zıpladığını defterine yazdı.', answer: 'Veri kaydetme' },
            { key: 'e4', num: 4, text: '“Top sert zeminde daha yükseğe zıplar.” sonucuna vardı.', answer: 'Çıkarım yapma' }
          ],
          options: ['Veri kaydetme', 'Model oluşturma', 'Çıkarım yapma', 'Tahmin etme', 'Belge taraması', 'Deney yapma'],
          decoys: ['Model oluşturma', 'Belge taraması'],
          hints: [
            'Okların yönünü takip et: Önce düşündü, sonra denedi, sayıları yazdı ve en sonunda sonuca vardı.',
            'Sayıları deftere yazmak Veri kaydetme, bulgulardan sonuca varmak Çıkarım yapmadır.'
          ],
          praise: 'Tebrikler! Oğuz’un araştırma şemasını doğru sırayla tamamladın.'
        },
        {
          id: 'fb1-a6',
          type: 'fen-wordsearch',
          prompt: 'Bulmacadaki yedi kelimeyi bulalım. Kalan harflerden gizli şifreyi okuyalım.',
          question: 'Bulmacada hangi bilimsel kavramlar saklı?',
          grid: [
            ['B','G','Ö','Z','L','E','M'],
            ['M','İ','L','İ','M','İ','V'],
            ['O','D','E','N','E','Y','E'],
            ['D','N','S','A','N','I','R'],
            ['E','B','E','L','G','E','İ'],
            ['L','T','A','H','M','İ','N'],
            ['Ç','I','K','A','R','I','M']
          ],
          words: [
            { word: 'GÖZLEM',  cells: [[0,1],[0,2],[0,3],[0,4],[0,5],[0,6]] },
            { word: 'MODEL',   cells: [[1,0],[2,0],[3,0],[4,0],[5,0]] },
            { word: 'VERİ',    cells: [[1,6],[2,6],[3,6],[4,6]] },
            { word: 'DENEY',   cells: [[2,1],[2,2],[2,3],[2,4],[2,5]] },
            { word: 'BELGE',   cells: [[4,1],[4,2],[4,3],[4,4],[4,5]] },
            { word: 'TAHMİN',  cells: [[5,1],[5,2],[5,3],[5,4],[5,5],[5,6]] },
            { word: 'ÇIKARIM', cells: [[6,0],[6,1],[6,2],[6,3],[6,4],[6,5],[6,6]] }
          ],
          secretCoords: [[0,0],[1,1],[1,2],[1,3],[1,4],[1,5],[3,1],[3,2],[3,3],[3,4],[3,5]],
          secretSplit: 5,
          praise: 'Şifre çözüldü: BİLİM İNSANI! Tüm kavramları ustaca buldun.'
        },
        {
          id: 'fb1-a7',
          type: 'fen-rocket-tf',
          prompt: 'Her cümleyi okuyalım. Cümle doğruysa D roketini, yanlışsa Y roketini cümlenin başındaki roketin üzerine sürükleyip bırakalım.',
          question: 'Bu cümleler doğru mu, yanlış mı?',
          images: {
            d: '/kampus/assets/alistirma/fen3-bilimsel-bilgi/p7-rocket-d.png?v=3',
            y: '/kampus/assets/alistirma/fen3-bilimsel-bilgi/p7-rocket-y.png?v=3',
            shadow: '/kampus/assets/alistirma/fen3-bilimsel-bilgi/p7-rocket-shadow.png?v=2',
            guide: '/kampus/assets/alistirma/fen3-bilimsel-bilgi/p7-astronaut.png?v=2'
          },
          items: [
            { key: 't1', text: 'Bir varlığı daha kolay anlamak için onun küçüğünü veya benzerini yapmak model oluşturmaktır.', answer: 'D' },
            { key: 't2', text: 'Bilimsel bilgiye ulaşırken her zaman aynı yolları aynı sırayla izlemek zorundayız.', answer: 'Y' },
            { key: 't3', text: 'Araştırma sırasında soru sormak ve bulguları paylaşmak, iletişim kurmaya örnek değildir.', answer: 'Y' },
            { key: 't4', text: 'Bir konuyu araştırırken kitapları, bilim dergilerini ve güvenilir internet sitelerini incelemek belge taramasıdır.', answer: 'D' },
            { key: 't5', text: 'Topladığımız verileri metin, görsel veya grafik kullanarak kaydedebiliriz.', answer: 'D' },
            { key: 't6', text: 'Bir bilginin bilimsel sayılması için birinin onu söylemesi yeterlidir.', answer: 'Y' }
          ],
          hints: [
            'Her cümlede bilimsel bilgiye ulaşma yollarını ve kanıt gerekliliğini düşünerek tekrar okuyalım.',
            'Bilimsel bilgi kanıta dayanır; iletişim kurmak bilimsel bir yoldur ve yöntemlerin sabit bir sırası yoktur.'
          ],
          praise: 'Harika! Tüm doğru ve yanlış roketlerini tam isabet yerleştirdin!'
        }
      ]),
      testPool: sk('Bilimsel bilgiye ulaşma yolları', [
        ch('fb1-t1', 'Oyun hamurlarıyla Güneş, Dünya ve Ay\'ın büyüklüklerini gösteren bir öğrenci hangi bilimsel yöntemi kullanmıştır?', [['a', 'Model oluşturma'], ['b', 'Sadece dinleme'], ['c', 'Rastgele tahmin']], 'a', ['Bir varlığın küçüğünü veya benzerini yapmaya model oluşturma denir.', 'Cevap: Model oluşturma.']),
        ch('fb1-t2', '"Sabun yerine şampuan kullanırsak daha büyük baloncuklar çıkar mı?" sorusunu test etmek için hangisi yapılmalıdır?', [['a', 'Deney ve gözlem yapılmalıdır'], ['b', 'Hiçbir şey yapmadan vazgeçilmelidir'], ['c', 'Sadece televizyon izlenmelidir']], 'a', ['Bir sorunun cevabını denemeden nasıl bilebiliriz?', 'Deney ve gözlem yapılmalıdır.']),
        tf('fb1-t3', 'Benzerlik ve farklılıkları belirlemek için yapılan işleme "karşılaştırma yapma" denir.', true, ['Nesne ve olayların benzer ve farklı yönlerini belirlemek karşılaştırmadır.', 'Cümle doğrudur.']),
        ch('fb1-t4', 'Bilim insanları kutuplar gibi çok soğuk yerlerde yaşayan canlıları gözlemlemek için günümüzde hangi teknolojik aracı kullanmaktadır?', [['a', 'İnsansız hava araçları (Drone / İHA)'], ['b', 'El arabası'], ['c', 'Ütü']], 'a', ['İnsanın gidemediği yerleri hangi araçla uzaktan görebiliriz?', 'İnsansız hava araçları (İHA / drone) kullanılmaktadır.']),
        tf('fb1-t5', 'Deney sonrasında ellerin yıkanması ve koruyucu gözlük takılması laboratuvar güvenliği için önemlidir.', true, ['Deneyden önce ve sonra kendimizi nasıl koruruz?', 'Cümle doğrudur.'])
      ]),
      summary: {
        idea: 'Bilimsel bilgiye ulaşmak için merak eder, gözlem ve deney yapar, model oluşturur, verileri toplar ve çıkarım yaparız.',
        points: [
          'Tahmin Etme & Gözlem Yapma: Önceki bilgilerle öngörüde bulunma ve duyu organları/araçlarla inceleme.',
          'Deney Yapma & Karşılaştırma: Kontrollü denemeler yapma, benzerlik ve farklılıkları bulma.',
          'Model Oluşturma & İletişim Kurma: Olayın benzerini/küçüğünü yapma ve bulguları paylaşma.',
          'Veri Toplama, Kaydetme ve Çıkarım Yapma: Bilgileri tablo/grafikle kaydedip sonuca ulaşma.'
        ],
        example: { title: 'Baloncuk Araştırması', lines: ['1. Soru: Neden bazı balonlar çabuk patlar?', '2. Deney: Su ve şampuan miktarını değiştirip denemek', '3. Sonuç: Verileri kaydedip çıkarım yapmak'] },
        notebook: {
          pages: [
            {
              type: 'lined',
              rules: 27,
              title: 'BİLİMSEL BİLGİYE ULAŞMA YOLLARI',
              footerLeft: '3. Sınıf Fen Bilimleri · 1. Ünite',
              footerRight: 'YZ Kampüs · Sayfa 1/2',
              bodyHtml: `
                <p class="defter-line defter-indent">Bilim <span class="defter-u">merakla</span> başlar. Çevremizde olup bitenleri merak eder, sorular sorarız. Bu sorulara kanıtlanabilir yollarla cevap aramaya <span class="defter-red">bilim</span> denir. Gözlem, deney ve araştırmayla elde edilen, <span class="defter-u">kanıtlara dayanan</span> bilgiye ise <span class="defter-red">bilimsel bilgi</span> denir.</p>
                <p class="defter-line"><span class="defter-dot" aria-hidden="true"></span>Topun zıpladığını söylemek genel bir bilgidir. Aynı topu çime ve betona bırakıp ne kadar zıpladığını ölçtüğümüzde bilimsel bilgi ediniriz.</p>
                <div class="defter-spacer" aria-hidden="true"></div>
                <p class="defter-line"><span class="defter-red defter-bold">Bilimsel Bilgiye Ulaşma Yolları</span></p>
                <div class="defter-way">
                  <div class="defter-way-art"><img src="/kampus/assets/defter/fen3-bilimsel-bilgi/v1-tahmin.png?v=4" alt="Yeşil muzları tutan Sema"></div>
                  <div class="defter-way-body">
                    <p><span class="defter-red">1. Tahmin Etme:</span> Daha önce bildiklerimize bakarak bir olayın sonucunu önceden düşünmektir.</p>
                    <p><span class="defter-red">→</span> Yeşil muzların birkaç gün içinde sararacağını düşünmek.</p>
                  </div>
                </div>
                <div class="defter-spacer" aria-hidden="true"></div>
                <div class="defter-way">
                  <div class="defter-way-art"><img src="/kampus/assets/defter/fen3-bilimsel-bilgi/v2-gozlem.png?v=3" alt="Büyüteçle salyangoz inceleyen Oğuz"></div>
                  <div class="defter-way-body">
                    <p><span class="defter-red">2. Gözlem Yapma:</span> Bir varlığı ya da olayı duyu organlarımızla dikkatli ve planlı biçimde incelemektir.</p>
                    <p><span class="defter-red">→</span> Bahçedeki salyangozu büyüteçle birkaç gün izlemek.</p>
                  </div>
                </div>
                <div class="defter-spacer" aria-hidden="true"></div>
                <div class="defter-way">
                  <div class="defter-way-art"><img src="/kampus/assets/defter/fen3-bilimsel-bilgi/v3-model.png?v=2" alt="Tahta çubuklardan küçük köprü maketi"></div>
                  <div class="defter-way-body">
                    <p><span class="defter-red">3. Model Oluşturma:</span> Bir varlığı kolay anlamak ve anlatmak için benzerini, küçüğünü veya sade hâlini yapmaktır.</p>
                    <p><span class="defter-red">→</span> Tahta çubuklarla küçük bir köprü maketi kurmak.</p>
                  </div>
                </div>
                <div class="defter-spacer" aria-hidden="true"></div>
                <div class="defter-way">
                  <div class="defter-way-art"><img src="/kampus/assets/defter/fen3-bilimsel-bilgi/v4-belge.png?v=2" alt="Bilim kitapları, ansiklopedi ve yerküre"></div>
                  <div class="defter-way-body">
                    <p><span class="defter-red">4. Belge Taraması:</span> Kitap, bilim dergisi, ansiklopedi, fotoğraf ve güvenilir genel ağ kaynaklarını incelemektir.</p>
                    <p><span class="defter-red">→</span> Penguenlerin yaşamını bilim dergisinden araştırmak.</p>
                  </div>
                </div>`
            },
            {
              type: 'lined',
              rules: 27,
              footerLeft: '3. Sınıf Fen Bilimleri · 1. Ünite',
              footerRight: 'YZ Kampüs · Sayfa 2/2',
              bodyHtml: `
                <div class="defter-way">
                  <div class="defter-way-art"><img src="/kampus/assets/defter/fen3-bilimsel-bilgi/v5-deney.png?v=3" alt="Rampadan oyuncak araba bırakan Mete"></div>
                  <div class="defter-way-body">
                    <p><span class="defter-red">5. Deney Yapma:</span> Bir gerçeği görmek ya da tahminimizin doğru olup olmadığını kontrol etmek için yapılan planlı denemedir.</p>
                    <p><span class="defter-red">→</span> Oyuncak arabayı alçak ve yüksek rampada bırakıp ne kadar uzağa gittiğini ölçmek.</p>
                  </div>
                </div>
                <div class="defter-spacer" aria-hidden="true"></div>
                <div class="defter-way">
                  <div class="defter-way-art"><img src="/kampus/assets/defter/fen3-bilimsel-bilgi/v6-iletisim.png?v=4" alt="Öğretmeniyle konuşan Ayça"></div>
                  <div class="defter-way-body">
                    <p><span class="defter-red">6. İletişim Kurma:</span> Araştırma sırasında sözlü ya da yazılı bilgi alışverişi yapmak, sorup dinlemek ve bulguları paylaşmaktır.</p>
                    <p><span class="defter-red">→</span> Merak ettiğimiz bir konuyu öğretmenimize sorup dinlemek.</p>
                  </div>
                </div>
                <div class="defter-spacer" aria-hidden="true"></div>
                <p class="defter-line"><span class="defter-red defter-bold">Veriden Sonuca</span></p>
                <p class="defter-line"><span class="defter-dot" aria-hidden="true"></span>Bilimsel yollarla ulaştığımız her bilgiye <span class="defter-red">veri,</span> bilgi edinme işine <span class="defter-red">veri toplama</span> denir.</p>
                <p class="defter-line"><span class="defter-dot" aria-hidden="true"></span>Topladığımız verileri <span class="defter-red">metin, görsel veya grafik</span> kullanarak kaydederiz.</p>
                <p class="defter-line"><span class="defter-dot" aria-hidden="true"></span>Varlıkların ya da sonuçların benzer ve farklı yönlerini belirlemeye <span class="defter-red">karşılaştırma,</span> verilere bakarak sonuca varmaya <span class="defter-red">çıkarım yapma</span> denir.</p>
                <div class="defter-spacer" aria-hidden="true"></div>
                <p class="defter-line"><span class="defter-red defter-bold">Aklımızda Kalsın!</span></p>
                <p class="defter-line">Bilimsel bilgiye ulaşmak için <span class="defter-u">tek bir yol yoktur;</span> deney yapmadan da bilgiye ulaşabiliriz. Bu yolları hep <span class="defter-u">aynı sırayla</span> kullanmak zorunda değiliz; sorumuza göre uygun olanları seçeriz. Araştırırken her zaman <span class="defter-u">doğru ve güvenilir kaynakları</span> seçmeliyiz.</p>
                <p class="defter-line"><span class="defter-red">Benim merak sorum:</span> ............................................................................</p>
                <p class="defter-line"><span class="defter-red">Kullanacağım yol:</span> ..............................................................................</p>`
            },
            {
              type: 'cutout',
              title: '✂ Öğretmen İçin Kes-Yapıştır Defter Görselleri',
              note: '1 Sayfa = 8 Öğrenci · Bilimsel Bilgiye Ulaşma Yolları',
              subtitle: 'Her satır 1 öğrenci içindir (1’den 6’ya sırayla deftere yapıştırılır):',
              rows: 8,
              items: [
                { n: '1', src: '/kampus/assets/defter/fen3-bilimsel-bilgi/v1-tahmin.png?v=4', alt: '1. Tahmin' },
                { n: '2', src: '/kampus/assets/defter/fen3-bilimsel-bilgi/v2-gozlem.png?v=3', alt: '2. Gözlem' },
                { n: '3', src: '/kampus/assets/defter/fen3-bilimsel-bilgi/v3-model.png?v=2', alt: '3. Model' },
                { n: '4', src: '/kampus/assets/defter/fen3-bilimsel-bilgi/v4-belge.png?v=2', alt: '4. Belge' },
                { n: '5', src: '/kampus/assets/defter/fen3-bilimsel-bilgi/v5-deney.png?v=3', alt: '5. Deney' },
                { n: '6', src: '/kampus/assets/defter/fen3-bilimsel-bilgi/v6-iletisim.png?v=4', alt: '6. İletişim' }
              ]
            }
          ]
        }
      }
    },
  };

  Object.values(FEN3_TOPICS).forEach(tp => {
    // Klasik oynatıcı yalnızca şıklı soru çözer: doğru/yanlış sorusu "Doğru / Yanlış" şıklı soruya çevrilir.
    tp.practice = tp.exercises.filter(q => q.type === 'choice' || q.type === 'tf').slice(0, 3).map(q =>
      q.type === 'tf' ? { ...q, type: 'choice', options: [{ v: 'true', label: 'Doğru' }, { v: 'false', label: 'Yanlış' }], answer: String(q.answer) } : q
    );
    tp.check = tp.testPool.filter(q => q.type === 'choice').slice(0, 3);
  });

  Object.assign(TOPICS, FEN3_TOPICS);

  COURSES['3-fen'] = {
    grade: 3, subject: 'fen',
    units: [
      { id: 'u-fen3-t1', no: 1, title: '1. Ünite: Bilimsel Keşif Yolculuğu', topics: ['fen3-bilimsel-bilgi'] }
    ]
  };

  MEB_PLAN['3-fen'] = {
    source: 'MEB TYMM 3. Sınıf Fen Bilimleri Öğretim Programı',
    themes: [
      { no: 1, title: 'Bilimsel Keşif Yolculuğu', topics: [
        { id: 'fen3-bilimsel-bilgi', title: 'Bilimsel Bilgiye Ulaşma Yolları', code: 'FB.3.1.1' },
        { id: 'fen3-bilim-insani', title: 'Bilim İnsanlarının Özellikleri', code: 'FB.3.1.2' }] },
      { no: 2, title: 'Canlılar Dünyasına Yolculuk', topics: [
        { id: 'fen3-canli-sinif', title: 'Canlıların Sınıflandırılması', code: 'FB.3.2.1' },
        { id: 'fen3-duyu-organlari', title: 'Duyu Organlarının İşlevleri', code: 'FB.3.2.2' },
        { id: 'fen3-yasam-dongusu', title: 'Canlıların Yaşam Döngüleri', code: 'FB.3.2.3' }] },
      { no: 3, title: 'Yer Bilimciler İş Başında', topics: [
        { id: 'fen3-kayac-maden', title: 'Kayaçlar, Madenler ve Mineraller', code: 'FB.3.3.1' },
        { id: 'fen3-fosil', title: 'Fosil Oluşumu', code: 'FB.3.3.2' }] },
      { no: 4, title: 'Maddeyi Tanıyalım, Karıştırıp Ayıralım', topics: [
        { id: 'k-demo-fen', title: 'Maddenin Katı, Sıvı ve Gaz Hâli', code: 'FB.3.4.1' },
        { id: 'fen3-karisimlar', title: 'Karışımlar ve Karışımların Ayrılması', code: 'FB.3.4.2' },
        { id: 'fen3-atiklar', title: 'Atıkların Ayrıştırılması', code: 'FB.3.4.3' }] },
      { no: 5, title: 'Hareketi Keşfediyorum', topics: [
        { id: 'fen3-hareket', title: 'Varlıkların Hareketleri', code: 'FB.3.5.1' },
        { id: 'fen3-kuvvet', title: 'Kuvvet ve Etkileri', code: 'FB.3.5.2' }] },
      { no: 6, title: 'Yaşamımızı Kolaylaştıran Elektrik', topics: [
        { id: 'fen3-elektrikli-arac', title: 'Elektrikli Araç Gereç', code: 'FB.3.6.1' },
        { id: 'fen3-elektrik-guvenli', title: 'Elektrikli Araç Gerecin Güvenli Kullanımı', code: 'FB.3.6.2' },
        { id: 'fen3-elektrik-tasarruf', title: 'Elektriğin Tasarruflu Kullanımı', code: 'FB.3.6.3' }] },
      { no: 7, title: 'Toprağı Tanıyorum, Tarımı Keşfediyorum', topics: [
        { id: 'fen3-toprak', title: 'Toprak Oluşumu ve Yapısı', code: 'FB.3.7.1' },
        { id: 'fen3-bitki-yetistirme', title: 'Bitki Yetiştirme', code: 'FB.3.7.2' }] },
      { no: 8, title: 'Canlıların Yaşam Alanlarına Yolculuk', topics: [
        { id: 'fen3-yasam-alanlari', title: 'Yaşam Alanları', code: 'FB.3.8.1' },
        { id: 'fen3-canli-cesitliligi', title: 'Canlı Çeşitliliği', code: 'FB.3.8.2' },
        { id: 'fen3-yasam-koruma', title: 'Yaşam Alanlarının Korunmasının Canlı Çeşitliliğine Etkisi', code: 'FB.3.8.3' }] }
    ]
  };
})();
