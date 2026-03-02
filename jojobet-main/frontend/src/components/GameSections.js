import React from 'react';
import { useNavigate } from 'react-router-dom';

const categoryCounts = {
  'Türkçe Casino': 24,
  'Pragmatic Casino': 214,
  'Turnuva Oyunları': 34,
  'AMATİC': 218,
  'Binance & Forex': null,
  'Top 10 Canlı Casino': null,
  'Top 10 Casino': null,
  'EGT Casino': 373,
  'Netent': 155,
  '10 Kuruş Slotlar': 133,
  "Megaways™ Slotlar": 98,
  'FreeSpin Satın Al': 581,
  'Tombala & Sanal': 51,
  'Jackpot Slotlar': 229,
  'Mobil Oyunlar': 39,
  'Canlı Casino': 550,
};

const gameCategories = [
  { title: 'Türkçe Casino', games: [
    { name: 'Türk Dealer VIP', img: '/assets/index_files/9AB2886155240A353C4A2B31A41FAA70.jpg' },
    { name: 'Lightning Rulet', img: '/assets/index_files/8C272082FF3E9EEB7C51A60B90AE699B.optimized.png' },
    { name: 'Türk Dealer 1', img: '/assets/index_files/CD09AE3F53778574A5D763A7F25057AF.optimized.png' },
    { name: 'Türk Dealer 2', img: '/assets/index_files/30BBA284D44BFA463E75CC7626440CD6.optimized.png' },
    { name: 'Lightning BJ', img: '/assets/index_files/7DBA1CE642524CD9B29C0A17C643C8D0.png' },
    { name: 'Ezugi Türkçe', img: '/assets/index_files/2BC796846E9EE1599D24394B32A1B558.optimized.png' },
    { name: 'Tombala', img: '/assets/index_files/0A11A5D7D1D76DD998013B41B24D97C8.optimized.png' },
    { name: 'Türkçe Futbol', img: '/assets/index_files/147664C28221A27067B7BE7A4A80A03B.optimized.png' },
    { name: 'AltÜst', img: '/assets/index_files/7E530AD5054D74D9DC9201709410B05D.optimized.png' },
    { name: 'Roulette 6 - Turkish', img: '/assets/index_files/5B3032ECBFC4BFAEC921E76EB6107FCA.optimized.png' },
    { name: 'Türkçe Rulet', img: '/assets/index_files/FEBE2227ACC5DC2960DE593E4773B6A2.optimized.png' },
    { name: 'Turkish Roulette', img: '/assets/index_files/4DDA3EF621FE2AAABCCEF4FF260943D4.optimized.png' },
    { name: 'LesA 1 Turkce Bla...', img: '/assets/index_files/93C84B1929B4FC10F59D17C4CF175788.optimized.png' },
    { name: 'Ezugi Türkçe', img: '/assets/index_files/18F25D1F324EF186C16F495882D02E91.optimized.png' },
  ]},
  { title: 'Pragmatic Casino', games: [
    { name: 'Queenie™', img: '/assets/index_files/6D59CD055598065DC5D6065BBCDCB4CE.jpg' },
    { name: 'Gates of Valhalla™', img: '/assets/index_files/9635A188CEB0FAA8A78A504579192D2E.optimized.png' },
    { name: 'Extra Juicy Mega...', img: '/assets/index_files/9A0B30BA16ACE3436453FD90CB0DC825.jpg' },
    { name: 'Might of Ra™', img: '/assets/index_files/99F9C9B8C795A16DE7083B659FD920C7.jpg' },
    { name: 'Elemental Gems ...', img: '/assets/index_files/2907EB23B8EBEB872F84661694E9848D.jpg' },
    { name: 'Snakes and Laddi...', img: '/assets/index_files/EA7C091C7FAF6A9CAE7A1F16904B24CE.jpg' },
    { name: 'The Ultimate 5™', img: '/assets/index_files/D2856B2A6DEC495F7E371774B4C1783D.optimized.png' },
    { name: 'Colossal Cash Zo...', img: '/assets/index_files/6537E0DE1284E461272FBFF5BDB62C5F.optimized.png' },
    { name: 'Rock Vegas', img: '/assets/index_files/8F618E3760C53B8078EE4EDDB719ACE2.optimized.png' },
    { name: 'Gold Party™', img: '/assets/index_files/A7B28289DB2C8E45428F3608B3FC338C.optimized.png' },
    { name: 'Wild Depths', img: '/assets/index_files/A849CD32AC1620E1BC5FB867D61FA74C.optimized.png' },
    { name: "Magician's Secrets", img: '/assets/index_files/8CAD888D688E42F0099817DA6258BA93.optimized.png' },
    { name: 'Crystal Caverns M...', img: '/assets/index_files/5AC9145FAB186D1061254AAB57179D8B.jpg' },
    { name: 'Smugglers Cove', img: '/assets/index_files/6336C8E76B61BA37756B2F16430E0428.jpg' },
  ]},
  { title: 'Turnuva Oyunları', games: [
    { name: 'Wolf Power Mega...', img: '/assets/index_files/FB14DFFAE339F480FC24F19A6426DA37.jpg' },
    { name: 'Book of Gold: Mul...', img: '/assets/index_files/8E9F260F0558E657AE5602CBCBC4182E.jpg' },
    { name: 'Buffalo Power Me...', img: '/assets/index_files/E883B1BE65E04CB2BA76453453D86F3B.jpg' },
    { name: 'Buffalo Power: Ho...', img: '/assets/index_files/67839708B10D3928E88C79B94C460ECE.jpg' },
    { name: 'Burning Wins X2', img: '/assets/index_files/1ED9FDB0D1975CC1936BCB5F1B15311D.jpg' },
    { name: 'Burning Wins', img: '/assets/index_files/952E9D4AA5D995C9568CD703B7DBE19E.jpg' },
    { name: 'Diamond Fortunat...', img: '/assets/index_files/B97771DF48935F83B83CF3D3D24B8E9B.jpg' },
    { name: 'Eagle Power: Hol...', img: '/assets/index_files/498AE1DD5DC679C69D82B89A97EB5B72.jpg' },
    { name: 'Hot Coins: Hold a...', img: '/assets/index_files/F8B330FEB1A0E3C8A7C9AFA551D06087.jpg' },
    { name: "Joker's Coins: Ho...", img: '/assets/index_files/8B77046A1293EEA3A8CA74BABC86DC4A.jpg' },
    { name: 'Legend of Cleopat...', img: '/assets/index_files/FC343470FB74967A007970D481B0D1BA.jpg' },
    { name: 'Royal Coins: Hold...', img: '/assets/index_files/24C5831F52992BFFE035DE5A208B3249.jpg' },
    { name: 'Solar Queen', img: '/assets/index_files/E00D09FC91BBD470972CE814615E95E9.jpg' },
    { name: 'Solar Queen Mega...', img: '/assets/index_files/A9396599648442A3FE1D2634BA111DF6.jpg' },
  ]},
  { title: 'AMATİC', games: [
    { name: 'Wild Anubis', img: '/assets/index_files/155CE9B2B6E6E0C09CEDCBDE8561F4C5.jpg' },
    { name: 'Hot Fruits 20 Cas...', img: '/assets/index_files/BE09A845D3ECE12F2A9AEA459B2E85B1.jpg' },
    { name: 'Grand Wild Drago...', img: '/assets/index_files/FF31FA10358BC0CC1D5750E09F95F640.jpg' },
    { name: 'Burning Bells 20', img: '/assets/index_files/E0A4428D4BBFCEF6F5427332FDDB5FD9.jpg' },
    { name: 'Santas Fruits', img: '/assets/index_files/1BECB7A4A007D79F9B8DCAC646B9E495.jpg' },
    { name: 'Wild Hearts', img: '/assets/index_files/EC3F4624A5467A9A83B1B9D53753BACD.jpg' },
    { name: 'Fruit Loop', img: '/assets/index_files/4C69CF60EC0D35808F973704BF7EE495.jpg' },
    { name: 'Lucky Joker 10', img: '/assets/index_files/87704D678E564E125958A5833A3904B9.jpg' },
    { name: 'Aztec Emerald', img: '/assets/index_files/44D817FB83B95FA8038BDAB394AACBF0.jpg' },
    { name: 'Pharaohs Gold 20', img: '/assets/index_files/B3D546B8F4EA0161FFA4196C00AED82C.jpg' },
    { name: 'Burning Bells 40', img: '/assets/index_files/5DE1308B79036901CFBC10C7F8263BB1.jpg' },
    { name: 'Ultra Seven', img: '/assets/index_files/ACB2C56DC8DE640371BC8FDA1822A8FB.jpg' },
    { name: 'Tweety Birds', img: '/assets/index_files/8436CF435E7750CAE173D568A8D369F8.jpg' },
    { name: 'Fire & Ice', img: '/assets/index_files/52B356A1DD437B5973E10CA94F8C2A42.png' },
  ]},
  { title: 'Binance & Forex', games: [
    { name: 'Binance', img: '/assets/index_files/183856258E02FF9D5B13248D2C6E9C0F.jpg' },
    { name: 'Forex', img: '/assets/index_files/0D4446067322375C5EF66FC29CE8B36B.jpg' },
  ]},
  { title: 'Top 10 Canlı Casino', games: [
    { name: 'Sweet Bonanza C...', img: '/assets/index_files/EE21721C52D55C945D445D2E32A06687.optimized.png' },
    { name: 'Cash or Crash', img: '/assets/index_files/13240CD416B0E84E8B9D07B8330CC7C0.jpg' },
    { name: 'Lightning Roulette', img: '/assets/index_files/D6BE341DAAAAD14F5BFB1E194B118DF4.optimized.png' },
    { name: "Gonzo's Treasure ...", img: '/assets/index_files/47ECED949BE8C2FC82A2EBA56296BE9D.optimized.png' },
    { name: 'Auto-Roulette', img: '/assets/index_files/B6CAF8721F8F41EFF24D216B13B9293A.optimized.png' },
    { name: "Casino Hold'em", img: '/assets/index_files/EA35D6DEE64CC5CF93651B53EC803227.optimized.png' },
    { name: 'Crazy Time', img: '/assets/index_files/D1CAF53D2185CD602BC56666F0835B0D.optimized.png' },
    { name: 'Power Blackjack', img: '/assets/index_files/D5DE66EDCD415A98F20BE7672ED10ED7.jpg' },
    { name: 'Türkçe Futbol', img: '/assets/index_files/147664C28221A27067B7BE7A4A80A03B.optimized.png' },
  ]},
  { title: 'Top 10 Casino', games: [
    { name: 'Crazy Time', img: '/assets/index_files/D1CAF53D2185CD602BC56666F0835B0D.optimized.png' },
    { name: 'Sweet Bonanza™', img: '/assets/index_files/B5B4835D0E37FE05BAAE4BE30B7B8BA0.gif' },
    { name: 'Aviator', img: '/assets/index_files/35B0F0057A3CA9BFB3B66C9EEE9B732E.gif' },
    { name: 'Gates of Olympus™', img: '/assets/index_files/C34C5D9715E7346776AE90B976A526FC.optimized.png' },
    { name: 'Elon Musk: TURBO!', img: '/assets/index_files/D7B626764FFCC268D8FA860543960A8A.jpg' },
    { name: 'Gems Bonanza', img: '/assets/index_files/507CC0C27C5CABBEE853BD8881D4B8AF.optimized.png' },
    { name: 'Fruit Party', img: '/assets/index_files/507CC0C27C5CABBEE853BD8881D4B8AF.optimized.png' },
    { name: 'Big Bass Bonanza', img: '/assets/index_files/2D2F0C70DBA402DD6275030FCED7736C.gif' },
    { name: 'The Dog House M...', img: '/assets/index_files/DD437D715396EFD5525F800A4E94C86A.gif' },
    { name: 'Money Train 2', img: '/assets/index_files/4E18B9FB21F32D55502CA29EA9F0B8BF.gif' },
  ]},
  { title: 'EGT Casino', games: [
    { name: 'Kamakura', img: '/assets/index_files/C93EDC128DC03653B6DCC906A572C84F.jpg' },
    { name: 'Mighty Sparta', img: '/assets/index_files/8DD264D11AACCDF95885E2B532D92065.jpg' },
    { name: 'Hot Deco', img: '/assets/index_files/C6D2F16A7BA0E8030C92A2513DC6D767.jpg' },
    { name: 'Bulky Fruits', img: '/assets/index_files/3FF1DD24E9AFE5D388E0B1ADBD27DC76.jpg' },
    { name: 'Burning Keno', img: '/assets/index_files/9E68BCCF5D4E25CE88189C98A9E2B26F.jpg' },
    { name: 'Diamond Plus', img: '/assets/index_files/D19D940AF76046831A31C0521802E838.jpg' },
    { name: 'Viking Rising', img: '/assets/index_files/914DD5DAEF96D1E062AED1E997855436.jpg' },
    { name: 'Secrets of Sherwo...', img: '/assets/index_files/026B9BB2CD798924C331953CAFC00B59.jpg' },
    { name: 'Tirol Fest', img: '/assets/index_files/88B7EA0D7018203C9D9FAF5C07DD6EC7.jpg' },
    { name: '30 Summer Bliss', img: '/assets/index_files/A2D8CC16559967E9834A2115FAF6063B.jpg' },
    { name: 'Orient Story', img: '/assets/index_files/B430A9819027A618B4B04C226292C800.jpg' },
    { name: 'Blue Oceans', img: '/assets/index_files/B604CEC2F0CE4498E0F3BC8CCF24BB96.jpg' },
    { name: '20 Golden Coins', img: '/assets/index_files/AC3D3CDBD9EFCA5895ABDE9058EBE83F.jpg' },
    { name: 'Lucky Wood', img: '/assets/index_files/96CE1705BE35CE312E08CAE94DA5468A.jpg' },
  ]},
  { title: 'Netent', games: [
    { name: 'Pyramid: Quest fo...', img: '/assets/index_files/A2EF091D999C2801283102FAD77294EE.jpg' },
    { name: 'Twin Spin Megaw...', img: '/assets/index_files/82935C6F3E0155ECF98D7802F4534697.jpg' },
    { name: 'Jingle Spin™', img: '/assets/index_files/414889A964C0004FE379FA38F704419E.optimized.png' },
    { name: 'Aloha! Christmas', img: '/assets/index_files/BD4C6FF0928DB83EF314E7AACB8450DC.jpg' },
    { name: 'Fruit Shop Christ...', img: '/assets/index_files/36830B8A2FC63F2767D0ED1513865BC4.optimized.png' },
    { name: 'Secrets of Christ...', img: '/assets/index_files/EC5ED9F0EBA6A78FF5503AD2C283D5A8.jpg' },
    { name: 'Silverback Gold', img: '/assets/index_files/248E77D14935DAFAD8839968F9CA77AB.jpg' },
    { name: "Gonzo's Gold", img: '/assets/index_files/6CEBB54292827B0515CE25996467116E.jpg' },
    { name: 'Fruit Blaze', img: '/assets/index_files/8CA07A1838F3DFEF43DDD63DD7BA8B76.jpg' },
    { name: 'Reef Raider', img: '/assets/index_files/5B22355CF7735C0E03C39243F821330A.jpg' },
    { name: 'Starburst Xxxtreme', img: '/assets/index_files/327C0B8D5F9EAAF7D36608570165CE12.jpg' },
    { name: 'Codex of Fortune', img: '/assets/index_files/327C0B8D5F9EAAF7D36608570165CE12.jpg' },
    { name: 'Parthenon: Quest ...', img: '/assets/index_files/B1A1E0097311F8A0A764EBDF3A1B964B.jpg' },
    { name: 'Dazzle Me Megaw...', img: '/assets/index_files/AF64F2EDBD9A80EB40272AD07C137AAB.jpg' },
  ]},
  { title: '10 Kuruş Slotlar', games: [
    { name: 'Divine Fortune Me...', img: '/assets/index_files/1CBAD2311939E5A5EE04E63F9439BD95.jpg' },
    { name: 'Twin Spin Megaw...', img: '/assets/index_files/82935C6F3E0155ECF98D7802F4534697.jpg' },
    { name: 'Riches of Midgard...', img: '/assets/index_files/DDF3B22FF20FC3D26F52A6F85B8BF612.jpg' },
    { name: 'Aloha! Christmas', img: '/assets/index_files/BD4C6FF0928DB83EF314E7AACB8450DC.jpg' },
    { name: 'Double Stacks', img: '/assets/index_files/0596111C5601385F1367D278205A67CE.optimized.png' },
    { name: 'Berryburst™', img: '/assets/index_files/3907EE58E3A1504844EB6E16AFBA3231.optimized.png' },
    { name: 'Spinsane™', img: '/assets/index_files/5D91D3CC27B4C56E9AB9C492620792CC.jpg' },
    { name: 'The Golden Age', img: '/assets/index_files/C399F85C523B7C8F92892A1AFFF26B41.jpg' },
    { name: 'Reel Steal', img: '/assets/index_files/CA5B2A19DD18DE3A5B304B0C8A163D90.jpg' },
    { name: 'Pyramid: Quest to...', img: '/assets/index_files/A2EF091D999C2801283102FAD77294EE.jpg' },
    { name: 'Jesters Joy', img: '/assets/index_files/98616C1A291238C6AE321BEFC71FF3FB.jpg' },
    { name: 'The King Panda', img: '/assets/index_files/24A977DBF8BA3FE87529C826DC800FEE.png' },
    { name: 'Vegas Wins', img: '/assets/index_files/294CA451620345FBA2C4391C9F5A477D.png' },
    { name: 'Book of Tombs', img: '/assets/index_files/D9150A085E5CFA9390A81E7740426B28.jpg' },
  ]},
  { title: "Megaways™ Slotlar", games: [
    { name: 'Extra Juicy Mega...', img: '/assets/index_files/9A0B30BA16ACE3436453FD90CB0DC825.jpg' },
    { name: 'Wolf Power Mega...', img: '/assets/index_files/FB14DFFAE339F480FC24F19A6426DA37.jpg' },
    { name: 'Doggy Riches Me...', img: '/assets/index_files/BE35F103CB4C92382664DAEC6649028D.jpg' },
    { name: 'Gold Digger Mega...', img: '/assets/index_files/106F3ACC5335BA223BC4A7483D7DFC05.jpg' },
    { name: 'Elemental Gems ...', img: '/assets/index_files/2907EB23B8EBEB872F84661694E9848D.jpg' },
    { name: 'Aztec Magic Mega...', img: '/assets/index_files/2838E84D57004E365C6527B67A951483.jpg' },
    { name: 'Kingmaker Fully I...', img: '/assets/index_files/CC5A631C914F950B48B29E70C916BB73.jpg' },
    { name: 'Medallion Megaw...', img: '/assets/index_files/F79F45B929C209D00CA1B8DF50118F5A.jpg' },
    { name: 'Crystal Caverns M...', img: '/assets/index_files/5AC9145FAB186D1061254AAB57179D8B.jpg' },
    { name: 'Arto & the 7 Deadi...', img: '/assets/index_files/B04A97C557E8EB227185AA66FC25F566.jpg' },
    { name: 'Howling Wolves ...', img: '/assets/index_files/9BA91DD078937ABDD699B6E0C3BD6427.jpg' },
    { name: 'Majestic Gold Me...', img: '/assets/index_files/3319736947141F5C6813FBAC86227681.jpg' },
    { name: 'Jingle Ways Mega...', img: '/assets/index_files/82B81E3299D41FB82EC2A464D80AC42D.jpg' },
    { name: 'Scrooge Megaways', img: '/assets/index_files/9A9657336374FB58D2659643C855B4B3.jpg' },
  ]},
  { title: 'FreeSpin Satın Al', games: [
    { name: 'Sweet Gems', img: '/assets/index_files/C7CFF77C9EE4B8EC42A9ED085E3701DF.jpg' },
    { name: 'Gates of Valhalla™', img: '/assets/index_files/9635A188CEB0FAA8A78A504579192D2E.optimized.png' },
    { name: 'Juicy Crush', img: '/assets/index_files/73BE357B6E8553BB251FE3F7E8651D22.jpg' },
    { name: '3 Wild Jokers', img: '/assets/index_files/68A5AA89BD85F37B042DCB9553FC5CFD.jpg' },
    { name: '60 Second Heist', img: '/assets/index_files/8B80AF06A543625E0C6C25BF05946B8E.jpg' },
    { name: 'Lost Mystery Che...', img: '/assets/index_files/09C692793F3C9830F0C86CB6694308F1.jpg' },
    { name: 'Extra Juicy Mega...', img: '/assets/index_files/9A0B30BA16ACE3436453FD90CB0DC825.jpg' },
    { name: 'Reels Of Rio', img: '/assets/index_files/6075AA63E07E2AB73A98AB249E8AE3B9.jpg' },
    { name: 'Knight Rider', img: '/assets/index_files/E2436DAD44A4E8937ECCB5B7EE4B1682.jpg' },
    { name: 'The Bowery Boys', img: '/assets/index_files/A5D0FFF688F725963A225123005C3D94.jpg' },
    { name: 'Beast Mode', img: '/assets/index_files/32077F2281347BF322D5FB6F37119B9C.jpg' },
    { name: 'Budai Reels Bonu...', img: '/assets/index_files/8CF62713C037A99C75CD3140C49DB116.jpg' },
    { name: 'Wolf Power Mega...', img: '/assets/index_files/FB14DFFAE339F480FC24F19A6426DA37.jpg' },
    { name: 'Aztec Magic Bona...', img: '/assets/index_files/548540EDA088D131EC44143023552D64.jpg' },
  ]},
  { title: 'Tombala & Sanal', games: [
    { name: 'Lucky Loot', img: '/assets/index_files/84520D86F4C169479EC2B9E3C540281C.jpg' },
    { name: 'Mega Ball', img: '/assets/index_files/494058775F0660E907E141D0ECBDB3F1.optimized.png' },
    { name: 'Tombala', img: '/assets/index_files/0A11A5D7D1D76DD998013B41B24D97C8.optimized.png' },
    { name: 'Next 6', img: '/assets/index_files/6E7533F40B5B3A7888DB27DF9627B048.jpg' },
    { name: 'Turkish League', img: '/assets/index_files/08C96FB15BF5D1169CF9D55AAC9383AC.jpg' },
    { name: 'Goal Football Lea...', img: '/assets/index_files/DB64E862C7BF3B45CA07547C91CC0144.jpg' },
    { name: 'Spanish FastLeag...', img: '/assets/index_files/2C8F0F862A07D43BD5C399C558E048AC.optimized.png' },
    { name: 'Goal Football – S...', img: '/assets/index_files/7B0BD4B06B75B3AD75490AC30A8E9FC8.jpg' },
    { name: 'Goal Football – I...', img: '/assets/index_files/C09A5615D6E76619822454CE4D2FBC0E.jpg' },
    { name: 'Goal Football Lea...', img: '/assets/index_files/FAF02EE685DB680A8F3B6C20FEF8AE66.jpg' },
    { name: 'Basketball', img: '/assets/index_files/ECDE52191DE77BBDD7D6357569E78EDF.optimized.png' },
    { name: 'Tennis', img: '/assets/index_files/27EA38DE7BC9D881CF8DB283F6C5FB0F.jpg' },
    { name: 'Instant Greyhounds', img: '/assets/index_files/6E22FCDDEA2D535C987D89304F8DE335.jpg' },
    { name: 'Virtual dogs', img: '/assets/index_files/DE192FA0E374FA61502781B05A7D9AFF.jpg' },
  ]},
  { title: 'Jackpot Slotlar', games: [
    { name: 'Fa Fa Babies', img: '/assets/index_files/0DE72A2D899C375BD68A0E3C079BC4E8.jpg' },
    { name: 'Blazing Clusters', img: '/assets/index_files/C27BFE32D5053548DD2A2CBB4E8FA2F6.jpg' },
    { name: 'Hot Deco', img: '/assets/index_files/C6D2F16A7BA0E8030C92A2513DC6D767.jpg' },
    { name: 'Hot Hot Chilli Pot', img: '/assets/index_files/C4DC1F8498F47B88345B986B5AFA33D5.jpg' },
    { name: 'Bulky Fruits', img: '/assets/index_files/3FF1DD24E9AFE5D388E0B1ADBD27DC76.jpg' },
    { name: "Lion's Hoard", img: '/assets/index_files/85D3C6FF77E63EC4FF0F05857E322670.jpg' },
    { name: 'Dragon King: Leg...', img: '/assets/index_files/F2E65DDFAAC0C2D25B52FFF07FBABE41.jpg' },
    { name: 'Mega Moolah The ...', img: '/assets/index_files/94129B0498950D6C5EEDD054869D0D0D.jpg' },
    { name: 'Age of Akkadia', img: '/assets/index_files/D26A06FB311D710BB2E86ECCCF24E4C3.jpg' },
    { name: "Forever 7's", img: '/assets/index_files/7E7CA8EBCE7E5B8B5AF9CB2EE071522B.jpg' },
    { name: 'Treasure Mine Po...', img: '/assets/index_files/748144F8CE20AFD27DE24EA2B106D190.jpg' },
    { name: 'Viking Rising', img: '/assets/index_files/914DD5DAEF96D1E062AED1E997855436.jpg' },
    { name: 'Magnificent Wild', img: '/assets/index_files/86A4D1C13FDE853ECBAE4EF22F61A18A.jpg' },
    { name: 'Ancient Fortunes:...', img: '/assets/index_files/461416CC6414B584A6F42F20D4F6B6EB.jpg' },
  ]},
  { title: 'Mobil Oyunlar', games: [
    { name: 'Lightning BJ', img: '/assets/index_files/7DBA1CE642524CD9B29C0A17C643C8D0.png' },
    { name: 'Cash or Crash', img: '/assets/index_files/13240CD416B0E84E8B9D07B8330CC7C0.jpg' },
    { name: 'Elon Musk: TURBO!', img: '/assets/index_files/D7B626764FFCC268D8FA860543960A8A.jpg' },
    { name: 'Elon Musk', img: '/assets/index_files/174FD14722C6FA2FB68E138CD152D8DB.gif' },
    { name: 'Aviator', img: '/assets/index_files/35B0F0057A3CA9BFB3B66C9EEE9B732E.gif' },
    { name: 'Zeppelin', img: '/assets/index_files/A5E79383189DEC2E60057ECFAD7FEBA0.optimized.png' },
    { name: 'JetX3', img: '/assets/index_files/86770192FE332256BA4BF737C60445E3.jpg' },
    { name: 'Space XY', img: '/assets/index_files/D36D7FE6461BEEECA1E74B377CB05B35.jpg' },
    { name: 'JetX', img: '/assets/index_files/BC24555C6289FED9AD172AFBD192C959.jpg' },
    { name: 'Cappadocia', img: '/assets/index_files/07F08931D68434C6919E0ADEC729EF1A.jpg' },
    { name: 'Balloon', img: '/assets/index_files/3643F99DF9AF101240D5A7C19C550927.jpg' },
    { name: '9 Masks of Fire', img: '/assets/index_files/2EFE696DE4AC7E96F4226BEA8967AE55.jpg' },
    { name: 'Türkçe Futbol', img: '/assets/index_files/147664C28221A27067B7BE7A4A80A03B.optimized.png' },
    { name: 'Craps', img: '/assets/index_files/97C3873669892D7367990CADDE59241D.optimized.png' },
  ]},
  { title: 'Canlı Casino', games: [
    { name: 'Türk Dealer VIP', img: '/assets/index_files/9AB2886155240A353C4A2B31A41FAA70.jpg' },
    { name: 'Sweet Bonanza C...', img: '/assets/index_files/EE21721C52D55C945D445D2E32A06687.optimized.png' },
    { name: 'Lightning BJ', img: '/assets/index_files/7DBA1CE642524CD9B29C0A17C643C8D0.png' },
    { name: 'Blackjack Salon P...', img: '/assets/index_files/A9145154295DAD07B78649B5FCED2AAB.optimized.png' },
    { name: 'Andar Bahar', img: '/assets/index_files/A834FC3D9EF8081872E5E1CC36ADC127.jpg' },
    { name: 'Golden Wealth Ba...', img: '/assets/index_files/B6B036B4DE987D385BB772BFA550AAF1.jpg' },
    { name: 'Roulette 8 - Indian', img: '/assets/index_files/695D55602066518017DBE78D10F325D4.png' },
    { name: 'Cash or Crash', img: '/assets/index_files/13240CD416B0E84E8B9D07B8330CC7C0.jpg' },
    { name: 'Ruleta Del Sol', img: '/assets/index_files/7C716FD7FF653DBEE478ED752FDA5CD4.png' },
    { name: 'Fan Tan', img: '/assets/index_files/511CDFB7875EE920510E6A4DD4CA3F78.png' },
    { name: "Gonzo's Treasure ...", img: '/assets/index_files/47ECED949BE8C2FC82A2EBA56296BE9D.optimized.png' },
    { name: 'Andar Bahar', img: '/assets/index_files/89A69660B4C93A421B9220DED50BFBA6.png' },
    { name: 'Mega Wheel', img: '/assets/index_files/9A4ADE7A9BFCA9AC2F5F9289F2695D5B.optimized.png' },
    { name: 'Craps', img: '/assets/index_files/97C3873669892D7367990CADDE59241D.optimized.png' },
  ]},
];

/* styles moved to App.css */

export default function GameSections() {
  const [expanded, setExpanded] = React.useState({});
  const navigate = useNavigate();
  const isMobile = typeof window !== 'undefined' && window.innerWidth <= 768;

  const toggle = (ci) => setExpanded(prev => ({ ...prev, [ci]: !prev[ci] }));
  const goDeposit = (e) => { e.preventDefault(); navigate('/cuzdan'); };

  return (
    <div data-testid="game-sections" className="game-sections-container">
      {gameCategories.map((cat, ci) => {
        const count = categoryCounts[cat.title];
        const isExpanded = expanded[ci];
        const visibleGames = isExpanded ? cat.games : cat.games.slice(0, 4);
        return (
          <div key={ci} className="game-section" data-testid={`game-section-${ci}`}>
            <div className="game-section-header">
              <span className="game-section-title">{cat.title}</span>
              {count && <span className="game-section-count">Hepsini gör  {count} {'>'}</span>}
            </div>
            <div className="game-grid game-grid-desktop">
              {cat.games.map((game, gi) => (
                <a key={gi} href="#" className="game-card" title={game.name} onClick={goDeposit}>
                  <img src={game.img} alt={game.name} className="game-card-img" loading="lazy" />
                  <div className="game-card-name">{game.name}</div>
                </a>
              ))}
            </div>
            <div className="game-grid game-grid-mobile">
              {visibleGames.map((game, gi) => (
                <a key={gi} href="#" className="game-card" title={game.name} onClick={goDeposit}>
                  <img src={game.img} alt={game.name} className="game-card-img" loading="lazy" />
                  <div className="game-card-name">{game.name}</div>
                </a>
              ))}
            </div>
            {cat.games.length > 4 && (
              <div className="game-show-more-wrap">
                <button className="game-show-more-btn" onClick={() => toggle(ci)} data-testid={`show-more-${ci}`}>
                  {isExpanded ? 'Daha az göster' : 'Daha fazla göster'}
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
