// lang/en.js — English language pack for Aseul (간발).
// Brand alignment: Google Play English listing ("Aseul — Split-Second Dodge").

const whoEn = (who) => (who === '친구' ? 'Friend' : who);

export const en = {
  code: 'en',
  locale: 'en-US',
  title: 'Aseul — Split-Second Dodge',
  description: 'A split-second dodge action game — the closer you dodge, the higher your score.',

  exact: {
    // Brand & home
    '간발': 'ASEUL',
    '간발 — 아슬아슬 피하기 액션': 'Aseul — Split-Second Dodge',
    '아슬아슬 피하기 액션': 'Split-Second Dodge Action',
    '간발의 차로 피할수록, 더 높이': 'Closer the dodge, higher the score',
    '간발의 차로 피할수록 점수가 커지는 반응속도 게임': 'A split-second dodge action game — the closer you dodge, the higher your score.',
    '등급과 순위': 'Rank & Leaderboard',
    '조각 · 상점 열기': 'Shards · Open Shop',
    '일시정지': 'Pause',
    '게임 판': 'Game board',
    '가져갈 아이템': 'Equipped items',
    '플레이': 'Play',
    '오늘의 판': 'Daily Run',
    '순위': 'Ranks',
    '상점': 'Shop',
    '임무': 'Missions',
    '방법': 'How to Play',
    '설정': 'Settings',
    '첫 판을 시작해 보세요': 'Play your first run',

    // HUD & controls
    '목숨': 'Lives',
    '조각': 'Shards',
    '방패': 'Shield',
    '톡': 'TAP',

    // Graze, parry & pickup labels (canvas + rules)
    '스침': 'GRAZE',
    '아슬!': 'CLOSE!',
    '간발!!': 'CLUTCH!!',
    '간발 패링!!': 'CLUTCH PARRY!!',
    '방패 +1': 'Shield +1',
    '느리게!': 'Slow-Mo!',
    '싹쓸이!': 'Clear!',
    '다시 한 번!': 'Second Wind!',

    // Pause sheet
    '잠깐 멈춤': 'Paused',
    '계속하기': 'Resume',
    '다시 시작': 'Restart',
    '홈으로': 'Home',
    '소리': 'Sound',
    '진동': 'Vibration',
    '흔들림': 'Shake',
    '화면 흔들림': 'Screen Shake',

    // Result sheet
    '결과': 'Results',
    '클래식': 'Classic',
    '도전': 'Challenge',
    '여기까지!': 'Run Over!',
    '최고 기록!': 'New Best!',
    '스테이지': 'Stage',
    '버틴 시간': 'Survived',
    '스치기': 'Grazes',
    '최고 연속': 'Best Streak',
    '광고 보고 조각 2배': 'Watch Ad for 2× Shards',
    '다시 하기': 'Play Again',
    '공유': 'Share',
    '도전장 보내기': 'Send Challenge',
    '홈': 'Home',
    '방금 판 리플레이 보기': 'Watch Replay',
    '이번 판': 'This Run',
    '오늘의 판 첫 도전': 'First Daily Run Bonus',
    '도전 승리': 'Challenge Victory',
    '두 배': '2×',
    '다시 한 번 사용': 'Second Wind used',
    '광고 보너스 · 조각 2배': 'Ad Bonus · 2× Shards',

    // Continue sheet
    '이어하기': 'Continue',
    '아깝다!': 'SO CLOSE!',
    '한 번 더 버틸까요?': 'One more try?',
    '광고 보고 이어하기': 'Watch Ad to Continue',
    '그만하기': 'End Run',
    '목숨 하나로 그 자리에서 이어집니다 · 한 판에 한 번': 'Continue right here with 1 life · Once per run',

    // Shop sheet
    '상점 종류': 'Shop categories',
    '강화': 'Upgrades',
    '아이템': 'Items',
    '꾸미기': 'Style',
    '광고 보고 조각': 'Watch Ad: Shards',
    '닫기': 'Close',
    '최고': 'MAX',
    '사용 중': 'In Use',
    '보유': 'Owned',
    '강화는 클래식에만 적용됩니다': 'Upgrades apply to Classic mode only',
    '홈에서 고르면 클래식 한 판에 하나씩 씁니다': 'Equip on Home to use one per Classic run',
    '꾸미기는 모든 판에서 보입니다': 'Styles appear in all game modes',
    '조각이 모자라요': 'Not enough Shards',
    '다음 클래식에 가져갑니다': 'Equipped for next Classic',
    '두고 갑니다': 'Unequipped',

    // Rank sheet
    '순위 종류': 'Leaderboard tabs',
    '내 기록': 'My Best',
    '오늘의 판 하기': 'Play Daily Run',
    '아직 기록 없음': 'No score yet',
    '온라인 순위를 불러오지 못해 AI만 보여 드립니다': 'Offline · Showing AI rivals only',
    'AI는 오늘의 판을 실제로 플레이한 봇입니다': 'AI bots actually play today\'s exact board',
    '가장 높은 등급': 'Highest Rank',
    '클래식 기록': 'Classic Records',
    '아직 없음': 'None yet',
    '기록': 'Run',
    '새로고침하면 온라인 순위에 올라갑니다': 'Refresh to sync with online ranks',
    '온라인 순위에 올리지 못했어요': 'Could not submit score online',

    // Missions sheet
    '출석 · 7일을 이으면 큰 보상': 'Daily Login · 7-day streak bonus',
    '오늘의 임무 · 판이 끝나면 바로 받습니다': 'Daily Missions · Claimed automatically after runs',
    '받음': 'Claimed',
    '완료': 'Done',

    // Duel sheet
    '도전장': 'Challenge',
    '도전장이 왔어요': 'You\'ve Been Challenged',
    '친구의 기록': 'Friend\'s Score',
    '같은 판, 같은 규칙 · 강화와 아이템 없이 겨룹니다': 'Same board, same rules · No upgrades or items',
    '받아들이기': 'Accept',
    '나중에': 'Later',
    '도전장을 읽지 못했어요': 'Invalid challenge link',
    '친구': 'Friend',

    // Pact sheet
    '도박 각인': 'Risk Pact',
    '도박 각인 · 클래식 전용': 'Risk Pact · Classic Only',
    '위험과 보상을 고르세요': 'Choose Risk & Reward',
    '이번엔 건너뛰기': 'Skip for Now',

    // Settings sheet
    '화면 색': 'Appearance',
    '기기 따라': 'Auto',
    '밝게': 'Light',
    '어둡게': 'Dark',
    '언어': 'Language',
    '이름 · 순위표와 도전장에 보입니다': 'Name · Shown on leaderboards & challenges',
    '비워 두면 익명': 'Leave blank for Anonymous',
    '개인정보 안내': 'Privacy Policy',
    '익명': 'Anonymous',
    '나': 'You',

    // How-to-play rules (rich HTML)
    '알겠어요': 'Got it',
    '<b>밀어서 한 칸.</b> 화면 아무 데나 밀면 그 방향으로 한 칸 움직입니다. WASD 또는 방향키를 누르면 한 칸, 길게 누르면 연속 이동합니다.':
      '<b>Move one tile at a time.</b> Swipe anywhere, or use WASD or the arrow keys. Hold a key to keep moving.',
    '<b class="c-danger">빨갛게 차오르는 칸</b>은 곧 터집니다. 다 차기 전에 벗어나세요.':
      '<b class="c-danger">Red filling tiles</b> are about to strike. Step off before they fill up.',
    '<b class="c-hot">늦게 피할수록 점수가 큽니다.</b> 스침 → 아슬 → 간발. 연달아 성공하면 배수가 붙습니다.':
      '<b class="c-hot">Dodge at the last second for more points.</b> GRAZE → CLOSE! → CLUTCH!! Chain dodges to boost your multiplier.',
    '스칠 때마다 게이지가 차서 <b class="c-mint">방패</b>가 생깁니다. 화면을 톡 치면 잠깐 무적. 키보드는 스페이스.':
      'Grazes charge your <b class="c-mint">Shield</b> gauge. Tap the screen (or press Space) for brief invincibility.',
    '<b class="c-hot">간발 패링!</b> 폭발 직전(0.16초 안)에 방패로 막아내면 주변 위협을 역폭발시키며 큰 점수와 조각, 게이지를 되돌려받습니다.':
      '<b class="c-hot">Clutch Parry!</b> Activate Shield right before impact (within 0.16s) to blast nearby hazards and earn bonus points, Shards, and shield energy.',
    '<b>도박 각인</b>: 클래식에서는 3스테이지마다 위험과 보상이 함께 붙은 각인을 하나 골라 빌드를 바꿀 수 있습니다.':
      '<b>Risk Pacts</b>: In Classic, pick a high-risk, high-reward pact every 3 stages to shape your build.',
    '판 위에 떨어진 것은 밟으면 내 것. <b class="c-hot">조각</b>, <b class="c-mint">방패</b>, <b class="c-cool">느리게</b>, <b>싹쓸이</b>가 있습니다.':
      'Step on board pickups to collect <b class="c-hot">Shards</b>, <b class="c-mint">Shield</b>, <b class="c-cool">Slow-Mo</b>, and <b>Clear</b>.',
    '모은 <b class="c-hot">조각</b>으로 상점에서 강화하고, 아이템을 사고, 말과 판을 꾸밉니다.':
      'Spend <b class="c-hot">Shards</b> in the Shop on upgrades, consumables, and custom pieces & boards.',
    '<b>오늘의 판</b>과 <b>도전장</b>은 모두 같은 판에서 강화·아이템 없이 겨룹니다.':
      '<b>Daily Run</b> and <b>Challenges</b> put everyone on the same board with no upgrades or items.',

    // Share & ad toasts
    '기록을 복사했어요': 'Score copied to clipboard',
    '도전장 링크를 복사했어요': 'Challenge link copied',
    '공유하지 못했어요': 'Could not share',
    '끝까지 봐야 보상을 받아요': 'Watch the full ad for the reward',

    // Stage banners & hints
    '통과': 'Clear',
    '무피격 2배': 'Perfect 2×',
    '이제부터 목숨이 돌아오지 않습니다': 'You can no longer recover lives',
    '더 빠르게': 'Faster!',
    '화면을 밀어서 한 칸씩 움직이세요': 'Swipe anywhere to move one tile',
    'WASD 또는 방향키로 한 칸씩 이동하세요': 'Use Arrow keys or WASD to move',
    '빨간 칸이 다 차기 직전에 피하면 점수가 큽니다': 'Dodge red tiles at the last split second for huge points',
    '위험할 땐 화면을 톡 — 방패': 'Tap the screen in danger — Shield',
    '위험할 땐 스페이스 — 방패': 'Press Space in danger — Shield',
    '느리게 — 지금이 기회': 'Slow-Mo — Now\'s your chance',
    '리플레이 재생 중 (1.5×) · 화면을 누르면 결과로 돌아갑니다': 'Playing replay (1.5×) · Tap anywhere to return',

    // Pattern names & tips
    '줄': 'Line',
    '점': 'Scatter',
    '물결': 'Wave',
    '터짐': 'Burst',
    '엇박': 'Checker',
    '조임': 'Rings',
    '십자': 'Crosshair',
    '여진': 'Aftershock',
    '한 줄이 통째로 터집니다': 'A full row or column strikes',
    '흩어진 칸이 터집니다': 'Scattered tiles strike',
    '벽이 밀려옵니다 · 빈 칸을 찾으세요': 'A wall sweeps across · Find the gap',
    '내 주변이 터집니다 · 두 칸 달아나세요': 'Blast around you · Move two tiles away',
    '한 칸 건너씩 번갈아 터집니다': 'Alternating checkerboard strikes',
    '바깥과 안쪽이 차례로 터집니다': 'Rings close in or expand out',
    '내 위치 십자 후 대각선이 이어집니다': 'Crosshair on you, then diagonals',
    '같은 자리가 두 번 연달아 터집니다': 'The same tiles strike twice in a row',

    // Upgrades (meta.js)
    '오래가는 방패': 'Lasting Shield',
    '방패 지속': 'Shield duration',
    '빠른 충전': 'Fast Charge',
    '게이지 충전': 'Gauge fill',
    '숨 고르기': 'Catch Breath',
    '맞은 뒤 무적': 'Hit invuln',
    '준비된 방패': 'Ready Shield',
    '시작 방패': 'Starting shields',
    '방패 주머니': 'Shield Pocket',
    '방패 보관': 'Max shields',
    '조각 모으기': 'Shard Magnet',
    '조각 획득': 'Shard gain',
    '튼튼한 심장': 'Sturdy Heart',
    '기본': 'Base',

    // Items (meta.js)
    '덧목숨': 'Extra Life',
    '목숨 하나 더 들고 시작': 'Start with one extra life',
    '방패 꾸러미': 'Shield Pack',
    '방패를 가득 채우고 시작': 'Start with full Shield charges',
    '다시 한 번': 'Second Wind',
    '쓰러져도 한 번 일어섭니다': 'Revive once when knocked out',
    '조각 두 배': 'Double Shards',
    '이번 판 조각이 두 배': '2× Shards earned this run',

    // Looks (meta.js)
    '말': 'Piece',
    '판': 'Board',
    '꼬리': 'Trail',
    '네모': 'Square',
    '동글': 'Round',
    '마름모': 'Diamond',
    '고양이': 'Cat',
    '유령': 'Ghost',
    '별': 'Star',
    '왕관': 'Crown',
    '네온': 'Neon',
    '심해': 'Abyss',
    '숲': 'Forest',
    '노을': 'Sunset',
    '먹': 'Ink',
    '사탕': 'Candy',
    '잔상': 'Fade',
    '불티': 'Spark',
    '무지개': 'Rainbow',

    // Ranks (meta.js)
    '새싹': 'Sprout',
    '걸음마': 'Rookie',
    '날쌘돌이': 'Swift',
    '아슬꾼': 'Edge',
    '간발꾼': 'Clutch',
    '달인': 'Master',
    '전설': 'Legend',

    // Missions (meta.js)
    '스치기 30번': '30 Grazes',
    '간발 판정 8번': '8 CLUTCH!! dodges',
    '안 맞고 스테이지 통과 2번': '2 Perfect stage clears',
    '판 위 아이템 6개 줍기': 'Collect 6 board pickups',
    '3판 하기': 'Play 3 runs',
    '오늘의 판 하기': 'Play Daily Run',
    '스테이지 5 도달': 'Reach Stage 5',
    '12연속 스치기': '12-graze streak',
    '한 판에 5,000점': 'Score 5,000 in one run',

    // Pacts (core.js)
    '칼날 걸음': 'Razor Step',
    '스침·패링 점수 +35%': 'Graze & Parry score +35%',
    '방패 지속 −0.3초': 'Shield duration −0.3s',
    '신속한 발': 'Quickstep',
    '이동 쿨다운 5→3틱': 'Move cooldown 5→3 ticks',
    '경고 2틱 빨라짐': 'Warnings 2 ticks faster',
    '방패 공명': 'Aegis Resonance',
    '게이지 충전 +40% · 방패 +1': 'Gauge fill +40% · Shield +1',
    '피격 무적 −0.3초': 'Hit invuln −0.3s',
    '황금 욕심': 'Golden Greed',
    '조각 +25 · 조각 획득 +50%': 'Shards +25 · Shard gain +50%',
    '목숨 −1': 'Lives −1',
    '집중의 눈': 'Keen Focus',
    '간발!! 창 +3틱 · 느리게 3초': 'CLUTCH!! window +3t · Slow-Mo 3s',
    '1단계 스침 점수 절반': 'Tier-1 Graze score halved',
    '불굴의 방벽': 'Iron Bastion',
    '목숨 +1 · 방패 가득 충전': 'Lives +1 · Full Shield charges',
    '점수 배수 −10%': 'Score multiplier −10%',

    // AI Rivals (rivals.js)
    '느긋이': 'Chill',
    '차분이': 'Steady',
    '날쌘이': 'Nimble',
    '번개손': 'Flash',
    '귀신손': 'Phantom',

    // Test Ad Card (ads.js)
    '테스트 화면 · 실제 광고가 아닙니다': 'Test screen · Not a real ad',
    '끝까지 봤어요 · 보상을 받습니다': 'Watched to the end · Reward granted',
    '닫을 수 있어요': 'You can close this now',
    '그만 보기 (보상 없음)': 'Skip (No reward)',
    '잠시만요': 'Please wait',
    '보상형 광고 자리': 'Rewarded Ad Slot',
    '판 사이 광고 자리': 'Interstitial Ad Slot',
  },

  rules: [
    // Share text (multiline classic)
    [/^간발 — 아슬아슬 피하기 액션\n([\d,]+)점 · 스테이지 (\d+) · 스치기 (\d+)회$/, (m) =>
      `Aseul — Split-Second Dodge\nScore ${m[1]} · Stage ${m[2]} · ${m[3]} Grazes`],
    // Share text (duel with/without name)
    [/^간발 도전장 · (?:(.+)의 )?([\d,]+)점을 넘어 보세요$/, (m) =>
      `Aseul Challenge · Beat ${m[1] ? `${whoEn(m[1])}'s ` : ''}${m[2]}!`],
    // Board & rank footers / verdicts
    [/^플레이어 ([\d,]+)명 · AI (\d+)명은 같은 판을 플레이한 봇$/, (m) =>
      `${m[1]} players · ${m[2]} AI bots on the same board`],
    [/^오늘 순위 ([\d,]+)위 · ([\d,]+)명 중$/, (m) =>
      `Today's Rank #${m[1]} of ${m[2]}`],
    [/^등급이 오를 때마다 조각 (\d+)개를 받습니다$/, (m) =>
      `Earn ${m[1]} Shards each time you rank up`],
    [/^오늘 최고 ([\d,]+)점 · 전체 최고 ([\d,]+)점$/, (m) =>
      `Today's Best ${m[1]} · All-Time ${m[2]}`],
    [/^최고 ([\d,]+)점 · 스테이지 (\d+)$/, (m) =>
      `Best ${m[1]} · Stage ${m[2]}`],
    [/^최고 ([\d,]+)점 · (.+)$/, (m, tr) =>
      `Best ${m[1]} · ${tr(m[2])}`],
    [/^([\d,]+)점 · 스테이지 (\d+)$/, (m) =>
      `Score ${m[1]} · Stage ${m[2]}`],
    // Daily / duel banners & verdicts
    [/^오늘의 판 ([\d.]+) · 맨몸 승부$/, (m) =>
      `Daily Run ${m[1]} · Fair Play`],
    [/^오늘의 판 · ([\d-]+)$/, (m) =>
      `Daily Run · ${m[1]}`],
    [/^도전 · (.+)의 ([\d,]+)점$/, (m) =>
      `Challenge · Beat ${whoEn(m[1])}'s ${m[2]}`],
    [/^승리! (.+)의 ([\d,]+)점을 넘었어요$/, (m) =>
      `Victory! Beat ${whoEn(m[1])}'s ${m[2]}`],
    [/^(.+)의 ([\d,]+)점까지 ([\d,]+)점 모자라요$/, (m) =>
      `${m[3]} pts short of ${whoEn(m[1])}'s ${m[2]}`],
    [/^(.+)의 기록을 넘었어요!$/, (m) =>
      `You beat ${whoEn(m[1])}'s score!`],
    [/^(.+)의 기록까지 ([\d,]+)점$/, (m) =>
      `${m[2]} pts to beat ${whoEn(m[1])}`],
    [/^(.+)의 기록$/, (m) =>
      `${whoEn(m[1])}'s Score`],
    // Combo & streak
    [/^(\d+)연속 · 다음 ×([\d.]+)$/, (m) =>
      `${m[1]} streak · Next ×${m[2]}`],
    [/^(\d+)연속$/, (m) => `${m[1]}×`],
    // Stage & counters
    [/^스테이지 (\d+)$/, (m) => `Stage ${m[1]}`],
    [/^(\d+(?:\.\d+)?)초$/, (m) => `${m[1]}s`],
    [/^(\d+)개$/, (m) => m[1]],
    [/^([\d,]+)위$/, (m) => `#${m[1]}`],
    [/^(\d+)일$/, (m) => `D${m[1]}`],
    [/^출석 (\d+)일째$/, (m) => `Day ${m[1]} Login`],
    [/^보유 (\d+)$/, (m) => `Owned ${m[1]}`],
    [/^오늘 (\d+)번 남음$/, (m) => `${m[1]} left today`],
    [/^(\d+)회$/, (m) => m[1]],
    [/^간발 (\d+)$/, (m) => `CLUTCH ${m[1]}`],
    [/^패링 (\d+)$/, (m) => `Parry ${m[1]}`],
    // Ranks & unlocks
    [/^(.+) 등급에서 열립니다$/, (m, tr) => `Unlocks at ${tr(m[1])} Rank`],
    [/^(.+) 등급$/, (m, tr) => `${tr(m[1])} Rank`],
    [/^(.+)까지 ([\d,]+)점$/, (m, tr) => `${m[2]} pts to ${tr(m[1])}`],
    [/^등급 상승 · (.+)$/, (m, tr) => `Rank Up · ${tr(m[1])}`],
    // Missions & patterns & pacts & loadout
    [/^임무 · (.+)$/, (m, tr) => `Mission · ${tr(m[1])}`],
    [/^새 패턴 · (.+)$/, (m, tr) => `New Pattern · ${tr(m[1])}`],
    [/^(.+) 각인 적용$/, (m, tr) => `${tr(m[1])} Pact active`],
    [/^(.+) (\d+)개(, 가져감)?$/, (m, tr) => `${tr(m[1])} ×${m[2]}${m[3] ? ', equipped' : ''}`],
    // Generic "<label> +<num>" (covers 조각 +N, 통과 +N, 방패 꾸러미 +1, 스침 +30, 간발 패링!! +250, 목숨 +1, etc.)
    [/^(.+) \+([\d,]+)$/, (m, tr) => {
      const p = tr(m[1]);
      return p !== m[1] ? `${p} +${m[2]}` : null;
    }],
  ],
};
