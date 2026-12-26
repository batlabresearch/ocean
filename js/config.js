/** 종류마다 동작 다섯 가지. 번갈아 나온다 */
export const MOVES = {
  clown: { list: [['swim', '살랑살랑 헤엄'], ['nestle', '말미잘에 비비기'], ['dart', '휙 내달리기'], ['hover', '제자리 지느러미질'], ['chase', '빙글 꼬리잡기']] },
  seaturtle: { list: [['flap', '날갯짓 헤엄'], ['glide', '활짝 펴고 활공'], ['crawl', '모래 기어가기'], ['graze', '해초 뜯어먹기'], ['scratch', '흔들흔들 등 긁기']] },
  softshell: { list: [['paddle', '네 발 휘젓기'], ['peek', '목 빼고 두리번'], ['bury', '모래에 파묻히기'], ['walk', '뒤뚱뒤뚱 걷기'], ['tuck', '등껍질에 쏙']] },
  dolphin: { list: [['swim', '물결 헤엄'], ['spin', '나선 돌기'], ['loop', '공중제비'], ['ring', '물방울 고리'], ['stand', '꼬리로 서서 인사']] },
  conch: { list: [['crawl', '미끄러져 기기'], ['look', '더듬이 두리번'], ['hide', '껍데기에 쏙'], ['twist', '껍데기 빙글'], ['leap', '폴짝 뛰기']] },
  lobster: { list: [['walk', '여덟 발 걷기'], ['snap', '집게 딱딱'], ['flip', '꼬리 튕겨 뒤로'], ['groom', '더듬이 손질'], ['dig', '모래 파기']] },
  tropic: { list: [['cruise', '날개처럼 헤엄'], ['peck', '산호 쪼기'], ['school', '나란히 돌기'], ['flash', '옆으로 반짝'], ['dance', '꼬리로 서서 춤']] },
};
