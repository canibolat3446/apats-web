/*
 * MERGEN – Tüfeğe hakimiyet faktörleri. Metin: B 1006 "Tüfeğe Hakimiyet Esasları" eğitim planı
 * (yalnızca açık yazım hataları düzeltilmiştir).
 */
(function (g) {
  'use strict';
  const FAKTORLER = [
    { k: 'solkol', ad: 'Sol kol ve sol elden yararlanma', metin: [
      'Avcı sol elini, başparmak ayrı, diğer dört parmak bitişik (V) şeklinde açar ve el kundağını V\'nin tabanına yerleştirip hafifçe tutar.',
      'Baş parmağın etli kısmı tüfeğin altında kalmalı ve baş parmak tüfeğin yan tarafına dayanmalıdır.',
      'Sol bilek düzdür (kol kemiğinin uzantısında).',
      'Kemik desteği sağlamak ve kol adalelerinin zorlanmasını önlemek için sol kol mümkün olduğu kadar tüfeğin altında olmalıdır.',
      'Dirseğin tüfek hizasından 5-6 cm\'den daha fazla yana açılmamasına dikkat ederek dirsek, dirsek kemiğinin hemen gerisinden yere dayanır.',
      'Sol kol tüfeğin altında değilse vücut nişan hattının doğusuna kaydırılarak kolayca tüfeğin altına getirilir. Sol kolu tüfeğin altına getirebilmek için adaleleri kasmak hatalı olur.',
      'G3 P. Tf. ile çalışırken acemi erler başlangıçta sol el ile şarjörün ilerisinden tutmakta zorlanırlarsa da temel beden eğitimi içerisinde güç geliştirici hareketleri yaparak adalelerini kuvvetlendirdikçe bu zorluk kalmaz.',
      'TÜFEK KAYIŞININ KULLANILMASI: Havaya karşı nişan vaziyeti hariç diğer nişan vaziyetlerinde askı kayışından yararlanılır. Askı kayışı ya tüfeğe takılı haliyle veya alt gerdaneden çıkarılıp ilmik yapılarak kullanılır.',
      'Her iki ucu tüfeğe takılı iken: Sol kol tüfekle kayış arasından geçirildikten sonra sol el dışa alınıp kayışın üzerinden tüfeği kavrar. Kayış sol kolun ya omuza veya dirseğe yakın kısmından geçirilmeli ve sol elin dış kısmına düz olarak dolanmalıdır.',
      'Kayışın ilmik yapılarak kullanılması: Kayış alt gerdaneden çıkarıldıktan sonra ilmik yapılarak ilmiğin birleşme yeri kolun dış kısmında kalacak şekilde, sol kol omuza yakın kısmına kadar ilmikten geçirilir. Sol kol dışa doğru açıldıktan sonra tüfek sol elle kayışın üzerinden kavranır.'
    ] },
    { k: 'dipcik', ad: 'Dipçiği omuz çukuruna yerleştirme', metin: [
      'Dipçik tabanını omuz çukuruna doğru olarak yerleştirmek, her atımdan sonra nişan hattının bozulmamasını sağlar ve tüfeğin geri tepmesini azaltır.',
      'Dipçik tabanını doğru olarak omuz çukuruna yerleştirmek için vücut hafifçe sola yatırılır. Sağ baş parmakla dipçik tabanından ileri doğru bastırılırken sağ omuz geriye, sağ dirsek yukarıya doğru kaydırılarak tüfek, sol elin ve tüfek kayışının yardımıyla omuz çukuruna bastırılır.',
      'Kayıştan da yararlanılarak, fazla bir kuvvet harcamadan, tüfek omuz ile kayış arasına sıkıca oturmuş olur.'
    ] },
    { k: 'kabza', ad: 'Kabza kavrama', metin: [
      'Tabanca kabzalı (G3 P. Tf. gibi) tüfeklerde kabza orta parmak ve yüzük parmağı ile önden sıkıca kavrandıktan sonra el geriye doğru gerilir; baş parmağın etli kısmı kabzanın sol tarafına gelecek ve kabza, iki parmak ile gerilen deri arasında sıkıştırılacak şekilde kavranır ve tüfek omuza bastırılır.',
      'Kabza kavrandığında avuç içinde ve elin üst kısmı ile kabzanın üstü arasında hiç boşluk kalmamalıdır. İşaret parmağı tüfeğe paralel olur (tetiğe dokunulmaz). Serçe parmakla kabza hafifçe tutulur.',
      'Nişan hattı nişan noktasının yukarısında ise serçe parmak sıkılarak, aşağısında ise gevşetilerek nişan hattı nişan noktası ile çakıştırılır. Nişan hattı nişan noktasının çok aşağısında veya yukarısında ise düzeltme, vücut ileri geri kaydırılarak yapılır.'
    ] },
    { k: 'sagkol', ad: 'Sağ kol ve sağ dirseği kullanma', metin: [
      'Kabza kavrandığında, kabzadaki elin durumu bozulmadan sağ dirsek vücutla birlikte aşağı indirilerek yere dayanır.',
      'Sağ dirsek vücudun rahatça yere yapışmasını engellemeyecek ve omuz kaslarını zorlamayacak şekilde mümkün olduğu kadar açığa ve vücudun az ilerisine konur.'
    ] },
    { k: 'kaynak', ad: 'Kaynak yapma', metin: [
      'Yanak ile dipçik arasındaki temasa kaynak denir. Kabza kavrandıktan sonra baş dik tutularak elmacık kemiğinin alt tarafı tüfek dipçiğine dayanır.',
      'Kaynak meselesi kişilerin yapısına göre farklı olabilir. Ancak genelde gözün geze mesafesi 7-8 cm\'dir.',
      'DİKKAT: Kaynak yapıldığında göz, nişan hattı hizasında olmalı ve her defasında aynı yere kaynak yapılmalıdır.'
    ] },
    { k: 'durus', ad: 'Rahat bir duruş', metin: [
      'Avcı eri bir nişan vaziyetinde bulunduğu durumdan rahatsız olmamalı, mümkün olduğu kadar rahat ve sakin bulunmaya alışmalıdır.',
      'Nişan alırken bütün adaleler gevşetilmiş olmalı, nişan almak için adaleler zorlanmamalı, nişan hataları vücut hareketleri ile düzeltilmelidir.',
      'Lüzumsuz yorgunluk ve adale gerginliği titremeye sebep olur. Bu titreme tüfeğe intikal eder ve doğru nişanın muhafazasını zorlaştırır.',
      'Şayet avcı rahat bir duruş temin edemiyorsa nişan vaziyetinde hata vardır ve düzeltilmesi gerekir.'
    ] },
    { k: 'nefes', ad: 'Nefes kesme', metin: [
      'Nefes kesme, avcının önce derin bir nefes alması ve kendisini zorlamadan, normal zamanlardaki gibi nefes verdikten sonra tetik düşürünceye kadar tutmasıdır. Nişan almadan önce 3-4 defa nefes alıp vererek kan oksijene doyurulmalıdır.',
      'Avcı nişan aldıktan sonra gözünü nişan hattından ayırmadan nefesini keser. Nefes alırken arpacığın hedefi aşağıdan yukarıya doğru (6-12 istikametinde) ikiye bölmesi, nefes verdikçe aşağıya inerek ilk nişan noktasında durması gerekir. Arpacık hedefi dik olarak bölmüyorsa tüfek yan tutuluyor demektir; bu durumda önce tüfeğin düzeltilmesi gerekir.',
      'Nefes kestikten sonra 4-5 inci saniyelerde tetik boşluğu alınır, baskı artırılarak gez ve arpacık kontrolü ile 5-9 uncu saniyeler arasında tetik düşürülür.',
      'Nefes kestikten sonra hâlâ tetik düşürülmemişse vücut kasılıp isabet ihtimali azalacağından yeniden nefes alıp nefes kesmelidir.'
    ] },
    { k: 'tetik', ad: 'Tetik kontrolü ve tetik düşürme', metin: [
      '1,5 kg ve daha hafif tetikler işaret parmağının uçtan birinci boğumunun (tırnağın bulunduğu boğum) etli kısmı ile, daha ağır tetikler işaret parmağın birinci boğumu ile düşürülür.',
      'Tetiği çekecek olan parmağın (işaret parmağının) diğer kısımları tüfek kundağına temas etmemeli, arada dörde katlanmış kâğıt girecek kadar boşluk bulunmalıdır. Aksi takdirde tetik çekiyorum zannederek tüfeğe bastırılır ve titreme başlar.',
      'Tetik düşürmek için: (aa) Nişan alınır. (ab) Nefes kesilir. (ac) Tetik istinada getirilir (boşluğu alınır). (ad) Tetik düşürülür.',
      'Tetik düşürülürken avcı nişan hattını kontrol eder; nişan hattı bozulduğunda tetik düşürülmez, yeniden nefes alınarak aynı işlemler tekrarlanır.',
      'Tetik tam geriye doğru, artan bir basınçla yavaş yavaş bastırılarak düşürülür.',
      'DİKKAT: Tetiğe sağ veya sol yandan baskı yapmak veya ani tetik düşürmek nişanı bozar, atımların hedefe isabet etmesini engeller.'
    ] }
  ];
  const HARITA = {};
  FAKTORLER.forEach((f) => { HARITA[f.k] = f; });
  const api = { FAKTORLER, HARITA, KAYNAK: 'B 1006 Tüfeğe Hakimiyet Esasları' };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.mgTalim = api;
})(typeof window !== 'undefined' ? window : globalThis);
